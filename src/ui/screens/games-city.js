import { getState, update, tr, addFurbucks, addXp, clampStat, getActivePet, addFurbling, adjustFurblingNeed, grantEggToken } from '../../state/store.js';
import { session } from '../../comair/session.js';
import { getNameById, getPersonalityById, getPatternById, FUR_PATTERNS } from '../../data/boom-data.js';
import { EGG_UNLOCKS } from '../../data/commands.js';
import { blimpSvg, motifPattern, iconSvg, furbySvg } from '../art.js';
import { screenTimeout } from '../dom.js';
import { itemArtSvg, personalityArt } from '../item-art.js';
import {
  el,
  svgEl,
  playSfx,
  playTone,
  topHud,
  backButton,
  dockBar,
  showModal,
  showToast,
  floatReward,
  openSettingsModal,
  createFurbyAvatar,
} from '../dom.js';

const send = (cmd, opts) => session.send(cmd, opts).catch(() => {});

function usingFurbling() {
  return getActivePet().kind === 'furbling';
}

function rewardPlay(fb, xp, playGain = 25) {
  addFurbucks(fb);
  addXp(xp);
  const active = getActivePet();
  if (active.kind === 'furbling') adjustFurblingNeed('play', playGain, active.uid);
  else update((s) => {
    s.furby.needs.health = clampStat(s.furby.needs.health + Math.round(playGain / 4));
  });
}

function companionAvatar(opts = {}) {
  const furbling = usingFurbling();
  return createFurbyAvatar({ furbling, size: 150, ...opts });
}

/* =====================================================================
 * GAMES MENU
 * ===================================================================== */
export function renderGames(ctx) {
  const { root, navigate, back } = ctx;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  const who = getNameById(getActivePet().pet.nameId);

  const gameCard = (emoji, titleIt, titleEn, descIt, descEn, route, params = null) =>
    el(
      'button',
      {
        class: 'game-card-btn',
        onClick: () => {
          playSfx('pop');
          navigate(route, params);
        },
      },
      el('span', { class: 'g-emoji', html: itemArtSvg(emoji, 48) }),
      el(
        'div',
        {},
        el('strong', { text: tr(titleIt, titleEn) }),
        el('small', { text: tr(descIt, descEn) }),
      ),
    );

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-pantry' },
      topHud({ title: tr('MINIGIOCHI', 'MINI-GAMES'), subtitle: who.upper, tone: 'orange', onBack: back, onPause }),
      el(
        'div',
        { class: 'games-menu' },
        gameCard('balloon', 'NASCONDINO', 'HIDE & SEEK', 'Scoppia i palloncini: acqua fredda o fuoco!', 'Pop the balloons: hot or cold!', 'hideseek'),
        gameCard('ball', 'FURBALL', 'FURBALL', 'Carica il tiro e segna contro il portiere Furby!', 'Charge your kick and beat the Furby goalie!', 'furball'),
        gameCard('note', 'SINGALONG', 'SINGALONG', 'Tocca le note a ritmo e scatena il Freestyle!', 'Tap the falling notes & trigger Freestyle!', 'singalong'),
        gameCard('mic', 'FREESTYLE', 'FREESTYLE JAM', 'Suona liberamente e fai cantare Furby (899).', 'Jam freely and make Furby sing (899).', 'singalong', { freestyle: true }),
      ),
    ),
  );
}

/* =====================================================================
 * HIDE & SEEK — balloon popping with hot/cold ComAir commands
 * ===================================================================== */
const BALLOON_COLORS = ['#ec4899', '#22d3ee', '#facc15', '#a855f7', '#4ade80', '#fb923c', '#f43f5e', '#38bdf8', '#fde047'];
const HEAT_HINTS = [
  { max: 0.01, cmd: 805, it: 'TROVATO!', en: 'FOUND!' },
  { max: 1.01, cmd: 797, it: 'ROVENTE! Sei vicinissimo!', en: 'BOILING! Right next to it!' },
  { max: 1.45, cmd: 796, it: 'CALDO!', en: 'HOT!' },
  { max: 2.01, cmd: 795, it: 'TIEPIDO…', en: 'WARM…' },
  { max: 2.25, cmd: 793, it: 'FREDDO…', en: 'COLD…' },
  { max: 99, cmd: 792, it: 'GELO! Lontanissimo!', en: 'FREEZING! Very far!' },
];

