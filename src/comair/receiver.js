import { PROFILES, BOOST_CHANNELS } from './constants.js';
import { buildChannelCoeffs, dominantTone } from './goertzel.js';
import { ComAirStreamDecoder } from './decoder.js';

export function friendlyReceiverError(err) {
  const name = err?.name;
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
      return 'Permesso microfono negato. Abilitalo nelle impostazioni del browser per ascoltare il Furby.';
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return 'Nessun microfono trovato su questo dispositivo.';
    case 'NotReadableError':
      return 'Il microfono è occupato da un’altra applicazione.';
    case 'SecurityError':
      return 'Il microfono richiede una connessione sicura (HTTPS o localhost).';
    default:
      return err?.message || 'Impossibile avviare l’ascolto ComAir.';
  }
}

/**
 * Live ComAir RX engine. Uses an AudioWorklet when available, with a
 * ScriptProcessorNode fallback sharing the exact same Goertzel math.
 */
export class ComAirReceiver {
  constructor({ onEvent = () => {}, onMeter = () => {}, onStateChange = () => {}, threshold = 0.025, minSnr = 1.3 } = {}) {
    this.decoder = new ComAirStreamDecoder({ onEvent, threshold, minSnr });
    this.onMeter = onMeter;
    this.onStateChange = onStateChange;
    this.ctx = null;
    this.stream = null;
    this.source = null;
    this.workletNode = null;
    this.fallbackNode = null;
    this.silentGain = null;
    this.active = false;
    this.muted = false;
    this.lastDsp = null;
  }

  setThreshold(threshold) {
    this.decoder.stdBuffer.threshold = threshold;
    this.decoder.ch1Buffer.threshold = threshold;
    this.decoder.ch2Buffer.threshold = threshold;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    this.decoder.setMuted(this.muted);
  }

  get isActive() {
    return this.active;
  }

  async start({ externalStream = null, externalCtx = null } = {}) {
    if (this.active) return;
    this.onStateChange('starting');

    try {
      if (externalCtx) {
        this.ctx = externalCtx;
        this.ownsCtx = false;
      } else {
        const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Ctor) throw new Error('Web Audio non supportata.');
        try {
          this.ctx = new Ctor({ sampleRate: 44100 });
        } catch {
          this.ctx = new Ctor();
        }
        this.ownsCtx = true;
      }

      if (externalStream) {
        this.stream = externalStream;
        this.ownsStream = false;
      } else {
        if (!navigator.mediaDevices?.getUserMedia) {
          const err = new Error('API microfono non disponibile (serve HTTPS).');
          err.name = 'SecurityError';
          throw err;
        }
        this.stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: false,
            channelCount: 1,
          },
        });
        this.ownsStream = true;
      }

      if (this.ctx.state === 'suspended') await this.ctx.resume();

      this.source = this.ctx.createMediaStreamSource(this.stream);
      this.decoder.reset();

      if (this.ctx.audioWorklet) {
        const workletUrl = new URL('comair-worklet.js', document.baseURI).href;
        await this.ctx.audioWorklet.addModule(workletUrl);
        this.workletNode = new AudioWorkletNode(this.ctx, 'comair-dsp');
        this.workletNode.port.onmessage = (ev) => this.handleDspMessage(ev.data);
        this.source.connect(this.workletNode);
      } else {
        this.startFallbackProcessor();
      }

      this.active = true;
      this.onStateChange('listening');
    } catch (err) {
      this.stop();
      this.onStateChange('error', err);
      throw err;
    }
  }

  startFallbackProcessor() {
    const sr = this.ctx.sampleRate;
    const stdN = Math.round(sr * (512 / 44100));
    const boostN = Math.round(sr * 0.02);
    const stdHop = Math.round(sr * 0.004);
    const boostHop = Math.round(sr * 0.005);
    const stdCoeffs = buildChannelCoeffs(PROFILES.hacksby.frequencies, sr);
    const b1Coeffs = buildChannelCoeffs(BOOST_CHANNELS.ch1.frequencies, sr);
    const b2Coeffs = buildChannelCoeffs(BOOST_CHANNELS.ch2.frequencies, sr);
    const history = new Float32Array(8192);
    let total = 0;
    let lastStd = 0;
    let lastBoost = 0;

    const node = this.ctx.createScriptProcessor(1024, 1, 1);
    this.silentGain = this.ctx.createGain();
    this.silentGain.gain.value = 0;

    node.onaudioprocess = (ev) => {
      const data = ev.inputBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        history[total & 8191] = data[i];
        total++;
      }
      const scratch = new Float32Array(Math.max(stdN, boostN));
      let std = null;
      let b1 = null;
      let b2 = null;

      if (total >= stdN && total - lastStd >= stdHop) {
        lastStd = total;
        for (let i = 0; i < stdN; i++) scratch[i] = history[(total - stdN + i) & 8191];
        const r = dominantTone(scratch, 0, stdN, stdCoeffs);
        std = [r.symbol, r.magnitude, r.snr];
      }
      if (total >= boostN && total - lastBoost >= boostHop) {
        lastBoost = total;
        for (let i = 0; i < boostN; i++) scratch[i] = history[(total - boostN + i) & 8191];
        const r1 = dominantTone(scratch, 0, boostN, b1Coeffs);
        const r2 = dominantTone(scratch, 0, boostN, b2Coeffs);
        b1 = [r1.symbol, r1.magnitude, r1.snr];
        b2 = [r2.symbol, r2.magnitude, r2.snr];
      }
      if (std || b1) {
        this.handleDspMessage({ type: 'dsp', atMs: (total / sr) * 1000, std, b1, b2 });
      }
    };

    this.source.connect(node);
    node.connect(this.silentGain);
    this.silentGain.connect(this.ctx.destination);
    this.fallbackNode = node;
  }

  handleDspMessage(msg) {
    if (!msg || msg.type !== 'dsp') return;
    this.lastDsp = msg;
    if (msg.meters) this.onMeter(msg.meters, msg.atMs);
    if (this.muted) return;

    if (msg.std) this.decoder.pushStandard(msg.std[0], msg.std[1], msg.std[2], msg.atMs);
    if (msg.b1) this.decoder.pushBoost('ch1', msg.b1[0], msg.b1[1], msg.b1[2], msg.atMs);
    if (msg.b2) this.decoder.pushBoost('ch2', msg.b2[0], msg.b2[1], msg.b2[2], msg.atMs);
  }

  stop() {
    this.active = false;
    if (this.workletNode) {
      this.workletNode.port.postMessage({ type: 'stop' });
      this.workletNode.port.close();
      this.workletNode.disconnect();
      this.workletNode = null;
    }
    if (this.fallbackNode) {
      this.fallbackNode.onaudioprocess = null;
      this.fallbackNode.disconnect();
      this.fallbackNode = null;
    }
    if (this.silentGain) {
      this.silentGain.disconnect();
      this.silentGain = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.stream && this.ownsStream) {
      this.stream.getTracks().forEach((t) => t.stop());
    }
    this.stream = null;
    if (this.ctx && this.ownsCtx) {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this.decoder.reset();
    this.onStateChange('stopped');
  }
}
