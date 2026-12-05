import {
  DEFAULT_PROFILE,
  PROFILES,
  SAMPLE_RATE,
  BOOST_CHANNELS,
} from './constants.js';
import { encodeCommand, interleaveSync } from './packet.js';
import { encodeBoostPacket } from './boost.js';

const TWO_PI = 2 * Math.PI;

class SampleWriter {
  constructor(capacity = 96000) {
    this.buffer = new Float32Array(capacity);
    this.count = 0;
  }

  push(value) {
    if (this.count >= this.buffer.length) {
      const next = new Float32Array(this.buffer.length * 2);
      next.set(this.buffer);
      this.buffer = next;
    }
    this.buffer[this.count++] = value;
  }

  pushSilence(seconds, sampleRate) {
    const n = Math.round(seconds * sampleRate);
    for (let i = 0; i < n; i++) this.push(0);
  }

  finish() {
    return this.buffer.slice(0, this.count);
  }
}

/**
 * Hacksby segment: sine sweep from hz1 towards (hz1 + hz2) / 2 with linear
 * fade-in / fade-out envelopes. The midpoint target is intentional and kept
 * verbatim from Furby::Audio (iafan/Hacksby) for hardware fidelity.
 */
function writeHacksbySegment(
  out,
  sampleRate,
  hz1,
  hz2raw,
  lengthSeconds,
  fadeInSamples,
  fadeOutSamples,
  gain,
) {
  const hz2 = (hz1 + hz2raw) / 2;
  const lengthSamples = Math.max(2, Math.round(lengthSeconds * sampleRate));
  for (let pos = 0; pos < lengthSamples; pos++) {
    const time = pos / sampleRate;
    const hz = (pos / (lengthSamples - 1)) * (hz2 - hz1) + hz1;
    const phase = TWO_PI * time * hz;

    let vol = gain;
    if (fadeInSamples > 0 && pos < fadeInSamples) {
      vol *= pos / (fadeInSamples + 1);
    }
    if (fadeOutSamples > 0 && lengthSamples - 1 - pos < fadeOutSamples) {
      vol *= (lengthSamples - 1 - pos) / (fadeOutSamples + 1);
    }
    out.push(Math.sin(phase) * vol);
  }
}

function writeHacksbyPacket(out, sampleRate, symbols, profile, gain) {
  const slots = interleaveSync(symbols);
  const freqs = profile.frequencies;
  const topFreq = sampleRate / 2;
  const xfadeSamples = Math.round(profile.xfadeSeconds * sampleRate);
  const leadSamples = Math.round(profile.leadSeconds * sampleRate);
  const rampSamples = Math.min(profile.xfadeVolumeSamples, xfadeSamples);
  const firstFreq = freqs[slots[0]];
  const lastFreq = freqs[slots[slots.length - 1]];

  writeHacksbySegment(
    out, sampleRate, topFreq, firstFreq,
    profile.leadSeconds, leadSamples, rampSamples, gain,
  );

  for (let i = 0; i < slots.length; i++) {
    const f = freqs[slots[i]];
    writeHacksbySegment(
      out, sampleRate, f, f,
      profile.holdSeconds, rampSamples, rampSamples, gain,
    );
    if (i < slots.length - 1) {
      writeHacksbySegment(
        out, sampleRate, f, freqs[slots[i + 1]],
        profile.xfadeSeconds, rampSamples, rampSamples, gain,
      );
    }
  }

  writeHacksbySegment(
    out, sampleRate, lastFreq, topFreq,
    profile.leadSeconds, rampSamples, leadSamples, gain,
  );
}

/**
 * GPLib / furbycomm packet: exact 50 Hz symbol clock (20 ms slots),
 * continuous phase and a half-sine pulse-shaping window per slot.
 */
function writePulseShapedPacket(out, sampleRate, symbols, frequencies, slotSeconds, gain) {
  const slots = interleaveSync(symbols);
  const slotSamples = Math.round(slotSeconds * sampleRate);
  let phase = 0;

  for (let i = 0; i < slots.length; i++) {
    const freq = frequencies[slots[i]];
    const step = (TWO_PI * freq) / sampleRate;
    for (let j = 0; j < slotSamples; j++) {
      const envelope = Math.sin((Math.PI * j) / slotSamples);
      out.push(Math.sin(phase) * envelope * gain);
      phase += step;
    }
  }
}

