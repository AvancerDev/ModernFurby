const STORAGE_KEY = 'modernfurby.save.v1';
const MAX_LOG = 80;

function defaultState() {
  return {
    version: 1,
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
    eggs: {
      unlocked: ['triangles', 'zigzag', 'pink-stripes'],
      incubating: null, // { eggId, progress, lastTick }
    },
    furbling: null, // { nameId, patternId, personalityId, needs: { play, spa, juice }, hatchedAt }
    city: [], // [{ nameId, patternId, personalityId, movedAt }]
    cityGiftTier: 0,
    crystalUnlocked: false,
    settings: {
      profile: 'hacksby',
      volume: 0.85,
      micThreshold: 0.025,
      keepAlive: true,
      sfx: true,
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

function deepMerge(base, saved) {
  if (!saved || typeof saved !== 'object') return structuredClone(base);
  const out = Array.isArray(base) ? [...saved] : { ...base };
  for (const key of Object.keys(base)) {
    if (!(key in saved)) continue;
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

function loadState() {
  const base = defaultState();
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw);
    const merged = deepMerge(base, parsed);
    // Transient connection flags always reset on reload.
    merged.connection = base.connection;
    return merged;
  } catch {
    return base;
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
  state = result && typeof result === 'object' ? result : draft;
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
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function addFurbucks(amount) {
  update((s) => {
    s.furbucks = Math.max(0, s.furbucks + Math.round(amount));
  });
}

export function addXp(amount) {
  update((s) => {
    s.xp += Math.max(0, Math.round(amount));
    while (s.xp >= 100) {
      s.xp -= 100;
      s.level += 1;
      s.furbucks += 50;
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
