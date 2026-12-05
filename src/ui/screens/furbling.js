import {
  getState,
  update,
  subscribe,
  tr,
  addFurbucks,
  addXp,
  trySpendFurbucks,
  getEggCount,
  totalOwnedEggs,
  consumeEggToken,
  grantEggToken,
  getActiveFurbling,
  getFurblingById,
  addFurbling,
  removeFurbling,
  adjustFurblingNeed,
} from '../../state/store.js';
import { session } from '../../comair/session.js';
import { getNameById, getPersonalityById, FURBY_NAMES, FUR_PATTERNS } from '../../data/boom-data.js';
import { EGG_UNLOCKS, PANTRY_ITEMS, foodCommand } from '../../data/commands.js';
import { eggSvg, escalatorSvg, spaCouchSvg, iconSvg } from '../art.js';
import { screenTimeout } from '../dom.js';
import { itemArtSvg, personalityArt } from '../item-art.js';
import {
  el,
  svgEl,
  playSfx,
  topHud,
  needTube,
  dockBar,
  showModal,
  showToast,
  floatReward,
  openSettingsModal,
  createFurbyAvatar,
  createSlantedShelf,
  confirmSpend,
  petSwitcherStrip,
  bindPetNavigation,
  applySlideClass,
  backButton,
  pauseButton,
} from '../dom.js';

const send = (cmd, opts) => session.send(cmd, opts).catch(() => {});

/**
 * Moves ONE specific Furbling (by uid) to Furby City. Siblings stay in the Nursery.
 * Free (+40 F bonus) if happy (avg needs >= 60), otherwise costs 50 Furbucks.
 */
