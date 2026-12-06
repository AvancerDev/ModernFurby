import { getState, update, subscribe, tr, addFurbucks, addXp, adjustNeed, clampStat } from '../../state/store.js';
import { session } from '../../comair/session.js';
import { getNameById, getPersonalityById, BOOM_PERSONALITIES, MEDICINE_INGREDIENTS, ILLNESSES, checkCure } from '../../data/boom-data.js';
import { PANTRY_ITEMS, FOOD_FLAVORS, FOOD_TEXTURES } from '../../data/commands.js';
import { escalatorSvg, iconSvg } from '../art.js';
import { screenTimeout } from '../dom.js';
import { itemArtSvg, itemArtInner, personalityArt } from '../item-art.js';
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
  jumpToPet,
} from '../dom.js';
import { gestureSign } from '../orientation.js';

const send = (cmd, opts) => session.send(cmd, opts).catch(() => {});

function careComplete(screenEl, { need, fb, xp, title }) {
  if (need) adjustNeed(need, 100);
  addFurbucks(fb);
  addXp(xp);
  playSfx('coin');
  floatReward(screenEl, `+${fb} F  +${xp} XP`, 50, 42);
  showToast(title, 'furbucks');
}

function openPersonalityPicker() {
  const current = getState().furby.personalityId;
  const body = el(
    'div',
    {},
    el('h2', { text: tr('PERSONALITÀ', 'PERSONALITY') }),
    el('p', { text: tr('Come si comporta oggi il tuo Furby Boom?', 'How is your Furby Boom feeling today?') }),
    el(
      'div',
      { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' } },
      BOOM_PERSONALITIES.filter((p) => p.id >= 1 && p.id <= 5).map((p) =>
        el('button', {
          class: `cmd-mini-btn ${p.id === current ? 'is-current' : ''}`,
          style: p.id === current ? { borderColor: '#fde047', background: 'rgba(253,224,71,.2)' } : null,
          onClick: () => {
            playSfx('success');
            update((s) => {
              s.furby.personalityId = p.id;
            });
            if (p.forceCommand) send(p.forceCommand);
            modal.close();
            showToast(`${tr(p)}!`, 'success');
          },
        }, el('div', { html: personalityArt(p.id, 36) }), el('div', { text: tr(p) }), el('small', { style: { opacity: 0.7 }, text: `#${p.forceCommand}` })),
      ),
    ),
  );
  const modal = showModal(body);
}

/* =====================================================================
 * HOME HUB — Boom room with 4 neon need tubes
 * ===================================================================== */
export function renderHome(ctx) {
  const { root, navigate, addCleanup, params } = ctx;
  const s = getState();
  const name = getNameById(s.furby.nameId);
  let lastTap = 0;
  let touchStartY = null;

  const avatar = createFurbyAvatar({
    size: 178,
    hat: s.level >= 3 ? 'donut' : null,
    onInteract: (ev) => {
      if (touchStartY !== null && (touchStartY - ev.clientY) * gestureSign() > 55) {
        touchStartY = null;
        playSfx('pop');
        avatar.setMood('dizzy', 1800);
        avatar.say('Oo-tye nah-bah!', tr('Sottosopra!', 'Upside down!'));
        send(2);
        addXp(2);
        return;
      }
      const now = performance.now();
      if (now - lastTap < 320) {
        playSfx('pop');
        avatar.setMood('happy', 2000);
        avatar.say('Dah loo-loo!', tr('Che scherzone! Ah ah!', 'Big joke! Ha ha!'));
        send(863);
        addXp(2);
      } else {
        playSfx('tap');
        avatar.setMood('love', 1800);
        avatar.say('Kah toh-loo oo-nye.', tr('Tu mi piaci.', 'Me like you.'));
        send(866);
        addXp(1);
      }
      lastTap = now;
    },
  });
  avatar.node.addEventListener('pointerdown', (ev) => {
    touchStartY = ev.clientY;
  });
  addCleanup(() => avatar.destroy());

  if (s.furby.sick) avatar.setMood('sick', 0);

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const onScan = () => navigate('scan', { mode: s.mode === 'virtual' ? 'virtual' : 'physical', auto: true });

  const personality = getPersonalityById(s.furby.personalityId);
  const personalityChip = el('button', {
    class: 'personality-chip',
    title: tr('Cambia personalità', 'Change personality'),
    onClick: () => {
      playSfx('tap');
      openPersonalityPicker();
    },
  }, el('span', { html: personalityArt(personality.id, 22), style: { display: 'inline-flex' } }), el('span', { text: tr(personality) }));

  const tubes = [
    needTube({ id: 'food', value: s.furby.needs.food, color: '#ff9f1c', icon: 'pantry', label: tr('Dispensa', 'Pantry'), onClick: () => navigate('pantry') }),
    needTube({ id: 'shower', value: s.furby.needs.shower, color: '#22d3ee', icon: 'shower', label: tr('Doccia', 'Shower'), onClick: () => navigate('shower') }),
    needTube({ id: 'health', value: s.furby.needs.health, color: '#84ff00', icon: 'sickbay', label: tr('Infermeria', 'Sickbay'), onClick: () => navigate('sickbay') }),
    needTube({ id: 'toilet', value: s.furby.needs.toilet, color: '#ec4899', icon: 'toilet', label: tr('Bagno', 'Toilet'), onClick: () => navigate('poop') }),
  ];

  const xpFill = el('i', { style: { width: `${s.xp}%` } });
  const levelLabel = el('span', { class: 'xp-level', text: `LV ${s.level}` });

  const unsub = subscribe((st) => {
    tubes[0].updateValue(st.furby.needs.food);
    tubes[1].updateValue(st.furby.needs.shower);
    tubes[2].updateValue(st.furby.needs.health);
    tubes[3].updateValue(st.furby.needs.toilet);
    xpFill.style.width = `${st.xp}%`;
    levelLabel.textContent = `LV ${st.level}`;
  });
  addCleanup(unsub);

  const modePill = el('button', {
    class: `status-pill ${s.mode !== 'none' ? 'on' : ''}`,
    style: { position: 'absolute', left: '8px', top: 'calc(60px + var(--safe-top, 0px))', zIndex: 15, cursor: 'pointer' },
    text: s.mode === 'physical' ? '● FURBY REALE' : s.mode === 'virtual' ? '● VIRTUALE' : '○ OFFLINE',
    onClick: onScan,
  });

  const wallEl = el(
      'div',
      { class: 'home-room-wall' },
      el('div', { class: 'home-avatar-zone' }, avatar.node),
      el(
        'button',
        {
          class: 'escalator-btn',
          style: { position: 'absolute', right: '44px', bottom: '-18px', width: '190px' },
          'aria-label': tr('Vai alla Nursery e Furby City', 'Go to Nursery & Furby City'),
          onClick: () => {
            playSfx('tap');
            const st = getState();
            if (st.furblings.length > 0) jumpToPet(st.furblings[st.furblings.length - 1].uid, navigate);
            else navigate(st.eggs.incubating ? 'incubator' : 'eggs');
          },
          html: escalatorSvg(185),
        },
      ),
      el(
        'button',
        {
          class: 'escalator-btn',
          style: { position: 'absolute', right: '-2px', bottom: '96px', width: '76px' },
          'aria-label': tr('Minigiochi', 'Mini-games'),
          title: tr('Minigiochi', 'Mini-games'),
          onClick: () => {
            playSfx('tap');
            navigate('games');
          },
          html: `<svg viewBox="0 0 80 70" width="72" height="63"><rect x="8" y="20" width="64" height="36" rx="14" fill="#a3e635" stroke="#120a24" stroke-width="4"/><path d="M24 30 v16 M16 38 h16" stroke="#120a24" stroke-width="5" stroke-linecap="round"/><circle cx="54" cy="33" r="4" fill="#ec4899" stroke="#120a24" stroke-width="2.5"/><circle cx="62" cy="42" r="4" fill="#22d3ee" stroke="#120a24" stroke-width="2.5"/><path d="M30 20 C30 6 52 6 50 16" fill="none" stroke="#120a24" stroke-width="3.5"/></svg>`,
        },
      ),
    );
  applySlideClass(wallEl, params?.slideDir);
  bindPetNavigation(wallEl, { navigate, addCleanup });

  const screenEl = el(
    'section',
    { class: 'screen screen-home' },
    el(
      'div',
      { class: 'top-hud home-top-overlay' },
      el('div', { style: { width: '52px', flexShrink: 0, display: 'flex', justifyContent: 'center' } },
        el('button', { class: 'icon-btn-pause', style: { background: 'rgba(255,255,255,.75)' }, 'aria-label': tr('Pausa', 'Pause'), onClick: onPause }, el('span'), el('span'))),
      el(
        'div',
        { class: 'chevron-wrap tone-cyan right-flat' },
        el('div', { class: 'chevron-outer' }, el('div', { class: 'chevron-inner' },
          svgEl(iconSvg('mic', 24)),
          el('div', { style: { minWidth: 0, lineHeight: '1' } },
            el('div', { class: 'chevron-title', text: name.upper }),
            el('div', { class: 'chevron-sub', text: tr(name) })))),
      ),
    ),
    modePill,
    wallEl,
    petSwitcherStrip({ navigate }),
    el(
      'div',
      { class: 'xp-bar-wrap' },
      levelLabel,
      el('div', { class: 'xp-bar' }, xpFill),
      personalityChip,
    ),
    el('div', { class: 'home-needs' }, tubes),
    dockBar({ active: 'home', navigate, onScan, onPause }),
  );

  root.replaceChildren(screenEl);
}

/* =====================================================================
 * SHOWER — green triangle tiles, shower head, temp & pressure levers
 * ===================================================================== */
export function renderShower(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const s = getState();
  const pref = s.furby.showerPref;
  let temp = 0.5;
  let pressure = 0.5;
  let waterOn = false;
  let cleanProgress = Math.min(85, s.furby.needs.shower * 0.4);
  let lastTempCmdAt = 0;
  let lastStrokeAt = 0;
  let completed = false;

  send(375, { animate: false });

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  const avatar = createFurbyAvatar({ size: 190 });
  addCleanup(() => avatar.destroy());

  const stream = el('div', { class: 'water-stream' });
  for (let i = 0; i < 26; i++) {
    stream.append(
      el('i', {
        class: 'water-drop',
        style: {
          left: `${8 + Math.random() * 84}%`,
          animationDuration: `${0.38 + Math.random() * 0.3}s`,
          animationDelay: `${-Math.random()}s`,
        },
      }),
    );
  }

  const tempDial = el('div', { class: 'temp-dial', title: tr('Indicatore temperatura', 'Temperature indicator') }, el('div', { class: 'dial-face' }));
  const hintText = el('span', { text: tr('Apri l’acqua e strofina il Furby!', 'Turn the water on and scrub Furby!') });
  const progressFill = el('i', { style: { width: `${cleanProgress}%` } });
  const waterBtn = el('button', {
    class: 'btn-chunky tone-cyan',
    text: tr('APRI ACQUA', 'WATER ON'),
  });

  function makeLever(label, initial, className, onUpdate) {
    const knob = el('div', { class: 'lever-knob', style: { top: `${(1 - initial) * 100}%` } });
    const track = el('div', { class: `lever-track ${className}` }, knob);
    let dragging = false;
    const updateFromEvent = (ev) => {
      const rect = track.getBoundingClientRect();
      const ratio = gestureSign() < 0 ? (ev.clientY - rect.top) / rect.height : (rect.bottom - ev.clientY) / rect.height;
      const val = clampStat(ratio * 100) / 100;
      knob.style.top = `${(1 - val) * 100}%`;
      onUpdate(val);
    };
    track.addEventListener('pointerdown', (ev) => {
      dragging = true;
      track.setPointerCapture(ev.pointerId);
      updateFromEvent(ev);
      playSfx('tap');
    });
    track.addEventListener('pointermove', (ev) => {
      if (dragging) updateFromEvent(ev);
    });
    track.addEventListener('pointerup', () => {
      dragging = false;
    });
    track.addEventListener('pointercancel', () => {
      dragging = false;
    });
    const iconName = className ? 'droplet' : 'thermometer';
    return el('div', { class: `shower-lever-col ${className ? 'right' : 'left'}` }, el('span', { class: 'lever-label', style: { display: 'inline-flex', alignItems: 'center', gap: '3px' }, html: itemArtSvg(iconName, 18) + `<span>${label}</span>` }), track);
  }

  const tempDiff = () => temp - pref.temp;

  function checkWaterComfort() {
    if (!waterOn) return;
    const now = Date.now();
    const diff = tempDiff();
    if (Math.abs(diff) > 0.2) {
      tempDial.className = `temp-dial ${diff > 0 ? 'hot' : 'cold'}`;
      hintText.textContent = diff > 0 ? tr('Troppo calda! Abbassa la temperatura.', 'Too hot! Lower the temperature.') : tr('Troppo fredda! Alza la temperatura.', 'Too cold! Raise the temperature.');
      avatar.setMood(diff > 0 ? 'angry' : 'sick', 1800);
      if (now - lastTempCmdAt > 3500) {
        lastTempCmdAt = now;
        send(diff > 0 ? 727 : 728);
      }
    } else {
      tempDial.className = 'temp-dial';
      hintText.textContent = tr('Temperatura perfetta! Strofina il pelo.', 'Perfect temperature! Scrub the fur.');
      if (now - lastTempCmdAt > 5000) {
        lastTempCmdAt = now;
        send(729);
      }
    }
  }

  const tempLever = makeLever('TEMP', temp, '', (v) => {
    temp = v;
    checkWaterComfort();
  });
  const pressLever = makeLever('JET', pressure, 'pressure', (v) => {
    pressure = v;
    stream.style.transform = `translateX(-50%) scaleX(${0.55 + v * 0.7})`;
  });

  waterBtn.addEventListener('click', () => {
    waterOn = !waterOn;
    stream.classList.toggle('on', waterOn);
    waterBtn.textContent = waterOn ? tr('CHIUDI ACQUA', 'WATER OFF') : tr('APRI ACQUA', 'WATER ON');
    waterBtn.className = `btn-chunky ${waterOn ? 'tone-pink' : 'tone-cyan'}`;
    playSfx('water');
    if (waterOn) checkWaterComfort();
    else send(733);
  });

  let scrubbing = false;
  const furbyTouchZone = el('div', { class: 'shower-furby', style: { touchAction: 'none' } }, avatar.node);
  const scrub = (ev) => {
    if (!scrubbing || !waterOn || completed) return;
    ev.preventDefault();
    const now = performance.now();
    if (now - lastStrokeAt < 140) return;
    lastStrokeAt = now;
    if (Math.abs(tempDiff()) > 0.2) {
      checkWaterComfort();
      return;
    }
    playSfx('water');
    cleanProgress = Math.min(100, cleanProgress + 2.2 + pressure * 2.5);
    progressFill.style.width = `${cleanProgress}%`;
    if (Math.random() < 0.25) {
      const bubbleNode = el('div', { class: 'float-reward', html: itemArtSvg('bubble', 28), style: { left: `${35 + Math.random() * 30}%`, top: '45%' } });
      screenEl.append(bubbleNode);
      setTimeout(() => bubbleNode.remove(), 1100);
    }
    if (cleanProgress >= 100 && !completed) {
      completed = true;
      waterOn = false;
      stream.classList.remove('on');
      waterBtn.disabled = true;
      waterBtn.textContent = tr('PULITO!', 'ALL CLEAN!');
      avatar.setMood('singing', 3000);
      send(731);
      careComplete(screenEl, { need: 'shower', fb: 25, xp: 30, title: tr('Doccia completata! Pelo splendente!', 'Shower complete! Sparkling fur!') });
      update((st) => {
        st.furby.showerPref = { temp: 0.3 + Math.random() * 0.45, pressure: 0.3 + Math.random() * 0.45 };
      });
    }
  };
  furbyTouchZone.addEventListener('pointerdown', (ev) => {
    scrubbing = true;
    furbyTouchZone.setPointerCapture(ev.pointerId);
    scrub(ev);
  });
  furbyTouchZone.addEventListener('pointermove', scrub);
  furbyTouchZone.addEventListener('pointerup', () => {
    scrubbing = false;
  });
  furbyTouchZone.addEventListener('pointercancel', () => {
    scrubbing = false;
  });

  const singTimer = setInterval(() => {
    if (waterOn && Math.abs(tempDiff()) <= 0.2) {
      avatar.setMood('singing', 1600);
    }
  }, 6000);
  addCleanup(() => clearInterval(singTimer));

  const screenEl = el(
    'section',
    { class: 'screen bg-green-tri' },
    topHud({ title: tr('DOCCIA', 'SHOWER'), tone: 'cyan', onBack: back, onPause }),
    el(
      'div',
      { class: 'room-body' },
      el(
        'div',
        { class: 'shower-stage' },
        el(
          'div',
          { class: 'shower-pipe' },
          el('div', {
            html: `<svg viewBox="0 0 140 100" width="120" height="86"><path d="M70 -10 V34" stroke="#120a24" stroke-width="14"/><path d="M70 -10 V34" stroke="#cbd5e1" stroke-width="8"/><path d="M38 62 Q70 22 102 62 L108 76 H32Z" fill="#e2e8f0" stroke="#120a24" stroke-width="4"/><ellipse cx="70" cy="76" rx="38" ry="8" fill="#64748b" stroke="#120a24" stroke-width="3.5"/><circle cx="56" cy="76" r="2" fill="#0f172a"/><circle cx="70" cy="78" r="2" fill="#0f172a"/><circle cx="84" cy="76" r="2" fill="#0f172a"/></svg>`,
          }),
        ),
        tempLever,
        pressLever,
        el('div', { class: 'shower-hose', html: `<svg viewBox="0 0 90 340" width="90" height="340"><path d="M45 0 C20 60 70 120 42 180 C18 240 64 290 44 345" fill="none" stroke="#120a24" stroke-width="15" stroke-linecap="round"/><path d="M45 0 C20 60 70 120 42 180 C18 240 64 290 44 345" fill="none" stroke="#e2e8f0" stroke-width="9" stroke-dasharray="5 4" stroke-linecap="round"/></svg>` }),
        tempDial,
        stream,
        el('div', { class: 'shower-status' }, el('div', { class: 'personality-chip', style: { fontSize: '12px' } }, hintText)),
        furbyTouchZone,
      ),
      el(
        'div',
        { class: 'room-bottom-bar' },
        el('div', { class: 'horizontal-progress', style: { margin: '0 auto', width: '100%' } }, progressFill),
        waterBtn,
      ),
    ),
  );
  root.replaceChildren(screenEl);
}

/* =====================================================================
 * PANTRY — slanted shelf, Furbucks prices, food toss & flavor reactions
 * ===================================================================== */
export function renderPantry(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let selected = PANTRY_ITEMS.find((i) => i.id === 'peanuts') || PANTRY_ITEMS[0];
  let feeding = false;

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const avatar = createFurbyAvatar({ size: 175 });
  addCleanup(() => avatar.destroy());

  const infoName = el('span', {});
  const infoDetail = el('span', { style: { opacity: 0.85, fontSize: '11px' } });
  const codeChip = el('span', { class: 'food-code-chip' });
  const foodSlot = el('div', { class: 'pantry-plate-zone' }, el('div', { class: 'plate' }));
  const shelfButtons = new Map();

  function renderSelectedFood() {
    const flavor = FOOD_FLAVORS[selected.flavor];
    const tex = FOOD_TEXTURES.find((t) => t.key === selected.texture);
    infoName.textContent = tr(selected);
    const priceText = selected.price === 0 ? tr('GRATIS', 'FREE') : `F${selected.price}`;
    infoDetail.textContent = `${tr(flavor)} · ${tex ? tr(tex) : selected.texture} · ${priceText}`;
    codeChip.textContent = selected.price === 0 ? tr('GRATIS', 'FREE') : `F${selected.price}`;
    codeChip.className = `food-code-chip ${selected.price === 0 ? 'is-free' : ''}`;
    codeChip.title = `ComAir #${selected.command}`;
    const old = foodSlot.querySelector('.toss-food');
    if (old) old.remove();
    if (feeding) return;

    const foodNode = el('div', {
      class: 'toss-food',
      html: itemArtSvg(selected.id, 86),
      role: 'button',
      tabIndex: '0',
      'aria-label': tr(`Dai ${selected.it} al Furby`, `Feed ${selected.en} to Furby`),
    });
    let dragY = 0;
    let startY = 0;
    let dragging = false;

    foodNode.addEventListener('pointerdown', (ev) => {
      if (feeding) return;
      dragging = true;
      startY = ev.clientY;
      foodNode.setPointerCapture(ev.pointerId);
      foodNode.style.animation = 'none';
    });
    foodNode.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      dragY = Math.max(-30, (ev.clientY - startY) * gestureSign());
      foodNode.style.transform = `translateY(${dragY}px) scale(${1 - Math.min(0.4, Math.max(0, dragY) / 300)})`;
    });
    const cancelDrag = () => {
      if (!dragging) return;
      dragging = false;
      foodNode.style.transform = '';
      foodNode.style.animation = '';
    };
    foodNode.addEventListener('pointercancel', cancelDrag);
    foodNode.addEventListener('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      foodNode.style.transform = '';
      foodNode.style.animation = '';
      requestFeed();
    });
    foodNode.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        requestFeed();
      }
    });
    foodSlot.append(foodNode);
  }

  function requestFeed() {
    if (feeding) return;
    const item = selected;
    if (item.price > 0) {
      if (getState().furbucks < item.price) {
        playSfx('error');
        showToast(tr(`Servono ${item.price} Furbucks! Gioca o scegli un cibo GRATIS.`, `You need ${item.price} Furbucks! Play or pick a FREE food.`), 'error', 3000);
      }
      confirmSpend({
        title: tr('NUTRIRE IL FURBY?', 'FEED FURBY?'),
        itemName: tr(item),
        artKey: item.id,
        cost: item.price,
        actionIt: 'NUTRI',
        actionEn: 'FEED',
        onConfirm: () => doFeed(item),
      });
      return;
    }
    doFeed(item);
  }

  async function doFeed(item) {
    if (feeding) return;
    feeding = true;
    playSfx('pop');

    const foodNode = foodSlot.querySelector('.toss-food');
    if (foodNode) {
      foodNode.style.transform = '';
      foodNode.classList.add('flying');
    }

    const flavor = FOOD_FLAVORS[item.flavor];
    floatReward(screenEl, item.price > 0 ? `−F${item.price}` : tr('GRATIS!', 'FREE!'), 50, 30);
    await send(item.command);
    playSfx('chomp');

    const personality = getPersonalityById(getState().furby.personalityId);
    const likesIt = personality.foodLikes.some((f) => item.en.toLowerCase().includes(f.toLowerCase()));
    const hatesIt = personality.foodDislikes.some((f) => item.en.toLowerCase().includes(f.toLowerCase()));
    const bad = ['dislike', 'spitting', 'vomit'].includes(item.flavor) || hatesIt;

    if (bad) {
      avatar.setMood('angry', 2200);
      avatar.say('Boo ee-tay!', tr('Bleah! Che schifo!', 'Yuck! No good!'));
      adjustNeed('food', item.flavor === 'vomit' ? -6 : 4);
      send(item.flavor === 'vomit' ? 880 : 884);
    } else if (likesIt || item.flavor === 'sweet') {
      avatar.setMood('love', 2200);
      avatar.say('Ee-day ah-tah!', tr('Buon cibo! Gnam!', 'Good food! Yum!'));
      adjustNeed('food', 16);
      addXp(4);
      send(883);
    } else {
      avatar.setMood('eat', 2000);
      avatar.say('Ee-tay!', tr('Sì! Gnam gnam!', 'Yes! Nom nom!'));
      adjustNeed('food', 12);
      addXp(2);
      if (flavor.reaction) send(flavor.reaction);
    }

    screenTimeout(addCleanup, () => {
      feeding = false;
      renderSelectedFood();
    }, 700);
  }

  function selectItem(item) {
    if (feeding) return;
    selected = item;
    playSfx('tap');
    for (const [id, btn] of shelfButtons) btn.classList.toggle('selected', id === item.id);
    renderSelectedFood();
  }

  const shelf = createSlantedShelf(
    PANTRY_ITEMS.map((item) => {
      const btn = el(
        'button',
        {
          class: `shelf-item ${item.id === selected.id ? 'selected' : ''}`,
          role: 'listitem',
          title: `${tr(item)} · ${item.price === 0 ? tr('GRATIS', 'FREE') : `F${item.price}`}`,
          onClick: () => selectItem(item),
        },
        el('span', { class: 'food-emoji', html: itemArtSvg(item.id, 42) }),
        el('span', { class: `price-tag ${item.price === 0 ? 'free' : ''}`, text: item.price === 0 ? tr('GRATIS', 'FREE') : `F${item.price}` }),
      );
      shelfButtons.set(item.id, btn);
      return btn;
    }),
    { ariaLabel: tr('Cibi in dispensa', 'Pantry foods') },
  );

  const screenEl = el(
    'section',
    { class: 'screen screen-pantry' },
    topHud({ title: tr('DISPENSA', 'PANTRY'), tone: 'orange', onBack: back, onPause }),
    shelf.node,
    el(
      'div',
      { class: 'pantry-stage' },
      el('div', { class: 'food-info-card' }, el('div', {}, infoName, el('br'), infoDetail), codeChip),
      foodSlot,
      el('div', { class: 'pantry-furby-zone' }, el('div', { class: 'striped-counter' }), avatar.node),
    ),
    el('div', { class: 'pantry-footer-hint',
      text: tr('Scorri lo scaffale: Acqua e Ghiaccio sono GRATIS! Tocca il cibo sul piatto per darlo a Furby.', 'Scroll the shelf: Water & Ice are FREE! Tap the food on the plate to feed Furby.') }),
  );
  root.replaceChildren(screenEl);
  renderSelectedFood();
}

