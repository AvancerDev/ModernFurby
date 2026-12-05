import { beforeEach, describe, expect, it } from 'vitest';
import {
  migrateState,
  getState,
  resetSave,
  update,
  setLang,
  tr,
  addFurbucks,
  trySpendFurbucks,
  addXp,
  grantEggToken,
  consumeEggToken,
  getEggCount,
  totalOwnedEggs,
  getActiveFurbling,
  getFurblingById,
  getPetList,
  getActivePet,
  nextPetTarget,
  setActivePet,
  stepActivePet,
  addFurbling,
  removeFurbling,
  adjustFurblingNeed,
} from '../src/state/store.js';
import { EGG_UNLOCKS, PANTRY_ITEMS } from '../src/data/commands.js';

beforeEach(() => {
  resetSave();
});

describe('IT / EN language selector (Fix 1)', () => {
  it('defaults to Italian and translates explicitly when EN or IT is chosen', () => {
    expect(getState().lang).toBe('it');
    expect(tr('Ciao', 'Hello')).toBe('Ciao');
    setLang('en');
    expect(tr('Ciao', 'Hello')).toBe('Hello');
    expect(tr({ it: 'Acqua', en: 'Water' })).toBe('Water');
    setLang('it');
    expect(tr('Ciao', 'Hello')).toBe('Ciao');
    expect(tr({ it: 'Acqua', en: 'Water' })).toBe('Acqua');
  });
});

describe('v1 -> v2 save migration', () => {
  it('preserves an existing v1 Furbling and converts unlocked eggs into single-use tokens', () => {
    const v1 = {
      version: 1,
      onboarded: true,
      level: 3,
      xp: 40,
      furbucks: 310,
      furby: { nameId: 12, patternId: 5 },
      furbling: { nameId: 7, patternId: 9, personalityId: 2, named: true, needs: { play: 80, spa: 70, juice: 75 } },
      eggs: { unlocked: ['triangles', 'zigzag', 'hearts'], incubating: null },
    };
    const s = migrateState(v1);
    expect(s.version).toBe(2);
    expect(s.furbling).toBeUndefined();
    expect(s.furblings).toHaveLength(1);
    expect(s.furblings[0].nameId).toBe(7);
    expect(s.furblings[0].uid).toBeTruthy();
    expect(s.activeFurblingUid).toBe(s.furblings[0].uid);
    expect(s.eggs.unlocked).toBeUndefined();
    expect(s.eggs.discovered).toEqual(['triangles', 'zigzag', 'hearts']);
    // Level 3 => 3 single-use tokens granted across migration.
    expect(totalOwnedEggs(s)).toBe(3);
    expect(s.furbucks).toBe(310);
    expect(s.furby.nameId).toBe(12);
  });
});

describe('Single-use level-up eggs (Fix 2)', () => {
  it('starts with one starter egg and grants +50 F and exactly 1 new egg per main-Furby level-up', () => {
    const startFb = getState().furbucks;
    expect(totalOwnedEggs()).toBe(1);
    expect(getEggCount('triangles')).toBe(1);

    addXp(100); // -> level 2
    expect(getState().level).toBe(2);
    expect(getState().xp).toBe(0);
    expect(getState().furbucks).toBe(startFb + 50);
    expect(totalOwnedEggs()).toBe(2);
    expect(getState().eggs.discovered).toHaveLength(2);
    expect(getState().lastEggGrant?.reason).toBe('level');
    expect(getState().lastEggGrant?.level).toBe(2);

    addXp(250); // -> level 4 (two level-ups at once)
    expect(getState().level).toBe(4);
    expect(getState().xp).toBe(50);
    expect(getState().furbucks).toBe(startFb + 150);
    expect(totalOwnedEggs()).toBe(4);
    expect(getState().eggs.discovered).toHaveLength(4);
  });

  it('survives a v2 save/reload round-trip without dropping non-default egg tokens', () => {
    addXp(300); // level 4 -> 4 eggs across 4 different egg ids
    const before = getState();
    expect(totalOwnedEggs(before)).toBe(4);
    const reloaded = migrateState(JSON.parse(JSON.stringify(before)));
    expect(reloaded.eggs.inventory).toEqual(before.eggs.inventory);
    expect(totalOwnedEggs(reloaded)).toBe(4);
  });

  it('consumes an egg token only once: a used egg cannot be hatched again', () => {
    update((d) => {
      expect(consumeEggToken(d, 'triangles')).toBe(true);
    });
    expect(getEggCount('triangles')).toBe(0);
    expect(totalOwnedEggs()).toBe(0);
    // Codex remembers the design, but no token remains.
    expect(getState().eggs.discovered).toContain('triangles');
    update((d) => {
      expect(consumeEggToken(d, 'triangles')).toBe(false);
    });
    expect(totalOwnedEggs()).toBe(0);
  });

  it('cycles repeat tokens after all 20 designs are discovered, reserving full pool every 5th repeat', () => {
    for (const egg of EGG_UNLOCKS) {
      update((d) => {
        d.eggs.discovered.push(egg.id);
      });
    }
    update((d) => {
      d.eggs.discovered = [...new Set(d.eggs.discovered)];
    });
    const regular = [];
    for (let i = 0; i < 4; i++) {
      let g;
      update((d) => {
        g = grantEggToken(d);
      });
      expect(g.isNewDesign).toBe(false);
      expect(g.egg.golden).not.toBe(true);
      expect(g.egg.motif).not.toBe('crystal');
      expect(g.egg.motif).not.toBe('rainbow');
      regular.push(g.egg.id);
    }
    let fifth;
    update((d) => {
      fifth = grantEggToken(d);
    });
    expect(EGG_UNLOCKS.some((e) => e.id === fifth.egg.id)).toBe(true);
    expect(totalOwnedEggs()).toBe(6); // starter + 5 repeats
    expect(new Set(regular).size).toBeGreaterThan(0);
  });
});

