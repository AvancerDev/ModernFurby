import { getState, update, subscribe, tr, clearLog } from '../../state/store.js';
import { session, onSessionEvent } from '../../comair/session.js';
import { encodeCommand, interleaveSync } from '../../comair/packet.js';
import { PROFILES, symbolToChar } from '../../comair/constants.js';
import { synthesizeCommand, encodeWav } from '../../comair/synth.js';
import { searchPhrases, lookupPhrase } from '../../data/phrasebook.js';
import { COMMAND_GROUPS, describeCommand } from '../../data/commands.js';
import { iconSvg } from '../art.js';
import { itemArtSvg } from '../item-art.js';
import {
  el,
  svgEl,
  playSfx,
  topHud,
  dockBar,
  showToast,
  openSettingsModal,
  createFurbyAvatar,
} from '../dom.js';

const send = (cmd, opts) => session.send(cmd, opts).catch(() => {});

export function renderLogList(entries, { max = 30, emptyText = null } = {}) {
  const list = el('div', { class: 'log-list' });
  if (!entries.length) {
    list.append(
      el('div', {
        style: { fontSize: '11px', color: '#94a3b8', textAlign: 'center', padding: '8px' },
        text: emptyText || tr('Nessun pacchetto ancora. Invia un comando o ascolta il Furby.', 'No packets yet. Send a command or listen to Furby.'),
      }),
    );
    return list;
  }
  const recent = entries.slice(-max).reverse();
  for (const entry of recent) {
    const time = entry.at ? new Date(entry.at).toLocaleTimeString('it-IT', { hour12: false }) : '';
    list.append(
      el(
        'div',
        { class: `log-row dir-${entry.dir}`, title: entry.detail || '' },
        el('span', { class: 'log-dir', text: entry.dir === 'tx' ? 'TX ▶' : entry.kind === 'boost' ? 'BST ◀' : 'RX ◀' }),
        el(
          'div',
          { style: { minWidth: 0 } },
          el('div', { class: 'log-label', text: entry.label }),
          entry.detail ? el('span', { class: 'log-detail', text: entry.detail }) : null,
        ),
        el(
          'div',
          { style: { textAlign: 'right' } },
          el('div', { class: 'log-code', text: String(entry.command) }),
          el('div', { style: { fontSize: '8.5px', color: '#64748b' }, text: time.slice(0, 8) }),
        ),
      ),
    );
  }
  return list;
}

/* =====================================================================
 * LIVE TRANSLATOR + 352-PHRASE FURBISH PHRASEBOOK
 * ===================================================================== */
