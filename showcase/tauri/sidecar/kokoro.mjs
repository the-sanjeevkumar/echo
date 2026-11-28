// Local text-to-speech with Kokoro-82M (Apache 2.0, ~82M params, ONNX via kokoro-js): no API key,
// runs on this computer. Exposes a Voice class shaped like VoiceStudio's, so the speaker can use it
// as a provider. Audio is 24 kHz mono PCM16, streamed per sentence.
import { KokoroTTS } from 'kokoro-js';

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let modelPromise = null;
function loadModel(onProgress = () => {}) {
  if (!modelPromise) {
    modelPromise = KokoroTTS.from_pretrained(MODEL_ID, { dtype: 'q8', device: 'cpu', progress_callback: onProgress })
      .catch((e) => { modelPromise = null; throw e; });
  }
  return modelPromise;
}

function floatToPcm16(floats) {
  const out = new Int16Array(floats.length);
  for (let i = 0; i < floats.length; i++) {
    const v = Math.max(-1, Math.min(1, floats[i]));
    out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return Buffer.from(out.buffer, out.byteOffset, out.byteLength);
}

export class KokoroVoice {
  constructor({ voice, onAudio, onEnd, onError }) {
    this.voice = (typeof voice === 'string' && voice) ? voice : 'af_heart';
    this.onAudio = onAudio || (() => {});
    this.onEnd = onEnd || (() => {});
    this.onError = onError || (() => {});
    this.aborted = false;
    this.rate = 24000;
    this.pending = [];
  }
  open() { loadModel().catch(() => {}); return this; }
  say(s) {
    if (this.aborted || !s) return;
    const p = (async () => {
      try {
        const model = await loadModel();
        if (this.aborted) return;
        const r = await model.generate(String(s), { voice: this.voice });
        if (this.aborted) return;
        const floats = r?.audio ?? r;
        const sr = r?.sampling_rate ?? this.rate;
        this.onAudio(floatToPcm16(floats), sr);
      } catch (e) {
        if (!this.aborted) this.onError?.(e);
      }
    })();
    this.pending.push(p);
  }
  end() {
    const all = Promise.all(this.pending.splice(0));
    all.then(() => { if (!this.aborted) this.onEnd?.(); }).catch(() => { if (!this.aborted) this.onEnd?.(); });
  }
  abort() { this.aborted = true; this.pending = []; }
}

export { loadModel as loadKokoroModel };
export const KOKORO_DEFAULT_VOICE = 'af_heart';
export const KOKORO_RATE = 24000;