export function sendFurblingToCity(uidOrCallback, maybeOnDone) {
  const uid = typeof uidOrCallback === 'string' ? uidOrCallback : getActiveFurbling()?.uid;
  const onDone = typeof uidOrCallback === 'function' ? uidOrCallback : maybeOnDone;
  const s = getState();
  const furb = getFurblingById(uid, s);
  if (!furb) {
    showToast(tr('Nessun Furbling selezionato! Fai schiudere un uovo o richiamane uno dalla città.', 'No Furbling selected! Hatch an egg or recall one from the city.'), 'info');
    return false;
  }
  if (s.city.length >= 54) {
    showToast(tr('Furby City è piena (54/54)! Questo Furbling resta felice in Nursery.', 'Furby City is full (54/54)! This Furbling stays happy in the Nursery.'), 'info', 3200);
    return false;
  }
  const avg = (furb.needs.play + furb.needs.spa + furb.needs.juice) / 3;
  const cost = avg >= 60 ? 0 : 50;
  const name = getNameById(furb.nameId);

  const doMove = () => {
    if (cost > 0 && !trySpendFurbucks(cost)) {
      playSfx('error');
      showToast(tr('Furbucks insufficienti!', 'Not enough Furbucks!'), 'error');
      modal.close();
      return false;
    }
    update((d) => {
      const current = getFurblingById(uid, d);
      if (!current) return;
      d.city.push({ ...current, movedAt: Date.now() });
      removeFurbling(d, uid);
      if (d.city.length % 4 === 0) grantEggToken(d, { reason: 'city' });
    });
    if (cost === 0) {
      addFurbucks(40);
      addXp(30);
    }
    playSfx('success');
    modal.close();
    onDone?.();
    return true;
  };

  const modal = showModal(
    el(
      'div',
      {},
      el('h2', { text: tr('FURBY CITY!', 'FURBY CITY!') }),
      el('p', {
        text:
          cost === 0
            ? tr(`${name.furbish} è felicissimo e pronto a trasferirsi in città! Ti lascia 40 Furbucks in regalo.`, `${name.furbish} is super happy and ready to move to the city! Leaves you a 40 Furbucks gift.`)
            : tr(`${name.furbish} vuole andare in città, ma ha bisogno di più coccole (media 60%). Puoi spedirlo subito per 50 Furbucks oppure prendertene cura.`, `${name.furbish} wants to move, but needs more care (60% average). Send now for 50 Furbucks or keep caring for them.`),
      }),
      el(
        'div',
        { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' } },
        el('button', {
          class: `btn-chunky small ${cost === 0 ? 'tone-lime' : 'tone-cyan'}`,
          disabled: cost > s.furbucks,
          text: cost === 0 ? tr('PARTI GRATIS!', 'SEND FOR FREE!') : tr('PAGA 50 F E SPEDISCI', 'PAY 50 F & SEND'),
          onClick: doMove,
        }),
        el('button', { class: 'btn-chunky tone-dark small', text: tr('RESTA QUI', 'STAY HERE'), onClick: () => modal.close() }),
      ),
    ),
  );
  return false;
}

/* =====================================================================
 * EGGS COLLECTION
 * ===================================================================== */
export function renderEggs(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const s = getState();
  let selectedId =
    s.eggs.incubating?.eggId ||
    EGG_UNLOCKS.find((e) => getEggCount(e.id, s) > 0)?.id ||
    s.eggs.discovered[0] ||
    EGG_UNLOCKS[0].id;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  const detailSlot = el('div', { style: { display: 'flex', alignItems: 'center', gap: '10px', width: '100%', justifyContent: 'space-between' } });
  const levelBanner = el('div', { class: 'egg-level-banner' });
  const incubatingSlot = el('div', { style: { display: 'flex', justifyContent: 'center' } });
  const grid = el('div', { class: 'egg-grid' });

  function paintLevelBanner(st) {
    const owned = totalOwnedEggs(st);
    levelBanner.replaceChildren(
      el('div', { class: 'egg-level-top' },
        el('b', { text: `${tr('LIVELLO FURBY', 'FURBY LEVEL')} ${st.level}` }),
        el('span', { text: `${st.xp}/100 XP · ${owned === 1 ? tr('1 uovo pronto', '1 egg ready') : `${owned} ${tr('uova pronte', 'eggs ready')}`}` }),
      ),
      el('div', { class: 'egg-level-track' }, el('i', { style: { width: `${st.xp}%` } })),
      el('small', { text: tr('Ogni nuovo livello del tuo Furby sblocca 1 uovo (monouso). Niente acquisti infiniti!', 'Each new Furby level unlocks 1 single-use egg. No infinite buying!') }),
    );
    incubatingSlot.replaceChildren(
      st.eggs.incubating
        ? el('button', {
            class: 'btn-chunky tone-cyan small',
            style: { margin: '6px auto 0' },
            text: tr('UN UOVO È IN INCUBATRICE →', 'AN EGG IS INCUBATING →'),
            onClick: () => navigate('incubator'),
          })
        : '',
    );
  }

  function paintGrid(st) {
    grid.replaceChildren(
      ...EGG_UNLOCKS.map((egg) => {
        const count = getEggCount(egg.id, st);
        const discovered = st.eggs.discovered.includes(egg.id);
        const isInc = st.eggs.incubating?.eggId === egg.id;
        const used = discovered && count === 0 && !isInc;
        const stateClass = !discovered ? 'locked' : count > 0 ? 'owned' : isInc ? 'incubating' : 'used';
        const badge = count > 0 ? `×${count}` : isInc ? tr('COVA', 'NEST') : used ? '✓' : 'LV↑';
        return el(
          'button',
          {
            class: `egg-card ${stateClass} ${egg.id === selectedId ? 'selected' : ''}`,
            'aria-label': `${tr(egg)} — ${count > 0 ? `${count} disponibili` : discovered ? tr('già usato', 'already used') : tr('bloccato', 'locked')}`,
            onClick: () => {
              playSfx('tap');
              selectedId = egg.id;
              paintGrid(getState());
              renderDetail();
            },
          },
          el('span', { class: `egg-state-badge ${count > 0 ? 'has-count' : ''}`, text: badge }),
          svgEl(eggSvg({ colors: egg.colors, motif: egg.motif, size: 54, golden: Boolean(egg.golden) })),
          el('small', { text: discovered ? tr(egg) : tr('Bloccato', 'Locked') }),
        );
      }),
    );
  }

  function startIncubation(egg) {
    playSfx('pop');
    let ok = false;
    update((d) => {
      if (d.eggs.incubating) return;
      if (!consumeEggToken(d, egg.id)) return;
      d.eggs.incubating = { eggId: egg.id, progress: 0, lastTick: Date.now() };
      ok = true;
    });
    if (!ok) {
      showToast(tr('Uovo non disponibile.', 'Egg not available.'), 'error');
      return;
    }
    send(228, { animate: false });
    setTimeout(() => send(351, { animate: false }), 1600);
    setTimeout(() => send(365, { animate: false }), 3200);
    navigate('incubator');
  }

  function renderDetail() {
    const st = getState();
    const egg = EGG_UNLOCKS.find((e) => e.id === selectedId) || EGG_UNLOCKS[0];
    const count = getEggCount(egg.id, st);
    const discovered = st.eggs.discovered.includes(egg.id);
    const isIncubating = st.eggs.incubating?.eggId === egg.id;

    let actionBtn;
    let statusText;
    if (isIncubating) {
      statusText = tr('In incubatrice ora', 'Incubating now');
      actionBtn = el('button', {
        class: 'btn-chunky tone-lime small',
        text: tr('VAI ALLA COVA', 'GO TO NEST'),
        onClick: () => {
          playSfx('tap');
          navigate('incubator');
        },
      });
    } else if (count > 0) {
      statusText = tr(`Disponibile ×${count} · monouso`, `Available ×${count} · single-use`);
      actionBtn = el('button', {
        class: 'btn-chunky tone-lime small',
        disabled: Boolean(st.eggs.incubating),
        title: st.eggs.incubating ? tr('Un uovo è già in incubatrice', 'An egg is already incubating') : '',
        text: tr(`USA 1 UOVO (×${count})`, `HATCH 1 EGG (×${count})`),
        onClick: () => startIncubation(egg),
      });
    } else if (discovered) {
      statusText = tr('Già schiuso · sali di livello per ottenerne un altro', 'Already hatched · level up to earn another');
      actionBtn = el('button', {
        class: 'btn-chunky tone-dark small',
        disabled: true,
        text: tr('GIÀ USATO', 'USED'),
      });
    } else {
      statusText = tr(`Bloccato · sblocca al prossimo livello (o ComAir #${egg.command})`, `Locked · unlock on level up (or ComAir #${egg.command})`);
      actionBtn = el('button', {
        class: 'btn-chunky tone-dark small',
        disabled: true,
        text: tr(`LV ${st.level + 1} PER SBLOCCARE`, `REACH LV ${st.level + 1}`),
      });
    }

    detailSlot.replaceChildren(
      el(
        'div',
        { style: { textAlign: 'left', minWidth: 0, flex: 1 } },
        el('div', { style: { fontFamily: 'var(--font-display)', fontSize: '24px', lineHeight: '1', color: 'var(--yellow)' }, text: tr(egg) }),
        el('div', { style: { fontSize: '11px', opacity: 0.88 }, text: statusText }),
      ),
      actionBtn,
    );
  }

  const unsub = subscribe((st) => {
    paintLevelBanner(st);
    paintGrid(st);
    renderDetail();
  });
  addCleanup(unsub);

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-pantry' },
      topHud({ title: tr('UOVA', 'EGGS'), tone: 'pink', onBack: back, onPause }),
      levelBanner,
      incubatingSlot,
      grid,
      el('div', { class: 'room-bottom-bar' }, detailSlot),
      dockBar({ active: 'eggs', navigate, onPause }),
    ),
  );
  paintLevelBanner(s);
  paintGrid(s);
  renderDetail();
}

