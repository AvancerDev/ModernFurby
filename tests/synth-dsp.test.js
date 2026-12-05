import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { synthesizeCommand, synthesizeBoostResponse, encodeWav } from '../src/comair/synth.js';
import {
  computeGoertzelCoeffs,
  buildChannelCoeffs,
  goertzelMagnitude,
  dominantTone,
} from '../src/comair/goertzel.js';
import { ComAirStreamDecoder } from '../src/comair/decoder.js';
import { PROFILES, BOOST_CHANNELS, STD_WINDOW_SIZE } from '../src/comair/constants.js';
import { buildBoostStatus } from '../src/comair/boost.js';

function decodeStandardAudio(samples, sampleRate, { gainThreshold = 0.02 } = {}) {
  const coeffs = buildChannelCoeffs(PROFILES.hacksby.frequencies, sampleRate);
  const win = Math.round(sampleRate * (512 / 44100));
  const hop = Math.round(sampleRate * 0.004);
  const events = [];
  const dec = new ComAirStreamDecoder({
    onEvent: (e) => events.push(e),
    threshold: gainThreshold,
  });
  for (let start = 0; start + win <= samples.length; start += hop) {
    const r = dominantTone(samples, start, win, coeffs);
    dec.pushStandard(r.symbol, r.magnitude, r.snr, ((start + win / 2) / sampleRate) * 1000);
  }
  return events;
}

function decodeBoostAudio(samples, sampleRate) {
  const c1 = buildChannelCoeffs(BOOST_CHANNELS.ch1.frequencies, sampleRate);
  const c2 = buildChannelCoeffs(BOOST_CHANNELS.ch2.frequencies, sampleRate);
  const win = Math.round(sampleRate * 0.02);
  const hop = Math.round(sampleRate * 0.005);
  const events = [];
  const dec = new ComAirStreamDecoder({ onEvent: (e) => events.push(e), threshold: 0.02 });
  for (let start = 0; start + win <= samples.length; start += hop) {
    const r1 = dominantTone(samples, start, win, c1);
    const r2 = dominantTone(samples, start, win, c2);
    const atMs = ((start + win / 2) / sampleRate) * 1000;
    dec.pushBoost('ch1', r1.symbol, r1.magnitude, r1.snr, atMs);
    dec.pushBoost('ch2', r2.symbol, r2.magnitude, r2.snr, atMs);
  }
  return events;
}

describe('Goertzel mathematics', () => {
  it('measures sine amplitude accurately at non-integer bins', () => {
    const sr = 44100;
    const N = 882;
    const coeffs = computeGoertzelCoeffs(16600, sr);
    const buf = new Float32Array(N);
    for (let i = 0; i < N; i++) buf[i] = 0.5 * Math.sin((2 * Math.PI * 16600 * i) / sr);
    expect(goertzelMagnitude(buf, 0, N, coeffs)).toBeCloseTo(0.5, 4);
  });

  it('separates 100 Hz-spaced Boost carriers with near-zero crosstalk', () => {
    const sr = 44100;
    const N = 882; // exactly 20 ms -> 50 Hz orthogonal spacing
    const coeffs = buildChannelCoeffs(BOOST_CHANNELS.ch1.frequencies, sr);
    for (let target = 0; target < 5; target++) {
      const f = BOOST_CHANNELS.ch1.frequencies[target];
      const buf = new Float32Array(N);
      for (let i = 0; i < N; i++) buf[i] = Math.sin((2 * Math.PI * f * i) / sr);
      const r = dominantTone(buf, 0, N, coeffs);
      expect(r.symbol).toBe(target);
      expect(r.magnitude).toBeCloseTo(1, 3);
      expect(r.snr).toBeGreaterThan(100);
    }
  });
});

