// The AI voice: Kokoro, an open-source text-to-speech model that runs on the device itself
// (in js/voice-worker.js). Nothing is sent to a server. Until the model has downloaded, or on a
// device that can't run it, Learn.say() falls back to the device's own voice.
//
// Voice.speak(text, fallback) -> true if the AI voice will say it
// Voice.setMode('ai' | 'device'), Voice.setVoice(id), Voice.status(), Voice.onChange(fn)

const Voice = (() => {
  const MODE_KEY = 'learn-voice';
  const NAME_KEY = 'learn-voice-name';
  const VOICES = [
    { id: 'af_heart', name: 'Heart (American)' },
    { id: 'af_bella', name: 'Bella (American)' },
    { id: 'bf_emma', name: 'Emma (British)' },
    { id: 'bm_george', name: 'George (British)' },
  ];
  // If the AI voice hasn't started talking by then, the device voice says it instead.
  const WAIT_MS = 3500;

  // Load the worker with the same ?v= as this script, so phones don't keep an old copy.
  const VERSION = (document.currentScript && new URL(document.currentScript.src).search) || '';
  const supported = 'Worker' in window && typeof WebAssembly === 'object' && !!(window.AudioContext || window.webkitAudioContext);
  // Off until a grown-up turns it on (Grown-ups page): it's a big download.
  let mode = localStorage.getItem(MODE_KEY) || 'device';
  let voiceId = localStorage.getItem(NAME_KEY) || VOICES[0].id;

  let worker = null;
  let state = 'off'; // off | loading | ready | failed
  let percent = 0;
  let lastMs = 0;
  // Speed check: time to make a line ÷ how long the line is. Under 1 means it keeps up.
  // Remembered on the device for a day, so a slow device doesn't redo the check on every page,
  // but gets another go tomorrow (a busy or warming-up device can be slow once).
  const SPEED_KEY = 'learn-voice-speed';
  const SPEED_DAYS = 1;
  const savedSpeed = () => {
    try {
      const s = JSON.parse(localStorage.getItem(SPEED_KEY));
      return s && s.at && Date.now() - s.at < SPEED_DAYS * 86400000 ? Number(s.speed) || 0 : 0; // an old plain number: check again
    } catch (e) { return 0; }
  };
  let speed = savedSpeed();
  let timed = 0;
  // Lines are made ahead of time (the next question while she answers this one), so a device can be a
  // little slower than talking speed and still keep up.
  const TOO_SLOW = 1.5;
  const slow = () => speed > TOO_SLOW;
  const listeners = [];
  const changed = () => listeners.forEach((fn) => { try { fn(status()); } catch { /* ignore */ } });

  const cache = new Map(); // "voice|text" -> AudioBuffer
  const queue = []; // { key, text, voice }
  let busy = null; // key being made right now
  let wanted = null; // { key, timer } the line we're waiting to play
  let playing = null; // AudioBufferSourceNode
  let nextId = 1;

  // Use the same audio context as the sound effects so one tap unlocks both (iPad needs a tap).
  let ctx = null;
  const audio = () => {
    if (!ctx) {
      ctx = (Sound.context && Sound.context()) || new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  };
  const unlock = () => { try { audio(); } catch { /* ignore */ } };
  window.addEventListener('pointerdown', unlock, { once: true, capture: true });
  window.addEventListener('keydown', unlock, { once: true, capture: true });

  // Make the words easy for the model: no emoji, maths symbols as words.
  const clean = (text) => String(text)
    .replace(/\p{Extended_Pictographic}|️|‍/gu, '')
    .replace(/(\d)\s*[-−–]\s*(\d)/g, '$1 minus $2')
    .replace(/\s*\+\s*/g, ' plus ')
    .replace(/\s*=\s*/g, ' equals ')
    .replace(/\s*×\s*/g, ' times ')
    .replace(/\s*÷\s*/g, ' divided by ')
    .replace(/(^|\s)\?(\s|$)/g, '$1what$2')
    .replace(/_{2,}/g, ' blank ')
    .replace(/…/g, '...')
    .replace(/\s+/g, ' ')
    .trim();

  const stop = () => {
    if (playing) { try { playing.stop(); } catch { /* already stopped */ } playing = null; }
    if (wanted) { clearTimeout(wanted.timer); wanted = null; }
  };

  const play = (buffer) => {
    const a = audio();
    stop();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const src = a.createBufferSource();
    src.buffer = buffer;
    src.connect(a.destination);
    src.onended = () => { if (playing === src) playing = null; };
    src.start();
    playing = src;
  };

  const pump = () => {
    if (busy || state !== 'ready' || !queue.length) return;
    const job = queue.shift();
    if (cache.has(job.key)) { pump(); return; }
    busy = job.key;
    worker.postMessage({ type: 'say', id: nextId++, key: job.key, text: job.text, voice: job.voice });
  };

  const onMessage = ({ data }) => {
    if (data.type === 'progress') { percent = data.percent; changed(); }
    else if (data.type === 'ready') { state = 'ready'; percent = 100; changed(); pump(); }
    else if (data.type === 'audio') {
      const key = busy;
      busy = null;
      lastMs = data.ms;
      const secs = data.samples.length / data.rate;
      if (secs > 0.8 && timed < 4) {
        // The first line includes warm-up, so it isn't counted.
        if (timed > 0) speed = speed && timed > 1 ? (speed * (timed - 1) + data.ms / 1000 / secs) / timed : data.ms / 1000 / secs;
        timed++;
        if (timed > 1) { localStorage.setItem(SPEED_KEY, JSON.stringify({ speed: Number(speed.toFixed(2)), at: Date.now() })); changed(); }
      }
      try {
        const a = audio();
        const buffer = a.createBuffer(1, data.samples.length, data.rate);
        buffer.getChannelData(0).set(data.samples);
        cache.set(key, buffer);
        if (wanted && wanted.key === key) { clearTimeout(wanted.timer); wanted = null; play(buffer); }
      } catch { /* audio is optional */ }
      pump();
    } else if (data.type === 'error') {
      busy = null;
      if (state === 'loading') { state = 'failed'; changed(); console.warn('AI voice could not load:', data.message); }
      pump();
    }
  };

  const load = () => {
    if (!supported || mode !== 'ai' || worker) return;
    // Already found too slow here: don't spend the battery loading it on every page.
    if (speed > TOO_SLOW) { changed(); return; }
    try {
      worker = new Worker(`js/voice-worker.js${VERSION}`, { type: 'module' });
    } catch {
      state = 'failed'; changed(); return;
    }
    worker.onmessage = onMessage;
    worker.onerror = () => { state = 'failed'; changed(); };
    state = 'loading';
    changed();
    worker.postMessage({ type: 'load' });
  };

  const keyFor = (text) => `${voiceId}|${text}`;

  const speak = (text, fallback) => {
    stop();
    if (mode !== 'ai' || state !== 'ready' || slow()) return false;
    const words = clean(text);
    if (!words) return false;
    const key = keyFor(words);
    if (cache.has(key)) { play(cache.get(key)); return true; }
    // Only the newest line matters: drop older lines that were waiting to be spoken.
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].speak) queue.splice(i, 1);
    if (busy !== key) queue.unshift({ key, text: words, voice: voiceId, speak: true });
    wanted = { key, timer: setTimeout(() => { wanted = null; if (fallback) fallback(text); }, WAIT_MS) };
    pump();
    return true;
  };

  // Make lines ahead of time so they play instantly later.
  // soon: true puts them ahead of other waiting lines (e.g. the next question before praise words).
  const prefetch = (lines, { soon = false } = {}) => {
    if (mode !== 'ai' || !supported) return;
    const jobs = lines.map(clean).filter(Boolean).map((words) => ({ key: keyFor(words), text: words, voice: voiceId, soon }))
      .filter((j) => !cache.has(j.key) && j.key !== busy);
    jobs.forEach((j) => { const i = queue.findIndex((q) => q.key === j.key); if (i >= 0) queue.splice(i, 1); });
    if (soon) {
      const at = queue.findIndex((q) => !q.speak && !q.soon);
      queue.splice(at < 0 ? queue.length : at, 0, ...jobs);
    } else queue.push(...jobs);
    pump();
  };

  const setMode = (m) => {
    mode = m === 'device' ? 'device' : 'ai';
    if (mode === 'ai') { speed = 0; timed = 0; localStorage.removeItem(SPEED_KEY); }
    localStorage.setItem(MODE_KEY, mode);
    if (mode === 'ai') load();
    else stop();
    changed();
  };
  // Try the AI voice again on this device (after it was too slow or didn't load).
  const retry = () => {
    speed = 0; timed = 0; localStorage.removeItem(SPEED_KEY);
    if (worker && state === 'failed') { worker.terminate(); worker = null; }
    state = worker ? state : 'off';
    if (mode !== 'ai') { setMode('ai'); return; }
    load();
    changed();
  };
  const setVoice = (id) => {
    if (!VOICES.some((v) => v.id === id)) return;
    voiceId = id;
    localStorage.setItem(NAME_KEY, id);
    changed();
  };
  const status = () => ({ supported, mode, state, percent, voice: voiceId, lastMs, made: cache.size, waiting: queue.length, speed, slow: slow() });
  const onChange = (fn) => { listeners.push(fn); };

  // Start loading quietly once the page has settled.
  if (/read\.html$/.test(location.pathname)) window.addEventListener('learn:ears-ready', () => setTimeout(load, 800), { once: true });
  else if (document.readyState === 'complete') setTimeout(load, 800);
  else window.addEventListener('load', () => setTimeout(load, 800));

  return { VOICES, speak, prefetch, stop, setMode, setVoice, retry, status, onChange, clean };
})();
