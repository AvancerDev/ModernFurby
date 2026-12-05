import { PACKET_LENGTH, BOOST_PACKET_LENGTH, SYNC_SYMBOL } from './constants.js';
import { decodePacket, combineHalves } from './packet.js';
import { decodeBoostPacket, parseBoostStatus } from './boost.js';

/**
 * Collapses a time series of Goertzel dominant-tone observations into symbol
 * runs and slides an X-framed packet matcher over them.
 */
export class SymbolRunBuffer {
  constructor({
    threshold = 0.03,
    minSnr = 1.35,
    gapToleranceMs = 10,
    maxAgeMs = 3000,
    maxRuns = 90,
    glitchMs = 5.5,
  } = {}) {
    this.threshold = threshold;
    this.minSnr = minSnr;
    this.gapToleranceMs = gapToleranceMs;
    this.maxAgeMs = maxAgeMs;
    this.maxRuns = maxRuns;
    this.glitchMs = glitchMs;
    this.runs = [];
  }

  reset() {
    this.runs = [];
  }

  push(symbol, magnitude, snr, atMs) {
    const valid =
      Number.isInteger(symbol) &&
      symbol >= 0 &&
      symbol <= 4 &&
      magnitude >= this.threshold &&
      snr >= this.minSnr;

    const runs = this.runs;
    const last = runs[runs.length - 1];

    if (valid) {
      if (last && last.sym === symbol && atMs - last.endMs <= this.gapToleranceMs) {
        last.endMs = atMs;
        if (magnitude > last.peakMag) last.peakMag = magnitude;
      } else {
        runs.push({ sym: symbol, startMs: atMs, endMs: atMs, peakMag: magnitude });
      }
      // Merge a brief A->B->A glitch (e.g. B lasted < glitchMs between two A's).
      const n = runs.length;
      if (n >= 3) {
        const mid = runs[n - 2];
        if (
          runs[n - 3].sym === last.sym &&
          mid.endMs - mid.startMs < this.glitchMs
        ) {
          runs[n - 3].endMs = last.endMs;
          runs[n - 3].peakMag = Math.max(runs[n - 3].peakMag, last.peakMag);
          runs.splice(n - 2, 2);
        }
      }
    }

    while (runs.length > 0 && atMs - runs[0].endMs > this.maxAgeMs) runs.shift();
    if (runs.length > this.maxRuns) runs.splice(0, runs.length - this.maxRuns);
  }

  /**
   * Finds X d0 X d1 ... X d{count-1} X. On a match, consumes runs before the
   * trailing X and returns { symbols: number[], startMs, endMs }, else null.
   */
  extractFramed(count, minDurationMs, maxDurationMs) {
    const runs = this.runs;
    const needed = count * 2 + 1;
    if (runs.length < needed) return null;

    for (let start = 0; start + needed <= runs.length; start++) {
      if (runs[start].sym !== SYNC_SYMBOL) continue;
      const symbols = new Array(count);
      let ok = true;
      for (let k = 0; k < count; k++) {
        const dataRun = runs[start + 1 + k * 2];
        const syncRun = runs[start + 2 + k * 2];
        if (dataRun.sym === SYNC_SYMBOL || syncRun.sym !== SYNC_SYMBOL) {
          ok = false;
          break;
        }
        symbols[k] = dataRun.sym;
      }
      if (!ok) continue;

      const startMs = runs[start].startMs;
      const endMs = runs[start + needed - 1].endMs;
      const duration = endMs - startMs;
      if (duration < minDurationMs || duration > maxDurationMs) continue;

      this.runs = runs.slice(start + needed - 1);
      return { symbols, startMs, endMs };
    }
    return null;
  }
}

/**
 * Stateful ComAir + ComAir Boost protocol decoder.
 * Pure JS (no browser APIs) so it is fully unit-testable against synthesized PCM.
 *
 * Events delivered to onEvent(event):
 *  - { type: 'packet', value, isHigh, symbols, atMs }
 *  - { type: 'command', command, highValue, lowValue, atMs }
 *  - { type: 'boost-packet', channel: 'ch1'|'ch2', value, symbols, atMs }
 *  - { type: 'boost', ...FurbyStatus, atMs }
 *  - { type: 'checksum-fail', mode, symbols, atMs }
 */