/* =====================================================================
 * INCUBATOR — rub the egg to hatch, cracks, personality inheritance
 * ===================================================================== */
export function renderIncubator(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const inc = getState().eggs.incubating;
  if (!inc) {
    navigate('eggs');
    return;
  }
  const egg = EGG_UNLOCKS.find((e) => e.id === inc.eggId) || EGG_UNLOCKS[0];
  let progress = inc.progress || 0;
  let rubbing = false;
  let lastRubAt = 0;
  let lastHelpBand = Math.floor(progress / 20);
  let hatching = false;

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const parentAvatar = createFurbyAvatar({ size: 115 });
  addCleanup(() => parentAvatar.destroy());

  const eggSlot = el('div', {});
  const progressFill = el('i', { style: { width: `${progress}%` } });
  const statusLine = el('div', { style: { fontWeight: 800, fontSize: '13px', textAlign: 'center' } });

  function paintEgg() {
    eggSlot.replaceChildren(svgEl(eggSvg({ colors: egg.colors, motif: egg.motif, size: 160, crack: Math.min(4, Math.floor(progress / 22)), golden: Boolean(egg.golden) })));
    statusLine.textContent = hatching
      ? tr('STA SCHIUDENDO!', 'HATCHING!')
      : tr(`Calore dell’uovo: ${Math.round(progress)}% — accarezzalo!`, `Egg warmth: ${Math.round(progress)}% — rub it!`);
  }

  const touchWrap = el('div', { class: 'incubator-egg-touch' }, eggSlot);

  function addWarmth(amount) {
    if (hatching || progress >= 100) return;
    progress = Math.min(100, progress + amount);
    progressFill.style.width = `${progress}%`;
    const band = Math.floor(progress / 20);
    update((d) => {
      if (d.eggs.incubating) {
        d.eggs.incubating.progress = progress;
        d.eggs.incubating.lastTick = Date.now();
      }
    });
    if (band > lastHelpBand) {
      lastHelpBand = band;
      send(366);
      parentAvatar.setMood('happy', 1800);
      paintEgg();
    }
    statusLine.textContent = tr(`Calore dell’uovo: ${Math.round(progress)}% — accarezzalo!`, `Egg warmth: ${Math.round(progress)}% — rub it!`);
    if (progress >= 100) hatch();
  }

  touchWrap.addEventListener('pointerdown', (ev) => {
    rubbing = true;
    touchWrap.classList.add('rubbing');
    touchWrap.setPointerCapture(ev.pointerId);
    addWarmth(1.5);
    lastRubAt = performance.now();
    void ev;
  });
  touchWrap.addEventListener('pointermove', (ev) => {
    if (!rubbing) return;
    ev.preventDefault();
    const now = performance.now();
    if (now - lastRubAt < 110) return;
    lastRubAt = now;
    playSfx('tap');
    addWarmth(2.0);
  });
  const stopRub = () => {
    rubbing = false;
    touchWrap.classList.remove('rubbing');
  };
  touchWrap.addEventListener('pointerup', stopRub);
  touchWrap.addEventListener('pointercancel', stopRub);

  function hatch() {
    if (hatching) return;
    hatching = true;
    playSfx('hatch');
    paintEgg();
    touchWrap.classList.add('hatch-pop');
    send(819);

    const parent = getState().furby;
    const validNames = FURBY_NAMES.filter((n) => n.selectable);
    const randomName = validNames[Math.floor(Math.random() * validNames.length)].id;
    const patternId = egg.patternId || (egg.golden ? 24 : parent.patternId);

    screenTimeout(addCleanup, () => {
      let newUid = null;
      update((d) => {
        d.eggs.incubating = null;
        const baby = addFurbling(d, {
          eggId: egg.id,
          nameId: randomName,
          patternId,
          personalityId: parent.personalityId,
          named: false,
          needs: { play: 65, spa: 60, juice: 65 },
          hatchedAt: Date.now(),
        });
        newUid = baby.uid;
      });
      addXp(50);
      navigate('naming', { target: 'furbling', uid: newUid });
    }, 750);
  }

  // Gentle passive warmth while the physical/virtual Furby sits on the egg.
  const sitTimer = setInterval(() => {
    if (!rubbing && !hatching) addWarmth(0.25);
  }, 1000);
  addCleanup(() => clearInterval(sitTimer));

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-pantry' },
      topHud({ title: tr('INCUBATRICE', 'EGG NEST'), tone: 'orange', onBack: back, onPause }),
      el(
        'div',
        { class: 'room-body' },
        el(
          'div',
          { class: 'incubator-stage' },
          el('div', { style: { fontFamily: 'var(--font-display)', fontSize: '30px', color: 'var(--yellow)', textShadow: '2px 2px 0 var(--ink)' }, text: tr(egg) }),
          touchWrap,
          el('div', { class: 'nest-cushion' }),
          el('div', { class: 'horizontal-progress' }, progressFill),
          statusLine,
          el('div', { style: { position: 'absolute', right: '4px', bottom: '12px' } }, parentAvatar.node),
        ),
      ),
    ),
  );
  paintEgg();
}

