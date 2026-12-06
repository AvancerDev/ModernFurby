import { getState, update, resetSave, tr, getActiveFurbling, getFurblingById } from '../../state/store.js';
import { session, onSessionEvent } from '../../comair/session.js';
import { FIRST_SYLLABLES, SECOND_SYLLABLES, getNameById, getNameBySyllables, FURBY_NAMES } from '../../data/boom-data.js';
import { logoSvg, furbySvg, starSvg, iconSvg } from '../art.js';
import { screenTimeout, el, svgEl, playSfx, showModal, closeModal, showToast, backButton, langSwitcher, flipButton } from '../dom.js';
import { itemArtSvg } from '../item-art.js';
import { gestureSign, isTouchDevice, isUpsideDown } from '../orientation.js';

let flipHintShown = false;

export function renderSplash({ root, navigate }) {
  const s = getState();

  const langToggle = langSwitcher({ compact: true });

  const startPhysical = async () => {
    playSfx('tap');
    session.unlock();
    navigate('scan', { mode: 'physical' });
  };

  const startVirtual = async () => {
    playSfx('success');
    session.unlock();
    if (!s.furby.named || !s.onboarded) {
      update((d) => {
        d.mode = 'virtual';
      });
      navigate('naming', { target: 'furby' });
    } else {
      update((d) => {
        d.mode = 'virtual';
        d.onboarded = true;
      });
      await session.scanVirtualBoom();
      navigate('home');
    }
  };

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-splash' },
      el(
        'div',
        { class: 'splash-top' },
        el('span', {
          class: 'status-pill on',
          text: 'ComAir · 50 Hz · Boost',
        }),
        el('div', { class: 'splash-top-right' }, isTouchDevice() ? flipButton() : null, langToggle),
      ),
      el(
        'div',
        { class: 'splash-center' },
        svgEl(logoSvg(320)),
        el('div', { class: 'splash-hero' }, svgEl(furbySvg({ patternId: s.furby.patternId, mood: 'happy', size: 210 }))),
      ),
      el(
        'div',
        { class: 'splash-actions' },
        s.onboarded
          ? el('button', {
              class: 'btn-chunky tone-lime',
              text: `${tr('CONTINUA CON', 'CONTINUE WITH')} ${getNameById(s.furby.nameId).upper}`,
              onClick: () => {
                playSfx('success');
                session.unlock();
                if (s.mode === 'none') {
                  update((d) => {
                    d.mode = 'virtual';
                  });
                }
                navigate('home');
              },
            })
          : null,
        el('button', {
          class: 'btn-chunky tone-cyan',
          text: tr('FURBY BOOM REALE', 'REAL FURBY BOOM'),
          onClick: startPhysical,
        }),
        el('button', {
          class: 'btn-chunky tone-pink',
          text: tr('GIOCA COL FURBY VIRTUALE', 'PLAY WITH VIRTUAL FURBY'),
          onClick: startVirtual,
        }),
        el('button', {
          class: 'btn-chunky tone-dark small',
          style: { alignSelf: 'center' },
          text: 'COMAIR LAB & DIZIONARIO',
          onClick: () => {
            playSfx('tap');
            navigate('lab');
          },
        }),
      ),
      el(
        'p',
        { class: 'splash-note' },
        tr(
          'Ricostruzione open-source non ufficiale del protocollo ComAir/Boost e dell’interfaccia Furby BOOM! (2013). Avvicina il telefono al Furby e alza il volume.',
          'Unofficial open-source recreation of the ComAir/Boost protocol and the Furby BOOM! (2013) interface. Hold your device near Furby with volume up.',
        ),
      ),
    ),
  );

  if (isTouchDevice() && isUpsideDown() && !flipHintShown) {
    flipHintShown = true;
    setTimeout(() => {
      showToast(
        tr(
          'Schermo ruotato di 180°: punta lo speaker verso Furby! Tocca ⟲180° per raddrizzare.',
          'Screen flipped 180°: point your speaker toward Furby! Tap ⟲180° to flip upright.',
        ),
        'info',
        4200,
      );
    }, 650);
  }
}

/**
 * Boost connection screen: physical (microphone + cmd 427) or virtual loopback.
 */
