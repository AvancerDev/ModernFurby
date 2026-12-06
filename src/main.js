import './styles/base.css';
import './styles/components.css';
import './styles/screens.css';

import { getState, subscribe, update, resetSave as storeResetSave, tr, clampStat } from './state/store.js';
import { session, onSessionEvent } from './comair/session.js';
import { PROFILES, BOOST_CHANNELS } from './comair/constants.js';
import { el, svgEl, showModal, showToast, closeModal, playSfx } from './ui/dom.js';
import { logoSvg, eggSvg } from './ui/art.js';
import { EGG_UNLOCKS } from './data/commands.js';
import { initOrientation, applyOrientation } from './ui/orientation.js';

import { renderSplash, renderScan, renderNaming } from './ui/screens/splash-naming.js';
import { renderHome, renderShower, renderPantry, renderSickbay, renderPoop } from './ui/screens/home-care.js';
import { renderEggs, renderIncubator, renderNursery, renderJuice, renderSpa } from './ui/screens/furbling.js';
import { renderGames, renderHideSeek, renderFurball, renderSingalong, renderCity } from './ui/screens/games-city.js';
import { renderTranslator, renderLab, renderLogList } from './ui/screens/comair-screens.js';

const ROUTES = {
  splash: renderSplash,
  scan: renderScan,
  naming: renderNaming,
  home: renderHome,
  shower: renderShower,
  pantry: renderPantry,
  sickbay: renderSickbay,
  poop: renderPoop,
  eggs: renderEggs,
  incubator: renderIncubator,
  nursery: renderNursery,
  juice: renderJuice,
  spa: renderSpa,
  games: renderGames,
  hideseek: renderHideSeek,
  furball: renderFurball,
  singalong: renderSingalong,
  city: renderCity,
  translator: renderTranslator,
  lab: renderLab,
};

const screenRoot = document.getElementById('screen-root');
const sidePanel = document.getElementById('comair-side-panel');

let stack = [];
let cleanupFns = [];
let currentLang = getState().lang;
let lastSeenEggGrantAt = getState().lastEggGrant?.at || 0;

function runCleanup() {
  for (const fn of cleanupFns) {
    try {
      fn();
    } catch (err) {
      console.error('[screen cleanup]', err);
    }
  }
  cleanupFns = [];
}

function addCleanup(fn) {
  if (typeof fn === 'function') cleanupFns.push(fn);
}

function mount(route, params = {}, { keepModal = false } = {}) {
  runCleanup();
  if (!keepModal) closeModal();
  const renderer = ROUTES[route] || renderSplash;
  const ctx = {
    root: screenRoot,
    params,
    navigate,
    back,
    addCleanup,
    resetSave: handleResetSave,
  };
  try {
    renderer(ctx);
  } catch (err) {
    console.error(`[render ${route}]`, err);
    showToast(`Errore schermata ${route}: ${err.message}`, 'error', 4000);
  }
  document.title = `Furby BOOM! · ${route === 'splash' ? 'ModernFurby ComAir' : route.toUpperCase()}`;
  try {
    history.replaceState(null, '', route === 'splash' ? `${location.pathname}${location.search}` : `#${route}`);
  } catch {}
}

function navigate(route, params = {}) {
  if (!ROUTES[route]) route = 'splash';
  const top = stack[stack.length - 1];
  const sameScreen = top && top.route === route && !['hideseek', 'furball', 'singalong', 'city', 'eggs'].includes(route);
  const chainingPetSwitch = Boolean(params?.petSwitch) && top && (top.petSwitch || top.route === route);
  if (sameScreen || chainingPetSwitch) {
    // Replace params instead of growing history for every carousel step.
    stack[stack.length - 1] = { route, params, petSwitch: Boolean(params?.petSwitch || top?.petSwitch) };
  } else {
    stack.push({ route, params, petSwitch: Boolean(params?.petSwitch) });
  }
  if (stack.length > 40) stack.shift();
  mount(route, params);
}

function back() {
  if (stack.length > 1) {
    stack.pop();
    const prev = stack[stack.length - 1];
    mount(prev.route, prev.params);
  } else {
    const fallback = getState().onboarded ? 'home' : 'splash';
    stack = [{ route: fallback, params: {} }];
    mount(fallback);
  }
}