/* =====================================================================
 * FURBLING NURSERY
 * ===================================================================== */
export function renderNursery(ctx) {
  const { root, navigate, addCleanup, params } = ctx;
  const s = getState();
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const f = getActiveFurbling(s) || s.furblings[s.furblings.length - 1] || null;
  if (f && s.activeFurblingUid !== f.uid) {
    update((d) => {
      d.activeFurblingUid = f.uid;
    });
  }

  if (!f) {
    root.replaceChildren(
      el(
        'section',
        { class: 'screen screen-home' },
        el('div', { class: 'top-hud' }, backButton(() => navigate('home')), el('div', { style: { flex: 1 } }), pauseButton(onPause)),
        petSwitcherStrip({ navigate, emptyNursery: true }),
        el(
          'div',
          { style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '14px', padding: '24px', textAlign: 'center' } },
          svgEl(eggSvg({ size: 116, motif: 'triangles', colors: ['#111827', '#22d3ee', '#f472b6'] })),
          el('h2', { style: { fontFamily: 'var(--font-display)', fontSize: '38px', margin: 0, color: 'var(--yellow)' }, text: tr('LA NURSERY È VUOTA', 'THE NURSERY IS EMPTY') }),
          el('p', { text: tr('Fai schiudere un uovo oppure richiama un abitante da Furby City col dirigibile! Ogni Furbling resta qui finché non va in città.', 'Hatch an egg or call a resident back from Furby City with the zeppelin! Every Furbling stays here until moving to the city.') }),
          el('button', { class: 'btn-chunky tone-pink', text: tr('SCEGLI UN UOVO', 'PICK AN EGG'), onClick: () => navigate('eggs') }),
          el('button', { class: 'btn-chunky tone-cyan small', text: tr('VAI A FURBY CITY', 'GO TO FURBY CITY'), onClick: () => navigate('city') }),
        ),
      ),
    );
    return;
  }

  const uid = f.uid;
  const name = getNameById(f.nameId);
  const avg = (f.needs.play + f.needs.spa + f.needs.juice) / 3;
  let lastTap = 0;

  const avatar = createFurbyAvatar({
    size: 165,
    furbling: true,
    furblingUid: uid,
    hat: avg >= 45 ? 'donut' : null,
    onInteract: () => {
      const now = performance.now();
      if (now - lastTap < 320) {
        avatar.setMood('dizzy', 1600);
        send(775);
      } else {
        playSfx('pop');
        avatar.setMood('love', 1800);
        send(821);
        adjustFurblingNeed('play', 4, uid);
      }
      lastTap = now;
    },
  });
  addCleanup(() => avatar.destroy());

  const tubes = [
    needTube({ id: 'play', value: f.needs.play, color: '#ff9f1c', icon: 'play', label: tr('Minigiochi', 'Play'), onClick: () => navigate('games') }),
    needTube({ id: 'spa', value: f.needs.spa, color: '#fde047', icon: 'soap', label: 'Spa', onClick: () => navigate('spa') }),
    needTube({ id: 'juice', value: f.needs.juice, color: '#84ff00', icon: 'juice', label: 'Juice Bar', onClick: () => navigate('juice') }),
  ];

  const unsub = subscribe((st) => {
    const cur = getFurblingById(uid, st);
    if (!cur) return;
    tubes[0].updateValue(cur.needs.play);
    tubes[1].updateValue(cur.needs.spa);
    tubes[2].updateValue(cur.needs.juice);
  });
  addCleanup(unsub);

  const personality = getPersonalityById(f.personalityId);

  const wallEl = el(
    'div',
    { class: 'home-room-wall' },
    el('div', { class: 'home-avatar-zone', style: { width: '168px', height: '168px' } }, avatar.node),
    el('button', {
      class: 'escalator-btn',
      style: { position: 'absolute', right: '48px', bottom: '-18px', width: '185px' },
      'aria-label': tr('Scala mobile per Furby City', 'Escalator to Furby City'),
      title: tr('Spedisci questo Furbling a Furby City', 'Send this Furbling to Furby City'),
      onClick: () => {
        playSfx('tap');
        sendFurblingToCity(uid, () => navigate('city'));
      },
      html: escalatorSvg(180),
    }),
    el('button', {
      class: 'escalator-btn',
      style: { position: 'absolute', right: '-2px', bottom: '70px', width: '82px' },
      'aria-label': 'Spa',
      onClick: () => {
        playSfx('tap');
        navigate('spa');
      },
      html: spaCouchSvg(82),
    }),
  );
  applySlideClass(wallEl, params?.slideDir);
  bindPetNavigation(wallEl, { navigate, addCleanup });

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-home' },
      el(
        'div',
        { class: 'top-hud home-top-overlay' },
        el('button', { class: 'icon-btn-pause', style: { background: 'rgba(255,255,255,.75)' }, 'aria-label': tr('Pausa', 'Pause'), onClick: onPause }, el('span'), el('span')),
        el(
          'button',
          {
            class: 'chevron-wrap tone-pink right-flat',
            style: { flex: 1, textAlign: 'left', cursor: 'pointer' },
            title: tr('Cambia nome al Furbling', 'Rename Furbling'),
            'aria-label': tr('Cambia nome al Furbling', 'Rename Furbling'),
            onClick: () => {
              playSfx('tap');
              navigate('naming', { target: 'furbling', uid });
            },
          },
          el('div', { class: 'chevron-outer' }, el('div', { class: 'chevron-inner' },
            el('span', { html: personalityArt(personality.id, 26), style: { display: 'inline-flex' } }),
            el('div', { style: { minWidth: 0, lineHeight: '1' } },
              el('div', { class: 'chevron-title', text: name.upper }),
              el('div', { class: 'chevron-sub', text: tr(name) })))),
        ),
      ),
      wallEl,
      petSwitcherStrip({ navigate }),
      el('div', { class: 'home-needs', style: { paddingLeft: '22px', paddingRight: '22px' } }, tubes),
      dockBar({ active: 'nursery', navigate, onPause }),
    ),
  );
}