export function renderScan({ root, navigate, back, params, addCleanup }) {
  const mode = params?.mode || 'physical';
  let running = false;
  let disposed = false;

  const statusText = el('p', { text: tr('Premi SCANSIONA per cercare il tuo Furby Boom.', 'Tap SCAN to look for your Furby Boom.') });
  const radarSlot = el('div', {}, svgEl(iconSvg('scan', 92)));
  const foundSlot = el('div', {});
  const scanBtn = el('button', { class: 'btn-chunky tone-cyan', text: tr('SCANSIONA', 'SCAN') });

  const offs = [
    onSessionEvent('boost-found', (status) => {
      if (disposed) return;
      running = false;
      const name = getNameById(status.nameId);
      playSfx('success');
      statusText.textContent = tr(
        `Trovato ${name.upper}! Fame ${status.fullness}% · Felicità ${status.happiness}%`,
        `Found ${name.upper}! Fullness ${status.fullness}% · Happiness ${status.happiness}%`,
      );
      foundSlot.replaceChildren(svgEl(furbySvg({ patternId: status.patternId, mood: 'happy', size: 130 })));
      scanBtn.textContent = tr('ENTRA NELLA STANZA!', 'ENTER THE ROOM!');
      scanBtn.className = 'btn-chunky tone-lime';
      scanBtn.onclick = () => {
        if (getState().furby.named) navigate('home');
        else navigate('naming', { target: 'furby' });
      };
    }),
    onSessionEvent('scan-timeout', () => {
      if (disposed) return;
      running = false;
      playSfx('error');
      statusText.textContent = tr(
        'Nessuna risposta Boost ricevuta. Alza il volume, avvicina il telefono al Furby (entro 15 cm) e riprova — oppure prova il Furby virtuale.',
        'No Boost reply received. Turn volume up, hold the device within 15 cm of Furby and retry — or try the virtual Furby.',
      );
      scanBtn.disabled = false;
      scanBtn.textContent = tr('RIPROVA SCANSIONE', 'SCAN AGAIN');
    }),
  ];
  addCleanup(() => {
    disposed = true;
    offs.forEach((off) => off());
  });

  const doScan = async () => {
    if (running) return;
    running = true;
    playSfx('tap');
    foundSlot.replaceChildren();
    radarSlot.replaceChildren(el('div', { class: 'scan-radar' }, svgEl(iconSvg('scan', 64))));
    scanBtn.disabled = true;
    scanBtn.textContent = tr('IN ASCOLTO (427 → BOOST)…', 'LISTENING (427 → BOOST)…');
    statusText.textContent =
      mode === 'physical'
        ? tr('Invio richiesta stato 427… tieni il microfono vicino al Furby.', 'Sending status request 427… keep the mic near Furby.')
        : tr('Sintesi comando 427 e decodifica DSP del pacchetto Boost…', 'Synthesizing 427 and DSP-decoding the Boost reply…');

    const result = mode === 'physical' ? await session.scanPhysicalBoom() : await session.scanVirtualBoom();
    if (disposed) return;
    running = false;
    if (!result && mode === 'virtual') {
      scanBtn.disabled = false;
      scanBtn.textContent = tr('RIPROVA', 'RETRY');
    }
  };
  scanBtn.onclick = doScan;

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-naming' },
      el(
        'div',
        { class: 'top-hud' },
        backButton(() => back()),
        el('div', { class: 'chevron-wrap tone-cyan' }, el('div', { class: 'chevron-outer' }, el('div', { class: 'chevron-inner' }, el('div', { class: 'chevron-title', text: tr('CONNETTI FURBY', 'CONNECT FURBY') })))),
      ),
      el(
        'div',
        { class: 'naming-stage', style: { gap: '16px', padding: '18px' } },
        el('h2', { style: { fontFamily: 'var(--font-display)', fontSize: '36px', margin: 0, textAlign: 'center', color: 'var(--yellow)', textShadow: '2px 2px 0 var(--ink)' } },
          mode === 'physical' ? tr('SCANSIONE COMAIR BOOST', 'COMAIR BOOST SCAN') : tr('FURBY BOOM VIRTUALE', 'VIRTUAL FURBY BOOM')),
        radarSlot,
        foundSlot,
        statusText,
        scanBtn,
        mode === 'physical'
          ? el('button', {
              class: 'btn-chunky tone-pink small',
              text: tr('NESSUN FURBY? PROVA IL VIRTUALE', 'NO FURBY? TRY VIRTUAL'),
              onClick: () => {
                playSfx('tap');
                navigate('scan', { mode: 'virtual' });
              },
            })
          : null,
        el('div', {
          style: { fontSize: '11.5px', color: '#cbd5e1', lineHeight: 1.4, textAlign: 'center', maxWidth: '320px' },
          text: tr(
            'Il Furby Boom risponde al comando 427 con due portanti simultanee a 17 kHz e 18 kHz (36 bit: nome, motivo, personalità, fame, felicità e salute).',
            'Furby Boom replies to command 427 on two simultaneous 17 kHz & 18 kHz carriers (36 bits: name, pattern, personality, fullness, happiness & sickness).',
          ),
        }),
      ),
    ),
  );

  if (params?.auto) screenTimeout(addCleanup, doScan, 350);
}

