// Listens to a child reading aloud, on this device only.
//
// Speech is turned into words by OpenAI's Whisper (tiny, English, with word timings),
// running in the browser through Transformers.js. The model (~40 MB) is downloaded once
// from Hugging Face and then cached by the browser. Audio never leaves the device.
//
// Listen.prepare(onProgress)  downloads/loads the model
// Listen.start() / Listen.stop()  records from the microphone, returns Float32 audio (16 kHz)
// Listen.transcribe(audio)    -> { text, words: [{ word, start, end }] }
// Listen.check(target, heard, seconds) -> marks each word read right or not, accuracy, rate

const Listen = (() => {
  const MODEL = 'onnx-community/whisper-tiny.en_timestamped';
  const LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3/+esm';
  let asr = null;
  let loading = null;

  const prepare = (onProgress = () => {}) => {
    if (asr) return Promise.resolve(asr);
    if (!loading) {
      loading = (async () => {
        const { pipeline, env } = await import(LIB);
        env.allowLocalModels = false;
        const files = {};
        asr = await pipeline('automatic-speech-recognition', MODEL, {
          dtype: 'q8',
          device: 'wasm',
          progress_callback: (e) => {
            if (e.status === 'progress' && e.total) {
              files[e.file] = [e.loaded, e.total];
              const all = Object.values(files);
              const loaded = all.reduce((s, f) => s + f[0], 0);
              const total = all.reduce((s, f) => s + f[1], 0);
              onProgress(Math.round((loaded / total) * 100));
            }
          },
        });
        return asr;
      })().catch((err) => { loading = null; throw err; });
    }
    return loading;
  };

  // ---------- Microphone ----------

  let recorder = null;
  let stream = null;
  let chunks = [];
  let startedAt = 0;

  const start = async () => {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    recorder.start();
    startedAt = performance.now();
  };

  const toAudio = async (blobOrBuffer) => {
    const buffer = blobOrBuffer instanceof ArrayBuffer ? blobOrBuffer : await blobOrBuffer.arrayBuffer();
    const ctx = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 });
    const decoded = await ctx.decodeAudioData(buffer);
    ctx.close();
    return decoded.getChannelData(0);
  };

  const stop = () => new Promise((resolve, reject) => {
    if (!recorder) { reject(new Error('Not recording')); return; }
    const seconds = (performance.now() - startedAt) / 1000;
    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      try {
        resolve({ audio: await toAudio(new Blob(chunks, { type: recorder.mimeType })), seconds });
      } catch (err) { reject(err); }
      recorder = null;
    };
    recorder.stop();
  });
  const recording = () => Boolean(recorder);

  // ---------- Speech to words ----------

  const transcribe = async (audio) => {
    const model = await prepare();
    const out = await model(audio, { return_timestamps: 'word', chunk_length_s: 30 });
    const words = (out.chunks || []).map((c) => ({ word: c.text.trim(), start: c.timestamp[0], end: c.timestamp[1] })).filter((w) => w.word);
    return { text: out.text || '', words };
  };

  // ---------- Matching heard words to the text ----------

  const NUMBERS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
  const SAME = { too: 'to', two: 'to', there: 'their', theyre: 'their', mom: 'mum', mommy: 'mum', mummy: 'mum', ok: 'okay', grey: 'gray', shh: 'sh', shhh: 'sh' };
  const norm = (w) => {
    let x = String(w).toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]/g, '');
    if (/^\d+$/.test(x) && NUMBERS[Number(x)]) x = NUMBERS[Number(x)];
    return SAME[x] || x;
  };
  const tokens = (text) => text.split(/\s+/).map((raw) => ({ raw, key: norm(raw) })).filter((t) => t.key);

  const editDistance = (a, b) => {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[a.length][b.length];
  };
  // Forgiving: young voices are hard for the model, so near misses on longer words count.
  // Names in the stories are often heard a little differently (Mia → Mea), so allow one letter off.
  const NAMES = new Set(['mia', 'leo', 'ruby', 'max', 'sam', 'ella', 'josh', 'ava', 'liam', 'zoe', 'isla', 'kate', 'mike', 'fred', 'brad', 'pip', 'gran', 'tom', 'pat', 'chen', 'nana']);
  const close = (a, b) => a === b || (a.length >= 4 && b.length >= 3 && editDistance(a, b) <= 1) || (a.length >= 7 && editDistance(a, b) <= 2)
    || (NAMES.has(a) && editDistance(a, b) <= 1);

  // Line up the text with what was heard (longest common subsequence with fuzzy matching).
  const check = (targetText, heardWords, recordedSeconds) => {
    const target = tokens(targetText);
    const heard = heardWords.flatMap((w) => tokens(w.word).map((t) => ({ ...t, start: w.start, end: w.end })));
    const n = target.length;
    const m = heard.length;
    const L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      L[i][j] = close(target[i].key, heard[j].key) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    }
    const right = Array(n).fill(false);
    const times = [];
    for (let i = 0, j = 0; i < n && j < m;) {
      if (close(target[i].key, heard[j].key)) { right[i] = true; times.push(heard[j]); i++; j++; }
      else if (L[i + 1][j] >= L[i][j + 1]) i++;
      else j++;
    }
    const correct = right.filter(Boolean).length;
    // Reading time: from the first to the last word heard, or the recording length.
    const timed = heard.filter((h) => Number.isFinite(h.start) && Number.isFinite(h.end));
    let seconds = timed.length ? timed[timed.length - 1].end - timed[0].start : recordedSeconds;
    if (!(seconds > 0.5)) seconds = Math.max(recordedSeconds || 1, 1);
    return {
      words: target.map((t, i) => ({ raw: t.raw, right: right[i] })),
      correct,
      total: n,
      accuracy: n ? Math.round((correct / n) * 100) : 0,
      seconds: Math.round(seconds * 10) / 10,
      wcpm: Math.round(correct / (seconds / 60)),
    };
  };

  // For testing: transcribe a recording from a URL instead of the microphone.
  const transcribeUrl = async (url) => transcribe(await toAudio(await (await fetch(url)).arrayBuffer()));

  return { prepare, start, stop, recording, transcribe, transcribeUrl, check, tokens };
})();