export class ComAirStreamDecoder {
  constructor({ onEvent = () => {}, threshold = 0.03, minSnr = 1.35, pairWindowMs = 2000 } = {}) {
    this.onEvent = onEvent;
    this.pairWindowMs = pairWindowMs;
    const opts = { threshold, minSnr };
    this.stdBuffer = new SymbolRunBuffer(opts);
    this.ch1Buffer = new SymbolRunBuffer(opts);
    this.ch2Buffer = new SymbolRunBuffer(opts);
    this.pendingHigh = null;
    this.boostHalves = { ch1: null, ch2: null };
    this.muted = false;
  }

  setMuted(muted) {
    if (this.muted === muted) return;
    this.muted = muted;
    if (muted) {
      this.stdBuffer.reset();
      this.ch1Buffer.reset();
      this.ch2Buffer.reset();
      this.pendingHigh = null;
    }
  }

  reset() {
    this.stdBuffer.reset();
    this.ch1Buffer.reset();
    this.ch2Buffer.reset();
    this.pendingHigh = null;
    this.boostHalves = { ch1: null, ch2: null };
  }

  emit(event) {
    this.onEvent(event);
  }

  pushStandard(symbol, magnitude, snr, atMs) {
    if (this.muted) return;
    this.stdBuffer.push(symbol, magnitude, snr, atMs);

    let frame;
    while ((frame = this.stdBuffer.extractFramed(PACKET_LENGTH, 280, 850)) !== null) {
      const value = decodePacket(frame.symbols);
      if (value < 0) {
        this.emit({ type: 'checksum-fail', mode: 'std', symbols: frame.symbols, atMs });
        continue;
      }
      this.handleRegularPacket(value, frame.symbols, atMs);
    }
  }

  handleRegularPacket(value, symbols, atMs) {
    const isHigh = value < 32;
    this.emit({ type: 'packet', value, isHigh, symbols, atMs });

    if (isHigh) {
      this.pendingHigh = { value, symbols, atMs };
      return;
    }

    if (this.pendingHigh && atMs - this.pendingHigh.atMs <= this.pairWindowMs) {
      const command = combineHalves(this.pendingHigh.value, value);
      if (command >= 0) {
        this.emit({
          type: 'command',
          command,
          highValue: this.pendingHigh.value,
          lowValue: value,
          atMs,
        });
      }
    }
    this.pendingHigh = null;
  }

  pushBoost(channel, symbol, magnitude, snr, atMs) {
    if (this.muted) return;
    const buffer = channel === 'ch2' ? this.ch2Buffer : this.ch1Buffer;
    const key = channel === 'ch2' ? 'ch2' : 'ch1';
    buffer.push(symbol, magnitude, snr, atMs);

    let frame;
    while ((frame = buffer.extractFramed(BOOST_PACKET_LENGTH, 750, 1600)) !== null) {
      const value = decodeBoostPacket(frame.symbols);
      if (value < 0) {
        this.emit({ type: 'checksum-fail', mode: key, symbols: frame.symbols, atMs });
        continue;
      }
      this.emit({ type: 'boost-packet', channel: key, value, symbols: frame.symbols, atMs });
      this.boostHalves[key] = { value, atMs };
      this.tryCombineBoost(atMs);
    }
  }

  tryCombineBoost(atMs) {
    const { ch1, ch2 } = this.boostHalves;
    if (!ch1 || !ch2) return;
    if (Math.abs(ch1.atMs - ch2.atMs) > 400) return;
    const status = parseBoostStatus(ch1.value, ch2.value);
    this.boostHalves = { ch1: null, ch2: null };
    if (status) {
      this.emit({ type: 'boost', ...status, atMs });
    }
  }
}