/**
 * Builds an infinite-feeling vertical slot wheel over `items`.
 */
function createSyllableWheel(items, initialIndex, onChange, addCleanup) {
  const ROW = 50;
  let index = initialIndex;
  let dragOffset = 0;
  let startY = 0;
  let lastY = 0;
  let lastT = 0;
  let velocity = 0;
  let dragging = false;
  let snapTimer = null;

  const strip = el('div', { class: 'wheel-strip' });
  const wheel = el(
    'div',
    {
      class: 'name-wheel',
      tabIndex: '0',
      role: 'listbox',
      'aria-label': tr('Ruota del nome', 'Name wheel'),
    },
    strip,
    el('div', { class: 'wheel-highlight' }),
  );

  const wrap = (n) => ((n % items.length) + items.length) % items.length;

  function renderCells() {
    const frag = document.createDocumentFragment();
    for (let k = -2; k <= 2; k++) {
      const item = items[wrap(index + k)];
      frag.append(
        el('div', {
          class: `wheel-cell ${k === 0 ? 'is-center' : ''}`,
          text: item,
          'aria-selected': String(k === 0),
        }),
      );
    }
    strip.replaceChildren(frag);
    strip.style.transition = 'none';
    strip.style.transform = `translateY(${dragOffset}px)`;
    wheel.setAttribute('aria-valuetext', items[index]);
  }

  function setIndex(next) {
    index = wrap(next);
    dragOffset = 0;
    renderCells();
    onChange(index);
  }

  wheel.addEventListener('pointerdown', (ev) => {
    if (snapTimer) cancelAnimationFrame(snapTimer);
    dragging = true;
    startY = ev.clientY;
    lastY = ev.clientY;
    lastT = performance.now();
    velocity = 0;
    wheel.setPointerCapture(ev.pointerId);
  });

  wheel.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastT);
    const sign = gestureSign();
    velocity = ((ev.clientY - lastY) * sign) / dt;
    lastY = ev.clientY;
    lastT = now;
    dragOffset = (ev.clientY - startY) * sign;
    while (dragOffset <= -ROW) {
      index = wrap(index + 1);
      startY -= ROW * sign;
      dragOffset += ROW;
      renderCells();
      playSfx('tap');
      onChange(index);
    }
    while (dragOffset >= ROW) {
      index = wrap(index - 1);
      startY += ROW * sign;
      dragOffset -= ROW;
      renderCells();
      playSfx('tap');
      onChange(index);
    }
    strip.style.transform = `translateY(${dragOffset}px)`;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    const projected = dragOffset - velocity * 140;
    const steps = Math.round(projected / ROW);
    const targetOffset = steps * ROW;
    strip.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.9, 0.3, 1.1)';
    strip.style.transform = `translateY(${targetOffset}px)`;
    snapTimer = setTimeout(() => setIndex(index + steps), 220);
  };
  wheel.addEventListener('pointerup', endDrag);
  wheel.addEventListener('pointercancel', endDrag);

  wheel.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    if (Math.abs(ev.deltaY) < 2) return;
    setIndex(index + (ev.deltaY * gestureSign() > 0 ? 1 : -1));
    playSfx('tap');
  }, { passive: false });

  wheel.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown') {
      ev.preventDefault();
      setIndex(index + 1);
      playSfx('tap');
    } else if (ev.key === 'ArrowUp') {
      ev.preventDefault();
      setIndex(index - 1);
      playSfx('tap');
    }
  });

  addCleanup(() => {
    if (snapTimer) clearTimeout(snapTimer);
  });

  renderCells();
  return {
    node: wheel,
    get index() {
      return index;
    },
    setIndex,
  };
}