/* =====================================================================
 * SICKBAY — X-ray viewer showing cure clues in tummy + medicine mixer
 * ===================================================================== */
function xraySkeletonSvg(illness) {
  const clueKeys = illness ? illness.cures[0] : ['heart'];
  const clueMarkup =
    clueKeys.length === 2
      ? `<g transform="translate(80 147) scale(0.44)">${itemArtInner(clueKeys[0])}</g><g transform="translate(112 147) scale(0.44)">${itemArtInner(clueKeys[1])}</g>`
      : `<g transform="translate(96 148) scale(0.44)">${itemArtInner(clueKeys[0])}</g>`;
  const germMarkup = illness ? `<g transform="translate(142 104) scale(0.42)">${itemArtInner(illness.id)}</g>` : '';
  return `<svg viewBox="0 0 220 230" width="210" height="220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <g fill="none" stroke="#e0f2fe" stroke-width="5" stroke-linecap="round" opacity=".9">
      <ellipse cx="110" cy="66" rx="58" ry="46" fill="#bae6fd" fill-opacity=".12"/>
      <circle cx="88" cy="62" r="18"/><circle cx="132" cy="62" r="18"/>
      <path d="M96 90 L110 80 L124 90 L110 98Z" fill="#bae6fd" fill-opacity=".4"/>
      <path d="M110 112 V196" stroke-width="7"/>
      <path d="M110 122 C84 110 70 128 82 140 M110 122 C136 110 150 128 138 140"/>
      <path d="M110 138 C82 128 70 146 84 156 M110 138 C138 128 150 146 136 156"/>
      <path d="M110 154 C86 148 78 162 90 170 M110 154 C134 148 142 162 130 170"/>
      <path d="M92 196 L76 214 M128 196 L144 214"/>
      <path d="M58 52 L30 20 M162 52 L190 20" stroke-width="6"/>
    </g>
    <ellipse cx="110" cy="162" rx="38" ry="28" fill="${illness ? illness.color : '#4ade80'}" fill-opacity=".28" stroke="${illness ? illness.color : '#4ade80'}" stroke-width="2.5" stroke-dasharray="5 4"/>
    ${clueMarkup}
    ${germMarkup}
  </svg>`;
}