export function renderHideSeek(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let round = 1;
  let hiddenIdx = Math.floor(Math.random() * 9);
  let pops = 0;
  let transitioning = false;

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  send(230, { animate: false });
  screenTimeout(addCleanup, () => send(788, { animate: false }), 1700);

  const roundLabel = el('span', { text: `${tr('ROUND', 'ROUND')} 1/3` });
  const popsLabel = el('span', { text: 'POP 0' });
  const hintBubble = el('div', {
    class: 'personality-chip',
    style: { margin: '8px auto', fontSize: '13px', padding: '6px 14px', minHeight: '32px' },
    text: tr('Dove si nasconde Furby? Scoppia un palloncino!', 'Where is Furby hiding? Pop a balloon!'),
  });
  const field = el('div', { class: 'balloon-field' });

  function buildBalloons() {
    field.replaceChildren();
    hiddenIdx = Math.floor(Math.random() * 9);
    pops = 0;
    popsLabel.textContent = 'POP 0';
    BALLOON_COLORS.forEach((color, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const jitterX = ((idx * 37 + round * 13) % 14) - 7;
      const jitterY = ((idx * 23 + round * 7) % 12) - 6;
      const leftPct = 8 + col * 31 + jitterX * 0.4;
      const topPct = 6 + row * 29 + jitterY * 0.5;
      const balloon = el('button', {
        class: 'balloon',
        style: { left: `${leftPct}%`, top: `${topPct}%`, background: color, animationDelay: `${idx * 0.18}s` },
        'aria-label': tr(`Palloncino ${idx + 1}`, `Balloon ${idx + 1}`),
        onClick: () => popBalloon(idx, balloon, leftPct, topPct),
      });
      field.append(balloon);
    });
  }

  function popBalloon(idx, balloon, leftPct, topPct) {
    if (transitioning || balloon.dataset.popped) return;
    balloon.dataset.popped = '1';
    pops++;
    popsLabel.textContent = `POP ${pops}`;
    playSfx('pop');

    const confetti = el('div', { class: 'confetti-pop', html: itemArtSvg('burst', 48), style: { left: `${leftPct + 6}%`, top: `${topPct + 8}%` } });
    field.append(confetti);
    setTimeout(() => confetti.remove(), 700);

    if (idx === hiddenIdx) {
      transitioning = true;
      playSfx('success');
      send(805);
      rewardPlay(20, 12, 12);
      floatReward(field, '+20 F', leftPct + 6, topPct);
      const activePet = getActivePet();
      const foundFace = activePet.kind === 'furbling'
        ? furbySvg({ patternId: activePet.pet.patternId, mood: 'love', size: 78, furbling: true })
        : furbySvg({ patternId: getState().furby.patternId, mood: 'love', size: 78 });
      balloon.style.animation = 'none';
      balloon.style.width = '84px';
      balloon.style.height = '86px';
      balloon.style.borderRadius = '50%';
      balloon.style.background = 'transparent';
      balloon.style.border = 'none';
      balloon.style.boxShadow = 'none';
      balloon.innerHTML = foundFace;
      hintBubble.textContent = tr('TROVATO! Dah loo-loo!', 'FOUND! Dah loo-loo!');

      screenTimeout(addCleanup, () => {
        if (round >= 3) {
          rewardPlay(40, 25, 65);
          playSfx('coin');
          showModal(
            el(
              'div',
              {},
              el('h2', { text: tr('VITTORIA!', 'YOU WIN!') }),
              el('p', { text: tr(`Hai trovato Furby in tutti e 3 i round con ${pops} scoppi nell’ultimo! +60 Furbucks totali!`, `You found Furby in all 3 rounds! +60 Furbucks total!`) }),
              el(
                'div',
                { style: { display: 'flex', gap: '8px', justifyContent: 'center' } },
                el('button', { class: 'btn-chunky tone-lime small', text: tr('RIGIOCA', 'PLAY AGAIN'), onClick: () => navigate('hideseek') }),
                el('button', { class: 'btn-chunky tone-cyan small', text: tr('ESCI', 'DONE'), onClick: () => back() }),
              ),
            ),
          );
        } else {
          round++;
          roundLabel.textContent = `${tr('ROUND', 'ROUND')} ${round}/3`;
          hintBubble.textContent = tr('Nuovo nascondiglio… cerca ancora!', 'New hiding spot… seek again!');
          send(789, { animate: false });
          transitioning = false;
          buildBalloons();
        }
      }, 1400);
      return;
    }

    balloon.style.opacity = '0.18';
    balloon.style.transform = 'scale(0.35)';
    balloon.style.pointerEvents = 'none';

    const dc = (idx % 3) - (hiddenIdx % 3);
    const dr = Math.floor(idx / 3) - Math.floor(hiddenIdx / 3);
    const dist = Math.hypot(dc, dr);
    const heat = HEAT_HINTS.find((h) => dist <= h.max) || HEAT_HINTS[HEAT_HINTS.length - 1];
    hintBubble.textContent = tr(heat.it, heat.en);
    send(heat.cmd);
  }

  const screenEl = el(
    'section',
    { class: 'screen', style: { background: 'linear-gradient(180deg, #312e81 0%, #0f766e 100%)' } },
    topHud({ title: tr('NASCONDINO', 'HIDE & SEEK'), tone: 'pink', onBack: back, onPause }),
    el('div', { class: 'game-score-strip' }, roundLabel, el('span', { text: 'HOT OR COLD?' }), popsLabel),
    el('div', { style: { textAlign: 'center' } }, hintBubble),
    field,
  );
  root.replaceChildren(screenEl);
  buildBalloons();
  addCleanup(() => {});
}