describe('PCM synthesis → Goertzel → ComAirStreamDecoder round-trip', () => {
  const testCommands = [0, 1, 31, 32, 63, 227, 232, 350, 375, 404, 427, 550, 554, 584, 729, 735, 818, 820, 899, 1023];

  for (const profile of ['hacksby', 'gplib']) {
    it(`decodes representative commands with zero checksum failures (${profile})`, () => {
      for (const cmd of testCommands) {
        const { samples, sampleRate } = synthesizeCommand(cmd, { profile });
        for (let i = 0; i < samples.length; i += 997) {
          expect(Math.abs(samples[i])).toBeLessThanOrEqual(1);
        }
        const events = decodeStandardAudio(samples, sampleRate);
        const cmds = events.filter((e) => e.type === 'command').map((e) => e.command);
        expect(cmds).toEqual([cmd]);
        expect(events.filter((e) => e.type === 'checksum-fail')).toHaveLength(0);
      }
    });
  }

  it('decodes at 48 kHz in the presence of additive noise', () => {
    const sr = 48000;
    let seed = 12345;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0xffffffff;
    };
    for (const cmd of [427, 729, 820, 1023]) {
      const { samples } = synthesizeCommand(cmd, { profile: 'gplib', sampleRate: sr, gain: 0.25 });
      for (let i = 0; i < samples.length; i++) samples[i] += (rand() * 2 - 1) * 0.04;
      const events = decodeStandardAudio(samples, sr);
      expect(events.filter((e) => e.type === 'command').map((e) => e.command)).toEqual([cmd]);
    }
  });

  it('decodes a simultaneous dual-carrier Boost status reply', () => {
    const st = buildBoostStatus({
      nameId: 103, patternId: 24, personalityId: 1, sick: true, fullness: 40, happiness: 70,
    });
    const { samples, sampleRate, durationSeconds } = synthesizeBoostResponse(st.ch1, st.ch2);
    expect(durationSeconds).toBeCloseTo(1.1, 2);
    const events = decodeBoostAudio(samples, sampleRate);
    const boost = events.find((e) => e.type === 'boost');
    expect(boost).toBeTruthy();
    expect(boost).toMatchObject({
      nameId: 103, patternId: 24, personalityId: 1, sick: true, fullness: 40, happiness: 70,
    });
  });

  it('suppresses RX events while half-duplex mute is engaged', () => {
    const { samples, sampleRate } = synthesizeCommand(864);
    const events = [];
    const dec = new ComAirStreamDecoder({ onEvent: (e) => events.push(e) });
    dec.setMuted(true);
    const coeffs = buildChannelCoeffs(PROFILES.hacksby.frequencies, sampleRate);
    for (let start = 0; start + STD_WINDOW_SIZE <= samples.length; start += 176) {
      const r = dominantTone(samples, start, STD_WINDOW_SIZE, coeffs);
      dec.pushStandard(r.symbol, r.magnitude, r.snr, start / 44.1);
    }
    expect(events).toHaveLength(0);
  });
});

describe('WAV encoder & worklet parity', () => {
  it('writes a valid 44-byte RIFF/WAVE PCM16 header', () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1, -1]);
    const wav = encodeWav(samples, 44100);
    const view = new DataView(wav);
    const ascii = (off, len) => String.fromCharCode(...new Uint8Array(wav, off, len));
    expect(wav.byteLength).toBe(44 + samples.length * 2);
    expect(ascii(0, 4)).toBe('RIFF');
    expect(view.getUint32(4, true)).toBe(36 + samples.length * 2);
    expect(ascii(8, 4)).toBe('WAVE');
    expect(ascii(12, 4)).toBe('fmt ');
    expect(view.getUint16(20, true)).toBe(1);
    expect(view.getUint16(22, true)).toBe(1);
    expect(view.getUint32(24, true)).toBe(44100);
    expect(view.getUint16(32, true)).toBe(2);
    expect(view.getUint16(34, true)).toBe(16);
    expect(ascii(36, 4)).toBe('data');
    expect(view.getUint32(40, true)).toBe(samples.length * 2);
    expect(view.getInt16(44, true)).toBe(0);
    expect(view.getInt16(46, true)).toBe(Math.round(0.5 * 0x7fff));
    expect(view.getInt16(50, true)).toBe(0x7fff);
  });

  it('keeps AudioWorklet tone tables identical to constants.js', () => {
    const workletSrc = readFileSync(new URL('../public/comair-worklet.js', import.meta.url), 'utf8');
    const grab = (name) => {
      const m = workletSrc.match(new RegExp(`const ${name} = \\[([^\\]]+)\\]`));
      expect(m).toBeTruthy();
      return m[1].split(',').map((s) => Number(s.trim()));
    };
    expect(grab('STD_FREQS')).toEqual([...PROFILES.hacksby.frequencies]);
    expect(grab('BOOST1_FREQS')).toEqual([...BOOST_CHANNELS.ch1.frequencies]);
    expect(grab('BOOST2_FREQS')).toEqual([...BOOST_CHANNELS.ch2.frequencies]);
  });
});