/* =====================================================================
 * JUICE BAR — faithful to original screenshot (teal houndstooth + blender)
 * ===================================================================== */
function blenderSvg({ liquidColor = '#67e8f9', fillRatio = 0, blending = false }) {
  const liquidTop = 222 - fillRatio * 125;
  return `<svg viewBox="0 0 210 350" width="210" height="350" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <clipPath id="jar-clip"><path d="M76 70 L40 88 L74 108 L80 228 L166 228 L156 68Z"/></clipPath>
      <linearGradient id="base-gold" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#d97706"/><stop offset="30%" stop-color="#fbbf24"/>
        <stop offset="60%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#fde047"/>
      </linearGradient>
      <linearGradient id="glass-shine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#e0f2fe" stop-opacity=".55"/><stop offset="30%" stop-color="#ffffff" stop-opacity=".15"/>
        <stop offset="80%" stop-color="#ffffff" stop-opacity=".28"/><stop offset="100%" stop-color="#94a3b8" stop-opacity=".45"/>
      </linearGradient>
    </defs>
    <!-- Handle -->
    <path d="M160 118 H192 C200 118 200 130 192 130 H165 M168 184 H192 C200 184 200 196 192 196 H170" fill="none" stroke="#120a24" stroke-width="12" stroke-linejoin="round"/>
    <path d="M160 118 H192 C200 118 200 130 192 130 H165 M168 184 H192 C200 184 200 196 192 196 H170" fill="none" stroke="#e2e8f0" stroke-width="7" stroke-linejoin="round"/>
    <g class="blender-jar-group">
      <!-- Liquid inside clipped jar -->
      <g clip-path="url(#jar-clip)">
        <rect class="blender-liquid" x="30" y="${liquidTop}" width="150" height="${240 - liquidTop}" fill="${liquidColor}" opacity=".82"/>
        ${fillRatio > 0 ? `<ellipse cx="120" cy="${liquidTop}" rx="62" ry="${blending ? 12 : 5}" fill="#ffffff" opacity=".35"/>` : ''}
        ${blending ? `<path d="M60 ${liquidTop + 30} Q120 ${liquidTop - 10} 180 ${liquidTop + 30} Q120 ${liquidTop + 70} 60 ${liquidTop + 30}" fill="#ffffff" opacity=".25"/>` : ''}
      </g>
      <!-- Jar glass -->
      <path d="M76 64 L32 84 L70 106 L78 234 L170 234 L160 62Z" fill="url(#glass-shine)" stroke="#120a24" stroke-width="4" stroke-linejoin="round"/>
      <path d="M84 104 L89 212" stroke="#ffffff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <!-- Grey tilted lid -->
      <g transform="rotate(18 116 52)">
        <path d="M78 50 C78 12 150 12 152 50 L158 66 H72Z" fill="#57534e" stroke="#120a24" stroke-width="4"/>
        <ellipse cx="115" cy="66" rx="46" ry="11" fill="#78716c" stroke="#f59e0b" stroke-width="4"/>
      </g>
    </g>
    <!-- Collar -->
    <path d="M72 232 H174 L178 248 H68Z" fill="#44403c" stroke="#120a24" stroke-width="4"/>
    <!-- Yellow trapezoid base -->
    <path d="M68 246 L54 336 Q52 346 66 346 H194 Q206 346 202 336 L178 246Z" fill="url(#base-gold)" stroke="#120a24" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M84 256 L74 332 M162 256 L182 334" stroke="#fde047" stroke-width="5" opacity=".45" stroke-linecap="round"/>
    <!-- Spiral button -->
    <circle cx="130" cy="294" r="33" fill="#0f172a" stroke="#120a24" stroke-width="3"/>
    <circle cx="130" cy="294" r="28" fill="#22d3ee" stroke="#a5f3fc" stroke-width="3"/>
    <path d="M130 294 m0 -2 a3 3 0 1 1 -3 3 a6 6 0 1 1 6 -6 a10 10 0 1 1 -10 10 a14 14 0 1 1 14 -14 a18 18 0 1 1 -18 18 a21 21 0 1 1 21 -21"
      fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round" style="transform-origin: 130px 294px; ${blending ? 'animation: radar-spin .5s linear infinite;' : ''}"/>
  </svg>`;
}

