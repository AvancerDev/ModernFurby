import { DEFAULT_PROFILE, KEEP_ALIVE_COMMAND, KEEP_ALIVE_INTERVAL_MS } from './constants.js';
import { synthesizeCommand } from './synth.js';

export const RESUME_TIMEOUT_MS = 4000;
export const PLAYBACK_TIMEOUT_MS = 9000;

function withTimeout(promise, ms, message) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

/**
 * Serializes ComAir transmissions through a single Web Audio graph so the
 * two-packet 0.5 s timing can never be corrupted by overlapping taps.
 *
 * Events:
 *  - 'tx-start' { command, samples, sampleRate, durationSeconds, kind }
 *  - 'tx-end'   { command, kind }
 *  - 'tx-error' { error, command }
 */
export class ComAirPlayer {
  constructor({ profile = DEFAULT_PROFILE, gain = 0.85, onEvent = () => {} } = {}) {
    this.profile = profile;
    this.gain = gain;
    this.onEvent = onEvent;
    this.ctx = null;
    this.masterGain = null;
    this.monitorNode = null; // optional AudioNode tap (loopback / analyser)
    this.queue = Promise.resolve();
    this.playing = false;
    this.keepAliveTimer = null;
    this.keepAliveEnabled = false;
    this.onKeepAlive = null;
  }

  emit(type, detail = {}) {
    this.onEvent({ type, ...detail });
  }

  getContext() {
    if (!this.ctx || this.ctx.state === 'closed') {
      const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Ctor) throw new Error('Web Audio API non supportata in questo browser.');
      try {
        this.ctx = new Ctor({ sampleRate: 44100, latencyHint: 'playback' });
      } catch {
        this.ctx = new Ctor();
      }
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Must be called synchronously inside a user gesture on iOS / Safari. */
  unlock() {
    try {
      const ctx = this.getContext();
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      // Silent 1-sample buffer warms the hardware output route on iOS.
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.masterGain);
      src.start(0);
    } catch {
      // Surfaced properly when a command is actually sent.
    }
  }

  setProfile(profile) {
    if (profile) this.profile = profile;
  }

  setGain(gain) {
    this.gain = Math.max(0, Math.min(1, Number(gain) || 0));
  }

  /** Attach an extra AudioNode (e.g. MediaStreamDestination or AnalyserNode). */
  setMonitorNode(node) {
    this.monitorNode = node;
  }

  send(command, meta = {}) {
    const task = this.queue.then(async () => {
      const synth = synthesizeCommand(command, { profile: this.profile, gain: this.gain });
      await this.playSynth(synth, { ...meta, kind: 'command' });
      return synth;
    });
    this.queue = task.catch(() => {});
    return task;
  }

  /** Plays an arbitrary synthesized ComAir frame (e.g. Virtual Furby Boost reply). */
  sendSamples(samples, sampleRate, meta = {}) {
    const task = this.queue.then(() =>
      this.playSynth(
        { samples, sampleRate, durationSeconds: samples.length / sampleRate, command: null },
        meta,
      ),
    );
    this.queue = task.catch(() => {});
    return task;
  }

  async playSynth(synth, meta) {
    const ctx = this.getContext();
    try {
      if (ctx.state === 'suspended') {
        await withTimeout(ctx.resume(), RESUME_TIMEOUT_MS, 'Audio non ripreso: tocca di nuovo.');
      }

      const buffer = ctx.createBuffer(1, synth.samples.length, synth.sampleRate);
      buffer.copyToChannel(synth.samples, 0);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(this.masterGain);
      if (this.monitorNode) {
        try {
          source.connect(this.monitorNode);
        } catch {
          // Monitor belongs to a different closed context; ignore.
        }
      }

      this.playing = true;
      this.emit('tx-start', {
        command: synth.command,
        samples: synth.samples,
        sampleRate: synth.sampleRate,
        durationSeconds: synth.durationSeconds,
        ...meta,
      });

      try {
        await withTimeout(
          new Promise((resolve) => {
            source.onended = () => resolve();
            source.start();
          }),
          Math.max(PLAYBACK_TIMEOUT_MS, synth.durationSeconds * 1000 + 3000),
          'Riproduzione audio bloccata.',
        );
      } finally {
        this.playing = false;
        try {
          source.disconnect();
        } catch {}
        this.emit('tx-end', { command: synth.command, ...meta });
      }
    } catch (error) {
      this.playing = false;
      const oldCtx = this.ctx;
      this.ctx = null;
      if (oldCtx) oldCtx.close().catch(() => {});
      this.emit('tx-error', { error, command: synth.command, ...meta });
      throw error;
    }
  }

  /**
   * Official-app keep-alive daemon: sends command 820 immediately and then
   * every 35 s while enabled, pausing automatically when the tab is hidden.
   */
  setKeepAlive(enabled, onKeepAlive = null) {
    this.keepAliveEnabled = Boolean(enabled);
    this.onKeepAlive = onKeepAlive;
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
    if (!this.keepAliveEnabled) return;

    const fire = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (this.playing) return;
      this.send(KEEP_ALIVE_COMMAND, { automatic: true })
        .then(() => this.onKeepAlive?.(KEEP_ALIVE_COMMAND))
        .catch(() => {});
    };
    this.keepAliveTimer = setInterval(fire, KEEP_ALIVE_INTERVAL_MS);
  }

  dispose() {
    this.setKeepAlive(false);
    if (this.ctx) this.ctx.close().catch(() => {});
    this.ctx = null;
  }
}
