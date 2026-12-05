import { ComAirPlayer } from './player.js';
import { ComAirReceiver, friendlyReceiverError } from './receiver.js';
import { encodeCommand } from './packet.js';
import { formatSymbols, COMMAND_STATUS_REQUEST } from './constants.js';
import { getState, update, appendLog, tr, clampStat, grantEggToken } from '../state/store.js';

const recentEggUnlocks = new Map();
import { VirtualFurby } from '../state/virtual-furby.js';
import { describeCommand, lookupCommand, EGG_UNLOCKS } from '../data/commands.js';
import { PERSONALITY_REPORTS, getNameById, getPatternById } from '../data/boom-data.js';
import { lookupPhrase } from '../data/phrasebook.js';

/** Lightweight UI event bus (decouples screens from audio internals). */
const bus = new EventTarget();
export function onSessionEvent(type, handler) {
  const wrapped = (ev) => handler(ev.detail);
  bus.addEventListener(type, wrapped);
  return () => bus.removeEventListener(type, wrapped);
}
function emitUi(type, detail = {}) {
  bus.dispatchEvent(new CustomEvent(type, { detail }));
}

let muteReleaseTimer = null;
let scanWaiter = null;

function applyBoostStatus(status) {
  const name = getNameById(status.nameId);
  const pattern = getPatternById(status.patternId);
  const egg = EGG_UNLOCKS.find((e) => e.patternId === status.patternId);

  update((s) => {
    s.furby.nameId = status.nameId > 0 && status.nameId <= 130 ? status.nameId : s.furby.nameId;
    if (status.patternId > 0 && status.patternId <= 24) s.furby.patternId = status.patternId;
    if (status.personalityId >= 1 && status.personalityId <= 5) {
      s.furby.personalityId = status.personalityId;
    }
    s.furby.sick = status.sick;
    s.furby.needs.food = clampStat(status.fullness);
    s.furby.needs.health = status.sick ? Math.min(s.furby.needs.health, 35) : Math.max(s.furby.needs.health, status.happiness);
    s.furby.lastBoostAt = Date.now();
    if (egg && !s.eggs.discovered.includes(egg.id)) grantEggToken(s, { eggId: egg.id, reason: 'boost' });
    if (pattern.crystal) s.crystalUnlocked = true;
    s.connection.scanState = 'found';
    s.connection.lastRx = {
      command: 'BOOST',
      label: `${name.upper} · ${status.fullness}% / ${status.happiness}%`,
      furbish: '',
      at: Date.now(),
    };
  });

  appendLog({
    dir: 'rx',
    kind: 'boost',
    command: 'BOOST',
    label: `${name.upper} · ${tr(pattern)} · ${status.fullness}% / ${status.happiness}%`,
    detail: `CH1 0x${status.ch1.toString(16).padStart(5, '0')} · CH2 0x${status.ch2.toString(16).padStart(5, '0')} · data 0x${status.data.toString(16).padStart(9, '0')}`,
  });

  emitUi('boost-found', status);
  if (scanWaiter) {
    const resolve = scanWaiter;
    scanWaiter = null;
    resolve(status);
  }
}

function handleIncomingEvent(ev) {
  const lang = getState().lang;

  if (ev.type === 'boost') {
    applyBoostStatus(ev);
    return;
  }

  if (ev.type === 'packet') {
    emitUi('rx-packet', ev);
    return;
  }

  if (ev.type === 'boost-packet') {
    emitUi('rx-packet', ev);
    return;
  }

  if (ev.type === 'command') {
    const cmd = ev.command;
    const info = lookupCommand(cmd);
    const phrase = lookupPhrase(cmd);
    const label = describeCommand(cmd, lang);
    const detail = phrase ? phrase.furbish : info?.dir === 'rx' ? info.en : '';

    appendLog({
      dir: 'rx',
      kind: ev.simulated ? 'sim' : 'mic',
      command: cmd,
      label,
      detail,
    });

    update(
      (s) => {
        s.connection.lastRx = { command: cmd, label, furbish: phrase?.furbish || '', at: Date.now() };
      },
      { transient: true },
    );

    if (PERSONALITY_REPORTS[cmd]) {
      const boomId = PERSONALITY_REPORTS[cmd].boomId;
      update((s) => {
        s.furby.personalityId = boomId;
      });
    }
    if (cmd === 712 || cmd === 47 || cmd === 50) {
      update((s) => {
        s.furby.needs.food = clampStat(s.furby.needs.food - 8);
      });
    }
    if (cmd === 711 || cmd === 714 || cmd === 717) {
      update((s) => {
        s.furby.needs.health = clampStat(s.furby.needs.health - 6);
      });
    }

    const eggUnlock = EGG_UNLOCKS.find((e) => e.command === cmd);
    if (eggUnlock) {
      const now = Date.now();
      if (now - (recentEggUnlocks.get(cmd) || 0) > 15_000) {
        recentEggUnlocks.set(cmd, now);
        update((s) => {
          grantEggToken(s, { eggId: eggUnlock.id, reason: 'comair' });
        });
      }
    }

    emitUi('rx-command', { command: cmd, label, phrase, simulated: Boolean(ev.simulated) });
  }
}