const JUICE_META = {
  water: { juicePrice: 0, color: '#38bdf8' },
  icecubes: { juicePrice: 0, color: '#e0f2fe' },
  cake: { juicePrice: 80, color: '#c084fc' },
  banana: { juicePrice: 20, color: '#fde047' },
  strawberry: { juicePrice: 15, color: '#f43f5e' },
  icecream: { juicePrice: 25, color: '#bae6fd' },
  cookie: { juicePrice: 20, color: '#7c2d12' },
  lemon: { juicePrice: 10, color: '#fef08a' },
  minttea: { juicePrice: 15, color: '#34d399' },
  chili: { juicePrice: 15, color: '#ef4444' },
  candy: { juicePrice: 10, color: '#f9a8d4' },
  wasabi: { juicePrice: 15, color: '#84cc16' },
};
const JUICE_ITEMS = ['water', 'icecubes', 'cake', 'banana', 'strawberry', 'icecream', 'cookie', 'lemon', 'minttea', 'chili', 'candy', 'wasabi']
  .map((id) => PANTRY_ITEMS.find((p) => p.id === id))
  .filter(Boolean)
  .map((item) => ({ ...item, ...JUICE_META[item.id] }));

export function renderJuice(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const uid = getActiveFurbling()?.uid || getState().furblings[0]?.uid || null;
  if (!uid) {
    navigate('nursery');
    return;
  }
  let ingredients = [];
  let busy = false;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  const avatar = createFurbyAvatar({ size: 185, furbling: true, furblingUid: uid });
  addCleanup(() => avatar.destroy());

  const blenderWrap = el('div', { class: 'blender-wrap', role: 'button', tabIndex: '0', 'aria-label': tr('Frulla!', 'Blend!') });
  const slotsHud = el('div', { class: 'juice-slots-hud' });
  const totalChip = el('div', { class: 'juice-total-chip' });
  const hint = el('div', { class: 'personality-chip', style: { position: 'absolute', top: '8px', left: '50%', transform: 'translateX(-50%)', zIndex: 6, whiteSpace: 'nowrap' } });

  const totalCost = () => ingredients.reduce((sum, ing) => sum + ing.juicePrice, 0);

  function mixColor() {
    if (!ingredients.length) return '#67e8f9';
    const rgb = [0, 0, 0];
    for (const ing of ingredients) {
      const hex = ing.color.replace('#', '');
      rgb[0] += parseInt(hex.slice(0, 2), 16);
      rgb[1] += parseInt(hex.slice(2, 4), 16);
      rgb[2] += parseInt(hex.slice(4, 6), 16);
    }
    return `rgb(${rgb.map((v) => Math.round(v / ingredients.length)).join(',')})`;
  }

  function paintBlender(blending = false) {
    const cost = totalCost();
    blenderWrap.innerHTML = blenderSvg({ liquidColor: mixColor(), fillRatio: ingredients.length / 3.4 + (blending ? 0.1 : 0), blending });
    blenderWrap.classList.toggle('blending', blending);
    slotsHud.replaceChildren(
      ...ingredients.map((ing) => el('div', { class: 'juice-slot', html: itemArtSvg(ing.id, 34), title: tr(ing) })),
    );
    totalChip.textContent = ingredients.length === 0 ? '' : cost === 0 ? tr('GRATIS', 'FREE') : `${tr('Totale', 'Total')}: F${cost}`;
    totalChip.className = `juice-total-chip ${ingredients.length === 0 ? 'is-hidden' : cost === 0 ? 'is-free' : ''}`;
    hint.textContent = busy
      ? tr('Frullando…', 'Blending…')
      : ingredients.length === 0
        ? tr('Scegli 1–3 ingredienti (Acqua e Ghiaccio gratis!)', 'Pick 1–3 ingredients (Water & Ice are free!)')
        : tr('Tocca la spirale per frullare!', 'Tap the spiral to blend!');
  }

  function addIngredient(item) {
    if (busy) return;
    if (ingredients.length >= 3) {
      showToast(tr('Il frullatore è pieno! Frulla o svuota.', 'The blender is full! Blend or empty it.'), 'info');
      return;
    }
    if (totalCost() + item.juicePrice > getState().furbucks) {
      playSfx('error');
      showToast(tr(`Servono ${item.juicePrice} Furbucks in più! Prova Acqua o Ghiaccio GRATIS.`, `You need ${item.juicePrice} more Furbucks! Try FREE Water or Ice.`), 'error', 2800);
      return;
    }
    // No charge yet: Furbucks are spent only after confirming the blend.
    playSfx('pop');
    ingredients.push(item);
    paintBlender();
  }

  function requestBlend() {
    if (busy) return;
    if (!ingredients.length) {
      showToast(tr('Metti prima qualche ingrediente nella caraffa!', 'Add some ingredients to the jar first!'), 'info');
      return;
    }
    const cost = totalCost();
    const batch = [...ingredients];
    if (cost > 0) {
      confirmSpend({
        title: tr('FRULLARE IL FRAPPÈ?', 'BLEND SMOOTHIE?'),
        itemName: batch.map((ing) => tr(ing)).join(' + '),
        artKey: batch[0].id,
        cost,
        actionIt: 'FRULLA',
        actionEn: 'BLEND',
        onConfirm: () => doBlend(batch, cost),
      });
      return;
    }
    doBlend(batch, 0);
  }

  async function doBlend(batch, paidCost) {
    if (busy) return;
    busy = true;
    paintBlender(true);
    playSfx('blend');
    if (paidCost > 0) floatReward(screenEl, `−F${paidCost}`, 68, 32);
    await new Promise((r) => setTimeout(r, 1300));
    paintBlender(false);

    const personality = getPersonalityById(getFurblingById(uid)?.personalityId ?? 0);
    let score = 0;
    for (const ing of batch) {
      if (personality.foodLikes.some((f) => ing.en.toLowerCase().includes(f.toLowerCase()))) score += 2;
      if (personality.foodDislikes.some((f) => ing.en.toLowerCase().includes(f.toLowerCase()))) score -= 3;
      if (['sweet', 'like', 'cold', 'refreshing'].includes(ing.flavor)) score += 1;
      if (['spicy', 'sour'].includes(ing.flavor)) score -= 0.5;
      if (['dislike', 'spitting', 'vomit'].includes(ing.flavor)) score -= 3;
    }

    playSfx('chomp');
    const cmd = foodCommand(score >= 1 ? 'like' : 'dislike', 'glug');
    send(cmd);

    if (score >= 2) {
      avatar.setMood('love', 2600);
      avatar.say('Doo-ay!', tr('Buonissimo! Lo adoro!', 'Delicious! Love it!'));
      adjustFurblingNeed('juice', 30, uid);
      send(822);
      addXp(8);
    } else if (score >= 0) {
      avatar.setMood('happy', 2400);
      avatar.say('Ee-tay!', tr('Niente male! Glug glug!', 'Pretty good! Glug glug!'));
      adjustFurblingNeed('juice', 20, uid);
      send(821);
      addXp(4);
    } else {
      avatar.setMood('angry', 2400);
      avatar.say('Boo!', tr('Bleah! Troppo strano!', 'Yuck! Too weird!'));
      adjustFurblingNeed('juice', 8, uid);
      send(774);
    }

    if ((getFurblingById(uid)?.needs.juice ?? 0) >= 100) {
      addFurbucks(25);
      floatReward(screenEl, '+25 F!', 50, 45);
      playSfx('coin');
    }

    screenTimeout(addCleanup, () => {
      ingredients = [];
      busy = false;
      paintBlender();
    }, 900);
  }

  blenderWrap.addEventListener('click', requestBlend);
  blenderWrap.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      requestBlend();
    }
  });

  const shelf = createSlantedShelf(
    JUICE_ITEMS.map((item) =>
      el(
        'button',
        {
          class: 'shelf-item',
          role: 'listitem',
          title: `${tr(item)} · ${item.juicePrice === 0 ? tr('GRATIS', 'FREE') : `F${item.juicePrice}`}`,
          onClick: () => addIngredient(item),
        },
        el('span', { class: 'food-emoji', html: itemArtSvg(item.id, 42) }),
        el('span', { class: `price-tag ${item.juicePrice === 0 ? 'free' : ''}`, text: item.juicePrice === 0 ? tr('GRATIS', 'FREE') : `F${item.juicePrice}` }),
      ),
    ),
    { ariaLabel: tr('Ingredienti Juice Bar', 'Juice Bar ingredients') },
  );

  const screenEl = el(
    'section',
    { class: 'screen bg-teal-hound' },
    topHud({ title: 'JUICE BAR', tone: 'orange', onBack: back, onPause }),
    shelf.node,
    el(
      'div',
      { class: 'juice-stage' },
      hint,
      totalChip,
      slotsHud,
      el('div', { class: 'juice-furbling-peek' }, avatar.node),
      blenderWrap,
      el('div', { class: 'juice-counter' }),
      el('button', {
        class: 'btn-chunky tone-dark small',
        style: { position: 'absolute', bottom: '12px', left: '12px', zIndex: 7, fontSize: '16px', padding: '3px 10px' },
        text: tr('SVUOTA', 'EMPTY'),
        onClick: () => {
          if (busy || !ingredients.length) return;
          playSfx('tap');
          ingredients = [];
          paintBlender();
        },
      }),
    ),
  );
  root.replaceChildren(screenEl);
  paintBlender();
}

