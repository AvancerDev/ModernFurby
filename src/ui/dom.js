import {
  getState,
  update,
  subscribe,
  tr,
  setLang,
  trySpendFurbucks,
  getActiveFurbling,
  getFurblingById,
  getActivePet,
  stepActivePet,
} from '../state/store.js';
import { onSessionEvent } from '../comair/session.js';
import { iconSvg, furbySvg } from './art.js';
import { itemArtSvg } from './item-art.js';
import { getNameById } from '../data/boom-data.js';
import { gestureSign, isUpsideDown, isTouchDevice, toggleUpsideDown, onOrientationChange } from './orientation.js';

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'style' && typeof value === 'object') Object.assign(node.style, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (key === 'dataset' && typeof value === 'object') {
      Object.assign(node.dataset, value);
    } else {
      node.setAttribute(key, value === true ? '' : String(value));
    }
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function svgEl(html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html.trim();
  return tpl.content.firstElementChild;
}

/** setTimeout bound to a screen's lifecycle: cancelled automatically on unmount. */
export function screenTimeout(addCleanup, fn, ms) {
  const id = setTimeout(fn, ms);
  if (typeof addCleanup === 'function') addCleanup(() => clearTimeout(id));
  return id;
}

/* ===== Procedural UI sound effects (no external audio files needed) ===== */
let sfxCtx = null;
function getSfxCtx() {
  if (!sfxCtx) {
    const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Ctor) return null;
    sfxCtx = new Ctor();
  }
  if (sfxCtx.state === 'suspended') sfxCtx.resume().catch(() => {});
  return sfxCtx;
}

function toneBurst(ctx, freqStart, freqEnd, duration, type = 'sine', volume = 0.12, delay = 0) {
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t0 + duration);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.02);
}

function noiseBurst(ctx, duration, filterStart, filterEnd, volume = 0.12) {
  const len = Math.round(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterStart, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, filterEnd), ctx.currentTime + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playSfx(kind = 'tap') {
  if (!getState().settings.sfx) return;
  const ctx = getSfxCtx();
  if (!ctx) return;
  switch (kind) {
    case 'pop':
      toneBurst(ctx, 380, 1400, 0.08, 'triangle', 0.16);
      break;
    case 'success':
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => toneBurst(ctx, f, f, 0.16, 'triangle', 0.12, i * 0.08));
      break;
    case 'error':
      toneBurst(ctx, 240, 130, 0.25, 'sawtooth', 0.06);
      break;
    case 'chomp':
      noiseBurst(ctx, 0.12, 1800, 300, 0.18);
      setTimeout(() => sfxCtx && noiseBurst(sfxCtx, 0.12, 1500, 250, 0.16), 160);
      break;
    case 'flush':
      noiseBurst(ctx, 1.3, 3200, 180, 0.16);
      break;
    case 'blend': {
      for (let i = 0; i < 10; i++) toneBurst(ctx, 95 + (i % 2) * 25, 80, 0.12, 'sawtooth', 0.05, i * 0.11);
      noiseBurst(ctx, 1.1, 900, 500, 0.05);
      break;
    }
    case 'coin':
      toneBurst(ctx, 987.77, 987.77, 0.08, 'square', 0.05);
      toneBurst(ctx, 1318.5, 1318.5, 0.22, 'square', 0.05, 0.08);
      break;
    case 'hatch':
      [659, 784, 988, 1319, 1568].forEach((f, i) => toneBurst(ctx, f, f * 1.02, 0.2, 'sine', 0.12, i * 0.07));
      break;
    case 'water':
      noiseBurst(ctx, 0.25, 2400, 1200, 0.05);
      break;
    default:
      toneBurst(ctx, 620, 920, 0.05, 'sine', 0.08);
  }
}

export function playTone(freq, durationSec = 0.14, type = 'triangle', volume = 0.12) {
  if (!getState().settings.sfx) return;
  const ctx = getSfxCtx();
  if (!ctx) return;
  toneBurst(ctx, freq, freq, durationSec, type, volume);
}

/* ===== Shared HUD components (live-reactive Furbucks & dock badges) ===== */
const liveBills = new Set();
const liveDocks = new Set();
let hudSubscribed = false;

function paintBill(node, amount, animate) {
  const prev = node._billAmount;
  const val = node.querySelector('.bill-val');
  if (val) val.textContent = String(amount);
  node.setAttribute('aria-label', `Furbucks: ${amount}`);
  node._billAmount = amount;
  if (animate && prev !== undefined && prev !== amount) {
    node.classList.remove('bill-gain', 'bill-spend');
    void node.offsetWidth;
    node.classList.add(amount > prev ? 'bill-gain' : 'bill-spend');
  }
}