export function renderTranslator(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let query = '';
  let lastPhrase = getState().connection.lastRx;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  const avatar = createFurbyAvatar({ size: 110, showBubble: false });
  addCleanup(() => avatar.destroy());

  const furbishOut = el('div', { class: 'furbish-line', style: { fontSize: '28px' } });
  const meaningOut = el('div', { style: { fontWeight: 800, fontSize: '14px', lineHeight: 1.25 } });
  const idOut = el('span', { class: 'food-code-chip' });

  function paintLast() {
    if (!lastPhrase) {
      furbishOut.textContent = 'Ay-ay-lee-koo…';
      meaningOut.textContent = tr('Attiva il microfono o premi “Chiedi a Furby” per ascoltare una frase.', 'Enable the mic or tap “Ask Furby” to hear a phrase.');
      idOut.textContent = 'RX —';
      return;
    }
    const phrase = lastPhrase.phrase || lookupPhrase(lastPhrase.command);
    furbishOut.textContent = phrase ? phrase.furbish : lastPhrase.furbish || 'Doo-ay!';
    meaningOut.textContent = phrase ? tr(phrase) : lastPhrase.label;
    idOut.textContent = `#${lastPhrase.command}`;
  }
  paintLast();

  const micBtn = el('button', { class: 'btn-chunky tone-pink small' });
  function paintMicBtn() {
    const st = getState().connection.micState;
    const on = st === 'listening';
    micBtn.className = `btn-chunky small ${on ? 'tone-lime' : 'tone-pink'}`;
    micBtn.textContent =
      st === 'starting'
        ? tr('ATTIVAZIONE…', 'STARTING…')
        : on
        ? tr('MIC ATTIVO', 'MIC ON')
        : tr('ATTIVA MIC', 'ENABLE MIC');
  }
  paintMicBtn();

  micBtn.addEventListener('click', async () => {
    playSfx('tap');
    if (getState().connection.micState === 'listening') {
      session.stopMic();
    } else {
      session.unlock();
      await session.startMic();
    }
    paintMicBtn();
  });

  const askBtn = el('button', {
    class: 'btn-chunky tone-cyan small',
    text: tr('CHIEDI A FURBY (813)', 'ASK FURBY (813)'),
    onClick: () => {
      playSfx('pop');
      session.unlock();
      send(813);
    },
  });

  const listWrap = el('div', { class: 'translator-list' });
  function paintList() {
    const results = searchPhrases(query, getState().lang);
    const frag = document.createDocumentFragment();
    if (!results.length) {
      frag.append(el('div', { style: { textAlign: 'center', padding: '20px', opacity: 0.7 }, text: tr('Nessuna frase trovata.', 'No phrases found.') }));
    }
    // Cap DOM size for instant typing while still covering full phrasebook.
    for (const p of results.slice(0, 120)) {
      const row = el(
        'button',
        {
          class: 'phrase-row',
          title: tr('Tocca per trasmettere questa frase via ComAir', 'Tap to transmit this phrase via ComAir'),
          onClick: () => {
            playSfx('tap');
            session.unlock();
            lastPhrase = { command: p.id, phrase: p, label: tr(p) };
            paintLast();
            send(p.id, { label: `${p.furbish} (${tr(p)})` });
          },
        },
        el('span', { class: 'p-id', text: String(p.id) }),
        el(
          'div',
          {},
          el('div', { class: 'p-furbish', text: p.furbish }),
          el('div', { class: 'p-meaning', text: tr(p) }),
        ),
      );
      frag.append(row);
    }
    if (results.length > 120) {
      frag.append(el('div', { style: { textAlign: 'center', fontSize: '11px', opacity: 0.7, padding: '6px' }, text: tr(`Altre ${results.length - 120} frasi: raffina la ricerca.`, `${results.length - 120} more phrases: refine your search.`) }));
    }
    listWrap.replaceChildren(frag);
  }
  paintList();

  const searchInput = el('input', {
    class: 'search-input',
    type: 'search',
    placeholder: tr('Cerca in Furbish o in italiano… (352 frasi)', 'Search Furbish or English… (352 phrases)'),
    'aria-label': tr('Cerca frase', 'Search phrase'),
    onInput: (ev) => {
      query = ev.target.value;
      paintList();
    },
  });

  const offRx = onSessionEvent('rx-command', (ev) => {
    lastPhrase = { command: ev.command, phrase: ev.phrase, label: ev.label, furbish: ev.phrase?.furbish };
    paintLast();
    if (ev.phrase) avatar.setMood('happy', 2000);
  });
  const offMic = onSessionEvent('mic-state', paintMicBtn);
  const unsubStore = subscribe(() => paintMicBtn());
  addCleanup(() => {
    offRx();
    offMic();
    unsubStore();
  });

  root.replaceChildren(
    el(
      'section',
      { class: 'screen bg-purple-hound' },
      topHud({ title: tr('TRADUTTORE', 'TRANSLATOR'), tone: 'orange', onBack: back, onPause }),
      el(
        'div',
        { style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '2px 12px 8px' } },
        avatar.node,
        el(
          'div',
          {
            style: {
              flex: 1,
              minWidth: 0,
              background: '#f8fafc',
              color: 'var(--ink)',
              border: '3px solid var(--ink)',
              borderRadius: '16px',
              padding: '8px 12px',
              boxShadow: '0 4px 0 var(--ink)',
            },
          },
          el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' } },
            el('small', { style: { fontWeight: 800, textTransform: 'uppercase', opacity: 0.6 }, text: tr('Ultima frase', 'Last phrase') }),
            idOut),
          furbishOut,
          meaningOut,
        ),
      ),
      el('div', { style: { display: 'flex', gap: '8px', justifyContent: 'center', padding: '0 12px 8px', flexWrap: 'wrap' } }, micBtn, askBtn),
      el('div', { style: { padding: '0 12px 6px' } }, searchInput),
      listWrap,
      dockBar({ active: 'translator', navigate, onPause }),
    ),
  );
}

/* =====================================================================
 * COMAIR LAB — packet inspector, raw TX, WAV export, acoustic loopback
 * ===================================================================== */
function packetChipRow(packet) {
  return el(
    'div',
    { class: 'packet-viz' },
    Array.from(packet).map((sym, idx) => {
      const role = idx === 0 ? 'prefix' : idx <= 3 ? 'data' : idx <= 7 ? 'crc' : 'footer';
      const title = idx === 0 ? 'Prefix (11)' : idx <= 3 ? `Data dibit ${idx}` : idx <= 7 ? `Checksum dibit ${idx - 3}` : 'Footer 1032';
      return el('span', { class: `packet-chip ${role}`, title, text: String(sym) });
    }),
  );
}

