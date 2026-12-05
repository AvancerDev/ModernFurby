/**
 * Canonical Goertzel single-frequency DFT evaluation.
 *
 * For arbitrary (non-integer-bin) angular frequency ω = 2πf / Fs, after
 * running s[n] = x[n] + 2cos(ω)s[n-1] - s[n-2] over N samples:
 *   y = s[N-1] - e^{-iω} s[N-2] = Σ x[n] e^{iω(N-1-n)}
 * hence |X(ω)|² = |y|² = s1² + s2² - 2cos(ω)·s1·s2 holds exactly for ANY ω.
 *
 * Normalized amplitude estimate of a pure sine of peak amplitude A is:
 *   magnitude = 2 * sqrt(power) / N  (≈ A).
 *
 * This module is the reference implementation mirrored inside
 * public/comair-worklet.js (AudioWorklets cannot import ES modules from src).
 */

export function computeGoertzelCoeffs(freq, sampleRate) {
  const omega = (2 * Math.PI * freq) / sampleRate;
  const cosine = Math.cos(omega);
  return Object.freeze({
    freq,
    omega,
    coeff: 2 * cosine,
    cosine,
    sine: Math.sin(omega),
  });
}

export function buildChannelCoeffs(frequencies, sampleRate) {
  return frequencies.map((f) => computeGoertzelCoeffs(f, sampleRate));
}

export function goertzelPower(samples, start, length, coeffs) {
  let s1 = 0;
  let s2 = 0;
  const coeff = coeffs.coeff;
  const end = start + length;
  for (let i = start; i < end; i++) {
    const s = samples[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s;
  }
  const power = s1 * s1 + s2 * s2 - coeff * s1 * s2;
  return power > 0 ? power : 0;
}

export function goertzelMagnitude(samples, start, length, coeffs) {
  return (2 * Math.sqrt(goertzelPower(samples, start, length, coeffs))) / length;
}

/**
 * Evaluates all candidate tones of one ComAir channel and picks the strongest.
 * Returns { symbol, magnitude, secondMagnitude, snr, magnitudes }.
 */
export function dominantTone(samples, start, length, coeffsList) {
  const magnitudes = new Float64Array(coeffsList.length);
  let bestIdx = 0;
  let best = -1;
  let second = 0;

  for (let i = 0; i < coeffsList.length; i++) {
    const mag = goertzelMagnitude(samples, start, length, coeffsList[i]);
    magnitudes[i] = mag;
    if (mag > best) {
      second = best;
      best = mag;
      bestIdx = i;
    } else if (mag > second) {
      second = mag;
    }
  }

  return {
    symbol: bestIdx,
    magnitude: best,
    secondMagnitude: second,
    snr: best / (second + 1e-9),
    magnitudes,
  };
}