function paintDock(nav, s) {
  const nurseryBadge = nav.querySelector('[data-dock-badge="nursery"]');
  if (nurseryBadge) nurseryBadge.textContent = String(s.furblings.length);
  const cityBadge = nav.querySelector('[data-dock-badge="city"]');
  if (cityBadge) cityBadge.textContent = String(s.city.length);
  const eggsBtn = nav.querySelector('[data-dock-id="eggs"]');
  if (eggsBtn) eggsBtn.classList.toggle('active-dot', Boolean(s.eggs.incubating));
}

function ensureHudSubscription() {
  if (hudSubscribed) return;
  hudSubscribed = true;
  subscribe((s) => {
    for (const node of liveBills) {
      if (!node.isConnected) liveBills.delete(node);
      else paintBill(node, s.furbucks, true);
    }
    for (const nav of liveDocks) {
      if (!nav.isConnected) liveDocks.delete(nav);
      else paintDock(nav, s);
    }
  });
}

export function furbucksBill() {
  ensureHudSubscription();
  const amount = getState().furbucks;
  const node = el(
    'div',
    { class: 'furbucks-bill', role: 'status', 'aria-label': `Furbucks: ${amount}` },
    el('span', { class: 'bill-f', text: 'F' }),
    el('span', { class: 'bill-val', text: String(amount) }),
  );
  node._billAmount = amount;
  liveBills.add(node);
  return node;
}

/** Explicit IT / EN selector: highlighted button = ACTIVE language. */
export function langSwitcher({ onChange = null, compact = false } = {}) {
  const current = getState().lang;
  const btn = (code, label) =>
    el('button', {
      class: `lang-seg-btn ${current === code ? 'is-active' : ''}`,
      type: 'button',
      'aria-pressed': String(current === code),
      'aria-label': code === 'it' ? 'Italiano' : 'English',
      text: label,
      onClick: () => {
        if (getState().lang === code) return;
        playSfx('tap');
        setLang(code);
        onChange?.(code);
      },
    });
  return el(
    'div',
    { class: `lang-segmented ${compact ? 'compact' : ''}`, role: 'group', 'aria-label': 'Language / Lingua' },
    btn('it', 'IT'),
    btn('en', 'EN'),
  );
}

export function chevronBanner(title, { subtitle = '', tone = 'orange', rightFlat = false, icon = null } = {}) {
  return el(
    'div',
    { class: `chevron-wrap tone-${tone} ${rightFlat ? 'right-flat' : ''}` },
    el(
      'div',
      { class: 'chevron-outer' },
      el(
        'div',
        { class: 'chevron-inner' },
        icon ? svgEl(iconSvg(icon, 26)) : null,
        el(
          'div',
          { style: { minWidth: 0, textAlign: 'center', lineHeight: '1' } },
          el('div', { class: 'chevron-title', text: title }),
          subtitle ? el('div', { class: 'chevron-sub', text: subtitle }) : null,
        ),
      ),
    ),
  );
}

export function backButton(onBack) {
  return el(
    'button',
    {
      class: 'icon-btn-back',
      'aria-label': tr('Indietro', 'Back'),
      onClick: () => {
        playSfx('tap');
        onBack();
      },
      html: `<svg viewBox="0 0 36 28" width="30" height="24"><path d="M14 3 L3 14 L14 25 V18 H32 V10 H14Z" fill="#fff7ed" stroke="#120a24" stroke-width="2.8" stroke-linejoin="round"/></svg>`,
    },
  );
}

export function pauseButton(onPause) {
  return el(
    'button',
    {
      class: 'icon-btn-pause',
      'aria-label': tr('Pausa e impostazioni', 'Pause & settings'),
      onClick: () => {
        playSfx('tap');
        onPause();
      },
    },
    el('span'),
    el('span'),
  );
}

export function topHud({ title, subtitle = '', tone = 'orange', onBack = null, onPause = null, rightFlat = false, showBill = true, extraLeft = null } = {}) {
  return el(
    'div',
    { class: 'top-hud' },
    onBack ? backButton(onBack) : extraLeft || (onPause ? pauseButton(onPause) : null),
    chevronBanner(title, { subtitle, tone, rightFlat }),
    onBack && onPause ? pauseButton(onPause) : null,
    showBill ? furbucksBill() : null,
  );
}