/* =====================================================================
 * SPA — 3-step pampering with personality likes / dislikes
 * ===================================================================== */
const SPA_ITEMS = [
  { id: 'mud', en: 'Mud', it: 'Fango', icon: '🟤' },
  { id: 'duck', en: 'Duck scrubber', it: 'Paperella spazzola', icon: '🦆' },
  { id: 'puff', en: 'Body puff', it: 'Soffione da bagno', icon: '🧽' },
  { id: 'honey', en: 'Honey', it: 'Miele', icon: '🍯' },
  { id: 'mic', en: 'Microphone', it: 'Microfono', icon: '🎤' },
  { id: 'glitter', en: 'Glitter', it: 'Glitter', icon: '✨' },
  { id: 'candy', en: 'Cotton candy', it: 'Zucchero filato', icon: '🍭' },
  { id: 'ketchup', en: 'Ketchup', it: 'Ketchup', icon: '🍅' },
  { id: 'dryer', en: 'Hair dryer', it: 'Asciugacapelli', icon: '💨' },
  { id: 'shaver', en: 'Electric shaver', it: 'Rasoio elettrico', icon: '🪒' },
  { id: 'hairspray', en: 'Hairspray', it: 'Lacca', icon: '💇' },
  { id: 'comb', en: 'Comb', it: 'Pettine', icon: '💈' },
  { id: 'swatter', en: 'Fly swatter', it: 'Acchiappamosche', icon: '🏸' },
  { id: 'toiletroll', en: 'Toilet roll', it: 'Carta igienica', icon: '🧻' },
  { id: 'banana', en: 'Banana skin', it: 'Buccia di banana', icon: '🍌' },
  { id: 'toothpaste', en: 'Toothpaste', it: 'Dentifricio', icon: '🪥' },
];