describe('Reactive Furbucks, free food & spend gate (Fix 3)', () => {
  it('has free food items immediately visible at the start of the pantry shelf', () => {
    expect(PANTRY_ITEMS[0].id).toBe('water');
    expect(PANTRY_ITEMS[1].id).toBe('icecubes');
    expect(PANTRY_ITEMS[0].price).toBe(0);
    expect(PANTRY_ITEMS[1].price).toBe(0);
    expect(new Set(PANTRY_ITEMS.map((i) => i.id)).size).toBe(PANTRY_ITEMS.length);
  });

  it('trySpendFurbucks deducts visibly, blocks overspending atomically, and never charges free items', () => {
    update((d) => {
      d.furbucks = 30;
    });
    expect(trySpendFurbucks(0)).toBe(true);
    expect(getState().furbucks).toBe(30);
    expect(trySpendFurbucks(20)).toBe(true);
    expect(getState().furbucks).toBe(10);
    expect(trySpendFurbucks(15)).toBe(false);
    expect(getState().furbucks).toBe(10); // unchanged on failure
    expect(trySpendFurbucks(10)).toBe(true);
    expect(getState().furbucks).toBe(0);
    expect(trySpendFurbucks(1)).toBe(false);
    expect(getState().furbucks).toBe(0);
    addFurbucks(-999);
    expect(getState().furbucks).toBe(0); // clamped, never negative
  });
});

describe('Multi-Furbling storage & arrow carousel (Fix 4)', () => {
  it('hatching multiple Furblings keeps every sibling and auto-selects the newest', () => {
    let a, b, c;
    update((d) => {
      a = addFurbling(d, { eggId: 'triangles', nameId: 1, patternId: 2 });
      b = addFurbling(d, { eggId: 'zigzag', nameId: 2, patternId: 3 });
      c = addFurbling(d, { eggId: 'hearts', nameId: 3, patternId: 4 });
    });
    expect(getState().furblings).toHaveLength(3);
    expect(new Set([a.uid, b.uid, c.uid]).size).toBe(3);
    expect(getActiveFurbling()?.uid).toBe(c.uid);
    expect(getFurblingById(a.uid)?.nameId).toBe(1);
    expect(getPetList().map((p) => p.kind)).toEqual(['furby', 'furbling', 'furbling', 'furbling']);
  });

  it('steps and wraps fluidly between main Furby and all Furblings in both directions', () => {
    let a, b;
    update((d) => {
      a = addFurbling(d, { nameId: 1 });
      b = addFurbling(d, { nameId: 2 });
    });
    setActivePet(null);
    expect(getActivePet().kind).toBe('furby');
    expect(getActivePet().total).toBe(3);

    // Forward: main -> a -> b -> main
    expect(stepActivePet(1).uid).toBe(a.uid);
    expect(stepActivePet(1).uid).toBe(b.uid);
    expect(stepActivePet(1).uid).toBe(null);
    // Backward from main wraps to last Furbling (b)
    const back = nextPetTarget(-1);
    expect(back.uid).toBe(b.uid);
    expect(back.changed).toBe(true);
    expect(nextPetTarget(-1).index).toBe(2);
  });

  it('single-pet state reports changed=false on step so UI never loops endlessly', () => {
    setActivePet(null);
    expect(nextPetTarget(1).changed).toBe(false);
    expect(nextPetTarget(-1).changed).toBe(false);
  });

  it('removing one Furbling keeps siblings and moves selection to a neighbor or main Furby', () => {
    let a, b, c;
    update((d) => {
      a = addFurbling(d, { nameId: 1 });
      b = addFurbling(d, { nameId: 2 });
      c = addFurbling(d, { nameId: 3 });
      d.activeFurblingUid = b.uid;
    });
    update((d) => removeFurbling(d, b.uid));
    expect(getState().furblings.map((f) => f.uid)).toEqual([a.uid, c.uid]);
    expect([a.uid, c.uid]).toContain(getState().activeFurblingUid);

    adjustFurblingNeed('play', 50, a.uid);
    expect(getFurblingById(a.uid).needs.play).toBe(100);
    expect(getFurblingById(c.uid).needs.play).not.toBe(100);

    update((d) => {
      removeFurbling(d, a.uid);
      removeFurbling(d, c.uid);
    });
    expect(getState().furblings).toHaveLength(0);
    expect(getState().activeFurblingUid).toBe(null);
    expect(getActivePet().kind).toBe('furby');
  });
});
