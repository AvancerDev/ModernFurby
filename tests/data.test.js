import { describe, it, expect } from 'vitest';
import {
  FIRST_SYLLABLES,
  SECOND_SYLLABLES,
  FURBY_NAMES,
  getNameById,
  getNameId,
  FUR_PATTERNS,
  BOOM_PERSONALITIES,
  ILLNESSES,
  checkCure,
} from '../src/data/boom-data.js';
import {
  foodCommand,
  PANTRY_ITEMS,
  COMMAND_GROUPS,
  lookupCommand,
  EGG_UNLOCKS,
} from '../src/data/commands.js';
import { PHRASEBOOK, lookupPhrase } from '../src/data/phrasebook.js';

describe('Furby Boom names & Boost identity tables', () => {
  it('has 13 first syllables × 10 second syllables = 130 names at IDs 1..130', () => {
    expect(FIRST_SYLLABLES).toHaveLength(13);
    expect(SECOND_SYLLABLES).toHaveLength(10);
    expect(FURBY_NAMES).toHaveLength(256);
    expect(getNameById(1).upper).toBe('AH-BAY');
    expect(getNameById(1).en).toBe('Happy Snuggler');
    expect(getNameById(103).upper).toBe('TAY-BOO');
    expect(getNameById(103).it).toBe('Masticacaramelle');
    expect(getNameById(130).upper).toBe('WAY-TOH');
    expect(getNameId(10, 2)).toBe(103);
  });

  it('marks Bee-Doh and Noo-Kah unavailable in Boom (128 selectable)', () => {
    const selectable = FURBY_NAMES.slice(1, 131).filter((n) => n.selectable);
    expect(selectable).toHaveLength(128);
    expect(getNameById(15).selectable).toBe(false); // Bee-Doh
    expect(getNameById(97).selectable).toBe(false); // Noo-Kah
  });

  it('defines all 24 known fur patterns and 5 Boom personalities', () => {
    expect(FUR_PATTERNS.filter((p) => p.known)).toHaveLength(24);
    expect(FUR_PATTERNS.filter((p) => p.crystal)).toHaveLength(6);
    const forceCodes = BOOM_PERSONALITIES.map((p) => p.forceCommand).filter(Boolean).sort((a, b) => a - b);
    expect(forceCodes).toEqual([550, 551, 552, 553, 554]);
  });

  it('validates every Sickbay illness has at least two working cures', () => {
    for (const ill of ILLNESSES) {
      expect(ill.cures.length).toBeGreaterThanOrEqual(2);
      for (const [a, b] of ill.cures) {
        expect(checkCure(ill.id, a, b)).toBe(true);
        expect(checkCure(ill.id, b, a)).toBe(true);
      }
    }
    expect(checkCure('difurrhea', 'ice', 'ice')).toBe(false);
  });
});

describe('Boom command catalog & food matrix', () => {
  it('matches official food matrix codes from furbycmd2', () => {
    expect(foodCommand('like', 'crunch')).toBe(350);
    expect(foodCommand('like', 'chomp')).toBe(352);
    expect(foodCommand('like', 'nibbles')).toBe(353);
    expect(foodCommand('like', 'slurp')).toBe(354);
    expect(foodCommand('like', 'glug')).toBe(355);
    expect(foodCommand('dislike', 'glug')).toBe(361);
    expect(foodCommand('sweet', 'crunch')).toBe(368);
    expect(foodCommand('sweet', 'slurp')).toBe(372);
    expect(foodCommand('sour', 'crunch')).toBe(374);
    expect(foodCommand('spicy', 'glug')).toBe(397);
    expect(foodCommand('refreshing', 'crunch')).toBe(398);
    expect(foodCommand('caffeinated', 'glug')).toBe(415);
    expect(foodCommand('spitting', 'crunch')).toBe(416);
    expect(foodCommand('spitting', 'chomp')).toBe(417);
    expect(foodCommand('spitting', 'nibbles')).toBe(418);
    expect(foodCommand('spitting', 'slurp')).toBe(419);
    expect(foodCommand('spitting', 'glug')).toBe(420);
    expect(foodCommand('vomit', 'crunch')).toBe(421);
    expect(foodCommand('vomit', 'chomp')).toBe(422);
    expect(foodCommand('vomit', 'nibbles')).toBe(423);
    expect(foodCommand('vomit', 'slurp')).toBe(424);
    expect(foodCommand('vomit', 'glug')).toBe(425);
  });

  it('keeps special Boom actions out of food stride collisions', () => {
    const foodCodes = new Set(COMMAND_GROUPS.find((g) => g.id === 'food').entries.map((e) => e.id));
    for (const special of [351, 375, 381, 387, 393, 399, 404, 407, 408]) {
      expect(foodCodes.has(special)).toBe(false);
    }
    expect(lookupCommand(427).en).toContain('Boost');
    expect(lookupCommand(729).it).toContain('perfetta');
    expect(lookupCommand(901).dir).toBe('rx');
  });

  it('gives every pantry item a valid ComAir code and both languages', () => {
    for (const item of PANTRY_ITEMS) {
      expect(item.command).toBeGreaterThanOrEqual(0);
      expect(item.command).toBeLessThanOrEqual(1023);
      expect(item.it.length).toBeGreaterThan(0);
      expect(item.en.length).toBeGreaterThan(0);
    }
    expect(EGG_UNLOCKS).toHaveLength(20);
  });
});

describe('Furbish phrasebook', () => {
  it('contains 352 fully translated entries', () => {
    expect(PHRASEBOOK).toHaveLength(352);
    expect(lookupPhrase(47).furbish).toBe('Kah Ay-tay!');
    expect(lookupPhrase(47).it).toBe('Ho fame!');
  });
});