export function renderNaming({ root, navigate, back, params, addCleanup }) {
  const s = getState();
  const target = params?.target || 'furby';
  const furblingUid = target === 'furbling' ? params?.uid || getActiveFurbling(s)?.uid || s.furblings[s.furblings.length - 1]?.uid : null;
  const targetFurbling = target === 'furbling' ? getFurblingById(furblingUid, s) : null;
  const existingId = target === 'furbling' ? targetFurbling?.nameId : s.furby.nameId;
  const initialName = getNameById(existingId && existingId > 0 ? existingId : 103);
  let firstIdx = Math.max(0, initialName.firstIdx);
  let secondIdx = Math.max(0, initialName.secondIdx);

  const patternId = target === 'furbling' ? targetFurbling?.patternId ?? s.furby.patternId : s.furby.patternId;
  const isFurbling = target === 'furbling';

  const meaningText = el('div', { class: 'plaque' });
  const okBtn = el('button', { class: 'round-ok-btn', text: 'OK!', 'aria-label': tr('Conferma nome', 'Confirm name') });

  function refreshMeaning() {
    const name = getNameBySyllables(firstIdx, secondIdx);
    meaningText.textContent = name.selectable ? tr(name) : tr('Non disponibile!', 'Not available!');
    meaningText.style.filter = name.selectable ? 'none' : 'grayscale(1)';
    okBtn.disabled = !name.selectable;
  }

  const wheelL = createSyllableWheel(FIRST_SYLLABLES, firstIdx, (i) => {
    firstIdx = i;
    refreshMeaning();
  }, addCleanup);
  const wheelR = createSyllableWheel(SECOND_SYLLABLES, secondIdx, (i) => {
    secondIdx = i;
    refreshMeaning();
  }, addCleanup);
  refreshMeaning();

  okBtn.addEventListener('click', async () => {
    const name = getNameBySyllables(firstIdx, secondIdx);
    if (!name.selectable) return;
    playSfx('success');
    if (target === 'furbling') {
      update((d) => {
        const baby = getFurblingById(furblingUid, d);
        if (baby) {
          baby.nameId = name.id;
          baby.named = true;
          d.activeFurblingUid = baby.uid;
        }
      });
      params?.onDone?.(name.id);
      navigate('nursery');
    } else {
      update((d) => {
        d.furby.nameId = name.id;
        d.furby.named = true;
        d.onboarded = true;
      });
      showToast(`${name.upper} · ${tr(name)}`, 'success');
      session.send(896, { animate: false }).catch(() => {});
      setTimeout(() => session.send(404, { animate: false }).catch(() => {}), 1600);
      navigate('home');
    }
  });

  const randomBtn = el('button', {
    class: 'icon-circle-btn',
    html: itemArtSvg('dice', 26),
    style: { padding: 0 },
    'aria-label': tr('Nome casuale', 'Random name'),
    onClick: () => {
      playSfx('pop');
      const valid = FURBY_NAMES.filter((n) => n.selectable);
      const pick = valid[Math.floor(Math.random() * valid.length)];
      wheelL.setIndex(pick.firstIdx);
      wheelR.setIndex(pick.secondIdx);
    },
  });

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-naming' },
      el(
        'div',
        { class: 'naming-header' },
        el('div', { class: 'naming-back' }, backButton(() => back())),
        el('div', { class: 'naming-avatar' }, svgEl(furbySvg({ patternId, size: 132, mood: 'happy', furbling: isFurbling }))),
        el('div', { class: 'naming-plaque', text: tr('DAMMI UN NOME!', 'NAME ME!') }),
      ),
      el(
        'div',
        { class: 'naming-stage' },
        el(
          'div',
          { class: 'wheels-row' },
          svgEl(starSvg(34)),
          wheelL.node,
          el('span', { class: 'wheel-hyphen', text: '-' }),
          wheelR.node,
          svgEl(starSvg(34)),
        ),
        el(
          'div',
          { class: 'naming-bottom' },
          el('div', { class: 'meaning-label', text: tr('Significato:', 'Meaning:') }),
          el(
            'div',
            { class: 'meaning-row' },
            randomBtn,
            el('div', { class: 'plaque-wrap' }, meaningText),
            okBtn,
          ),
        ),
      ),
    ),
  );
}

export { showModal, closeModal, resetSave };