function handleResetSave() {
  session.stopMic();
  session.disconnect();
  storeResetSave();
  stack = [{ route: 'splash', params: {} }];
  mount('splash');
  showToast(tr('Salvataggio azzerato.', 'Save data reset.'), 'info');
}

/* ===== Global session events ===== */
onSessionEvent('toast', ({ message, kind }) => showToast(message, kind || 'info'));
onSessionEvent('scan-timeout', () => {
  // Screens render their own detailed message; global toast stays short.
  showToast(tr('Nessuna risposta Boost dal Furby.', 'No Boost reply from Furby.'), 'error', 2600);
});

// Re-render current screen when language switches (keeps any open modal intact).
subscribe((s) => {
  if (s.lang !== currentLang) {
    currentLang = s.lang;
    const top = stack[stack.length - 1] || { route: 'splash', params: {} };
    mount(top.route, top.params, { keepModal: true });
  }
  paintSideStatus(s);
  applyOrientation({ animate: true });
  const grant = s.lastEggGrant;
  if (grant && grant.at > lastSeenEggGrantAt) {
    lastSeenEggGrantAt = grant.at;
    if (s.onboarded) announceEggGrant(s, grant);
  }
});

function announceEggGrant(s, grant) {
  const egg = EGG_UNLOCKS.find((e) => e.id === grant.eggId) || EGG_UNLOCKS[0];
  const top = stack[stack.length - 1];
  const busyRoute = ['splash', 'scan', 'naming', 'incubator'].includes(top?.route);
  const modalOpen = Boolean(document.getElementById('modal-root')?.children.length);
  const msg =
    grant.reason === 'level'
      ? tr(`LIVELLO ${s.level}! Hai sbloccato un uovo: ${egg.it}`, `LEVEL ${s.level}! You unlocked an egg: ${egg.en}`)
      : tr(`Nuovo uovo ottenuto: ${egg.it}!`, `New egg earned: ${egg.en}!`);
  playSfx('hatch');
  if (grant.reason !== 'level' || busyRoute || modalOpen) {
    showToast(msg, 'furbucks', 3800);
    return;
  }
  const modal = showModal(
    el(
      'div',
      { style: { textAlign: 'center' } },
      el('h2', { text: tr(`LIVELLO ${s.level}!`, `LEVEL ${s.level}!`) }),
      el('div', { style: { display: 'flex', justifyContent: 'center', margin: '4px 0' }, html: eggSvg({ colors: egg.colors, motif: egg.motif, size: 110, golden: Boolean(egg.golden) }) }),
      el('p', { style: { margin: '4px 0' } },
        el('strong', { style: { color: 'var(--yellow)', fontSize: '18px' }, text: tr(egg) })),
      el('p', { style: { fontSize: '13px' }, text: tr('+50 Furbucks e 1 uovo monouso pronto per l’incubatrice!', '+50 Furbucks and 1 single-use egg ready for the incubator!') }),
      el(
        'div',
        { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '8px' } },
        el('button', {
          class: 'btn-chunky tone-pink small',
          text: tr('VAI ALLE UOVA', 'GO TO EGGS'),
          onClick: () => {
            modal.close();
            navigate('eggs');
          },
        }),
        el('button', { class: 'btn-chunky tone-dark small', text: tr('PIÙ TARDI', 'LATER'), onClick: () => modal.close() }),
      ),
    ),
  );
}

// Unlock Web Audio on the very first user gesture (required by iOS / Chrome).
const unlockOnce = () => {
  session.unlock();
  window.removeEventListener('pointerdown', unlockOnce, true);
  window.removeEventListener('keydown', unlockOnce, true);
};
window.addEventListener('pointerdown', unlockOnce, true);
window.addEventListener('keydown', unlockOnce, true);

// Escape closes a modal or navigates back.
window.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot && modalRoot.children.length > 0) closeModal();
  else back();
});

