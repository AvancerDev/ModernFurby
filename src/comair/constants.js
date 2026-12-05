/**
 * ComAir / ComAir Boost protocol constants.
 *
 * ComAir was developed by GeneralPlus for Hasbro's Furby (2012) and
 * Furby Boom (2013). It uses 5-tone near-ultrasonic MFSK: four quaternary
 * data symbols (0..3) plus one reference/sync symbol (4, written 'X').
 *
 * References:
 *  - iafan/Hacksby (MIT) — empirical checksums & smooth-sweep synthesis
 *  - BlueSyncLine/furbycomm — 50 Hz symbol clock, Boost 26-symbol packets,
 *    dual-carrier 17 kHz / 18 kHz status response and 36-bit field swizzle
 *  - BlueSyncLine/furbycmd2 — tone frequencies measured from the official app
 */

export const SAMPLE_RATE = 44100;

/** Symbol clock in Hz: every time slot (data or sync) lasts 20 ms. */
export const SYMBOL_CLOCK = 50;
export const SYMBOL_DURATION_MS = 1000 / SYMBOL_CLOCK;

/** Regular packet: prefix (1) + 6-bit group & checksum (7) + suffix (4). */
export const PACKET_LENGTH = 12;

/** Boost packet: prefix (1) + three 6-bit groups & checksums (21) + suffix (4). */
export const BOOST_PACKET_LENGTH = 26;

/** Symbol value used between every data symbol as a framing reference. */
export const SYNC_SYMBOL = 4;
export const SYNC_CHAR = 'X';

/** Every packet starts with quaternary digit 3 (binary '11'). */
export const PACKET_PREFIX = 3;

/** Every packet ends with the fixed quaternary footer '1032'. */
export const PACKET_SUFFIX = Object.freeze([1, 0, 3, 2]);

/**
 * Frequency offset multiplier for symbol values [0, 1, 2, 3, X].
 * NOTE: symbol 2 is ABOVE symbol 3 in frequency (+2*df vs +1*df).
 */
export const DF_MAPPING = Object.freeze([-2, -1, 2, 1, 0]);

/** Standard TX synthesis profiles (both field-tested with physical Furbys). */
export const PROFILES = Object.freeze({
  hacksby: Object.freeze({
    id: 'hacksby',
    label: 'Hacksby (16 ms + 4 ms sweep)',
    centerFrequency: 17500,
    deltaF: 557,
    /** Indexed by symbol value 0,1,2,3,4(X). */
    frequencies: Object.freeze([16386, 16943, 18614, 18057, 17500]),
    holdSeconds: 0.016,
    xfadeSeconds: 0.004,
    leadSeconds: 0.005,
    interPacketGapSeconds: 0.49,
    outerSilenceSeconds: 0.005,
    xfadeVolumeSamples: 220,
  }),
  gplib: Object.freeze({
    id: 'gplib',
    label: 'App originale GPLib (50 Hz sinc/sine)',
    centerFrequency: 17500,
    deltaF: 562,
    /** Frequencies measured from the official Hasbro application. */
    frequencies: Object.freeze([16376, 16938, 18624, 18062, 17500]),
    symbolSeconds: 0.02,
    interPacketGapSeconds: 0.5,
    outerSilenceSeconds: 0.02,
  }),
});

export const DEFAULT_PROFILE = 'hacksby';

/**
 * ComAir Boost (Furby Boom status reply) uses TWO simultaneous 18-bit carriers.
 * Each carrier has 4 data tones spaced by only 100 Hz around its own sync tone.
 */
export const BOOST_CHANNELS = Object.freeze({
  ch1: Object.freeze({
    id: 'ch1',
    centerFrequency: 17000,
    deltaF: 100,
    frequencies: Object.freeze([16600, 16900, 17400, 17300, 17000]),
  }),
  ch2: Object.freeze({
    id: 'ch2',
    centerFrequency: 18000,
    deltaF: 100,
    frequencies: Object.freeze([17600, 17900, 18400, 18300, 18000]),
  }),
});

/** Sent by the Boom app to request the 36-bit Boost status frame. */
export const COMMAND_STATUS_REQUEST = 427;

/** Official app keep-alive ("listen mode"): re-sent every ~35–40 seconds. */
export const KEEP_ALIVE_COMMAND = 820;
export const KEEP_ALIVE_INTERVAL_MS = 35_000;

/** Window sizes for Goertzel RX analysis. */
export const STD_WINDOW_SIZE = 512;
export const BOOST_WINDOW_MS = 20;

const SYMBOL_CHARS = Object.freeze(['0', '1', '2', '3', 'X']);

export function symbolToChar(symbol) {
  return SYMBOL_CHARS[symbol] ?? '?';
}

export function charToSymbol(ch) {
  if (ch === 'X' || ch === 'x') return SYNC_SYMBOL;
  const n = Number(ch);
  return Number.isInteger(n) && n >= 0 && n <= 3 ? n : -1;
}

export function symbolsToString(symbols) {
  let out = '';
  for (const s of symbols) out += symbolToChar(s);
  return out;
}

export function stringToSymbols(str) {
  const cleaned = String(str).replace(/[^0123Xx]/g, '');
  return Uint8Array.from(cleaned, (ch) => charToSymbol(ch));
}

/** Groups 12 symbols as '3000 0000 1032' (or Boost as 26-symbol blocks). */
export function formatSymbols(symbols) {
  const chars = Array.from(symbols, symbolToChar);
  if (chars.length === PACKET_LENGTH) {
    return `${chars.slice(0, 4).join('')} ${chars.slice(4, 8).join('')} ${chars.slice(8, 12).join('')}`;
  }
  if (chars.length === BOOST_PACKET_LENGTH) {
    return [
      chars.slice(0, 4).join(''),
      chars.slice(4, 8).join(''),
      chars.slice(8, 11).join(''),
      chars.slice(11, 15).join(''),
      chars.slice(15, 18).join(''),
      chars.slice(18, 22).join(''),
      chars.slice(22, 26).join(''),
    ].join(' ');
  }
  return chars.join('');
}