/**
 * Synthesizes a full 10-bit ComAir command into mono Float32 PCM samples.
 *
 * @param {number} command integer in [0..1023]
 * @param {object} [options]
 * @param {'hacksby'|'gplib'} [options.profile]
 * @param {number} [options.sampleRate]
 * @param {number} [options.gain] peak amplitude in (0..1]
 * @returns {{ samples: Float32Array, sampleRate: number, durationSeconds: number,
 *   command: number, highValue: number, lowValue: number,
 *   packets: Uint8Array[], packetWindows: Array<{index:number, value:number, startSec:number, endSec:number}> }}
 */
export function synthesizeCommand(command, options = {}) {
  const profileId = options.profile ?? DEFAULT_PROFILE;
  const profile = PROFILES[profileId];
  if (!profile) throw new RangeError(`Unknown ComAir profile '${profileId}'`);

  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const gain = options.gain ?? 0.85;
  const { highValue, lowValue, packets } = encodeCommand(command);

  const out = new SampleWriter();
  const packetWindows = [];

  out.pushSilence(profile.outerSilenceSeconds, sampleRate);

  const start1 = out.count / sampleRate;
  if (profileId === 'hacksby') {
    writeHacksbyPacket(out, sampleRate, packets[0], profile, gain);
  } else {
    writePulseShapedPacket(out, sampleRate, packets[0], profile.frequencies, profile.symbolSeconds, gain);
  }
  const end1 = out.count / sampleRate;
  packetWindows.push({ index: 0, value: highValue, startSec: start1, endSec: end1 });

  out.pushSilence(profile.interPacketGapSeconds, sampleRate);

  const start2 = out.count / sampleRate;
  if (profileId === 'hacksby') {
    writeHacksbyPacket(out, sampleRate, packets[1], profile, gain);
  } else {
    writePulseShapedPacket(out, sampleRate, packets[1], profile.frequencies, profile.symbolSeconds, gain);
  }
  const end2 = out.count / sampleRate;
  packetWindows.push({ index: 1, value: lowValue, startSec: start2, endSec: end2 });

  out.pushSilence(profile.outerSilenceSeconds, sampleRate);

  const samples = out.finish();
  return {
    samples,
    sampleRate,
    durationSeconds: samples.length / sampleRate,
    command,
    highValue,
    lowValue,
    packets,
    packetWindows,
  };
}

/**
 * Synthesizes a Furby Boom ComAir Boost reply: two simultaneous 18-bit
 * carriers (17 kHz and 18 kHz, Δf = 100 Hz), each carrying a 26-symbol
 * Boost packet interleaved with its own sync tone (53 slots = 1.06 s).
 */
export function synthesizeBoostResponse(ch1Value, ch2Value, options = {}) {
  const sampleRate = options.sampleRate ?? SAMPLE_RATE;
  const gain = options.gain ?? 0.8;
  const leadSeconds = options.leadSeconds ?? 0.02;
  const slotSeconds = 0.02;

  const p1 = encodeBoostPacket(ch1Value);
  const p2 = encodeBoostPacket(ch2Value);

  const out = new SampleWriter(Math.round(sampleRate * 1.2));
  out.pushSilence(leadSeconds, sampleRate);

  // Build ch2 symbols in lockstep by feeding one interleaved symbol at a time.
  const slots1 = interleaveSync(p1);
  const slots2 = interleaveSync(p2);
  const slotSamples = Math.round(slotSeconds * sampleRate);
  let phase1 = 0;
  let phase2 = 0;

  for (let i = 0; i < slots1.length; i++) {
    const f1 = BOOST_CHANNELS.ch1.frequencies[slots1[i]];
    const f2 = BOOST_CHANNELS.ch2.frequencies[slots2[i]];
    const step1 = (TWO_PI * f1) / sampleRate;
    const step2 = (TWO_PI * f2) / sampleRate;
    for (let j = 0; j < slotSamples; j++) {
      const env = Math.sin((Math.PI * j) / slotSamples) * (gain * 0.5);
      out.push((Math.sin(phase1) + Math.sin(phase2)) * env);
      phase1 += step1;
      phase2 += step2;
    }
  }

  out.pushSilence(leadSeconds, sampleRate);
  const samples = out.finish();
  return {
    samples,
    sampleRate,
    durationSeconds: samples.length / sampleRate,
    ch1: ch1Value,
    ch2: ch2Value,
    packets: [p1, p2],
  };
}

/**
 * Encodes Float32 PCM samples ([-1..1]) into a 16-bit mono RIFF/WAVE file.
 */
export function encodeWav(samples, sampleRate = SAMPLE_RATE) {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset, text) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true);
  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, Math.round(clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff), true);
    offset += 2;
  }
  return buffer;
}