export function tubeColor(value) {
  if (value < 25) return '#ef4444';
  if (value < 55) return '#eab308';
  return '#22c55e';
}

export function needTube({ id, value, color, icon, label, onClick }) {
  const frame = el(
    'div',
    { class: 'need-tube-frame', style: { '--tube-color': color } },
    el(
      'div',
      { class: 'need-tube-well' },
      el('div', {
        class: 'need-tube-fill',
        style: { height: `${Math.max(0, Math.min(100, value))}%`, '--fill-color': tubeColor(value) },
      }),
    ),
  );
  const btn = el('button', {
    class: 'need-tube-btn',
    style: { '--tube-color': color },
    'aria-label': `${label}: ${Math.round(value)}%`,
    title: label,
    html: iconSvg(icon, 46),
    onClick: () => {
      playSfx('tap');
      onClick?.();
    },
  });
  const col = el('div', { class: `need-tube-col ${value < 25 ? 'is-low' : ''}`, dataset: { need: id } }, frame, btn);
  col.updateValue = (v) => {
    frame.querySelector('.need-tube-fill').style.height = `${Math.max(0, Math.min(100, v))}%`;
    frame.querySelector('.need-tube-fill').style.setProperty('--fill-color', tubeColor(v));
    col.classList.toggle('is-low', v < 25);
    btn.setAttribute('aria-label', `${label}: ${Math.round(v)}%`);
  };
  return col;
}

export function dockBar({ active = 'home', navigate, onScan, onPause }) {
  ensureHudSubscription();
  const s = getState();
  const countCity = s.city.length;
  const eggActive = Boolean(s.eggs.incubating);
  const micOn = s.connection.micState === 'listening';

  const btn = (id, icon, label, badge = null, handler = null, dot = false) =>
    el(
      'button',
      {
        class: `dock-btn ${active === id ? 'is-active' : ''} ${dot ? 'active-dot' : ''}`,
        'aria-label': label,
        title: label,
        dataset: { dockId: id },
        html: iconSvg(icon, 42) + (badge !== null ? `<span class="dock-badge" data-dock-badge="${id}">${badge}</span>` : ''),
        style: active === id ? { background: 'rgba(168,85,247,.25)', outline: '2px solid #a855f7' } : null,
        onClick: () => {
          playSfx('tap');
          handler ? handler() : navigate(id);
        },
      },
    );

  const nav = el(
    'nav',
    { class: 'dock-bar', 'aria-label': tr('Navigazione principale', 'Main navigation') },
    furbucksBill(),
    btn('eggs', 'egg', tr('Uova e incubatrice', 'Eggs & incubator'), null, null, eggActive),
    btn('nursery', 'nest', tr('Nursery Furbling', 'Furbling nursery'), s.furblings.length),
    btn('city', 'city', tr('Furby City', 'Furby City'), countCity),
    btn('translator', 'translator', tr('Traduttore Furbish', 'Furbish translator'), null, null, micOn),
    btn('scan', 'scan', tr('Scansiona Furby Boom', 'Scan Furby Boom'), null, onScan),
    onPause
      ? el('button', {
          class: 'dock-btn',
          'aria-label': tr('Impostazioni', 'Settings'),
          title: tr('Impostazioni', 'Settings'),
          html: `<svg viewBox="0 0 40 40" width="32" height="32"><path d="M17 4 h6 l1.2 4.2 4 1.7 3.8-2 3 5.2 -3 3.1 v4.6 l3 3.1 -3 5.2 -3.8-2 -4 1.7 L23 32 h-6 l-1.2-4.2 -4-1.7 -3.8 2 -3-5.2 3-3.1 v-4.6 l-3-3.1 3-5.2 3.8 2 4-1.7Z" transform="translate(0 2)" fill="#cbd5e1" stroke="#120a24" stroke-width="2.4"/><circle cx="20" cy="20" r="5.5" fill="#120a24"/></svg>`,
          onClick: () => {
            playSfx('tap');
            onPause();
          },
        })
      : btn('lab', 'lab', 'ComAir Lab'),
  );
  liveDocks.add(nav);
  return nav;
}

/* ===== Overlays, modals, rewards ===== */
let modalContainer = typeof document !== 'undefined' ? document.getElementById('modal-root') : null;
function ensureModalContainer() {
  if (!modalContainer || !modalContainer.isConnected) {
    modalContainer = document.getElementById('modal-root') || el('div', { id: 'modal-root' });
    if (!modalContainer.isConnected) document.getElementById('phone-frame')?.append(modalContainer);
  }
  return modalContainer;
}

