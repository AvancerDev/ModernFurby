import { EGG_UNLOCKS } from '../data/commands.js';

const STORAGE_KEY = 'modernfurby.save.v1';
const MAX_LOG = 80;
const VALID_EGG_IDS = new Set(EGG_UNLOCKS.map((e) => e.id));

export function makeUid(prefix = 'fl') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function defaultState() {
  return {
    version: 2,
    lang: 'it',
    onboarded: false,
    furbucks: 250,
    xp: 0,
    level: 1,
    mode: 'none', // 'none' | 'physical' | 'virtual'
    furby: {
      nameId: 103, // TAY-BOO
      patternId: 3, // Peacock
      personalityId: 3, // RockStar
      named: true,
      needs: { shower: 68, food: 62, toilet: 45, health: 95 },
      sick: false,
      illnessId: null,
      showerPref: { temp: 0.62, pressure: 0.55 },
      lastBoostAt: null,
    },
    // Eggs are single-use: each main-Furby level-up grants ONE egg token.
    // 'discovered' records designs seen (codex); 'inventory' holds usable counts.
    eggs: {
      discovered: ['triangles'],
      inventory: { triangles: 1 },
      grantCount: 1, // starter egg at level 1
      incubating: null, // { eggId, progress, lastTick }
    },
    lastEggGrant: null, // { eggId, isNewDesign, level, reason, at }
    furblings: [], // [{ uid, eggId, nameId, patternId, personalityId, named, needs: {play,spa,juice}, hatchedAt }]
    activeFurblingUid: null, // null => main Furby Boom is on screen
    city: [], // [{ uid, nameId, patternId, personalityId, needs, movedAt }]
    cityGiftTier: 0,
    crystalUnlocked: false,
    settings: {
      profile: 'hacksby',
      volume: 0.85,
      micThreshold: 0.025,
      keepAlive: true,
      sfx: true,
      // 'auto' => upside-down 180deg on phones/tablets only; 'on' | 'off' => manual override
      upsideDown: 'auto',
    },
    connection: {
      micState: 'stopped', // 'stopped' | 'starting' | 'listening' | 'error'
      micError: '',
      txActive: false,
      lastTx: null,
      lastRx: null,
      scanState: 'idle', // 'idle' | 'requesting' | 'listening' | 'found' | 'timeout'
    },
    log: [],
  };
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function deepMerge(base, saved) {
  if (!saved || typeof saved !== 'object') return structuredClone(base);
  if (Array.isArray(base)) return Array.isArray(saved) ? [...saved] : structuredClone(base);
  // Preserve dynamic keys present only in the save (e.g. eggs.inventory per-egg counts)
  // while still filling in any newly introduced defaults from `base`.
  const out = { ...base };
  for (const key of Object.keys(saved)) {
    if (UNSAFE_KEYS.has(key)) continue;
    const b = base[key];
    const s = saved[key];
    if (b && typeof b === 'object' && !Array.isArray(b) && s && typeof s === 'object' && !Array.isArray(s)) {
      out[key] = deepMerge(b, s);
    } else {
      out[key] = s;
    }
  }
  return out;
}

function normalizeFurbling(raw, usedUids) {
  if (!raw || typeof raw !== 'object') return null;
  let uid = typeof raw.uid === 'string' && raw.uid ? raw.uid : makeUid();
  while (usedUids.has(uid)) uid = makeUid();
  usedUids.add(uid);
  return {
    uid,
    eggId: VALID_EGG_IDS.has(raw.eggId) ? raw.eggId : null,
    nameId: Number.isInteger(raw.nameId) ? raw.nameId : 103,
    patternId: Number.isInteger(raw.patternId) ? Math.max(1, Math.min(24, raw.patternId)) : 1,
    personalityId: Number.isInteger(raw.personalityId) ? raw.personalityId : 3,
    named: raw.named !== false,
    needs: {
      play: clampStat(raw.needs?.play ?? 65),
      spa: clampStat(raw.needs?.spa ?? 60),
      juice: clampStat(raw.needs?.juice ?? 65),
    },
    hatchedAt: Number(raw.hatchedAt) || Date.now(),
  };
}

/**
 * Migrates v1 saves (single `furbling` slot + infinitely reusable `eggs.unlocked`
 * list) to v2 (multiple `furblings[]` + single-use egg `inventory`).
 * Exported for unit testing.
 */
export function migrateState(parsed) {
  const base = defaultState();
  if (!parsed || typeof parsed !== 'object') return base;
  const merged = deepMerge(base, parsed);

  // --- Furblings: v1 single object -> v2 list ---
  const usedUids = new Set();
  const list = [];
  if (Array.isArray(parsed.furblings)) {
    for (const raw of parsed.furblings) {
      const f = normalizeFurbling(raw, usedUids);
      if (f) list.push(f);
    }
  }
  if (parsed.furbling && typeof parsed.furbling === 'object') {
    const f = normalizeFurbling({ named: true, ...parsed.furbling }, usedUids);
    if (f && !list.some((x) => x.uid === f.uid)) list.push(f);
    merged.activeFurblingUid = f ? f.uid : null;
  }
  merged.furblings = list;
  delete merged.furbling;
  if (!list.some((f) => f.uid === merged.activeFurblingUid)) {
    merged.activeFurblingUid = null;
  }
  merged.city = (Array.isArray(merged.city) ? merged.city : []).filter(Boolean).map((r) => ({
    ...r,
    uid: typeof r.uid === 'string' && r.uid ? r.uid : makeUid('ct'),
  }));

  // --- Eggs: v1 permanent `unlocked[]` -> v2 `discovered[]` + single-use `inventory{}` ---
  const oldUnlocked = Array.isArray(parsed.eggs?.unlocked) ? parsed.eggs.unlocked.filter((id) => VALID_EGG_IDS.has(id)) : null;
  const discovered = new Set(
    (Array.isArray(merged.eggs.discovered) ? merged.eggs.discovered : []).filter((id) => VALID_EGG_IDS.has(id)),
  );
  if (oldUnlocked) for (const id of oldUnlocked) discovered.add(id);
  if (merged.eggs.incubating?.eggId && VALID_EGG_IDS.has(merged.eggs.incubating.eggId)) {
    discovered.add(merged.eggs.incubating.eggId);
  }

  const inventory = {};
  if (parsed.version >= 2 && merged.eggs.inventory && typeof merged.eggs.inventory === 'object') {
    for (const [id, count] of Object.entries(merged.eggs.inventory)) {
      const n = Math.floor(Number(count));
      if (VALID_EGG_IDS.has(id) && n > 0) {
        inventory[id] = Math.min(99, n);
        discovered.add(id);
      }
    }
  } else if (oldUnlocked || parsed.version < 2) {
    // Existing v1 players already reached `level`: grant one single-use token per
    // level earned (starter at LV1 + 1 per level-up), cycling discovered designs first.
    const tokens = Math.max(1, Math.min(54, Math.floor(Number(merged.level) || 1)));
    const ordered = [
      ...EGG_UNLOCKS.filter((e) => discovered.has(e.id)).map((e) => e.id),
      ...EGG_UNLOCKS.filter((e) => !discovered.has(e.id)).map((e) => e.id),
    ];
    for (let i = 0; i < tokens; i++) {
      const id = ordered[i % ordered.length];
      inventory[id] = (inventory[id] || 0) + 1;
      discovered.add(id);
    }
    merged.eggs.grantCount = tokens;
  }
  if (discovered.size === 0) discovered.add('triangles');
  merged.eggs.discovered = EGG_UNLOCKS.map((e) => e.id).filter((id) => discovered.has(id));
  merged.eggs.inventory = inventory;
  delete merged.eggs.unlocked;
  merged.version = 2;

  if (!['auto', 'on', 'off'].includes(merged.settings?.upsideDown)) {
    merged.settings.upsideDown = 'auto';
  }

  // Transient connection flags always reset on reload.
  merged.connection = base.connection;
  return merged;
}

function loadState() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const migrated = migrateState(parsed);
    // Persist legacy upgrades immediately so closing the tab before any action
    // never re-runs migration or loses the converted inventory.
    if (parsed?.version !== 2 || 'furbling' in (parsed || {}) || (parsed?.eggs && 'unlocked' in parsed.eggs)) {
      const { connection, ...persistable } = migrated;
      void connection;
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(persistable));
    }
    return migrated;
  } catch {
    return defaultState();
  }
}

