/**
 * Empirical 64-entry ComAir group checksum table.
 *
 * Each 6-bit payload group (0..63) maps to 4 quaternary checksum symbols
 * (8 bits). The original GeneralPlus ROM algorithm was never published;
 * these values were extracted empirically from the official app's native
 * library by Igor Afanasyev (iafan/Hacksby, MIT license).
 *
 * Indices 0..31 are used by the high packet of a 10-bit command.
 * Indices 32..63 are used by the low packet (6th bit forced to 1).
 * Boost packets reuse the same 6-bit group checksum for all three groups.
 */

const RAW_CHECKSUM_STRINGS = [
  // 0..31 — first packet (upper 5 bits)
  '0000', '0110', '0210', '0300', '1023', '1133', '1233', '1323',
  '0120', '0201', '0330', '1021', '1103', '1222', '1313', '2021',
  '0220', '0330', '1000', '1110', '1203', '1313', '2000', '2110',
  '0300', '1011', '1120', '1201', '1323', '2011', '2120', '2201',
  // 32..63 — second packet (lower 5 bits + 32)
  '1033', '1123', '1223', '1333', '2033', '2123', '2223', '2333',
  '1113', '1232', '1303', '2031', '2113', '2232', '2303', '3012',
  '1213', '1303', '2010', '2100', '2213', '2303', '3033', '3123',
  '1333', '2001', '2130', '2211', '2333', '3022', '3113', '3232',
];

export const CHECKSUM_STRINGS = Object.freeze(RAW_CHECKSUM_STRINGS);

export const CHECKSUMS = Object.freeze(
  RAW_CHECKSUM_STRINGS.map((s) => Object.freeze(Array.from(s, (ch) => ch.charCodeAt(0) - 48))),
);

/**
 * Packs a 6-bit value (0..63) into 7 quaternary symbols:
 * 3 data dibits (MSB first) followed by the 4 checksum dibits.
 */
export function encodeGroup(value) {
  if (!Number.isInteger(value) || value < 0 || value > 63) {
    throw new RangeError(`Group value must be an integer in [0..63], got ${value}`);
  }
  const cs = CHECKSUMS[value];
  return [(value >> 4) & 3, (value >> 2) & 3, value & 3, cs[0], cs[1], cs[2], cs[3]];
}

/**
 * Validates and decodes a 7-symbol checksummed group.
 * Returns the 6-bit integer (0..63), or -1 if any symbol/checksum is invalid.
 */
export function decodeGroup(group) {
  if (!group || group.length !== 7) return -1;
  for (let i = 0; i < 7; i++) {
    const s = group[i];
    if (!Number.isInteger(s) || s < 0 || s > 3) return -1;
  }
  const value = (group[0] << 4) | (group[1] << 2) | group[2];
  const expected = CHECKSUMS[value];
  if (
    group[3] !== expected[0] ||
    group[4] !== expected[1] ||
    group[5] !== expected[2] ||
    group[6] !== expected[3]
  ) {
    return -1;
  }
  return value;
}
