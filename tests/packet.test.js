import { describe, it, expect } from 'vitest';
import { CHECKSUMS, encodeGroup, decodeGroup } from '../src/comair/checksums.js';
import {
  encodePacket,
  decodePacket,
  encodeCommand,
  combineHalves,
  interleaveSync,
  deinterleaveSync,
} from '../src/comair/packet.js';
import { symbolsToString, formatSymbols, SYNC_SYMBOL } from '../src/comair/constants.js';

describe('ComAir 6-bit group checksums', () => {
  it('contains exactly 64 unique-indexed 4-dibit checksums', () => {
    expect(CHECKSUMS).toHaveLength(64);
    for (const cs of CHECKSUMS) {
      expect(cs).toHaveLength(4);
      cs.forEach((d) => expect(d).toBeGreaterThanOrEqual(0));
      cs.forEach((d) => expect(d).toBeLessThanOrEqual(3));
    }
  });

  it('round-trips all 64 values', () => {
    for (let v = 0; v < 64; v++) {
      const encoded = encodeGroup(v);
      expect(encoded).toHaveLength(7);
      expect(decodeGroup(encoded)).toBe(v);
    }
  });

  it('rejects any single-dibit corruption in data or checksum', () => {
    for (let v = 0; v < 64; v++) {
      const encoded = encodeGroup(v);
      for (let pos = 0; pos < 7; pos++) {
        const corrupted = [...encoded];
        corrupted[pos] = (corrupted[pos] + 1) % 4;
        // Flipping a data dibit changes `value`; its new checksum cannot match
        // unless two groups collide, which would break error detection.
        expect(decodeGroup(corrupted)).toBe(-1);
      }
    }
  });

  it('rejects sync symbols and wrong lengths', () => {
    expect(decodeGroup([3, 0, 0, 4, 0, 0, 0])).toBe(-1);
    expect(decodeGroup([0, 0, 0])).toBe(-1);
  });
});

describe('ComAir regular packets & 10-bit commands', () => {
  it('matches canonical Hacksby vectors', () => {
    const zero = encodeCommand(0);
    expect(symbolsToString(zero.packets[0])).toBe('300000001032');
    expect(symbolsToString(zero.packets[1])).toBe('320010331032');
    expect(formatSymbols(zero.packets[0])).toBe('3000 0000 1032');

    // Vector documented in the Habr reverse-engineering writeup: low half = 47
    expect(symbolsToString(encodePacket(47))).toBe('323330121032');
    expect(decodePacket('3233-3012-1032')).toBe(47);

    const max = encodeCommand(1023);
    expect(max.highValue).toBe(31);
    expect(max.lowValue).toBe(63);
    // 31 -> '11'+'011111' = 11011111 -> '3133'; 63 -> '11111111' -> '3333'
    expect(symbolsToString(max.packets[0])).toBe('313322011032');
    expect(symbolsToString(max.packets[1])).toBe('333332321032');
  });

  it('round-trips all 1024 commands at packet level', () => {
    for (let cmd = 0; cmd < 1024; cmd++) {
      const { highValue, lowValue, packets } = encodeCommand(cmd);
      const h = decodePacket(packets[0]);
      const l = decodePacket(packets[1]);
      expect(h).toBe(highValue);
      expect(l).toBe(lowValue);
      expect(combineHalves(h, l)).toBe(cmd);
    }
  });

  it('enforces prefix 3 and suffix 1032', () => {
    const p = Array.from(encodePacket(13));
    const badPrefix = [...p];
    badPrefix[0] = 2;
    expect(decodePacket(badPrefix)).toBe(-1);

    const badSuffix = [...p];
    badSuffix[8] = 0;
    expect(decodePacket(badSuffix)).toBe(-1);
  });

  it('rejects out-of-range commands and swapped halves', () => {
    expect(() => encodeCommand(-1)).toThrow(RangeError);
    expect(() => encodeCommand(1024)).toThrow(RangeError);
    expect(() => encodeCommand(1.5)).toThrow(RangeError);
    expect(combineHalves(32, 5)).toBe(-1);
    expect(combineHalves(5, 5)).toBe(-1);
  });

  it('interleaves and deinterleaves X sync slots', () => {
    const p = encodePacket(42);
    const slots = interleaveSync(p);
    expect(slots).toHaveLength(25);
    expect(slots[0]).toBe(SYNC_SYMBOL);
    expect(slots[24]).toBe(SYNC_SYMBOL);
    expect(Array.from(deinterleaveSync(slots))).toEqual(Array.from(p));

    const broken = Uint8Array.from(slots);
    broken[4] = 1;
    expect(deinterleaveSync(broken)).toBeNull();
  });
});