const player = new ComAirPlayer({
  profile: getState().settings.profile,
  gain: getState().settings.volume,
  onEvent: (ev) => {
    if (ev.type === 'tx-start') {
      update(
        (s) => {
          s.connection.txActive = true;
        },
        { transient: true },
      );
      if (muteReleaseTimer) clearTimeout(muteReleaseTimer);
      if (!session.loopbackEnabled) receiver.setMuted(true);
      emitUi('tx-start', ev);
    } else if (ev.type === 'tx-end') {
      update(
        (s) => {
          s.connection.txActive = false;
        },
        { transient: true },
      );
      muteReleaseTimer = setTimeout(() => receiver.setMuted(false), 140);
      emitUi('tx-end', ev);
    } else if (ev.type === 'tx-error') {
      emitUi('toast', { kind: 'error', message: ev.error?.message || 'Errore audio' });
    }
  },
});

const receiver = new ComAirReceiver({
  threshold: getState().settings.micThreshold,
  onEvent: handleIncomingEvent,
  onMeter: (meters, atMs) => emitUi('meter', { meters, atMs }),
  onStateChange: (stateName, err) => {
    update(
      (s) => {
        s.connection.micState = stateName;
        s.connection.micError = err ? friendlyReceiverError(err) : '';
      },
      { transient: true },
    );
    emitUi('mic-state', { state: stateName, error: err });
  },
});

const virtualFurby = new VirtualFurby({
  onResponse: (ev) => handleIncomingEvent(ev),
});

export const session = {
  player,
  receiver,
  virtualFurby,
  loopbackEnabled: false,

  unlock() {
    player.unlock();
  },

  applySettings() {
    const { settings } = getState();
    player.setProfile(settings.profile);
    player.setGain(settings.volume);
    receiver.setThreshold(settings.micThreshold);
    if (getState().mode === 'physical') {
      player.setKeepAlive(settings.keepAlive);
    } else {
      player.setKeepAlive(false);
    }
  },

  /** Sends a 10-bit ComAir command and updates logs / virtual companion. */
  async send(command, { label = null, animate = true } = {}) {
    const lang = getState().lang;
    this.applySettings();
    const { packets } = encodeCommand(command);
    const text = label || describeCommand(command, lang);

    appendLog({
      dir: 'tx',
      kind: 'cmd',
      command,
      label: text,
      detail: `${formatSymbols(packets[0])}  |  ${formatSymbols(packets[1])}`,
    });

    update(
      (s) => {
        s.connection.lastTx = { command, label: text, at: Date.now() };
      },
      { transient: true },
    );

    if (animate) emitUi('ui-reaction', { command, phase: 'send' });

    try {
      const synth = await player.send(command);
      if (getState().mode === 'virtual') {
        virtualFurby.receiveCommand(command);
      }
      if (animate) emitUi('ui-reaction', { command, phase: 'sent' });
      return synth;
    } catch (err) {
      emitUi('toast', { kind: 'error', message: err.message });
      throw err;
    }
  },

  toast(message, kind = 'info') {
    emitUi('toast', { message, kind });
  },

  async startMic() {
    if (receiver.isActive) return true;
    try {
      await receiver.start();
      return true;
    } catch (err) {
      this.toast(friendlyReceiverError(err), 'error');
      return false;
    }
  },

  stopMic() {
    receiver.stop();
  },

  /** Connects to the physical Furby Boom via command 427 + Boost dual-carrier RX. */
  async scanPhysicalBoom() {
    this.unlock();
    update((s) => {
      s.connection.scanState = 'requesting';
    }, { transient: true });

    const micOk = await this.startMic();
    if (!micOk) {
      update((s) => {
        s.connection.scanState = 'idle';
      }, { transient: true });
      return null;
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      update((s) => {
        s.connection.scanState = attempt === 0 ? 'requesting' : 'listening';
      }, { transient: true });

      const responsePromise = new Promise((resolve) => {
        scanWaiter = resolve;
        setTimeout(() => {
          if (scanWaiter === resolve) {
            scanWaiter = null;
            resolve(null);
          }
        }, 4200);
      });

      await this.send(COMMAND_STATUS_REQUEST, { animate: false });
      const status = await responsePromise;
      if (status) {
        update((s) => {
          s.mode = 'physical';
          s.onboarded = true;
        });
        this.applySettings();
        return status;
      }
    }

    update((s) => {
      s.connection.scanState = 'timeout';
    }, { transient: true });
    emitUi('scan-timeout');
    return null;
  },

  /** One-tap virtual Boom scan: real command 427 TX + real Boost DSP decode. */
  async scanVirtualBoom() {
    this.unlock();
    update((s) => {
      s.mode = 'virtual';
      s.connection.scanState = 'requesting';
    }, { transient: true });

    virtualFurby.syncFrom(getState().furby);
    const responsePromise = new Promise((resolve) => {
      scanWaiter = resolve;
      setTimeout(() => {
        if (scanWaiter === resolve) {
          scanWaiter = null;
          resolve(null);
        }
      }, 4000);
    });

    await this.send(COMMAND_STATUS_REQUEST, { animate: false });
    const status = await responsePromise;
    update((s) => {
      s.onboarded = true;
      if (!status) s.connection.scanState = 'idle';
    });
    return status;
  },

  disconnect() {
    player.setKeepAlive(false);
    update((s) => {
      s.mode = 'none';
      s.connection.scanState = 'idle';
    });
  },
};