export function renderSpa(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const uid = getActiveFurbling()?.uid || getState().furblings[0]?.uid || null;
  if (!uid) {
    navigate('nursery');
    return;
  }
  const steps = [
    { it: '1. LAVA', en: '1. WASH', pool: ['mud', 'duck', 'puff', 'honey', 'toothpaste', 'banana', 'ketchup', 'toiletroll'] },
    { it: '2. COCCOLE', en: '2. PAMPER', pool: ['mic', 'glitter', 'candy', 'swatter', 'shaver', 'comb', 'honey', 'puff'] },
    { it: '3. STILE', en: '3. STYLE', pool: ['dryer', 'hairspray', 'glitter', 'comb', 'shaver', 'candy', 'banana', 'toiletroll'] },
  ];
  let stepIdx = 0;
  let happiness = 0;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const avatar = createFurbyAvatar({ size: 185, furbling: true, furblingUid: uid });
  addCleanup(() => avatar.destroy());

  const stepsBar = el('div', { class: 'spa-steps' });
  const itemsGrid = el('div', { class: 'spa-items-grid' });
  const statusText = el('div', { style: { textAlign: 'center', fontWeight: 800, fontSize: '13px', minHeight: '20px' } });

  function matches(list, item) {
    return list.some((name) => name.toLowerCase().replace('hairdryer', 'hair dryer') === item.en.toLowerCase());
  }

  function paint() {
    stepsBar.replaceChildren(
      ...steps.map((st, i) =>
        el('span', { class: `spa-step-pill ${i === stepIdx ? 'active' : i < stepIdx ? 'done' : ''}`, text: i < stepIdx ? '✓' : tr(st.it, st.en) }),
      ),
    );
    if (stepIdx >= steps.length) {
      itemsGrid.replaceChildren(
        el('div', { style: { gridColumn: '1 / -1', textAlign: 'center', padding: '18px' } },
          el('div', { style: { fontFamily: 'var(--font-display)', fontSize: '36px', color: 'var(--yellow)', textShadow: '2px 2px 0 var(--ink)' }, text: tr('SPLENDENTE!', 'GORGEOUS!') }),
          el('button', { class: 'btn-chunky tone-lime', text: tr('TORNA ALLA NURSERY', 'BACK TO NURSERY'), onClick: () => navigate('nursery') })),
      );
      return;
    }
    const pool = steps[stepIdx].pool.map((id) => SPA_ITEMS.find((it) => it.id === id));
    itemsGrid.replaceChildren(
      ...pool.map((item) =>
        el(
          'button',
          { class: 'spa-item', onClick: () => applyItem(item) },
          el('span', { html: itemArtSvg(item.id === 'candy' ? 'candyfloss' : item.id, 38) }),
          el('span', { text: tr(item) }),
        ),
      ),
    );
  }

  function applyItem(item) {
    if (stepIdx >= steps.length) return;
    const personality = getPersonalityById(getFurblingById(uid)?.personalityId ?? 0);
    if (matches(personality.spaLikes, item)) {
      happiness += 2;
      playSfx('success');
      avatar.setMood('love', 2000);
      statusText.textContent = tr(`Adora ${item.it.toLowerCase()}!`, `Loves ${item.en.toLowerCase()}!`);
      send(821);
    } else if (matches(personality.spaDislikes, item)) {
      happiness -= 1;
      playSfx('error');
      avatar.setMood('angry', 2000);
      statusText.textContent = tr(`Oh no, non gli piace ${item.it.toLowerCase()}!`, `Oh no, dislikes ${item.en.toLowerCase()}!`);
      send(774);
    } else {
      happiness += 1;
      playSfx('water');
      avatar.setMood('happy', 2000);
      statusText.textContent = tr('Che relax!', 'So relaxing!');
      send(866);
    }
    const sparkle = el('div', { class: 'sparkle-burst' });
    avatar.node.append(sparkle);
    setTimeout(() => sparkle.remove(), 800);

    stepIdx++;
    if (stepIdx >= steps.length) {
      const gain = happiness >= 4 ? 100 : happiness >= 2 ? 65 : 35;
      adjustFurblingNeed('spa', gain, uid);
      const fb = happiness >= 4 ? 35 : 20;
      addFurbucks(fb);
      addXp(25);
      playSfx('coin');
      floatReward(screenEl, `+${fb} F!`, 50, 38);
      statusText.textContent = tr(`Trattamento Spa completato! +${fb} Furbucks`, `Spa treatment complete! +${fb} Furbucks`);
    }
    paint();
  }

  const screenEl = el(
    'section',
    { class: 'screen', style: { background: 'radial-gradient(circle at 50% 30%, #831843, #2e1065 75%)' } },
    topHud({ title: 'SPA', tone: 'pink', onBack: back, onPause }),
    stepsBar,
    el('div', { class: 'spa-lounger' },
      el('div', { class: 'spa-lounger-avatar' }, avatar.node),
      el('div', { class: 'spa-lounger-couch', html: spaCouchSvg(250) }),
    ),
    statusText,
    itemsGrid,
    el('div', { style: { marginTop: 'auto', padding: '10px', fontSize: '11.5px', textAlign: 'center', color: '#fbcfe8', fontWeight: 800 },
      text: tr('Ogni personalità ha gusti diversi: scopri cosa ama il tuo Furbling!', 'Each personality has different tastes: find out what your Furbling loves!') }),
  );
  root.replaceChildren(screenEl);
  paint();
}

export { FUR_PATTERNS };