/* =====================================================================
 * FURBALL — hold to charge, aim at one of 3 goal zones, beat the goalie
 * ===================================================================== */
export function renderFurball(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let shot = 1;
  let goals = 0;
  let charging = false;
  let power = 0;
  let powerDir = 1;
  let lockedPower = null;
  let raf = null;
  let shooting = false;
  let disposed = false;

  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });
  send(232, { animate: false });

  const shotLabel = el('span', { text: `${tr('TIRO', 'SHOT')} 1/5` });
  const goalLabel = el('span', { text: 'GOL 0' });
  const msg = el('div', {
    style: { textAlign: 'center', fontWeight: 800, fontSize: '13px', padding: '6px 12px', minHeight: '32px' },
    text: tr('Tieni premuto il pallone per caricare, poi tocca la porta!', 'Hold the ball to charge, then tap the goal!'),
  });
  const powerFill = el('i');
  const goalieSlot = el('div', { class: 'goalie-slot' });
  const companion = companionAvatar({ size: 92 });
  addCleanup(() => companion.destroy());
  goalieSlot.append(companion.node);
  companion.node.style.pointerEvents = 'none';

  function moveGoalie() {
    const zone = Math.floor(Math.random() * 3);
    goalieSlot.style.left = `${16.6 + zone * 33.4}%`;
  }
  moveGoalie();

  function chargeLoop() {
    if (disposed) return;
    if (charging) {
      power += powerDir * 2.6;
      if (power >= 100) {
        power = 100;
        powerDir = -1;
      } else if (power <= 0) {
        power = 0;
        powerDir = 1;
      }
      powerFill.style.width = `${power}%`;
    }
    raf = requestAnimationFrame(chargeLoop);
  }
  raf = requestAnimationFrame(chargeLoop);
  addCleanup(() => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
  });

  const ball = el('button', { class: 'furball-ball', html: itemArtSvg('ball', 64), 'aria-label': tr('Carica il tiro', 'Charge kick') });
  ball.addEventListener('pointerdown', (ev) => {
    if (shooting) return;
    ev.preventDefault();
    ball.setPointerCapture(ev.pointerId);
    charging = true;
    lockedPower = null;
    power = 0;
    powerDir = 1;
    playSfx('tap');
    msg.textContent = tr('Rilascia per fissare la potenza (non superare 92%!)', 'Release to lock power (keep it under 92%!)');
  });
  const releaseCharge = () => {
    if (!charging) return;
    charging = false;
    lockedPower = power < 8 ? 45 : power;
    powerFill.style.width = `${lockedPower}%`;
    playTone(440 + lockedPower * 4, 0.1);
    msg.textContent = tr(`Potenza ${Math.round(lockedPower)}%! Ora tocca SINISTRA, CENTRO o DESTRA in porta.`, `Power ${Math.round(lockedPower)}%! Now tap LEFT, CENTER or RIGHT in goal.`);
  };
  ball.addEventListener('pointerup', releaseCharge);
  ball.addEventListener('pointercancel', releaseCharge);

  const goalZones = [0, 1, 2].map((zoneIdx) =>
    el('button', {
      class: 'goal-zone',
      'aria-label': ['Sinistra', 'Centro', 'Destra'][zoneIdx],
      onClick: () => shoot(zoneIdx),
    }),
  );

  function shoot(zoneIdx) {
    if (shooting) return;
    if (lockedPower === null) {
      // Tap directly on a goal zone without holding: quick medium-power shot.
      lockedPower = 55;
    }
    shooting = true;
    const p = lockedPower;
    ball.classList.add('kicked');
    playSfx('pop');

    const goalieZone = Math.round((parseFloat(goalieSlot.style.left) - 16.6) / 33.4);
    const tooHard = p > 92;
    const tooWeak = p < 22;
    const saved = zoneIdx === goalieZone || (tooWeak && Math.random() < 0.8);

    screenTimeout(addCleanup, () => {
      if (disposed) return;
      if (tooHard) {
        playSfx('error');
        msg.textContent = tr('Troppo forte! Pallone in curva! (894)', 'Too hard! Over the crossbar! (894)');
        companion.setMood('happy', 1600);
        send(894);
      } else if (saved) {
        playSfx('error');
        msg.textContent = tr('PARATA di Furby! Ritenta! (849)', 'SAVED by Furby! Try again! (849)');
        companion.setMood('singing', 1600);
        send(849);
      } else {
        goals++;
        goalLabel.textContent = `GOL ${goals}`;
        playSfx('success');
        msg.textContent = tr('GOOOOOL! Che tiro! (848)', 'GOOOAL! What a kick! (848)');
        companion.setMood('dizzy', 1600);
        send(848);
        screenTimeout(addCleanup, () => send(364, { animate: false }), 1700);
        addFurbucks(10);
        floatReward(screenEl, '+10 F GOL!', 50, 28);
      }

      screenTimeout(addCleanup, () => {
        if (disposed) return;
        if (shot >= 5) {
          const bonus = goals * 5;
          rewardPlay(bonus, goals * 8, Math.min(100, goals * 22));
          showModal(
            el(
              'div',
              {},
              el('h2', { text: `${goals}/5 ${tr('GOL!', 'GOALS!')}` }),
              el('p', { text: tr(`Partita finita! Hai guadagnato ${goals * 10 + bonus} Furbucks.`, `Full time! You earned ${goals * 10 + bonus} Furbucks.`) }),
              el(
                'div',
                { style: { display: 'flex', gap: '8px', justifyContent: 'center' } },
                el('button', { class: 'btn-chunky tone-lime small', text: tr('RIVINCITA', 'REMATCH'), onClick: () => navigate('furball') }),
                el('button', { class: 'btn-chunky tone-cyan small', text: tr('ESCI', 'DONE'), onClick: () => back() }),
              ),
            ),
          );
          send(goals >= 3 ? 790 : 791, { animate: false });
        } else {
          shot++;
          shotLabel.textContent = `${tr('TIRO', 'SHOT')} ${shot}/5`;
          lockedPower = null;
          power = 0;
          powerFill.style.width = '0%';
          ball.classList.remove('kicked');
          moveGoalie();
          shooting = false;
          msg.textContent = tr('Tieni premuto il pallone per caricare il prossimo tiro!', 'Hold the ball to charge your next kick!');
        }
      }, 1100);
    }, 520);
  }

  const screenEl = el(
    'section',
    { class: 'screen bg-purple-hound' },
    topHud({ title: 'FURBALL', tone: 'lime', onBack: back, onPause }),
    el('div', { class: 'game-score-strip' }, shotLabel, el('span', { text: 'FURBALL CUP' }), goalLabel),
    msg,
    el(
      'div',
      { class: 'furball-field' },
      el('div', { class: 'goal-frame', style: { position: 'relative' } }, goalZones, goalieSlot),
      ball,
      el(
        'div',
        { class: 'power-wrap' },
        el('small', { style: { fontWeight: 800 }, text: tr('POTENZA TIRO', 'SHOT POWER') }),
        el('div', { class: 'power-meter' }, powerFill),
      ),
    ),
  );
  root.replaceChildren(screenEl);
}

