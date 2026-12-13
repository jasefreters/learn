// Background worker for the AI voice (Kokoro, an open-source text-to-speech model).
// It runs here, off the main page, so games never freeze while a sentence is being made.
// The model (about 92 MB) downloads once per device and is then kept in the browser's cache.

import { KokoroTTS } from 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js';

const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX';
let tts = null;

const load = async ({ dtype = 'q8', device = 'wasm' } = {}) => {
  const files = {};
  tts = await KokoroTTS.from_pretrained(MODEL, {
    dtype,
    device,
    progress_callback: (p) => {
      // Add up progress across the model files so the grown-ups page can show one percentage.
      if (p.status === 'progress' && p.total) {
        files[p.file] = { loaded: p.loaded, total: p.total };
        const all = Object.values(files);
        const loaded = all.reduce((s, f) => s + f.loaded, 0);
        const total = all.reduce((s, f) => s + f.total, 0);
        self.postMessage({ type: 'progress', percent: Math.round((loaded / total) * 100) });
      }
    },
  });
};

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      await load(data);
      self.postMessage({ type: 'ready' });
    } else if (data.type === 'say') {
      const t0 = performance.now();
      const out = await tts.generate(data.text, { voice: data.voice, speed: data.speed || 1 });
      const samples = out.audio;
      self.postMessage({ type: 'audio', id: data.id, samples, rate: out.sampling_rate, ms: Math.round(performance.now() - t0) }, [samples.buffer]);
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: data.id, message: String(err && err.message || err) });
  }
};
