import { buildBoostStatus } from '../comair/boost.js';
import { synthesizeBoostResponse, synthesizeCommand } from '../comair/synth.js';
import { COMMAND_STATUS_REQUEST, PROFILES } from '../comair/constants.js';
import { buildChannelCoeffs, dominantTone } from '../comair/goertzel.js';
import { ComAirStreamDecoder } from '../comair/decoder.js';
import { BOOST_CHANNELS, STD_WINDOW_SIZE } from '../comair/constants.js';
import { FOOD_FLAVORS, PANTRY_ITEMS } from '../data/commands.js';
import { PHRASEBOOK } from '../data/phrasebook.js';

const FORCE_TO_BOOST_PERSONALITY = { 550: 3, 551: 2, 552: 5, 553: 1, 554: 4 };
const BOOST_TO_2012_REPORT = { 0: 900, 1: 903, 2: 905, 3: 902, 4: 901, 5: 904 };
const FOOD_BY_COMMAND = new Map(PANTRY_ITEMS.map((i) => [i.command, i]));

/**
 * A software Furby Boom used when playing without the physical toy (and for
 * one-tap protocol demos). Crucially, its Boost reply is NOT faked at the UI
 * layer: it synthesizes real dual-carrier 17/18 kHz PCM and runs it through
 * Goertzel + ComAirStreamDecoder, exercising the exact production RX path.
 */
export class VirtualFurby {
  constructor({ onResponse = () => {} } = {}) {
    this.onResponse = onResponse;
    this.state = {
      nameId: 103,
      patternId: 3,
      personalityId: 3,
      sick: false,
      fullness: 62,
      happiness: 84,
      awake: true,
    };
    this.lastReplyAt = 0;
    this.busy = false;
  }

  syncFrom(savedFurby) {
    if (!savedFurby) return;
    this.state.nameId = savedFurby.nameId;
    this.state.patternId = savedFurby.patternId;
    this.state.personalityId = savedFurby.personalityId;
    this.state.sick = Boolean(savedFurby.sick);
    this.state.fullness = savedFurby.needs?.food ?? this.state.fullness;
  }

  get status() {
    return { ...this.state };
  }

  /** Feeds Float32 PCM through the real Goertzel + stream decoder pipeline. */
  decodeOwnAudio(samples, sampleRate, kind) {
    const events = [];
    const decoder = new ComAirStreamDecoder({ onEvent: (e) => events.push(e), threshold: 0.01 });

    if (kind === 'boost') {
      const c1 = buildChannelCoeffs(BOOST_CHANNELS.ch1.frequencies, sampleRate);
      const c2 = buildChannelCoeffs(BOOST_CHANNELS.ch2.frequencies, sampleRate);
      const win = Math.round(sampleRate * 0.02);
      const hop = Math.round(sampleRate * 0.005);
      for (let start = 0; start + win <= samples.length; start += hop) {
        const r1 = dominantTone(samples, start, win, c1);
        const r2 = dominantTone(samples, start, win, c2);
        const atMs = ((start + win / 2) / sampleRate) * 1000;
        decoder.pushBoost('ch1', r1.symbol, r1.magnitude, r1.snr, atMs);
        decoder.pushBoost('ch2', r2.symbol, r2.magnitude, r2.snr, atMs);
      }
    } else {
      const coeffs = buildChannelCoeffs(PROFILES.hacksby.frequencies, sampleRate);
      const win = Math.round(sampleRate * (STD_WINDOW_SIZE / 44100));
      const hop = Math.round(sampleRate * 0.004);
      for (let start = 0; start + win <= samples.length; start += hop) {
        const r = dominantTone(samples, start, win, coeffs);
        decoder.pushStandard(r.symbol, r.magnitude, r.snr, ((start + win / 2) / sampleRate) * 1000);
      }
    }

    for (const ev of events) {
      if (ev.type === 'command' || ev.type === 'boost') {
        this.onResponse({ ...ev, simulated: true, at: Date.now() });
      }
    }
    return events;
  }