function syncToneRow(packet, profileId) {
  const slots = interleaveSync(packet);
  const freqs = PROFILES[profileId].frequencies;
  return el(
    'div',
    { style: { marginTop: '5px' } },
    el(
      'div',
      { class: 'packet-viz', style: { gap: '2px' } },
      Array.from(slots).map((sym, i) =>
        el('span', {
          class: `packet-chip ${sym === 4 ? 'sync' : 'data'}`,
          style: { padding: '1px 4px', fontSize: '11px' },
          title: `${freqs[sym]} Hz`,
          text: symbolToChar(sym),
          dataset: { slot: i },
        }),
      ),
    ),
    el('div', {
      style: { fontFamily: 'ui-monospace, monospace', fontSize: '9.5px', color: '#94a3b8', marginTop: '3px' },
      text: `25 slot × 20 ms = 0,50 s  (+ pausa ${PROFILES[profileId].interPacketGapSeconds.toFixed(2)} s)`,
    }),
  );
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function renderLab(ctx) {
  const { root, navigate, back, addCleanup } = ctx;
  let rawCmd = 427;
  let activeGroup = 'session';
  let loopbackBusy = false;
  const onPause = () => openSettingsModal({ navigate, onReset: ctx.resetSave });

  /* --- Connection & audio settings --- */
  const statusPill = el('span', { class: 'status-pill' });
  const micPill = el('span', { class: 'status-pill' });
  let micToggleBtn = null;
  function paintStatus() {
    const s = getState();
    statusPill.className = `status-pill ${s.mode !== 'none' ? 'on' : ''}`;
    statusPill.textContent =
      s.mode === 'physical' ? tr('FURBY REALE', 'PHYSICAL FURBY') : s.mode === 'virtual' ? tr('FURBY VIRTUALE', 'VIRTUAL FURBY') : tr('NON CONNESSO', 'NOT CONNECTED');
    const mic = s.connection.micState;
    micPill.className = `status-pill ${mic === 'listening' ? 'on' : mic === 'error' ? 'err' : ''}`;
    micPill.textContent = `MIC: ${mic.toUpperCase()}`;
    if (micToggleBtn) {
      micToggleBtn.textContent = mic === 'listening' ? tr('FERMA MIC', 'STOP MIC') : mic === 'starting' ? tr('AVVIO…', 'STARTING…') : tr('AVVIA MIC', 'START MIC');
      micToggleBtn.className = `btn-chunky small ${mic === 'listening' ? 'tone-pink' : 'tone-dark'}`;
    }
  }
  paintStatus();

  const profileSelect = el(
    'select',
    {
      class: 'lab-select',
      'aria-label': tr('Profilo di sintesi', 'Synthesis profile'),
      onChange: (ev) => {
        update((s) => {
          s.settings.profile = ev.target.value;
        });
        session.applySettings();
        paintInspector();
      },
    },
    el('option', { value: 'hacksby', text: 'Hacksby · 16ms + 4ms sweep' }),
    el('option', { value: 'gplib', text: 'GPLib (app ufficiale) · 50 Hz' }),
  );
  profileSelect.value = getState().settings.profile;

  const volInput = el('input', {
    type: 'range', min: '0.1', max: '1', step: '0.05',
    value: String(getState().settings.volume),
    'aria-label': tr('Volume ComAir', 'ComAir volume'),
    onInput: (ev) => {
      update((s) => {
        s.settings.volume = Number(ev.target.value);
      });
      session.applySettings();
    },
  });

  const thrInput = el('input', {
    type: 'range', min: '0.01', max: '0.08', step: '0.005',
    value: String(getState().settings.micThreshold),
    'aria-label': tr('Soglia Goertzel RX', 'Goertzel RX threshold'),
    onInput: (ev) => {
      update((s) => {
        s.settings.micThreshold = Number(ev.target.value);
      });
      session.applySettings();
    },
  });

  const keepAliveSwitch = el('button', {
    class: `switch ${getState().settings.keepAlive ? 'on' : ''}`,
    role: 'switch',
    'aria-label': 'Keep-alive 820',
    onClick: (ev) => {
      const next = !getState().settings.keepAlive;
      update((s) => {
        s.settings.keepAlive = next;
      });
      session.applySettings();
      ev.currentTarget.classList.toggle('on', next);
    },
  });

  /* --- Raw command & packet inspector --- */
  const cmdInput = el('input', {
    type: 'number', min: '0', max: '1023', step: '1', value: String(rawCmd),
    'aria-label': tr('Comando 0..1023', 'Command 0..1023'),
    onChange: (ev) => {
      const v = Number(ev.target.value);
      if (Number.isInteger(v) && v >= 0 && v <= 1023) {
        rawCmd = v;
        paintInspector();
      } else {
        ev.target.value = String(rawCmd);
        showToast(tr('Il comando deve essere un intero tra 0 e 1023 (10 bit).', 'Command must be an integer in [0..1023] (10 bits).'), 'error');
      }
    },
  });

  const inspectorSlot = el('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } });
  function setRawCmd(v) {
    rawCmd = v;
    cmdInput.value = String(v);
    paintInspector();
  }

  function paintInspector() {
    const profileId = getState().settings.profile;
    const { highValue, lowValue, packets } = encodeCommand(rawCmd);
    const bin = rawCmd.toString(2).padStart(10, '0');
    inspectorSlot.replaceChildren(
      el(
        'div',
        { style: { display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px', fontSize: '11px', fontWeight: 800 } },
        el('span', { style: { color: 'var(--yellow)' }, text: describeCommand(rawCmd, getState().lang) }),
        el('span', { style: { fontFamily: 'ui-monospace, monospace', color: 'var(--cyan-bright)' }, text: `0b${bin.slice(0, 5)} ${bin.slice(5)}` }),
      ),
      el(
        'div',
        {},
        el('div', { style: { fontSize: '11px', fontWeight: 800, marginBottom: '4px' }, text: `P1 · bits 9..5 → ${highValue} (0x${highValue.toString(16)})` }),
        packetChipRow(packets[0]),
        syncToneRow(packets[0], profileId),
      ),
      el(
        'div',
        {},
        el('div', { style: { fontSize: '11px', fontWeight: 800, marginBottom: '4px' }, text: `P2 · bits 4..0 | 0x20 → ${lowValue} (0x${lowValue.toString(16)})` }),
        packetChipRow(packets[1]),
        syncToneRow(packets[1], profileId),
      ),
      el('div', {
        style: { fontFamily: 'ui-monospace, monospace', fontSize: '10px', color: 'var(--cyan-bright)', padding: '4px 6px', background: 'rgba(9,4,18,.5)', borderRadius: '8px', lineHeight: 1.4 },
        text: (() => { const f = PROFILES[getState().settings.profile].frequencies; return `Toni: 0=${(f[0]/1000).toFixed(2)}k · 1=${(f[1]/1000).toFixed(2)}k · 2=${(f[2]/1000).toFixed(2)}k · 3=${(f[3]/1000).toFixed(2)}k · X=${(f[4]/1000).toFixed(2)}k`; })(),
      }),
      el(
        'div',
        { style: { fontSize: '10px', color: '#cbd5e1', lineHeight: 1.5 } },
        el('span', { class: 'packet-chip prefix', text: '3' }), ' Prefisso · ',
        el('span', { class: 'packet-chip data', text: 'g' }), ' Dati 6 bit · ',
        el('span', { class: 'packet-chip crc', text: 'c' }), ' Checksum · ',
        el('span', { class: 'packet-chip footer', text: '1032' }), ' Footer · ',
        el('span', { class: 'packet-chip sync', text: 'X' }), ' Sync 17,5 kHz',
      ),
    );
  }
  paintInspector();

  const sendRawBtn = el('button', {
    class: 'btn-chunky tone-cyan small',
    text: tr('INVIA', 'SEND'),
    onClick: () => {
      playSfx('pop');
      session.unlock();
      send(rawCmd);
    },
  });

  const wavBtn = el('button', {
    class: 'btn-chunky small',
    text: '.WAV ↓',
    title: tr('Esporta file WAV 44,1 kHz 16-bit', 'Export 44.1 kHz 16-bit WAV'),
    onClick: () => {
      playSfx('tap');
      const s = getState().settings;
      const synth = synthesizeCommand(rawCmd, { profile: s.profile, gain: s.volume });
      const wav = encodeWav(synth.samples, synth.sampleRate);
      downloadBlob(new Blob([wav], { type: 'audio/wav' }), `comair-${s.profile}-cmd-${rawCmd}.wav`);
      showToast(tr(`WAV del comando ${rawCmd} esportato (${synth.durationSeconds.toFixed(2)}s).`, `WAV for command ${rawCmd} exported (${synth.durationSeconds.toFixed(2)}s).`), 'success');
    },
  });

  /* --- Acoustic loopback & virtual RX tests --- */
  const loopStatus = el('div', { style: { fontSize: '11px', fontWeight: 800, color: '#cbd5e1', lineHeight: 1.35 } ,
    text: tr('Prova la catena completa: le casse emettono il comando e il microfono del dispositivo lo decodifica via Goertzel.', 'Test the full chain: speakers emit the command and this device’s mic decodes it via Goertzel.') });

  const loopBtn = el('button', {
    class: 'btn-chunky tone-lime small',
    text: tr('TEST LOOPBACK ACUSTICO', 'ACOUSTIC LOOPBACK TEST'),
    onClick: async () => {
      if (loopbackBusy) return;
      loopbackBusy = true;
      loopBtn.disabled = true;
      playSfx('tap');
      const target = rawCmd;
      loopStatus.textContent = tr('Attivazione microfono senza muting TX…', 'Enabling microphone with TX unmuted…');
      session.loopbackEnabled = true;
      const micOk = await session.startMic();
      if (!micOk) {
        session.loopbackEnabled = false;
        loopStatus.textContent = tr('Microfono non disponibile o permesso negato.', 'Microphone unavailable or permission denied.');
        loopbackBusy = false;
        loopBtn.disabled = false;
        return;
      }
      loopStatus.textContent = tr(`Trasmetto comando ${target} dalle casse e ascolto…`, `Transmitting command ${target} over speakers and listening…`);

      let offRx = null;
      const heard = new Promise((resolve) => {
        const startedAt = performance.now();
        const timer = setTimeout(() => resolve(null), 4800);
        offRx = onSessionEvent('rx-command', (ev) => {
          if (!ev.simulated && ev.command === target) {
            clearTimeout(timer);
            resolve(Math.round(performance.now() - startedAt));
          }
        });
      });
      await session.send(target, { label: `Loopback test #${target}`, animate: false }).catch(() => {});
      const latencyMs = await heard;
      offRx?.();
      session.loopbackEnabled = false;

      if (latencyMs !== null) {
        playSfx('success');
        loopStatus.textContent = tr(`✓ SUCCESSO! Il microfono ha decodificato il comando ${target} in ${latencyMs} ms!`, `✓ SUCCESS! Microphone decoded command ${target} in ${latencyMs} ms!`);
      } else {
        playSfx('error');
        loopStatus.textContent = tr('Non captato entro 4,8 s. Alza il volume al massimo, scollega le cuffie e allontana il microfono dalle casse di 5–15 cm.', 'Not heard within 4.8 s. Turn volume up, unplug headphones and keep the mic 5–15 cm from the speaker.');
      }
      loopbackBusy = false;
      loopBtn.disabled = false;
    },
  });

  const simRxBtn = el('button', {
    class: 'btn-chunky tone-pink small',
    text: tr('SIMULA RX (PCM → DSP)', 'SIMULATE RX (PCM → DSP)'),
    title: tr('Sintetizza in memoria la risposta del Furby e la decodifica con Goertzel', 'Synthesize Furby reply in memory and decode via Goertzel'),
    onClick: () => {
      playSfx('pop');
      session.virtualFurby.lastReplyAt = 0;
      session.virtualFurby.replyCommand(rawCmd, 80);
      loopStatus.textContent = tr(`Risposta #${rawCmd} sintetizzata in PCM e passata al decoder Goertzel (guarda il log RX).`, `Reply #${rawCmd} synthesized to PCM and fed to the Goertzel decoder (see RX log).`);
    },
  });

  /* --- Command catalog --- */
  const tabsWrap = el('div', { class: 'cmd-cat-tabs' });
  const gridWrap = el('div', { class: 'cmd-mini-grid' });

  function paintCatalog() {
    tabsWrap.replaceChildren(
      ...COMMAND_GROUPS.map((g) =>
        el('button', {
          class: `cmd-cat-tab ${g.id === activeGroup ? 'active' : ''}`,
          text: tr(g),
          onClick: () => {
            activeGroup = g.id;
            playSfx('tap');
            paintCatalog();
          },
        }),
      ),
    );
    const group = COMMAND_GROUPS.find((g) => g.id === activeGroup) || COMMAND_GROUPS[0];
    gridWrap.replaceChildren(
      ...group.entries.map((entry) =>
        el(
          'button',
          {
            class: 'cmd-mini-btn',
            style: entry.dir === 'rx' ? { opacity: 0.85, borderStyle: 'dashed' } : null,
            title: entry.dir === 'rx' ? tr('Evento RX: clicca per ispezionare/simulare', 'RX event: click to inspect/simulate') : tr('Clicca per inviare', 'Click to send'),
            onClick: () => {
              playSfx('pop');
              session.unlock();
              setRawCmd(entry.id);
              if (entry.sendable) send(entry.id);
              else session.virtualFurby.replyCommand(entry.id, 60);
            },
          },
          el('b', { text: String(entry.id) }),
          el('span', { text: tr(entry) }),
        ),
      ),
    );
  }
  paintCatalog();

  /* --- Live TX/RX log --- */
  const logSlot = el('div', {});
  function paintLog() {
    logSlot.replaceChildren(renderLogList(getState().log, { max: 16 }));
  }
  paintLog();

  const unsub = subscribe(() => {
    paintStatus();
    paintLog();
  });
  addCleanup(unsub);

  const connButtons = el(
    'div',
    { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' } },
    el('button', {
      class: 'btn-chunky tone-cyan small',
      text: tr('SCANSIONA BOOM (427)', 'SCAN BOOM (427)'),
      onClick: () => navigate('scan', { mode: 'physical', auto: true }),
    }),
    el('button', {
      class: 'btn-chunky tone-pink small',
      text: tr('USA VIRTUALE', 'USE VIRTUAL'),
      onClick: async () => {
        playSfx('tap');
        session.unlock();
        await session.scanVirtualBoom();
        paintStatus();
      },
    }),
    micToggleBtn = el('button', {
      class: 'btn-chunky tone-dark small',
      onClick: async () => {
        playSfx('tap');
        if (getState().connection.micState === 'listening') {
          session.stopMic();
          paintStatus();
        } else {
          session.unlock();
          await session.startMic();
          paintStatus();
        }
      },
    }),
  );

  paintStatus();
  root.replaceChildren(
    el(
      'section',
      { class: 'screen bg-purple-hound' },
      topHud({ title: 'COMAIR LAB', tone: 'purple', onBack: back, onPause, showBill: false }),
      el(
        'div',
        { class: 'lab-scroll' },
        el(
          'div',
          { class: 'panel-box' },
          el('h3', {}, tr('CONNESSIONE & AUDIO', 'CONNECTION & AUDIO'), statusPill),
          el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center', marginBottom: '6px' } },
            micPill,
            el('span', { html: itemArtSvg('mic', 26), style: { display: 'inline-flex' } })),
          connButtons,
          el('div', { class: 'lab-row', style: { marginTop: '8px' } }, el('span', { text: tr('Profilo TX', 'TX profile') }), profileSelect),
          el('div', { class: 'lab-row' }, el('span', { text: tr('Volume', 'Volume') }), volInput),
          el('div', { class: 'lab-row' }, el('span', { text: tr('Soglia RX', 'RX threshold') }), thrInput),
          el('div', { class: 'lab-row' }, el('span', { text: 'Keep-alive #820 (35s)' }), keepAliveSwitch),
        ),
        el(
          'div',
          { class: 'panel-box' },
          el('h3', { text: tr('ISPETTORE PACCHETTO COMAIR', 'COMAIR PACKET INSPECTOR') }),
          el('div', { class: 'raw-send-row', style: { marginBottom: '8px' } }, cmdInput, sendRawBtn, wavBtn),
          inspectorSlot,
        ),
        el(
          'div',
          { class: 'panel-box' },
          el('h3', { text: 'TEST DSP & LOOPBACK' }),
          el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' } }, loopBtn, simRxBtn),
          loopStatus,
        ),
        el(
          'div',
          { class: 'panel-box' },
          el('h3', { text: tr('CATALOGO COMANDI', 'COMMAND CATALOG') }),
          tabsWrap,
          gridWrap,
        ),
        el(
          'div',
          { class: 'panel-box' },
          el(
            'h3',
            {},
            tr('REGISTRO TX / RX', 'TX / RX LOG'),
            el('button', {
              class: 'btn-chunky tone-dark small',
              style: { fontSize: '14px', padding: '2px 8px' },
              text: tr('PULISCI', 'CLEAR'),
              onClick: () => {
                clearLog();
                playSfx('tap');
              },
            }),
          ),
          logSlot,
        ),
      ),
      dockBar({ active: 'lab', navigate, onPause }),
    ),
  );
}