export function closeModal() {
  if (modalContainer) modalContainer.innerHTML = '';
}

export function showModal(contentNode, { dismissable = true, onClose = null } = {}) {
  const root = ensureModalContainer();
  root.innerHTML = '';
  const backdrop = el(
    'div',
    {
      class: 'modal-backdrop',
      onClick: (ev) => {
        if (dismissable && ev.target === backdrop) {
          closeModal();
          onClose?.();
        }
      },
    },
    el('div', { class: 'modal-card', role: 'dialog', 'aria-modal': 'true' }, contentNode),
  );
  root.append(backdrop);
  return {
    close: () => {
      closeModal();
      onClose?.();
    },
  };
}

let toastTimer = null;
export function showToast(message, kind = 'info', durationMs = 2400) {
  let stack = document.querySelector('#phone-frame .toast-stack');
  if (!stack) {
    stack = el('div', { class: 'toast-stack', 'aria-live': 'polite' });
    document.getElementById('phone-frame')?.append(stack);
  }
  if (!stack) return;
  stack.innerHTML = '';
  stack.append(el('div', { class: `toast kind-${kind}`, text: message }));
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (stack) stack.innerHTML = '';
  }, durationMs);
}

export function floatReward(container, text, xPct = 50, yPct = 50) {
  if (!container) return;
  const node = el('div', {
    class: 'float-reward',
    text,
    style: { left: `${xPct}%`, top: `${yPct}%` },
  });
  container.append(node);
  setTimeout(() => node.remove(), 1150);
}

/** Global pause / settings modal used across all screens. */
export function openSettingsModal({ navigate, onReset = null }) {
  playSfx('tap');
  const s = getState();

  const buildBody = (modalRef) => {
    const state = getState();
    const toggle = (label, isOn, onFlip) =>
      el(
        'div',
        { class: 'setting-toggle-row' },
        el('span', { text: label }),
        el('button', {
          class: `switch ${isOn ? 'on' : ''}`,
          role: 'switch',
          'aria-checked': String(isOn),
          'aria-label': label,
          onClick: (ev) => {
            onFlip();
            ev.currentTarget.classList.toggle('on');
            ev.currentTarget.setAttribute('aria-checked', String(ev.currentTarget.classList.contains('on')));
            playSfx('tap');
          },
        }),
      );

    return el(
      'div',
      {},
      el('h2', { text: tr('PAUSA', 'PAUSED') }),
      el(
        'div',
        { class: 'settings-list' },
        el(
          'div',
          { class: 'setting-toggle-row' },
          el('span', { text: tr('Lingua dell’app', 'App language') }),
          langSwitcher({
            onChange: () => {
              if (modalRef.bodyEl) modalRef.bodyEl.replaceChildren(...buildBody(modalRef).childNodes);
            },
          }),
        ),
        toggle(
          tr(
            isTouchDevice() ? 'Ruota 180° · speaker verso Furby' : 'Ruota 180° (manuale)',
            isTouchDevice() ? 'Flip 180° · speaker toward Furby' : 'Flip 180° (manual)',
          ),
          isUpsideDown(),
          () => {
            toggleUpsideDown();
          },
        ),
        toggle(tr('Effetti sonori UI', 'UI sound effects'), state.settings.sfx, () => {
          update((d) => {
            d.settings.sfx = !d.settings.sfx;
          });
        }),
        toggle(tr('Keep-alive Furby (cmd 820 ogni 35s)', 'Furby keep-alive (cmd 820 every 35s)'), state.settings.keepAlive, () => {
          update((d) => {
            d.settings.keepAlive = !d.settings.keepAlive;
          });
        }),
        el(
          'div',
          { class: 'setting-toggle-row' },
          el('span', { text: tr('Volume ComAir', 'ComAir volume') }),
          el('input', {
            type: 'range', min: '0.1', max: '1', step: '0.05', value: String(state.settings.volume),
            style: { width: '120px', accentColor: '#22d3ee' },
            onInput: (ev) => {
              update((d) => {
                d.settings.volume = Number(ev.target.value);
              });
            },
          }),
        ),
      ),
      el(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' } },
        el('button', {
          class: 'btn-chunky tone-cyan small',
          text: 'COMAIR LAB',
          onClick: () => {
            modalRef.close();
            navigate('lab');
          },
        }),
        el('button', {
          class: 'btn-chunky small',
          text: tr('SCHERMATA INIZIALE', 'TITLE SCREEN'),
          onClick: () => {
            modalRef.close();
            navigate('splash');
          },
        }),
        el('button', {
          class: 'btn-chunky tone-lime small',
          text: tr('RIPRENDI', 'RESUME'),
          onClick: () => {
            playSfx('tap');
            modalRef.close();
          },
        }),
      ),
      onReset
        ? el('button', {
            class: 'btn-chunky tone-dark small',
            style: { marginTop: '12px', fontSize: '16px' },
            text: tr('Cancella salvataggio locale', 'Reset local save'),
            onClick: () => {
              if (confirm(tr('Cancellare tutti i progressi salvati?', 'Erase all saved progress?'))) {
                onReset();
                modalRef.close();
              }
            },
          })
        : null,
    );
  };

  const modalRef = { close: () => {}, bodyEl: null };
  const body = buildBody(modalRef);
  const m = showModal(body);
  modalRef.close = m.close;
  modalRef.bodyEl = body;
  return m;
}