export function renderSickbay(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  const s = getState();
  let scanned = false;
  let currentIllness = s.furby.sick ? ILLNESSES.find((i) => i.id === s.furby.illnessId) || ILLNESSES[0] : null;
  let slots = [null, null];
  let busy = false;

  send(773, { animate: false });
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  const skeletonSlot = el('div', { class: 'xray-skeleton', html: xraySkeletonSvg(null) });
  const xrayFrame = el('div', { class: 'xray-frame' }, skeletonSlot, el('div', { class: 'xray-scanline' }));
  const banner = el('div', { class: 'diagnosis-banner', text: tr('TOCCA PER SCANSIONARE', 'TAP TO SCAN') });
  const avatar = createFurbyAvatar({ size: 120 });
  addCleanup(() => avatar.destroy());
  if (s.furby.sick) avatar.setMood('sick', 0);

  const slotNodes = [
    el('button', { class: 'mixer-slot', 'aria-label': 'Slot 1' }),
    el('button', { class: 'mixer-slot', 'aria-label': 'Slot 2' }),
  ];
  const mixBtn = el('button', { class: 'btn-chunky tone-lime small', text: tr('CURA!', 'GIVE CURE!'), disabled: true });

  function refreshSlots() {
    slots.forEach((ing, i) => {
      slotNodes[i].innerHTML = ing ? itemArtSvg(ing.id, 44) : '?';
      slotNodes[i].classList.toggle('filled', Boolean(ing));
      slotNodes[i].title = ing ? tr(ing) : '';
    });
    mixBtn.disabled = busy || !slots[0] || !slots[1];
  }
  slotNodes.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      if (!slots[i]) return;
      playSfx('tap');
      slots[i] = null;
      refreshSlots();
    }),
  );

  function runScan(forceSick = false) {
    playSfx('pop');
    scanned = true;
    xrayFrame.classList.add('scanned');
    let st = getState();
    if (forceSick && !currentIllness) {
      currentIllness = ILLNESSES[Math.floor(Math.random() * ILLNESSES.length)];
      update((d) => {
        d.furby.sick = true;
        d.furby.illnessId = currentIllness.id;
        d.furby.needs.health = Math.min(d.furby.needs.health, 30);
      });
      send(772);
      st = getState();
    }
    skeletonSlot.innerHTML = xraySkeletonSvg(currentIllness);
    if (currentIllness) {
      banner.textContent = currentIllness.name;
      banner.style.background = 'linear-gradient(180deg, #fb7185, #be123c)';
      avatar.setMood('sick', 0);
      avatar.say('Kah boo koo-doh.', tr(`${tr(currentIllness.itDesc, currentIllness.enDesc)}! Guarda nella pancia gli ingredienti giusti.`, `${currentIllness.enDesc}! Check the tummy X-ray for the cure.`), 5000);
    } else {
      banner.textContent = st.furby.needs.health < 45 ? tr('DEBOLE…', 'FEELING WEAK…') : tr('SANISSIMO!', 'HEALTHY!');
      banner.style.background = 'linear-gradient(180deg, #4ade80, #15803d)';
      if (st.furby.needs.health < 45) {
        // Low health triggers a real illness on X-ray, just like the original app.
        screenTimeout(addCleanup, () => runScan(true), 700);
      } else {
        avatar.setMood('happy', 2200);
      }
    }
  }

  xrayFrame.addEventListener('click', () => {
    if (!scanned) runScan(false);
  });

  const simulateSickBtn = el('button', {
    class: 'btn-chunky tone-pink small',
    text: tr('SIMULA MALATTIA (772)', 'SIMULATE SICKNESS (772)'),
    onClick: () => {
      if (!currentIllness) runScan(true);
    },
  });

  mixBtn.addEventListener('click', async () => {
    if (busy || !slots[0] || !slots[1]) return;
    busy = true;
    refreshSlots();
    mixBtn.textContent = tr('MESCOLANDO…', 'MIXING…');
    playSfx('blend');
    await new Promise((r) => setTimeout(r, 900));

    if (!currentIllness) {
      showToast(tr('Furby è già sano! Gli dai una caramella extra.', 'Furby is already healthy! Extra treat given.'), 'info');
      adjustNeed('health', 5);
      send(866);
    } else {
      const ok = checkCure(currentIllness.id, slots[0].id, slots[1].id);
      if (ok) {
        send(236);
        update((d) => {
          d.furby.sick = false;
          d.furby.illnessId = null;
          d.furby.needs.health = 100;
        });
        currentIllness = null;
        skeletonSlot.innerHTML = xraySkeletonSvg(null);
        banner.textContent = tr('GUARITO!', 'ALL BETTER!');
        banner.style.background = 'linear-gradient(180deg, #4ade80, #15803d)';
        avatar.setMood('love', 3000);
        careComplete(screenEl, { need: 'health', fb: 40, xp: 35, title: tr('Medicina perfetta! Furby è guarito!', 'Perfect medicine! Furby is cured!') });
        simulateSickBtn.disabled = false;
      } else {
        playSfx('error');
        send(714);
        adjustNeed('health', -8);
        avatar.setMood('dizzy', 2200);
        showToast(tr('Ricetta sbagliata! Osserva gli ingredienti nella pancia ai raggi X.', 'Wrong recipe! Look at the tummy X-ray clues.'), 'error');
      }
    }
    slots = [null, null];
    busy = false;
    mixBtn.textContent = tr('CURA!', 'GIVE CURE!');
    refreshSlots();
  });

  const screenEl = el(
    'section',
    { class: 'screen screen-sickbay' },
    topHud({ title: tr('INFERMERIA', 'X-RAY'), tone: 'lime', onBack: back, onPause }),
    el(
      'div',
      { class: 'room-body', style: { padding: '6px 12px 12px', justifyContent: 'space-evenly' } },
      el(
        'div',
        { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' } },
        el('div', { class: 'sickbay-top-row' },
          el('div', { style: { width: '118px', flexShrink: 0, display: 'flex', justifyContent: 'center' } }, avatar.node),
          xrayFrame),
        banner,
      ),
      el(
        'div',
        { class: 'sickbay-mixer-block' },
        el(
          'div',
          { class: 'mixer-row' },
          slotNodes[0],
          el('span', { class: 'mixer-plus', text: '+' }),
          slotNodes[1],
          mixBtn,
        ),
        el(
          'div',
          { class: 'slanted-shelf-wrap', style: { margin: '4px -12px 0' } },
          el(
            'div',
            { class: 'slanted-shelf', style: { justifyContent: 'center' } },
            MEDICINE_INGREDIENTS.map((ing) =>
              el(
                'button',
                {
                  class: 'shelf-item',
                  title: tr(ing),
                  onClick: () => {
                    if (busy) return;
                    playSfx('pop');
                    if (!slots[0]) slots[0] = ing;
                    else if (!slots[1]) slots[1] = ing;
                    else slots = [slots[1], ing];
                    refreshSlots();
                  },
                },
                el('span', { class: 'food-emoji', html: itemArtSvg(ing.id, 40) }),
                el('small', { style: { fontSize: '10px', fontWeight: 800, textAlign: 'center' }, text: tr(ing) }),
              ),
            ),
          ),
        ),
        currentIllness ? null : simulateSickBtn,
      ),
    ),
  );
  root.replaceChildren(screenEl);
  refreshSlots();
}