  replyBoost(delayMs = 220) {
    const built = buildBoostStatus(this.state);
    setTimeout(() => {
      const { samples, sampleRate } = synthesizeBoostResponse(built.ch1, built.ch2);
      this.decodeOwnAudio(samples, sampleRate, 'boost');
    }, delayMs);
  }

  replyCommand(command, delayMs = 260) {
    const now = Date.now();
    if (now - this.lastReplyAt < 400) return;
    this.lastReplyAt = now;
    setTimeout(() => {
      const { samples, sampleRate } = synthesizeCommand(command, { gain: 0.6 });
      this.decodeOwnAudio(samples, sampleRate, 'std');
    }, delayMs);
  }

  /** Reacts to a command sent by the app, updating internal stats and replying. */
  receiveCommand(command) {
    const s = this.state;

    if (command === 862 || command === 758) {
      s.awake = false;
      this.replyCommand(718);
      return;
    }
    if (command === 820 || command === 813 || command === 427 || command === 375) {
      s.awake = true;
    }
    if (!s.awake && command !== 820 && command !== 427) return;

    if (command === COMMAND_STATUS_REQUEST) {
      this.replyBoost();
      return;
    }

    if (FORCE_TO_BOOST_PERSONALITY[command] !== undefined) {
      s.personalityId = FORCE_TO_BOOST_PERSONALITY[command];
      s.happiness = Math.min(100, s.happiness + 5);
      this.replyCommand(BOOST_TO_2012_REPORT[s.personalityId] || 900);
      return;
    }

    if (command === 813) {
      const pick = PHRASEBOOK[Math.floor(Math.random() * PHRASEBOOK.length)];
      this.lastReplyAt = 0;
      this.replyCommand(pick.id, 300);
      return;
    }

    if (command === 896) {
      this.replyCommand(54); // Oo-nye doo? ("Where are you / what's it?")
      return;
    }

    if (command === 772) {
      s.sick = true;
      s.happiness = Math.max(0, s.happiness - 20);
      this.replyCommand(711);
      return;
    }
    if (command === 236) {
      s.sick = false;
      s.happiness = Math.min(100, s.happiness + 15);
      this.replyCommand(29); // "Me very happy, yeah!"
      return;
    }

    const food = FOOD_BY_COMMAND.get(command);
    if (food || (command >= 350 && command <= 425)) {
      const flavorKey = food?.flavor ?? 'like';
      const flavor = FOOD_FLAVORS[flavorKey] || FOOD_FLAVORS.like;
      const liked = !['dislike', 'spitting', 'vomit'].includes(flavorKey);
      s.fullness = Math.min(100, s.fullness + (liked ? 12 : 2));
      s.happiness = Math.max(0, Math.min(100, s.happiness + (liked ? 6 : -8)));
      // Furby acknowledges with its personality report, then a food phrase.
      this.replyCommand(BOOST_TO_2012_REPORT[s.personalityId] || 900, 220);
      setTimeout(() => {
        this.lastReplyAt = 0;
        this.replyCommand(liked ? 11 : 31, 0);
      }, 650);
      void flavor;
      return;
    }

    if (command === 727 || command === 728) {
      s.happiness = Math.max(0, s.happiness - 2);
      this.replyCommand(28); // Hey! Boo!
      return;
    }
    if (command === 729 || command === 731) {
      s.happiness = Math.min(100, s.happiness + 6);
      this.replyCommand(26); // Noo-loo (happy)
      return;
    }
    if (command === 735) {
      this.replyCommand(704, 700);
      return;
    }

    // Generic playful command: improve mood slightly and report personality.
    if (command >= 860 && command <= 870) {
      s.happiness = Math.min(100, s.happiness + 3);
    }
    this.replyCommand(BOOST_TO_2012_REPORT[s.personalityId] || 900);
  }
}