/* ===== Reactive Furby/Furbling avatar (shared across rooms) ===== */
const RX_MOODS = [
  [[700, 718, 861], 'tired'],
  [[711, 714, 717, 837, 772, 880], 'sick'],
  [[710, 716, 855, 850, 863, 870, 883, 885, 892, 705, 805, 848], 'happy'],
  [[712, 891], 'tired'],
  [[852, 590, 594], 'tired'],
  [[853, 871, 884, 879], 'angry'],
  [[868, 873, 721, 722, 723, 724], 'singing'],
  [[602, 851], 'love'],
];

export function createFurbyAvatar({
  size = 200,
  furbling = false,
  furblingUid = null,
  hat = null,
  getPatternId = null,
  onInteract = null,
  showBubble = true,
} = {}) {
  let mood = 'idle';
  let moodTimer = null;
  let bubbleTimer = null;
  let disposed = false;

  const wrap = el('div', {
    class: 'avatar-slot',
    style: { position: 'relative', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' },
  });
  const txWaves = el('div', { class: 'tx-waves' });
  const bubble = el('div', { class: 'speech-bubble', style: { display: 'none' } });

  const resolvePattern = () => {
    if (getPatternId) return getPatternId();
    const s = getState();
    return furbling
      ? (furblingUid ? getFurblingById(furblingUid, s)?.patternId : getActiveFurbling(s)?.patternId) ?? s.furby.patternId
      : s.furby.patternId;
  };

  let svgNode = null;
  function paint() {
    if (disposed) return;
    const next = svgEl(
      furbySvg({
        patternId: resolvePattern(),
        mood,
        size,
        furbling,
        hat,
      }),
    );
    if (getState().connection.txActive) next.classList.add('is-tx');
    if (onInteract) {
      next.style.cursor = 'pointer';
      next.addEventListener('pointerup', (ev) => onInteract(ev, api));
    }
    if (svgNode) svgNode.replaceWith(next);
    else wrap.insertBefore(next, txWaves);
    svgNode = next;
  }

  function setMood(nextMood, durationMs = 2200) {
    mood = nextMood;
    paint();
    if (moodTimer) clearTimeout(moodTimer);
    if (durationMs > 0) {
      moodTimer = setTimeout(() => {
        mood = 'idle';
        paint();
      }, durationMs);
    }
  }

  function say(furbishLine, translation, durationMs = 3600) {
    if (!showBubble) return;
    bubble.style.display = 'block';
    // Native replaceChildren() stringifies null into a "null" Text node: filter first.
    const parts = [
      furbishLine ? el('span', { class: 'furbish-line', text: furbishLine }) : null,
      translation ? el('span', { text: translation }) : null,
    ].filter(Boolean);
    bubble.replaceChildren(...parts);
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.style.display = 'none';
    }, durationMs);
  }

  const offs = [
    onSessionEvent('tx-start', () => {
      wrap.classList.add('is-transmitting');
      svgNode?.classList.add('is-tx');
    }),
    onSessionEvent('tx-end', () => {
      wrap.classList.remove('is-transmitting');
      svgNode?.classList.remove('is-tx');
    }),
    onSessionEvent('rx-command', ({ command, phrase, label }) => {
      if (disposed) return;
      for (const [codes, m] of RX_MOODS) {
        if (codes.includes(command)) {
          setMood(m, 2600);
          break;
        }
      }
      if (phrase) say(phrase.furbish, tr(phrase), 4200);
      else if (label) say(null, label, 2600);
    }),
  ];

  const api = {
    node: wrap,
    setMood,
    say,
    refresh: paint,
    get mood() {
      return mood;
    },
    destroy() {
      disposed = true;
      if (moodTimer) clearTimeout(moodTimer);
      if (bubbleTimer) clearTimeout(bubbleTimer);
      offs.forEach((off) => off());
    },
  };

  wrap.append(txWaves, bubble);
  paint();
  return api;
}

