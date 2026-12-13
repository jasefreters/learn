// Background worker for listening (Whisper speech-to-words, through Transformers.js).
// Starting the model takes a lot of work after it downloads. Doing that here, off the main
// page, keeps the page moving on iPads instead of freezing at "100%".

import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/+esm';

const MODEL = 'onnx-community/whisper-tiny.en_timestamped';
env.allowLocalModels = false;
let asr = null;

const load = async () => {
  const files = {};
  let told = false;
  asr = await pipeline('automatic-speech-recognition', MODEL, {
    dtype: 'q8',
    device: 'wasm',
    progress_callback: (e) => {
      if (e.status === 'progress' && e.total) {
        files[e.file] = [e.loaded, e.total];
        const all = Object.values(files);
        const loaded = all.reduce((s, f) => s + f[0], 0);
        const total = all.reduce((s, f) => s + f[1], 0);
        self.postMessage({ type: 'progress', percent: Math.round((loaded / total) * 100) });
      } else if (e.status === 'ready' && !told) {
        // Files are here; now the model is being started up.
        told = true;
        self.postMessage({ type: 'warming' });
      }
    },
  });
};

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'load') {
      await load();
      self.postMessage({ type: 'ready' });
    } else if (data.type === 'transcribe') {
      const out = await asr(data.audio, { return_timestamps: 'word', chunk_length_s: 30 });
      const words = (out.chunks || []).map((c) => ({ word: c.text.trim(), start: c.timestamp[0], end: c.timestamp[1] })).filter((w) => w.word);
      self.postMessage({ type: 'heard', id: data.id, text: out.text || '', words });
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: data.id, message: String((err && err.message) || err) });
  }
};