// Browser back button / hash navigation support.
window.addEventListener('hashchange', () => {
  const route = location.hash.replace(/^#/, '');
  const top = stack[stack.length - 1];
  if (route && ROUTES[route] && (!top || top.route !== route)) navigate(route);
});

// Gentle needs decay while playing (kept slow so exploring rooms is relaxing).
let tickCount = 0;
setInterval(() => {
  const top = stack[stack.length - 1];
  if (!top || top.route === 'splash' || !getState().onboarded) return;
  if (document.getElementById('modal-root')?.children.length) return;
  tickCount++;
  update((s) => {
    if (tickCount % 2 === 0) s.furby.needs.food = clampStat(s.furby.needs.food - 1);
    s.furby.needs.toilet = clampStat(s.furby.needs.toilet - 1);
    if (tickCount % 3 === 0) s.furby.needs.shower = clampStat(s.furby.needs.shower - 1);
    if (s.furby.needs.food < 15 && tickCount % 2 === 0) {
      s.furby.needs.health = clampStat(s.furby.needs.health - 2);
    }
    for (const f of s.furblings) {
      const isActive = f.uid === s.activeFurblingUid;
      if ((isActive && tickCount % 3 === 0) || (!isActive && tickCount % 6 === 0)) {
        f.needs.play = clampStat(f.needs.play - 1);
        f.needs.spa = clampStat(f.needs.spa - 1);
        f.needs.juice = clampStat(f.needs.juice - 1);
      }
    }
  });
}, 45_000);

/* =====================================================================
 * DESKTOP COMAIR MONITOR SIDE PANEL (>= 1080px)
 * ===================================================================== */
const TONE_LABELS = ['0', '1', '2', '3', 'X'];
const stdBars = [];
const b1Bars = [];
const b2Bars = [];
let sideStatusPill = null;
let sideLastTx = null;
let sideLastRx = null;
let sideLogSlot = null;
let lastRenderedLogLen = -1;
let lastRenderedLogAt = 0;

function makeMeterGrid(freqs, targetArr) {
  return el(
    'div',
    { class: 'tone-meter-grid' },
    freqs.map((freq, i) => {
      const fill = el('i');
      targetArr.push(fill);
      return el(
        'div',
        { class: 'tone-meter' },
        el('div', { class: 'tone-meter-bar' }, fill),
        el('small', { text: TONE_LABELS[i] }),
        el('em', { text: `${(freq / 1000).toFixed(1)}k` }),
      );
    }),
  );
}

function buildSidePanel() {
  if (!sidePanel) return;
  sideStatusPill = el('span', { class: 'status-pill', text: 'IDLE' });
  sideLastTx = el('div', { style: { fontSize: '11px', color: '#cbd5e1', wordBreak: 'break-word' }, text: '—' });
  sideLastRx = el('div', { style: { fontSize: '11px', color: '#cbd5e1', wordBreak: 'break-word' }, text: '—' });
  sideLogSlot = el('div', {});

  sidePanel.replaceChildren(
    el(
      'div',
      { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' } },
      el('div', { style: { width: '150px', flexShrink: 0 }, html: logoSvg(150) }),
      el(
        'div',
        { style: { textAlign: 'right' } },
        el('div', { style: { fontFamily: 'var(--font-display)', fontSize: '24px', color: 'var(--cyan-bright)', lineHeight: 1 }, text: 'COMAIR MONITOR' }),
        el('div', { style: { marginTop: '4px' } }, sideStatusPill),
      ),
    ),
    el(
      'div',
      { class: 'panel-box' },
      el('h3', { text: 'STRUTTURA PACCHETTO' }),
      el('div', { style: { fontFamily: 'ui-monospace, monospace', fontSize: '11px', lineHeight: 1.5, color: '#e2e8f0' },
        text: '[ 3 | g0 g1 g2 | c0..c3 | 1032 ]' }),
      el('div', { style: { fontSize: '10.5px', color: '#94a3b8', lineHeight: 1.4, marginTop: '4px' },
        text: 'CMD 10 bit = 2 pacchetti da 6 bit · 50 Hz MFSK · tono sync X a 17,5 kHz · Boost RX su doppia portante 17 kHz + 18 kHz (Δf 100 Hz, 36 bit).' }),
    ),
    el(
      'div',
      { class: 'panel-box' },
      el('h3', { text: 'GOERTZEL · STD 17.5 kHz' }),
      makeMeterGrid(PROFILES.hacksby.frequencies, stdBars),
      el('h3', { style: { marginTop: '10px' }, text: 'BOOST CH1 · 17 kHz' }),
      makeMeterGrid(BOOST_CHANNELS.ch1.frequencies, b1Bars),
      el('h3', { style: { marginTop: '10px' }, text: 'BOOST CH2 · 18 kHz' }),
      makeMeterGrid(BOOST_CHANNELS.ch2.frequencies, b2Bars),
    ),
    el(
      'div',
      { class: 'panel-box' },
      el('h3', { text: 'ULTIMO TX ▶' }),
      sideLastTx,
      el('h3', { style: { marginTop: '8px' }, text: 'ULTIMO RX ◀' }),
      sideLastRx,
    ),
    el(
      'div',
      { class: 'panel-box' },
      el('h3', { text: 'REGISTRO PACCHETTI' }),
      sideLogSlot,
    ),
    el(
      'div',
      { style: { fontSize: '10px', color: '#94a3b8', lineHeight: 1.45 } },
      el('div', { text: 'ModernFurby · GPLv3 · Ricostruzione non ufficiale.' }),
      el('div', { text: 'Protocollo studiato da: iafan/Hacksby (MIT), bbbenji/furbys_playroom (MIT), BlueSyncLine/furbycomm & furbycmd2.' }),
      el('button', {
        class: 'btn-chunky tone-dark small',
        style: { marginTop: '8px', fontSize: '16px', width: '100%' },
        text: 'APRI COMAIR LAB →',
        onClick: () => navigate('lab'),
      }),
    ),
  );
  paintSideStatus(getState());
}

function paintSideStatus(s) {
  if (!sideStatusPill) return;
  const tx = s.connection.txActive;
  const mic = s.connection.micState;
  sideStatusPill.className = `status-pill ${tx ? 'tx' : mic === 'listening' ? 'on' : mic === 'error' ? 'err' : ''}`;
  sideStatusPill.textContent = tx ? 'TX IN CORSO' : mic === 'listening' ? 'RX ASCOLTO' : mic === 'error' ? 'MIC ERRORE' : 'PRONTO';
  sideLastTx.textContent = s.connection.lastTx ? `#${s.connection.lastTx.command} · ${s.connection.lastTx.label}` : '—';
  sideLastRx.textContent = s.connection.lastRx
    ? `#${s.connection.lastRx.command} · ${s.connection.lastRx.furbish || s.connection.lastRx.label}`
    : '—';

  const lastEntry = s.log[s.log.length - 1];
  const lastAt = lastEntry?.at || 0;
  if (s.log.length !== lastRenderedLogLen || lastAt !== lastRenderedLogAt) {
    lastRenderedLogLen = s.log.length;
    lastRenderedLogAt = lastAt;
    sideLogSlot.replaceChildren(renderLogList(s.log, { max: 12 }));
  }
}

let meterRaf = null;
let pendingMeters = null;
onSessionEvent('meter', ({ meters }) => {
  if (!meters || meters.length < 15) return;
  pendingMeters = meters;
  if (meterRaf) return;
  meterRaf = requestAnimationFrame(() => {
    meterRaf = null;
    if (!pendingMeters) return;
    for (let i = 0; i < 15; i++) {
      const mag = Math.max(0, pendingMeters[i] || 0);
      const pct = Math.min(100, Math.sqrt(mag) * 108);
      const bar = i < 5 ? stdBars[i] : i < 10 ? b1Bars[i - 5] : b2Bars[i - 10];
      if (bar) bar.style.height = `${pct.toFixed(1)}%`;
    }
    pendingMeters = null;
  });
});

/* ===== Boot ===== */
buildSidePanel();
const initialHash = location.hash.replace(/^#/, '');
const initialRoute = ROUTES[initialHash] ? initialHash : 'splash';
stack = [{ route: initialRoute, params: {} }];
initOrientation();
mount(initialRoute);