/* =====================================================================
 * Scrollable slanted shelf (touch pan-x + mouse drag + wheel + arrows)
 * ===================================================================== */
export function createSlantedShelf(itemNodes, { ariaLabel = '' } = {}) {
  const scroller = el('div', { class: 'slanted-shelf', role: 'list', 'aria-label': ariaLabel }, itemNodes);
  const prevBtn = el('button', {
    class: 'shelf-arrow prev',
    type: 'button',
    'aria-label': tr('Scorri a sinistra', 'Scroll left'),
    html: '<svg viewBox="0 0 20 24" width="16" height="20"><path d="M14 2 L4 12 L14 22" fill="none" stroke="#120a24" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    onClick: () => {
      playSfx('tap');
      scroller.scrollBy({ left: -190, behavior: 'smooth' });
    },
  });
  const nextBtn = el('button', {
    class: 'shelf-arrow next',
    type: 'button',
    'aria-label': tr('Scorri a destra', 'Scroll right'),
    html: '<svg viewBox="0 0 20 24" width="16" height="20"><path d="M6 2 L16 12 L6 22" fill="none" stroke="#120a24" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    onClick: () => {
      playSfx('tap');
      scroller.scrollBy({ left: 190, behavior: 'smooth' });
    },
  });

  const wrap = el('div', { class: 'slanted-shelf-wrap' }, scroller);
  const node = el('div', { class: 'shelf-nav-wrap' }, prevBtn, wrap, nextBtn);

  function refresh() {
    const max = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
    const x = scroller.scrollLeft;
    prevBtn.disabled = max <= 2 || x <= 2;
    nextBtn.disabled = max <= 2 || x >= max - 2;
    node.classList.toggle('is-scrollable', max > 2);
  }
  scroller.addEventListener('scroll', refresh, { passive: true });
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(refresh);
    ro.observe(scroller);
  }

  // Vertical mouse wheel / trackpad scrolls the horizontal shelf.
  scroller.addEventListener(
    'wheel',
    (ev) => {
      if (scroller.scrollWidth <= scroller.clientWidth) return;
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
        ev.preventDefault();
        scroller.scrollLeft += ev.deltaY;
      }
    },
    { passive: false },
  );

  // Desktop mouse drag-to-scroll (suppresses accidental item click after a drag).
  let dragStartX = 0;
  let dragStartScroll = 0;
  let mouseDragging = false;
  let movedPx = 0;
  scroller.addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'mouse' || ev.button !== 0) return;
    mouseDragging = true;
    movedPx = 0;
    dragStartX = ev.clientX;
    dragStartScroll = scroller.scrollLeft;
  });
  scroller.addEventListener('pointermove', (ev) => {
    if (!mouseDragging) return;
    const dx = (ev.clientX - dragStartX) * gestureSign();
    if (Math.abs(dx) > 6 && !scroller.classList.contains('is-dragging')) {
      scroller.classList.add('is-dragging');
      try { scroller.setPointerCapture(ev.pointerId); } catch {}
    }
    if (scroller.classList.contains('is-dragging')) {
      movedPx = Math.abs(dx);
      scroller.scrollLeft = dragStartScroll - dx;
    }
  });
  const endMouseDrag = () => {
    if (!mouseDragging) return;
    mouseDragging = false;
    scroller.classList.remove('is-dragging');
  };
  scroller.addEventListener('pointerup', endMouseDrag);
  scroller.addEventListener('pointercancel', endMouseDrag);
  scroller.addEventListener(
    'click',
    (ev) => {
      if (movedPx > 6) {
        ev.preventDefault();
        ev.stopPropagation();
        movedPx = 0;
      }
    },
    true,
  );

  requestAnimationFrame(refresh);
  setTimeout(refresh, 120);
  return { node, scroller, refresh };
}

/* =====================================================================
 * Furbucks spend confirmation dialog
 * ===================================================================== */