/* =====================================================================
 * SINGALONG — 3-lane rhythm game + Freestyle Jam (899 power-up)
 * ===================================================================== */
const LANE_FREQS = [523.25, 659.25, 783.99]; // C5, E5, G5 pentatonic chord
const LANE_NAMES = ['DOH', 'KAH', 'BOO'];

export function renderSingalong(ctx) {
  const { root, navigate, back, params, addCleanup } = ctx;
  const freestyle = Boolean(params?.freestyle);
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  send(freestyle ? 899 : 229, { animate: false });
  if (!freestyle) screenTimeout(addCleanup, () => send(787, { animate: false }), 1700);

  const companion = companionAvatar({ size: 82, showBubble: false });
  addCleanup(() => companion.destroy());
  companion.node.style.pointerEvents = 'none';
  companion.node.style.flexShrink = '0';

  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let hits = 0;
  let judged = 0;
  let finished = false;
  let disposed = false;
  let raf = null;

  const scoreLabel = el('span', { text: '0' });
  const comboLabel = el('span', { text: 'COMBO ×0' });
  const statusMsg = el('div', {
    style: { fontFamily: 'var(--font-display)', fontSize: '32px', color: 'var(--yellow)', textShadow: '2px 2px 0 var(--ink)', pointerEvents: 'none' },
    text: freestyle ? tr('SUONA I PAD!', 'JAM THE PADS!') : '',
  });

  const lanes = [0, 1, 2].map(() => el('div', { class: 'rhythm-lane' }));
  const pads = [0, 1, 2].map((i) =>
    el('button', {
      class: 'rhythm-pad',
      text: LANE_NAMES[i],
      onPointerdown: (ev) => {
        ev.preventDefault();
        hitLane(i);
      },
    }),
  );

  const TRAVEL_MS = 1900;
  const BEAT_MS = 480;
  const NOTE_COUNT = 28;
  const songStart = performance.now() + 1400;
  const notes = [];
  if (!freestyle) {
    for (let i = 0; i < NOTE_COUNT; i++) {
      const lane = (i * 2 + Math.floor(i / 4)) % 3;
      const golden = i === 9 || i === 19 || i === 26;
      const hitTime = songStart + i * BEAT_MS + (i % 8 === 6 ? BEAT_MS * 0.5 : 0);
      const noteEl = el('div', {
        class: 'rhythm-note',
        style: golden ? { background: 'linear-gradient(180deg, #fef08a, #f59e0b)', boxShadow: '0 0 12px #fde047' } : null,
      });
      lanes[lane].append(noteEl);
      notes.push({ lane, hitTime, golden, el: noteEl, judged: false });
    }
  }

  const endTime = freestyle ? performance.now() + 18_000 : songStart + NOTE_COUNT * BEAT_MS + 1600;

  function laneMetrics(laneEl) {
    const rect = laneEl.getBoundingClientRect();
    return { height: rect.height };
  }

  function hitLane(lane) {
    if (finished) return;
    pads[lane].classList.add('hit');
    setTimeout(() => pads[lane].classList.remove('hit'), 110);
    playTone(LANE_FREQS[lane], 0.18);
    companion.setMood('singing', 700);

    if (freestyle) {
      score += 10;
      scoreLabel.textContent = String(score);
      if (score % 90 === 0) {
        playSfx('pop');
        send([868, 872, 873][lane]);
      }
      return;
    }

    const now = performance.now();
    let best = null;
    let bestDelta = Infinity;
    for (const n of notes) {
      if (n.judged || n.lane !== lane) continue;
      const delta = Math.abs(now - n.hitTime);
      if (delta < bestDelta) {
        bestDelta = delta;
        best = n;
      }
    }

    if (best && bestDelta <= 190) {
      best.judged = true;
      best.el.style.opacity = '0';
      judged++;
      hits++;
      combo++;
      maxCombo = Math.max(maxCombo, combo);
      const perfect = bestDelta <= 90;
      const pts = (perfect ? 100 : 60) + Math.min(50, combo * 2) + (best.golden ? 150 : 0);
      score += pts;
      scoreLabel.textContent = String(score);
      comboLabel.textContent = `COMBO ×${combo}`;
      statusMsg.textContent = best.golden ? tr('FREESTYLE!', 'FREESTYLE!') : perfect ? 'PERFETTO!' : 'BENE!';
      if (best.golden) {
        playSfx('success');
        send(899);
      }
    } else {
      combo = 0;
      comboLabel.textContent = 'COMBO ×0';
      statusMsg.textContent = tr('A TEMPO!', 'ON BEAT!');
    }
  }

  const keyHandler = (ev) => {
    if (ev.repeat) return;
    const map = { a: 0, s: 1, d: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
    const lane = map[ev.key] ?? map[ev.key.toLowerCase()];
    if (lane !== undefined) {
      ev.preventDefault();
      hitLane(lane);
    }
  };
  window.addEventListener('keydown', keyHandler);

  function finish() {
    if (finished) return;
    finished = true;
    const accuracy = freestyle ? 1 : judged ? hits / NOTE_COUNT : 0;
    const fb = freestyle ? 25 : Math.max(10, Math.round(accuracy * 60));
    const xp = freestyle ? 15 : Math.max(5, Math.round(accuracy * 40));
    rewardPlay(fb, xp, freestyle ? 35 : Math.round(accuracy * 100));
    playSfx('coin');
    send(accuracy >= 0.7 ? 782 : 868, { animate: false });

    showModal(
      el(
        'div',
        {},
        el('h2', { text: freestyle ? 'JAM FINITA!' : accuracy >= 0.85 ? 'ROCKSTAR!' : 'BRAVO!' }),
        el('p', {
          text: freestyle
            ? tr(`Sessione Freestyle completata! Punti ${score}. +${fb} Furbucks!`, `Freestyle jam complete! Score ${score}. +${fb} Furbucks!`)
            : tr(`Note colpite: ${hits}/${NOTE_COUNT} · Combo max ×${maxCombo} · +${fb} Furbucks!`, `Notes hit: ${hits}/${NOTE_COUNT} · Max combo ×${maxCombo} · +${fb} Furbucks!`),
        }),
        el(
          'div',
          { style: { display: 'flex', gap: '8px', justifyContent: 'center' } },
          el('button', { class: 'btn-chunky tone-lime small', text: tr('ANCORA', 'AGAIN'), onClick: () => navigate('singalong', { freestyle }) }),
          el('button', { class: 'btn-chunky tone-cyan small', text: tr('ESCI', 'DONE'), onClick: () => back() }),
        ),
      ),
    );
  }

  function frame() {
    if (disposed) return;
    const now = performance.now();
    if (!freestyle) {
      for (const n of notes) {
        if (n.judged) continue;
        const progress = 1 - (n.hitTime - now) / TRAVEL_MS;
        if (progress < 0) {
          n.el.style.opacity = '0';
          continue;
        }
        n.el.style.opacity = '1';
        const { height } = laneMetrics(lanes[n.lane]);
        // Hit line sits exactly at the bottom edge of each lane (padding-bottom: 78px).
        const targetY = Math.max(40, height - 20);
        const y = progress * targetY;
        n.el.style.transform = `translateY(${y}px)`;
        if (now - n.hitTime > 210) {
          n.judged = true;
          judged++;
          n.el.style.opacity = '0';
          combo = 0;
          comboLabel.textContent = 'COMBO ×0';
          statusMsg.textContent = 'MISS…';
        }
      }
    } else {
      const left = Math.max(0, Math.ceil((endTime - now) / 1000));
      scoreLabel.textContent = `${score} · ${left}s`;
    }
    if (now >= endTime) {
      finish();
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  addCleanup(() => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener('keydown', keyHandler);
  });

  const stageWrap = el(
    'div',
    { style: { position: 'relative', flex: '1', display: 'flex', flexDirection: 'column', minHeight: 0 } },
    el('div', { class: 'singalong-top-zone' }, companion.node, statusMsg),
    el('div', { class: 'rhythm-lanes' }, lanes, el('div', { class: 'rhythm-hitline' })),
    el('div', { class: 'rhythm-pads' }, pads),
  );

  root.replaceChildren(
    el(
      'section',
      { class: 'screen bg-purple-hound' },
      topHud({ title: freestyle ? 'FREESTYLE' : 'SINGALONG', tone: 'cyan', onBack: back, onPause }),
      el('div', { class: 'game-score-strip' }, scoreLabel, el('span', { text: freestyle ? 'JAM' : 'SONG 1' }), comboLabel),
      stageWrap,
    ),
  );
  raf = requestAnimationFrame(frame);
}

/* =====================================================================
 * FURBY CITY — sunset skyline, 6 patterned cyan towers, golden zeppelin
 * ===================================================================== */
const TOWER_PATTERN_IDS = [17, 4, 9, 8, 1, 2];

function towerPatternFill(uid, patternId) {
  const p = getPatternById(patternId);
  return `<svg class="tower-pattern-svg" viewBox="0 0 60 22" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
    <defs>${motifPattern(`${uid}-roof`, p.motif, p.colors, 20)}</defs>
    <rect width="60" height="22" fill="url(#${uid}-roof)"/>
  </svg>`;
}

function miniFurblingFace(patternId) {
  const p = getPatternById(patternId);
  const [c0, c1, c2] = p.colors;
  const face = c2 === '#111827' ? '#22d3ee' : c0;
  return `<svg viewBox="0 0 48 42" width="40" height="35" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 16 L3 3 L16 7Z M34 16 L45 3 L32 7Z" fill="${c1}" stroke="#120a24" stroke-width="2.5" stroke-linejoin="round"/>
    <ellipse cx="24" cy="23" rx="18" ry="16" fill="${c0}" stroke="#120a24" stroke-width="2.8"/>
    <ellipse cx="24" cy="22" rx="14" ry="11" fill="${face}" stroke="#120a24" stroke-width="2"/>
    <circle cx="18" cy="21" r="5.5" fill="#fff" stroke="#120a24" stroke-width="1.8"/>
    <circle cx="30" cy="21" r="5.5" fill="#fff" stroke="#120a24" stroke-width="1.8"/>
    <circle cx="18.5" cy="21.5" r="2.6" fill="#312e81"/>
    <circle cx="29.5" cy="21.5" r="2.6" fill="#312e81"/>
    <path d="M20 29 L24 27 L28 29 L24 32Z" fill="#fb923c" stroke="#120a24" stroke-width="1.5"/>
  </svg>`;
}

function recallResident(index, navigate) {
  update((s) => {
    const [resident] = s.city.splice(index, 1);
    if (resident) {
      const { movedAt, ...rest } = resident;
      void movedAt;
      addFurbling(s, { ...rest, named: true, needs: { play: 70, spa: 65, juice: 70 } });
    }
  });
  playSfx('success');
  showToast(tr('Bentornato in Nursery! Usa le frecce ‹ › per passare da un Furby all’altro.', 'Welcome back to the Nursery! Use ‹ › arrows to switch between your Furbys.'), 'success', 3200);
  navigate('nursery');
}

function openRecallPicker(navigate) {
  const residents = getState().city;
  if (!residents.length) return;
  const modal = showModal(
    el(
      'div',
      {},
      el('h2', { text: tr('RICHIAMA IN NURSERY', 'RECALL TO NURSERY') }),
      el('p', { text: tr('Chi vuoi riportare a casa col dirigibile?', 'Who do you want to bring home on the zeppelin?') }),
      el(
        'div',
        { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', maxHeight: '320px', overflowY: 'auto', padding: '4px' } },
        residents.map((res, idx) =>
          el('button', {
            class: 'cmd-mini-btn',
            onClick: () => {
              modal.close();
              recallResident(idx, navigate);
            },
          },
          el('span', { html: miniFurblingFace(res.patternId), style: { display: 'inline-flex' } }),
          el('b', { text: getNameById(res.nameId).upper })),
        ),
      ),
      el('button', { class: 'btn-chunky tone-dark small', style: { marginTop: '10px' }, text: tr('CHIUDI', 'CLOSE'), onClick: () => modal.close() }),
    ),
  );
}

function openResidentModal(resident, index, navigate) {
  const name = getNameById(resident.nameId);
  const pattern = getPatternById(resident.patternId);
  const personality = getPersonalityById(resident.personalityId);
  const canRecall = true;
  const modal = showModal(
    el(
      'div',
      {},
      el('h2', { text: name.upper }),
      el('div', { style: { display: 'flex', justifyContent: 'center' }, html: furbySvg({ patternId: resident.patternId, size: 130, furbling: true, mood: 'happy' }) }),
      el('p', { style: { margin: '4px 0' } }, el('strong', { text: tr(name) })),
      el('p', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' } }, el('span', { text: `${tr(pattern)} ·` }), el('span', { html: personalityArt(personality.id, 24), style: { display: 'inline-flex' } }), el('span', { text: tr(personality) })),
      el(
        'div',
        { style: { display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' } },
        el('button', {
          class: 'btn-chunky tone-lime small',
          disabled: !canRecall,
          title: canRecall ? '' : tr('Nursery occupata', 'Nursery occupied'),
          text: tr('RICHIAMA IN NURSERY', 'RECALL TO NURSERY'),
          onClick: () => {
            modal.close();
            recallResident(index, navigate);
          },
        }),
        el('button', { class: 'btn-chunky tone-dark small', text: 'OK', onClick: () => modal.close() }),
      ),
    ),
  );
}

const CITY_GIFTS = [
  { residents: 4, fb: 50, labelIt: '4 abitanti: +50 F + uovo sorpresa', labelEn: '4 residents: +50 F + surprise egg' },
  { residents: 8, fb: 100, labelIt: '8 abitanti: +100 F + uovo raro', labelEn: '8 residents: +100 F + rare egg' },
  { residents: 12, fb: 200, labelIt: '12 abitanti: +200 F + uovo Cristallo', labelEn: '12 residents: +200 F + Crystal egg' },
];

function openCityGift(navigate) {
  const s = getState();
  const tier = s.cityGiftTier || 0;
  const nextGift = CITY_GIFTS[tier];
  const canClaim = nextGift && s.city.length >= nextGift.residents;

  const modal = showModal(
    el(
      'div',
      {},
      el('h2', { text: tr('REGALI DELLA CITTÀ', 'CITY MILESTONES') }),
      el(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: '6px', textAlign: 'left', marginBottom: '12px' } },
        CITY_GIFTS.map((g, i) =>
          el('div', {
            class: 'setting-toggle-row',
            style: { opacity: i < tier ? 0.6 : 1 },
            text: `${i < tier ? '[OK] ' : s.city.length >= g.residents ? '[★] ' : `[${s.city.length}/${g.residents}] `}${tr(g.labelIt, g.labelEn)}`,
          }),
        ),
      ),
      el('button', {
        class: 'btn-chunky tone-lime small',
        disabled: !canClaim,
        text: canClaim ? tr('RISCUOTI REGALO!', 'CLAIM GIFT!') : nextGift ? tr(`SERVONO ${nextGift.residents} ABITANTI (${s.city.length}/${nextGift.residents})`, `NEED ${nextGift.residents} RESIDENTS (${s.city.length}/${nextGift.residents})`) : tr('TUTTI RISCUOTITI!', 'ALL CLAIMED!'),
        onClick: () => {
          if (!canClaim) return;
          update((d) => {
            d.cityGiftTier = tier + 1;
            grantEggToken(d, { reason: 'city-gift', preferMotif: tier === 2 ? 'crystal' : null });
          });
          addFurbucks(nextGift.fb);
          playSfx('coin');
          modal.close();
          showToast(tr(`Regalo riscosso! +${nextGift.fb} Furbucks e nuovo uovo!`, `Gift claimed! +${nextGift.fb} Furbucks & new egg!`), 'furbucks', 3200);
          navigate('city');
        },
      }),
    ),
  );
}

export function renderCity(ctx) {
  const { root, navigate, back } = ctx;
  const s = getState();
  const WINDOWS_PER_TOWER = 9;

  const towers = TOWER_PATTERN_IDS.map((patternId, colIdx) => {
    const uid = `tw${colIdx}`;
    const windows = [];
    for (let row = 0; row < WINDOWS_PER_TOWER; row++) {
      // Fill bottom row first across all 6 towers, just like the original skyline.
      const fillRowFromBottom = WINDOWS_PER_TOWER - 1 - row;
      const residentIdx = fillRowFromBottom * 6 + colIdx;
      const resident = s.city[residentIdx];
      if (resident) {
        windows.push(
          el(
            'div',
            { class: 'tower-window occupied' },
            el('button', {
              class: 'tower-window-btn',
              'aria-label': getNameById(resident.nameId).furbish,
              html: miniFurblingFace(resident.patternId),
              onClick: () => {
                playSfx('pop');
                openResidentModal(resident, residentIdx, navigate);
              },
            }),
          ),
        );
      } else {
        windows.push(el('div', { class: 'tower-window' }));
      }
    }
    return el(
      'div',
      { class: 'city-tower' },
      el('div', { class: 'tower-roof', html: towerPatternFill(uid, patternId) }),
      el('div', { class: 'tower-body' }, windows, el('div', { class: 'tower-door' })),
      el('div', { style: { height: '14px', border: '3px solid #120a24', borderTop: 'none' }, html: towerPatternFill(`${uid}b`, patternId) }),
    );
  });

  root.replaceChildren(
    el(
      'section',
      { class: 'screen screen-city' },
      el('div', { class: 'city-sun' }),
      el('div', { class: 'city-hills' }),
      el(
        'div',
        { class: 'city-top-bar' },
        backButton(back),
        el('span', { style: { width: '170px' } }),
        el(
          'button',
          {
            class: 'city-gift-btn',
            'aria-label': tr('Regali città', 'City gifts'),
            onClick: () => {
              playSfx('pop');
              openCityGift(navigate);
            },
          },
          svgEl(iconSvg('gift', 32)),
        ),
      ),
      el(
        'button',
        {
          class: 'city-blimp',
          style: { background: 'none', top: 'calc(52px + env(safe-area-inset-top, 0px))' },
          'aria-label': tr('Dirigibile di Furby City', 'Furby City zeppelin'),
          onClick: () => {
            playSfx('pop');
            if (!s.city.length) {
              showToast(tr('Nessun abitante ancora! Fai schiudere un uovo, prenditi cura del Furbling e spediscilo qui con la scala mobile.', 'No residents yet! Hatch an egg, care for your Furbling and send them here via the escalator.'), 'info', 3600);
            } else {
              openRecallPicker(navigate);
            }
          },
          html: blimpSvg(175),
        },
      ),
      el('div', { class: 'city-towers', style: { paddingTop: 'calc(148px + env(safe-area-inset-top, 0px))' } }, towers),
      el(
        'div',
        {
          style: {
            position: 'relative',
            zIndex: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 12px calc(8px + env(safe-area-inset-bottom, 0px))',
            background: 'rgba(9, 4, 18, 0.88)',
            borderTop: '3px solid var(--ink)',
          },
        },
        el('button', { class: 'btn-chunky tone-pink small', text: tr('NURSERY', 'NURSERY'), onClick: () => navigate('nursery') }),
        el('span', { style: { fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 700, color: 'var(--cyan-bright)' }, text: `${tr('ABITANTI', 'RESIDENTS')} ${s.city.length}/54` }),
        el('button', { class: 'btn-chunky tone-cyan small', text: tr('UOVA +', 'EGGS +'), onClick: () => navigate('eggs') }),
      ),
    ),
  );
  void dockBar;
  void FUR_PATTERNS;
}