let state = loadState();
const listeners = new Set();
let saveTimer = null;

function persist() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const { connection, ...persistable } = state;
      void connection;
      globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(persistable));
    } catch {
      // Storage full / private mode: keep running in memory.
    }
  }, 120);
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Mutate a draft copy; notifies subscribers and schedules persistence. */
export function update(mutator, { transient = false } = {}) {
  const draft = structuredClone(state);
  const result = mutator(draft);
  // Only accept an explicit full-state replacement (e.g. resetSave); helper return
  // values from concise arrow mutators must never clobber the whole state.
  const isFullState =
    result && typeof result === 'object' && result.furby && result.eggs && Array.isArray(result.furblings);
  state = isFullState ? result : draft;
  if (!transient) persist();
  for (const fn of listeners) {
    try {
      fn(state);
    } catch (err) {
      console.error('[store listener]', err);
    }
  }
  return state;
}

export function resetSave() {
  try {
    globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {}
  update(() => defaultState());
}

/** Translate a { it, en } object or pick from a dictionary. */
export function tr(objOrIt, en) {
  const lang = state.lang;
  if (objOrIt && typeof objOrIt === 'object') {
    return (lang === 'it' ? objOrIt.it : objOrIt.en) ?? objOrIt.en ?? objOrIt.it ?? '';
  }
  return lang === 'it' ? objOrIt : en ?? objOrIt;
}

export function setLang(lang) {
  update((s) => {
    s.lang = lang === 'en' ? 'en' : 'it';
  });
}

export function clampStat(v) {
  return Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
}

export function addFurbucks(amount) {
  update((s) => {
    s.furbucks = Math.max(0, s.furbucks + Math.round(amount));
  });
}

/** Atomically spends Furbucks if affordable. Free (<= 0) always succeeds. */
export function trySpendFurbucks(cost) {
  const price = Math.max(0, Math.round(Number(cost) || 0));
  if (price === 0) return true;
  let ok = false;
  update((s) => {
    if (s.furbucks < price) return;
    s.furbucks -= price;
    ok = true;
  });
  return ok;
}

/**
 * Grants ONE single-use egg token to a draft state.
 * Prefers undiscovered designs in EGG_UNLOCKS order; once all 20 are discovered,
 * cycles through regular eggs (crystal/golden every 5th repeat) so players can
 * still populate all 54 Furby City windows by levelling up.
 */
export function grantEggToken(draft, { eggId = null, reason = 'level', preferMotif = null } = {}) {
  const eggs = draft.eggs;
  if (!eggs.discovered) eggs.discovered = [];
  if (!eggs.inventory) eggs.inventory = {};
  const known = new Set(eggs.discovered);
  let egg = eggId ? EGG_UNLOCKS.find((e) => e.id === eggId) : null;
  if (!egg && preferMotif) {
    egg = EGG_UNLOCKS.find((e) => e.motif === preferMotif && !known.has(e.id)) || null;
  }
  if (!egg) egg = EGG_UNLOCKS.find((e) => !known.has(e.id)) || null;
  if (!egg) {
    const repeats = Math.max(0, (eggs.grantCount || 1) - EGG_UNLOCKS.length);
    const pool = repeats % 5 === 4 ? EGG_UNLOCKS : EGG_UNLOCKS.filter((e) => !e.golden && e.motif !== 'crystal' && e.motif !== 'rainbow');
    egg = pool[repeats % pool.length] || EGG_UNLOCKS[0];
  }
  const isNewDesign = !known.has(egg.id);
  if (isNewDesign) eggs.discovered.push(egg.id);
  eggs.inventory[egg.id] = (eggs.inventory[egg.id] || 0) + 1;
  eggs.grantCount = (eggs.grantCount || 1) + 1;
  draft.lastEggGrant = { eggId: egg.id, isNewDesign, level: draft.level, reason, at: Date.now() };
  return { egg, isNewDesign };
}

/** Consumes one single-use egg token from a draft state. Returns true on success. */
export function consumeEggToken(draft, eggId) {
  const inv = draft.eggs?.inventory;
  if (!inv || !(inv[eggId] > 0)) return false;
  inv[eggId] -= 1;
  if (inv[eggId] <= 0) delete inv[eggId];
  return true;
}

export function getEggCount(eggId, s = state) {
  return Math.max(0, s.eggs?.inventory?.[eggId] || 0);
}

export function totalOwnedEggs(s = state) {
  return Object.values(s.eggs?.inventory || {}).reduce((sum, n) => sum + (n > 0 ? n : 0), 0);
}

export function addXp(amount) {
  update((s) => {
    s.xp += Math.max(0, Math.round(amount));
    while (s.xp >= 100) {
      s.xp -= 100;
      s.level += 1;
      s.furbucks += 50;
      grantEggToken(s, { reason: 'level' });
    }
  });
}

export function adjustNeed(need, delta) {
  update((s) => {
    if (s.furby.needs[need] !== undefined) {
      s.furby.needs[need] = clampStat(s.furby.needs[need] + delta);
    }
    if (need === 'food') s.furby.needs.health = clampStat(s.furby.needs.health + delta * 0.15);
  });
}

/* ===== Multi-pet helpers (main Furby + any number of hatched Furblings) ===== */

export function getActiveFurbling(s = state) {
  if (!s.activeFurblingUid) return null;
  return s.furblings.find((f) => f.uid === s.activeFurblingUid) || null;
}

export function getFurblingById(uid, s = state) {
  if (!uid) return null;
  return s.furblings.find((f) => f.uid === uid) || null;
}

/** Ordered carousel: [main Furby, ...furblings]. */
export function getPetList(s = state) {
  return [
    { kind: 'furby', uid: null, pet: s.furby },
    ...s.furblings.map((f) => ({ kind: 'furbling', uid: f.uid, pet: f })),
  ];
}

export function getActivePet(s = state) {
  const list = getPetList(s);
  const idx = s.activeFurblingUid ? list.findIndex((entry) => entry.uid === s.activeFurblingUid) : 0;
  const index = idx >= 0 ? idx : 0;
  return { ...list[index], index, total: list.length };
}

/** Pure: computes the next carousel target without mutating state. */
export function nextPetTarget(dir, s = state) {
  const list = getPetList(s);
  if (list.length <= 1) return { ...list[0], index: 0, total: 1, changed: false };
  const active = getActivePet(s);
  const step = dir < 0 ? -1 : 1;
  const index = (active.index + step + list.length) % list.length;
  return { ...list[index], index, total: list.length, changed: true };
}

export function setActivePet(uid) {
  update((s) => {
    s.activeFurblingUid = uid && s.furblings.some((f) => f.uid === uid) ? uid : null;
  });
}

export function stepActivePet(dir) {
  const target = nextPetTarget(dir);
  if (target.changed) setActivePet(target.uid);
  return target;
}

/** Appends a new Furbling to a draft state (never overwrites siblings) and selects it. */
export function addFurbling(draft, data = {}) {
  const used = new Set(draft.furblings.map((f) => f.uid));
  const furbling = normalizeFurbling({ ...data, named: data.named ?? false }, used);
  draft.furblings.push(furbling);
  draft.activeFurblingUid = furbling.uid;
  return furbling;
}

/** Removes one Furbling by uid from a draft state, keeping all siblings intact. */
export function removeFurbling(draft, uid) {
  const idx = draft.furblings.findIndex((f) => f.uid === uid);
  if (idx < 0) return false;
  draft.furblings.splice(idx, 1);
  if (draft.activeFurblingUid === uid) {
    draft.activeFurblingUid = draft.furblings[Math.min(idx, draft.furblings.length - 1)]?.uid ?? null;
  }
  return true;
}

export function adjustFurblingNeed(need, delta, uid = state.activeFurblingUid) {
  if (!uid) return;
  update((s) => {
    const f = s.furblings.find((entry) => entry.uid === uid);
    if (f && f.needs[need] !== undefined) f.needs[need] = clampStat(f.needs[need] + delta);
  });
}

export function appendLog(entry) {
  update(
    (s) => {
      s.log.unshift({ at: Date.now(), ...entry });
      if (s.log.length > MAX_LOG) s.log.length = MAX_LOG;
    },
    { transient: true },
  );
}

export function clearLog() {
  update((s) => {
    s.log = [];
  });
}