export function confirmSpend({ title, itemName = '', artKey = null, artHtml = '', cost, actionIt = 'CONFERMA', actionEn = 'CONFIRM', onConfirm }) {
  const price = Math.max(0, Math.round(Number(cost) || 0));
  if (price === 0) {
    onConfirm?.();
    return null;
  }
  const balance = getState().furbucks;
  const affordable = balance >= price;
  const art = artHtml || (artKey ? itemArtSvg(artKey, 56) : '');

  const modal = showModal(
    el(
      'div',
      { class: 'spend-modal' },
      el('h2', { text: title || tr('CONFERMA ACQUISTO', 'CONFIRM PURCHASE') }),
      art || itemName
        ? el(
            'div',
            { class: 'spend-item-preview' },
            art ? el('span', { html: art, style: { display: 'inline-flex' } }) : null,
            itemName ? el('strong', { text: itemName }) : null,
          )
        : null,
      el(
        'div',
        { class: 'spend-summary' },
        el('div', {}, el('span', { text: tr('Saldo attuale', 'Current balance') }), el('b', { text: `F ${balance}` })),
        el('div', { class: 'spend-cost' }, el('span', { text: tr('Costo', 'Cost') }), el('b', { text: `− F ${price}` })),
        el('div', { class: affordable ? 'spend-after' : 'spend-after insufficient' },
          el('span', { text: tr('Saldo dopo', 'Balance after') }),
          el('b', { text: affordable ? `F ${balance - price}` : tr('Furbucks insufficienti!', 'Not enough Furbucks!') })),
      ),
      el(
        'div',
        { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '12px' } },
        el('button', {
          class: 'btn-chunky tone-lime small',
          disabled: !affordable,
          text: `${tr(actionIt, actionEn)} · F${price}`,
          onClick: () => {
            if (!trySpendFurbucks(price)) {
              playSfx('error');
              showToast(tr('Furbucks insufficienti!', 'Not enough Furbucks!'), 'error');
              modal.close();
              return;
            }
            playSfx('coin');
            modal.close();
            onConfirm?.();
          },
        }),
        el('button', {
          class: 'btn-chunky tone-dark small',
          text: tr('ANNULLA', 'CANCEL'),
          onClick: () => {
            playSfx('tap');
            modal.close();
          },
        }),
      ),
    ),
  );
  return modal;
}

/* =====================================================================
 * Pet carousel: main Furby <-> all hatched Furblings
 * ===================================================================== */
export function switchPet(dir, navigate) {
  const target = stepActivePet(dir);
  if (!target.changed) return target;
  playSfx('tap');
  navigate(target.kind === 'furbling' ? 'nursery' : 'home', { slideDir: dir < 0 ? -1 : 1, petSwitch: true });
  return target;
}

export function jumpToPet(uid, navigate) {
  const s = getState();
  const order = [null, ...s.furblings.map((f) => f.uid)];
  const fromIdx = Math.max(0, order.indexOf(s.activeFurblingUid));
  const toIdx = order.indexOf(uid);
  if (toIdx < 0) return;
  const dir = toIdx === fromIdx ? 0 : toIdx > fromIdx ? 1 : -1;
  if (dir !== 0) {
    update((d) => {
      d.activeFurblingUid = uid;
    });
  }
  playSfx('tap');
  navigate(uid ? 'nursery' : 'home', { slideDir: dir, petSwitch: dir !== 0 });
}

