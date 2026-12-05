import {
  BOOST_PACKET_LENGTH,
  PACKET_PREFIX,
  PACKET_SUFFIX,
  stringToSymbols,
} from './constants.js';
import { encodeGroup, decodeGroup } from './checksums.js';

const MASK_18 = 0x3ffffn;

/**
 * Encodes an 18-bit value into a 26-symbol ComAir Boost packet:
 *   [ 3 | group(bits 17..12) | group(bits 11..6) | group(bits 5..0) | 1 0 3 2 ]
 * Each group contributes 3 data dibits + 4 checksum dibits (7 symbols).
 */
export function encodeBoostPacket(value18) {
  if (!Number.isInteger(value18) || value18 < 0 || value18 > 0x3ffff) {
    throw new RangeError(`Boost value must be an integer in [0..262143], got ${value18}`);
  }
  return Uint8Array.from([
    PACKET_PREFIX,
    ...encodeGroup((value18 >> 12) & 0x3f),
    ...encodeGroup((value18 >> 6) & 0x3f),
    ...encodeGroup(value18 & 0x3f),
    ...PACKET_SUFFIX,
  ]);
}

/**
 * Decodes a 26-symbol Boost packet. Returns 0..262143 or -1 on error.
 */
export function decodeBoostPacket(input) {
  const packet = typeof input === 'string' ? stringToSymbols(input) : input;
  if (!packet || packet.length !== BOOST_PACKET_LENGTH) return -1;
  if (packet[0] !== PACKET_PREFIX) return -1;
  if (
    packet[22] !== PACKET_SUFFIX[0] ||
    packet[23] !== PACKET_SUFFIX[1] ||
    packet[24] !== PACKET_SUFFIX[2] ||
    packet[25] !== PACKET_SUFFIX[3]
  ) {
    return -1;
  }
  const x = decodeGroup(Array.from(packet.slice(1, 8)));
  if (x < 0) return -1;
  const y = decodeGroup(Array.from(packet.slice(8, 15)));
  if (y < 0) return -1;
  const z = decodeGroup(Array.from(packet.slice(15, 22)));
  if (z < 0) return -1;
  return (x << 12) | (y << 6) | z;
}

/**
 * SwizzleBoostFields from the official Furby Boom application:
 *   ((x & 0x03f000fc0) | ((x & 0xfc003f) << 12) | ((x & 0xfc003f000) >> 12))
 *
 * The three masks partition all 36 bits:
 *   - bits 6..11 and 24..29 stay in place;
 *   - (bits 0..5, 18..23) and (bits 12..17, 30..35) swap places (+12 / -12).
 * Consequently this transform is an involution: swizzle(swizzle(x)) === x,
 * so the exact same function also unswizzles when encoding simulated frames.
 */
export function swizzleBoostFields(value36) {
  const x = BigInt(value36) & 0xfffffffffn;
  return (x & 0x03f000fc0n) | ((x & 0xfc003fn) << 12n) | ((x & 0xfc003f000n) >> 12n);
}

function clampByte(v, max) {
  const n = Math.round(Number(v) || 0);
  return Math.max(0, Math.min(max, n));
}

/**
 * Parses the two simultaneous 18-bit Boost carrier payloads (ch1 @ 17 kHz,
 * ch2 @ 18 kHz) into a Furby Boom status report.
 *
 * Swizzled 36-bit layout (LSB = bit 0):
 *   bits  0..1  : reserved / accessory flags
 *   bit      2  : sickness (1 = sick)
 *   bits  3..10 : Furbish name ID (0..255; 1..130 defined)
 *   bits 11..16 : fur pattern ID (0..63; 1..24 defined)
 *   bits 17..23 : reserved
 *   bits 24..27 : fullness nibble (0..10 -> 0..100%, clamped)
 *   bits 28..31 : happiness nibble (0..10 -> 0..100%, clamped)
 *   bits 32..34 : personality ID (1=ToughGirl/Feisty, 2=Kooky/Hyper,
 *                 3=RockStar/Rockin', 4=SweetBelle/Sweet, 5=Gobbler/Jolly)
 *   bit     35  : reserved
 */
export function parseBoostStatus(ch1Value, ch2Value) {
  if (
    !Number.isInteger(ch1Value) ||
    !Number.isInteger(ch2Value) ||
    ch1Value < 0 ||
    ch1Value > 0x3ffff ||
    ch2Value < 0 ||
    ch2Value > 0x3ffff
  ) {
    return null;
  }
  const raw = (BigInt(ch2Value) << 18n) | BigInt(ch1Value);
  const data = swizzleBoostFields(raw);

  const fullnessNibble = Number((data >> 24n) & 0xfn);
  const happinessNibble = Number((data >> 28n) & 0xfn);

  return {
    ch1: ch1Value,
    ch2: ch2Value,
    raw,
    data,
    flags: Number(data & 0x3n),
    sick: Boolean(Number((data >> 2n) & 1n)),
    nameId: Number((data >> 3n) & 0xffn),
    patternId: Number((data >> 11n) & 0x3fn),
    fullnessNibble,
    happinessNibble,
    fullness: Math.min(100, fullnessNibble * 10),
    happiness: Math.min(100, happinessNibble * 10),
    personalityId: Number((data >> 32n) & 0x7n),
  };
}

/**
 * Builds the pair of 18-bit Boost carrier values for a given Boom status.
 * Used by the built-in Virtual Furby simulator and loopback diagnostics.
 */
export function buildBoostStatus({
  nameId = 103,
  patternId = 3,
  personalityId = 3,
  sick = false,
  fullness = 80,
  happiness = 90,
  flags = 0,
} = {}) {
  const data =
    (BigInt(clampByte(flags, 3)) & 0x3n) |
    (BigInt(sick ? 1 : 0) << 2n) |
    (BigInt(clampByte(nameId, 255)) << 3n) |
    (BigInt(clampByte(patternId, 63)) << 11n) |
    (BigInt(clampByte(fullness / 10, 15)) << 24n) |
    (BigInt(clampByte(happiness / 10, 15)) << 28n) |
    (BigInt(clampByte(personalityId, 7)) << 32n);

  const raw = swizzleBoostFields(data);
  return {
    ch1: Number(raw & MASK_18),
    ch2: Number((raw >> 18n) & MASK_18),
    raw,
    data,
  };
}