/* =====================================================================
 * POOP STATION — toilet, surprise reveal, flush & air freshener
 * ===================================================================== */
const TOILET_SURPRISES = [
  { art: 'duck', it: 'Una paperella di gomma!', en: 'A rubber ducky!', fb: 20 },
  { art: 'poop', it: 'Una cacchina piccola.', en: 'A tiny poop.', fb: 10, scale: 0.7 },
  { art: 'poop', it: 'Una bella cacca!', en: 'A healthy poop!', fb: 15, scale: 1 },
  { art: 'poop', it: 'WOW, una cacca gigante!', en: 'WOW, a giant poop!', fb: 25, scale: 1.45 },
  { art: 'submarine', it: 'Un sottomarino giallo!', en: 'A yellow submarine!', fb: 30 },
  { art: 'rainbowheart', it: 'Un cuore arcobaleno! Magico!', en: 'A rainbow heart! Magical!', fb: 40 },
  { art: 'pufferfish', it: 'Un pesce palla!', en: 'A pufferfish!', fb: 25 },
];

function toiletSvg(open) {
  return `<svg viewBox="0 0 220 220" width="220" height="220" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <rect x="62" y="16" width="96" height="72" rx="12" fill="#f8fafc" stroke="#120a24" stroke-width="4.5"/>
    <rect x="132" y="30" width="18" height="10" rx="4" fill="#fbbf24" stroke="#120a24" stroke-width="3"/>
    <g class="toilet-lid" transform="${open ? 'translate(0 -46) rotate(-14 110 100)' : ''}">
      <ellipse cx="110" cy="98" rx="64" ry="20" fill="#e2e8f0" stroke="#120a24" stroke-width="4"/>
    </g>
    <path d="M46 104 C46 148 72 168 86 184 L134 184 C148 168 174 148 174 104Z" fill="#f8fafc" stroke="#120a24" stroke-width="4.5"/>
    <ellipse cx="110" cy="106" rx="64" ry="22" fill="#cbd5e1" stroke="#120a24" stroke-width="4"/>
    <ellipse cx="110" cy="108" rx="46" ry="14" fill="#0e7490" stroke="#120a24" stroke-width="3"/>
    <path d="M82 182 H138 L148 204 H72Z" fill="#e2e8f0" stroke="#120a24" stroke-width="4" stroke-linejoin="round"/>
  </svg>`;
}