/** Slim strip between room wall and XP/needs: [ ‹ ] dots + name [ › ] */
export function petSwitcherStrip({ navigate, emptyNursery = false } = {}) {
  const s = getState();
  const active = getActivePet(s);
  const total = active.total;
  const hasMultiple = total > 1;
  const prevTarget = hasMultiple ? stepPreview(-1) : null;
  const nextTarget = hasMultiple ? stepPreview(1) : null;
  const activeName = emptyNursery ? tr('NURSERY VUOTA', 'EMPTY NURSERY') : getNameById(active.pet.nameId).upper;

  function stepPreview(dir) {
    const order = [null, ...s.furblings.map((f) => f.uid)];
    const idx = Math.max(0, order.indexOf(s.activeFurblingUid));
    const nextUid = order[(idx + (dir < 0 ? -1 : 1) + order.length) % order.length];
    const pet = nextUid ? getFurblingById(nextUid, s) : s.furby;
    return { uid: nextUid, label: getNameById(pet.nameId).upper };
  }

  const dots = emptyNursery
    ? null
    : el(
        'div',
        { class: 'pet-dots', role: 'tablist', 'aria-label': tr('I tuoi Furby', 'Your Furbys') },
        [null, ...s.furblings.map((f) => f.uid)].map((uid, i) => {
          const pet = uid ? getFurblingById(uid, s) : s.furby;
          const label = getNameById(pet.nameId).upper;
          return el('button', {
            class: `pet-dot ${uid === null ? 'is-main' : 'is-furbling'} ${i === active.index && !emptyNursery ? 'is-active' : ''}`,
            type: 'button',
            role: 'tab',
            'aria-selected': String(i === active.index && !emptyNursery),
            'aria-label': `${uid === null ? 'Furby Boom' : 'Furbling'} ${label}`,
            title: label,
            onClick: () => jumpToPet(uid, navigate),
          });
        }),
      );

  return el(
    'div',
    { class: 'pet-switcher-strip' },
    el('button', {
      class: 'pet-step-btn',
      type: 'button',
      'aria-label': prevTarget ? `${tr('Precedente', 'Previous')}: ${prevTarget.label}` : tr('Torna al Furby principale', 'Back to main Furby'),
      title: prevTarget ? prevTarget.label : getNameById(s.furby.nameId).upper,
      html: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 4 L6 12 L15 20" fill="none" stroke="#120a24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      onClick: () => {
        if (hasMultiple) switchPet(-1, navigate);
        else jumpToPet(null, navigate);
      },
    }),
    el(
      'div',
      { class: 'pet-switcher-center' },
      dots,
      el('span', { class: 'pet-switcher-name', text: emptyNursery ? activeName : `${activeName} · ${active.index + 1}/${total}` }),
    ),
    el('button', {
      class: 'pet-step-btn',
      type: 'button',
      'aria-label': nextTarget ? `${tr('Successivo', 'Next')}: ${nextTarget.label}` : tr('Vai alle uova Furbling', 'Go to Furbling eggs'),
      title: nextTarget ? nextTarget.label : tr('Schiudi un Furbling!', 'Hatch a Furbling!'),
      html: '<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 4 L18 12 L9 20" fill="none" stroke="#120a24" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      onClick: () => {
        playSfx('tap');
        if (hasMultiple) switchPet(1, navigate);
        else navigate(s.eggs.incubating ? 'incubator' : 'eggs');
      },
    }),
  );
}

/** Horizontal swipe on the room wall + ArrowLeft/ArrowRight keys. */
export function bindPetNavigation(wallEl, { navigate, addCleanup }) {
  if (wallEl) {
    let startX = null;
    let startY = null;
    wallEl.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest('button')) return;
      startX = ev.clientX;
      startY = ev.clientY;
    });
    wallEl.addEventListener('pointerup', (ev) => {
      if (startX === null) return;
      const dx = (ev.clientX - startX) * gestureSign();
      const dy = (ev.clientY - startY) * gestureSign();
      startX = null;
      if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        switchPet(dx < 0 ? 1 : -1, navigate);
      }
    });
    wallEl.addEventListener('pointercancel', () => {
      startX = null;
    });
  }
  const onKey = (ev) => {
    if (document.getElementById('modal-root')?.children.length) return;
    if (ev.key === 'ArrowLeft') {
      ev.preventDefault();
      switchPet(-1, navigate);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault();
      switchPet(1, navigate);
    }
  };
  window.addEventListener('keydown', onKey);
  addCleanup(() => window.removeEventListener('keydown', onKey));
}

export function applySlideClass(node, slideDir) {
  if (!node || !slideDir) return;
  node.classList.add(slideDir > 0 ? 'pet-slide-from-right' : 'pet-slide-from-left');
}

/**
 * Compact ⟲180° button for phone/tablet HUDs & Splash.
 */
export function flipButton({ className = '' } = {}) {
  const paint = (btn) => {
    const on = isUpsideDown();
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on
      ? tr('Schermo ruotato di 180° (speaker verso Furby) — tocca per raddrizzare', 'Flipped 180° (speaker toward Furby) — tap to flip upright')
      : tr('Ruota di 180° per puntare lo speaker verso Furby', 'Flip 180° to point speaker toward Furby');
  };
  const btn = el(
    'button',
    {
      type: 'button',
      class: `flip-btn ${className}`.trim(),
      'aria-label': tr('Ruota schermo di 180 gradi', 'Rotate screen 180 degrees'),
      onClick: () => {
        playSfx('pop');
        toggleUpsideDown();
      },
    },
    el('span', {
      html: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 9a7.5 7.5 0 0 1 13-2.5M19 15a7.5 7.5 0 0 1-13 2.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M18.5 2.5v4.5H14M5.5 21.5V17H10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      style: { display: 'inline-flex' },
    }),
    el('b', { text: '180°' }),
  );
  paint(btn);
  const off = onOrientationChange(() => {
    if (!btn.isConnected) {
      off();
      return;
    }
    paint(btn);
  });
  return btn;
}
