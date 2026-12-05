import {
  PACKET_LENGTH,
  PACKET_PREFIX,
  PACKET_SUFFIX,
  SYNC_SYMBOL,
  stringToSymbols,
} from './constants.js';
import { encodeGroup, decodeGroup } from './checksums.js';

/**
 * Encodes one regular 6-bit ComAir packet (12 quaternary symbols):
 *   [ 3 | g0 g1 g2 | c0 c1 c2 c3 | 1 0 3 2 ]
 * The leading '3' is the upper dibit of the first byte ('11xxxxxx').
 */
export function encodePacket(value6) {
  if (!Number.isInteger(value6) || value6 < 0 || value6 > 63) {
    throw new RangeError(`Packet value must be in [0..63], got ${value6}`);
  }
  const group = encodeGroup(value6);
  return Uint8Array.from([
    PACKET_PREFIX,
    ...group,
    PACKET_SUFFIX[0],
    PACKET_SUFFIX[1],
    PACKET_SUFFIX[2],
    PACKET_SUFFIX[3],
  ]);
}

function normalizeSymbols(input, expectedLength, allowMissingSuffix = false) {
  const arr = typeof input === 'string' ? stringToSymbols(input) : input;
  if (!arr) return null;
  if (arr.length === expectedLength) return arr;
  if (allowMissingSuffix && arr.length === expectedLength - PACKET_SUFFIX.length) return arr;
  return null;
}

function hasSuffix(packet, offset) {
  if (packet.length < offset + 4) return true; // suffix omitted
  return (
    packet[offset] === PACKET_SUFFIX[0] &&
    packet[offset + 1] === PACKET_SUFFIX[1] &&
    packet[offset + 2] === PACKET_SUFFIX[2] &&
    packet[offset + 3] === PACKET_SUFFIX[3]
  );
}

/**
 * Decodes a regular 12-symbol packet (or 8 symbols without footer).
 * Accepts Uint8Array/number[] or a string like '3200-1033-1032'.
 * Returns 0..63, or -1 on framing/checksum failure.
 */
export function decodePacket(input) {
  const packet = normalizeSymbols(input, PACKET_LENGTH, true);
  if (!packet) return -1;
  if (packet[0] !== PACKET_PREFIX) return -1;
  if (!hasSuffix(packet, 8)) return -1;
  return decodeGroup(Array.from(packet.slice(1, 8)));
}

/**
 * Splits a 10-bit command (0..1023) into its two regular ComAir packets.
 * Packet 1 carries bits 9..5 (0..31).
 * Packet 2 carries bits 4..0 with bit 5 forced high (32..63).
 */
export function encodeCommand(command) {
  if (!Number.isInteger(command) || command < 0 || command > 1023) {
    throw new RangeError(`Command number must be an integer in [0..1023], got ${command}`);
  }
  const highValue = command >> 5;
  const lowValue = (command & 0x1f) | 0x20;
  return {
    command,
    highValue,
    lowValue,
    packets: [encodePacket(highValue), encodePacket(lowValue)],
  };
}

/**
 * Reassembles a 10-bit command from decoded packet values.
 * Returns -1 if the half-order / discriminator bit is wrong.
 */
export function combineHalves(highValue, lowValue) {
  if (
    !Number.isInteger(highValue) ||
    !Number.isInteger(lowValue) ||
    highValue < 0 ||
    highValue > 31 ||
    lowValue < 32 ||
    lowValue > 63
  ) {
    return -1;
  }
  return ((highValue & 0x1f) << 5) | (lowValue & 0x1f);
}

/**
 * Interleaves symbols with the reference tone X (4):
 * [d0, d1, d2] -> [X, d0, X, d1, X, d2, X] (length 2N + 1).
 */
export function interleaveSync(symbols) {
  const out = new Uint8Array(symbols.length * 2 + 1);
  for (let i = 0; i < symbols.length; i++) {
    out[i * 2] = SYNC_SYMBOL;
    out[i * 2 + 1] = symbols[i];
  }
  out[out.length - 1] = SYNC_SYMBOL;
  return out;
}

/**
 * Inverse of interleaveSync. Returns extracted data symbols or null if any
 * expected sync position does not hold the X reference symbol.
 */
export function deinterleaveSync(slots) {
  if (!slots || slots.length < 3 || slots.length % 2 === 0) return null;
  const count = (slots.length - 1) >> 1;
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    if (slots[i * 2] !== SYNC_SYMBOL) return null;
    out[i] = slots[i * 2 + 1];
  }
  if (slots[slots.length - 1] !== SYNC_SYMBOL) return null;
  return out;
}