export function renderPoop(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let stage = 'ready'; // 'ready' -> 'pooping' -> 'reveal' -> 'flushed'
  let surprise = null;

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const avatar = createFurbyAvatar({ size: 140 });
  addCleanup(() => avatar.destroy());

  const toiletWrap = el('div', { class: 'toilet-svg-wrap', html: toiletSvg(false) });
  const statusBubble = el('div', {
    class: 'personality-chip',
    style: { fontSize: '13px', padding: '6px 14px' },
    text: tr('Tocca Furby per portarlo sul water (735)', 'Tap Furby to sit on the toilet (735)'),
  });
  const actionBtn = el('button', { class: 'btn-chunky tone-pink', text: tr('FAI IL BISOGNINO!', 'GO POTTY! (735)') });

  function setAvatarSpot() {
    if (stage === 'pooping') {
      avatar.node.style.position = 'absolute';
      avatar.node.style.top = '24px';
      avatar.node.style.zIndex = '5';
      if (avatar.node.parentElement !== toiletWrap) toiletWrap.append(avatar.node);
    } else {
      avatar.node.style.position = '';
      avatar.node.style.top = '';
      if (avatar.node.parentElement !== avatarStand) avatarStand.append(avatar.node);
    }
  }

  const doPoop = async () => {
    if (stage !== 'ready') return;
    stage = 'pooping';
    playSfx('pop');
    setAvatarSpot();
    toiletWrap.innerHTML = toiletSvg(true);
    toiletWrap.append(avatar.node);
    avatar.setMood('eat', 2400);
    statusBubble.textContent = tr('Uuuh… sta arrivando!', 'Oooh… here it comes!');
    actionBtn.disabled = true;
    actionBtn.textContent = tr('ASPETTA…', 'HOLD ON…');
    await send(735);
    send(865);

    surprise = TOILET_SURPRISES[Math.floor(Math.random() * TOILET_SURPRISES.length)];
    screenTimeout(addCleanup, () => {
      stage = 'reveal';
      setAvatarSpot();
      toiletWrap.innerHTML = toiletSvg(true);
      toiletWrap.append(
        el('div', {
          class: 'bowl-surprise',
          html: itemArtSvg(surprise.art, Math.round(46 * (surprise.scale || 1))),
          style: { top: '88px' },
        }),
      );
      avatar.setMood('happy', 2200);
      playSfx('success');
      statusBubble.textContent = tr(surprise.it, surprise.en);
      actionBtn.disabled = false;
      actionBtn.className = 'btn-chunky tone-cyan';
      actionBtn.textContent = tr('TIRA LO SCIACQUONE!', 'FLUSH!');
    }, 1200);
  };

  const doFlush = () => {
    if (stage !== 'reveal') return;
    stage = 'flushed';
    playSfx('flush');
    toiletWrap.querySelector('.bowl-surprise')?.remove();
    toiletWrap.append(el('div', { class: 'flush-swirl' }));
    actionBtn.disabled = true;
    actionBtn.textContent = tr('GLUG GLUG…', 'SWOOSH…');
    screenTimeout(addCleanup, () => {
      toiletWrap.innerHTML = toiletSvg(false);
      careComplete(screenEl, { need: 'toilet', fb: surprise.fb, xp: 15, title: tr(`+${surprise.fb} Furbucks! Bagno pulito!`, `+${surprise.fb} Furbucks! Clean bathroom!`) });
      stage = 'ready';
      statusBubble.textContent = tr('Tutto pulito! Vuoi spruzzare il deodorante?', 'All clean! Want to spray air freshener?');
      actionBtn.disabled = false;
      actionBtn.className = 'btn-chunky tone-pink';
      actionBtn.textContent = tr('ANCORA BISOGNINO?', 'GO POTTY AGAIN');
    }, 1300);
  };

  actionBtn.addEventListener('click', () => {
    if (stage === 'ready') doPoop();
    else if (stage === 'reveal') doFlush();
  });
  avatar.node.addEventListener('click', () => {
    if (stage === 'ready') doPoop();
  });

  const sprayBtn = el('button', {
    class: 'btn-chunky tone-lime small',
    html: `${itemArtSvg('flower', 22)}<span>${tr('DEODORANTE', 'AIR FRESHENER')}</span>`,
    onClick: () => {
      playSfx('water');
      avatar.setMood('love', 1800);
      send(888);
      for (let i = 0; i < 5; i++) {
        const p = el('div', { class: 'float-reward', html: itemArtSvg('flower', 26), style: { left: `${25 + i * 12}%`, top: '50%' } });
        screenEl.append(p);
        setTimeout(() => p.remove(), 1100);
      }
    },
  });

  const avatarStand = el('div', { style: { minHeight: '130px', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, avatar.node);

  const screenEl = el(
    'section',
    { class: 'screen bg-bath-tiles' },
    topHud({ title: tr('BAGNO', 'POOP'), tone: 'pink', onBack: back, onPause }),
    el(
      'div',
      { class: 'room-body' },
      el('div', { class: 'poop-stage' }, statusBubble, avatarStand, toiletWrap),
      el('div', { class: 'room-bottom-bar', style: { alignItems: 'center' } }, actionBtn, sprayBtn),
    ),
  );
  root.replaceChildren(screenEl);
  if (getState().furby.needs.toilet < 35) {
    statusBubble.textContent = tr('Kah ay-tay oh-kah! Deve proprio andare in bagno!', 'Kah needs the toilet right now!');
  }
}
