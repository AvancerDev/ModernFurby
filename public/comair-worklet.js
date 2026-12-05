/**
 * ComAir real-time DSP AudioWorklet (standalone plain JS — AudioWorkletGlobalScope
 * cannot import application ES modules).
 *
 * Mirrors src/comair/goertzel.js:
 *   s[n] = x[n] + coeff * s1 - s2;  power = s1² + s2² - coeff * s1 * s2
 *   magnitude = 2 * sqrt(power) / N
 *
 * Evaluates three channels concurrently:
 *   std : 5 tones around 17.5 kHz over ~11.6 ms window every 4 ms
 *   b1  : 5 Boost tones around 17 kHz (100 Hz spacing) over 20 ms every 5 ms
 *   b2  : 5 Boost tones around 18 kHz (100 Hz spacing) over 20 ms every 5 ms
 */

const STD_FREQS = [16386, 16943, 18614, 18057, 17500];
const BOOST1_FREQS = [16600, 16900, 17400, 17300, 17000];
const BOOST2_FREQS = [17600, 17900, 18400, 18300, 18000];
const RING_SIZE = 8192;

function makeCoeffs(freqs, sr) {
  return freqs.map((freq) => {
    const omega = (2 * Math.PI * freq) / sr;
    return { freq, omega, coeff: 2 * Math.cos(omega) };
  });
}

function magnitudesFor(samples, length, coeffsList, out) {
  let bestIdx = 0;
  let best = -1;
  let second = 0;

  for (let i = 0; i < coeffsList.length; i++) {
    let s1 = 0;
    let s2 = 0;
    const coeff = coeffsList[i].coeff;
    for (let n = 0; n < length; n++) {
      const s = samples[n] + coeff * s1 - s2;
      s2 = s1;
      s1 = s;
    }
    const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
    const mag = (2 * Math.sqrt(power > 0 ? power : 0)) / length;
    if (out) out[i] = mag;
    if (mag > best) {
      second = best;
      best = mag;
      bestIdx = i;
    } else if (mag > second) {
      second = mag;
    }
  }
  return [bestIdx, best, best / (second + 1e-9)];
}

class ComAirDSPProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ring = new Float32Array(RING_SIZE);
    this.total = 0;
    this.lastStd = 0;
    this.lastBoost = 0;
    this.msgCount = 0;

    this.stdN = Math.round(sampleRate * (512 / 44100));
    this.boostN = Math.round(sampleRate * 0.02);
    this.stdHop = Math.max(64, Math.round(sampleRate * 0.004));
    this.boostHop = Math.max(64, Math.round(sampleRate * 0.005));

    this.stdCoeffs = makeCoeffs(STD_FREQS, sampleRate);
    this.b1Coeffs = makeCoeffs(BOOST1_FREQS, sampleRate);
    this.b2Coeffs = makeCoeffs(BOOST2_FREQS, sampleRate);
    this.scratch = new Float32Array(Math.max(this.stdN, this.boostN));
    this.meters = new Float32Array(15);
    this.running = true;

    this.port.onmessage = (ev) => {
      if (ev.data && ev.data.type === 'stop') this.running = false;
    };
  }

  copyLast(count) {
    const start = this.total - count;
    for (let i = 0; i < count; i++) {
      this.scratch[i] = this.ring[(start + i) & (RING_SIZE - 1)];
    }
  }

  process(inputs) {
    if (!this.running) return false;
    const input = inputs[0];
    const channel = input && input[0];

    if (channel && channel.length > 0) {
      for (let i = 0; i < channel.length; i++) {
        this.ring[this.total & (RING_SIZE - 1)] = channel[i];
        this.total++;
      }
    } else {
      this.total += 128;
    }

    let std = null;
    let b1 = null;
    let b2 = null;
    const withMeters = ++this.msgCount % 8 === 0;

    if (this.total >= this.stdN && this.total - this.lastStd >= this.stdHop) {
      this.lastStd = this.total;
      this.copyLast(this.stdN);
      std = magnitudesFor(
        this.scratch,
        this.stdN,
        this.stdCoeffs,
        withMeters ? this.meters.subarray(0, 5) : null,
      );
    }

    if (this.total >= this.boostN && this.total - this.lastBoost >= this.boostHop) {
      this.lastBoost = this.total;
      this.copyLast(this.boostN);
      b1 = magnitudesFor(
        this.scratch,
        this.boostN,
        this.b1Coeffs,
        withMeters ? this.meters.subarray(5, 10) : null,
      );
      b2 = magnitudesFor(
        this.scratch,
        this.boostN,
        this.b2Coeffs,
        withMeters ? this.meters.subarray(10, 15) : null,
      );
    }

    if (std || b1) {
      const msg = {
        type: 'dsp',
        atMs: (this.total / sampleRate) * 1000,
        std,
        b1,
        b2,
      };
      if (withMeters) msg.meters = Array.from(this.meters);
      this.port.postMessage(msg);
    }

    return true;
  }
}

registerProcessor('comair-dsp', ComAirDSPProcessor);
