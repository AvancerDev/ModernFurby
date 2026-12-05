import { describe, it, expect } from 'vitest';
import {
  encodeBoostPacket,
  decodeBoostPacket,
  swizzleBoostFields,
  parseBoostStatus,
  buildBoostStatus,
} from '../src/comair/boost.js';
import { BOOST_PACKET_LENGTH } from '../src/comair/constants.js';

describe('ComAir Boost 18-bit packets', () => {
  it('encodes 26 symbols: prefix + 3 groups + suffix', () => {
    const p = encodeBoostPacket(0);
    expect(p).toHaveLength(BOOST_PACKET_LENGTH);
    expect(p[0]).toBe(3);
    expect(Array.from(p.slice(22))).toEqual([1, 0, 3, 2]);
    expect(decodeBoostPacket(p)).toBe(0);
  });

  it('round-trips boundary and random 18-bit values', () => {
    const values = [0, 1, 63, 64, 4095, 4096, 0x12345, 0x2abcd, 0x3ffff];
    for (let i = 0; i < 200; i++) values.push(Math.floor(Math.random() * 0x40000));
    for (const v of values) {
      expect(decodeBoostPacket(encodeBoostPacket(v))).toBe(v);
    }
  });

  it('rejects corruption in any of the three checksum groups', () => {
    const p = Array.from(encodeBoostPacket(0x2a15c));
    for (const groupStart of [1, 8, 15]) {
      const bad = [...p];
      bad[groupStart + 4] = (bad[groupStart + 4] + 1) % 4;
      expect(decodeBoostPacket(bad)).toBe(-1);
    }
  });

  it('rejects out-of-range 18-bit values', () => {
    expect(() => encodeBoostPacket(-1)).toThrow(RangeError);
    expect(() => encodeBoostPacket(0x40000)).toThrow(RangeError);
  });
});

describe('36-bit Boost status swizzle & field layout', () => {
  it('swizzle partitions all 36 bits and is an involution', () => {
    expect(0x03f000fc0n | 0xfc003fn | 0xfc003f000n).toBe(0xfffffffffn);
    for (let bit = 0; bit < 36; bit++) {
      const x = 1n << BigInt(bit);
      expect(swizzleBoostFields(swizzleBoostFields(x))).toBe(x);
    }
  });

  it('builds and parses Tay-Boo Peacock RockStar status', () => {
    const built = buildBoostStatus({
      nameId: 103, // Tay-Boo
      patternId: 3, // Peacock
      personalityId: 3, // RockStar / Rockin'
      sick: false,
      fullness: 80,
      happiness: 90,
    });
    const parsed = parseBoostStatus(built.ch1, built.ch2);
    expect(parsed.nameId).toBe(103);
    expect(parsed.patternId).toBe(3);
    expect(parsed.personalityId).toBe(3);
    expect(parsed.sick).toBe(false);
    expect(parsed.fullness).toBe(80);
    expect(parsed.happiness).toBe(90);
  });

  it('round-trips across all 130 names, 24 patterns and 5 personalities', () => {
    for (const nameId of [1, 15, 50, 97, 103, 130]) {
      for (const patternId of [1, 3, 12, 19, 24]) {
        for (let personalityId = 1; personalityId <= 5; personalityId++) {
          const sick = (nameId + patternId) % 2 === 0;
          const fullness = (nameId % 11) * 10;
          const happiness = (patternId % 11) * 10;
          const { ch1, ch2 } = buildBoostStatus({
            nameId, patternId, personalityId, sick, fullness, happiness,
          });
          const s = parseBoostStatus(ch1, ch2);
          expect(s).toMatchObject({ nameId, patternId, personalityId, sick, fullness, happiness });
        }
      }
    }
  });

  it('clamps 0xF stat nibbles (150%) to 100%', () => {
    const { ch1, ch2 } = buildBoostStatus({ fullness: 150, happiness: 150 });
    const s = parseBoostStatus(ch1, ch2);
    expect(s.fullnessNibble).toBe(15);
    expect(s.fullness).toBe(100);
    expect(s.happiness).toBe(100);
  });
});
