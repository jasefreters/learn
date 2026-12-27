// The AI voice, made one of two ways:
//  - on the device: Kokoro, an open-source text-to-speech model (in js/voice-worker.js), on computers
//    that can run it;
//  - in the cloud: on iPads, phones and older or slower devices (the model is too big for them), the
//    server makes the line (POST /api/voice) and the device only plays it.
// Every cloud line is kept on the device (Cache Storage), so a line heard once plays at once next time,
// even offline. If a line isn't ready in time, Learn.say() falls back to the device's own voice.
//
// Voice.speak(text, fallback) -> true if the AI voice will say it
// Voice.setMode('ai' | 'device'), Voice.setVoice(id), Voice.status(), Voice.onChange(fn)

const Voice = (() => {
  const MODE_KEY = 'learn-voice';
  const NAME_KEY = 'learn-voice-name';
  // Each choice has an on-device voice (id) and the nearest cloud voice (cloud).
  const VOICES = [
    { id: 'af_heart', cloud: 'luna', name: 'Heart (American)' },
    { id: 'af_bella', cloud: 'asteria', name: 'Bella (American)' },
    { id: 'bf_emma', cloud: 'athena', name: 'Emma (British)' },
    { id: 'bm_george', cloud: 'helios', name: 'George (British)' },
  ];
  // If the AI voice hasn't started talking by then, the device voice says it instead.
  const WAIT_MS = 5000; // the longest to wait for an AI line before the device's own voice reads it
  const BACKUP_MS = 1200; // a computer's own AI voice still not ready after this: ask the cloud too

  // Load the worker with the same ?v= as this script, so phones don't keep an old copy.
  const VERSION = (document.currentScript && new URL(document.currentScript.src).search) || '';
  const hasAudio = !!(window.AudioContext || window.webkitAudioContext);
  // iPads and iPhones (an iPad can call itself a Mac): the on-device model runs out of memory there,
  // and can even make Safari reload the page, so they always use the cloud voice. So do small devices.
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const small = (navigator.deviceMemory && navigator.deviceMemory < 4) || /Android/.test(navigator.userAgent);
  const canLocal = !apple && !small && 'Worker' in window && typeof WebAssembly === 'object' && hasAudio;
  const supported = hasAudio;
  // A tap lets iPads play sound even with the silent switch on (iPadOS 17 and later).
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPads */ }
  // Off until a grown-up turns it on (Grown-ups page): it's a big download.
  let mode = localStorage.getItem(MODE_KEY) || 'device';
  let voiceId = localStorage.getItem(NAME_KEY) || VOICES[0].id;

  let worker = null;
  let engine = canLocal ? 'local' : 'cloud'; // which way lines are made on this device
  let state = 'off'; // off | loading | ready | failed
  let why = ''; // why the AI voice isn't working, for the grown-ups page
  let cloudFails = 0;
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
  let wanted = null; // { keys, timer, backup } the line we're waiting to play (made here, or by the cloud)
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
  // iPads only let sound start from a tap. Older ones also need a sound actually started in the tap,
  // and some count only the end of a touch, so keep listening until sound is on.
  const unlock = () => {
    try {
      const a = audio();
      if (!a) return;
      const src = a.createBufferSource();
      src.buffer = a.createBuffer(1, 1, 22050);
      src.connect(a.destination);
      src.start(0);
      if (a.state === 'running') ['pointerdown', 'touchend', 'click', 'keydown'].forEach((e) => window.removeEventListener(e, unlock, true));
    } catch { /* ignore */ }
  };
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach((e) => window.addEventListener(e, unlock, true));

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
    if (wanted) { clearTimeout(wanted.timer); clearTimeout(wanted.backup); wanted = null; }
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

  // A line is ready: keep it, and play it if it's the one we're waiting for.
  const madeLine = (key, buffer) => {
    cache.set(key, buffer);
    if (wanted && wanted.keys.includes(key)) { clearTimeout(wanted.timer); clearTimeout(wanted.backup); wanted = null; play(buffer); }
  };

  // Turning sound file bytes into sound. Older iPads only have the callback form.
  const decode = (bytes) => new Promise((ok, bad) => {
    const p = audio().decodeAudioData(bytes, ok, bad);
    if (p && p.then) p.then(ok, bad);
  });

  // ---------- The cloud voice ----------
  const DISK = 'learn-voice-v1';
  const diskKey = (job) => `${location.origin}/voice-line/${job.cloud}/${encodeURIComponent(job.text)}`;
  const token = () => {
    try { const s = JSON.parse(localStorage.getItem('learn-v2')); return s.accounts[s.current].token; } catch { return ''; }
  };
  const fromCloud = async (job) => {
    let disk = null;
    try { disk = 'caches' in window ? await caches.open(DISK) : null; } catch { disk = null; }
    let res = disk && await disk.match(diskKey(job));
    if (!res) {
      const t = token();
      if (!t) throw Object.assign(new Error('Sign in to use the AI voice.'), { stop: true });
      res = await fetch(`${LEARN_CONFIG.api}/api/voice`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${t}` },
        body: JSON.stringify({ text: job.text, voice: job.cloud }),
      });
      if (!res.ok) {
        const msg = { 401: 'Sign in again to use the AI voice.', 429: 'The AI voice has done enough talking for today. It comes back tomorrow.' }[res.status];
        throw Object.assign(new Error(msg || `The AI voice server said ${res.status}.`), { stop: !!msg });
      }
      if (disk) { try { await disk.put(diskKey(job), res.clone()); } catch { /* full: fine */ } }
    }
    return decode(await res.arrayBuffer());
  };

  const pump = () => {
    if (busy || state !== 'ready' || !queue.length) return;
    const job = queue.shift();
    if (cache.has(job.key)) { pump(); return; }
    busy = job.key;
    if (engine === 'local') { worker.postMessage({ type: 'say', id: nextId++, key: job.key, text: job.text, voice: job.voice }); return; }
    const t0 = performance.now();
    fromCloud(job).then((buffer) => {
      lastMs = Math.round(performance.now() - t0);
      cloudFails = 0;
      busy = null;
      madeLine(job.key, buffer);
      pump();
    }, (err) => {
      busy = null;
      cloudFails += 1;
      if (err.stop || cloudFails >= 3) { state = 'failed'; why = err.message || 'The AI voice could not be reached.'; changed(); return; }
      pump();
    });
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
        madeLine(key, buffer);
      } catch { /* audio is optional */ }
      // Too slow here: switch to the cloud voice instead of giving up.
      if (slow()) { toCloud('This device was too slow to make the voice itself, so the cloud makes it.'); return; }
      pump();
    } else if (data.type === 'error') {
      busy = null;
      if (state === 'loading') { console.warn('AI voice could not load:', data.message); toCloud('The voice couldn\'t load on this device, so the cloud makes it.'); return; }
      pump();
    }
  };

  // Use the cloud voice from now on, on this page (and, if the device is too slow, for the day).
  const toCloud = (reason) => {
    if (worker) { worker.terminate(); worker = null; }
    engine = 'cloud'; why = reason; busy = null; state = 'ready';
    changed();
    pump();
  };

  const load = () => {
    if (!supported || mode !== 'ai' || state !== 'off') return;
    // On iPads and slower devices, or where it was too slow today: the cloud makes the lines.
    if (engine === 'cloud' || speed > TOO_SLOW) {
      engine = 'cloud'; state = 'ready';
      if (!why) why = !canLocal ? 'This device uses the cloud to make the AI voice.' : 'This device was too slow to make the voice itself, so the cloud makes it.';
      changed(); pump(); return;
    }
    try {
      worker = new Worker(`js/voice-worker.js${VERSION}`, { type: 'module' });
    } catch {
      toCloud('The voice couldn\'t load on this device, so the cloud makes it.'); return;
    }
    worker.onmessage = onMessage;
    worker.onerror = () => { if (state === 'loading') toCloud('The voice couldn\'t load on this device, so the cloud makes it.'); };
    state = 'loading';
    changed();
    worker.postMessage({ type: 'load' });
  };

  const cloudVoice = () => (VOICES.find((v) => v.id === voiceId) || VOICES[0]).cloud;
  const keyFor = (text) => `${engine}|${voiceId}|${text}`;
  const jobFor = (words, extra) => ({ key: keyFor(words), text: words, voice: voiceId, cloud: cloudVoice(), ...extra });

  // A computer makes the AI voice itself, but it loads again on every page and some lines take a
  // while. Until it's ready, or when a line is slow, the cloud makes that line (if she's signed in),
  // so the device's own robot voice is only for when neither can.
  const cloudJob = (words) => ({ key: `cloud|${voiceId}|${words}`, text: words, voice: voiceId, cloud: cloudVoice() });
  const askCloud = (job) => { if (!cache.has(job.key)) fromCloud(job).then((b) => madeLine(job.key, b), () => {}); };

  const speak = (text, fallback) => {
    stop();
    if (mode !== 'ai' || !supported) return false;
    const local = engine === 'local';
    const ready = state === 'ready' && !(local && slow());
    const backup = local && (state === 'loading' || state === 'ready') && !!token();
    if (!ready && !backup) return false;
    const words = clean(text);
    if (!words) return false;
    const key = keyFor(words);
    const fromSky = local ? cloudJob(words) : null;
    if (cache.has(key)) { play(cache.get(key)); return true; }
    if (fromSky && cache.has(fromSky.key)) { play(cache.get(fromSky.key)); return true; }
    if (ready) {
      // Only the newest line matters: drop older lines that were waiting to be spoken.
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].speak) queue.splice(i, 1);
      if (busy !== key) queue.unshift(jobFor(words, { speak: true }));
    }
    wanted = {
      keys: fromSky ? [key, fromSky.key] : [key],
      timer: setTimeout(() => { wanted = null; if (fallback) fallback(text); }, WAIT_MS),
      backup: backup ? setTimeout(() => askCloud(fromSky), ready ? BACKUP_MS : 0) : null,
    };
    if (ready) pump();
    return true;
  };

  // Make lines ahead of time so they play instantly later.
  // soon: true puts them ahead of other waiting lines (e.g. the next question before praise words).
  const prefetch = (lines, { soon = false } = {}) => {
    if (mode !== 'ai' || !supported) return;
    const jobs = lines.map(clean).filter(Boolean).map((words) => jobFor(words, { soon }))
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
    speed = 0; timed = 0; cloudFails = 0; why = ''; localStorage.removeItem(SPEED_KEY);
    if (worker) { worker.terminate(); worker = null; }
    engine = canLocal ? 'local' : 'cloud'; state = 'off'; busy = null;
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
  const status = () => ({ supported, mode, state, percent, voice: voiceId, lastMs, made: cache.size, waiting: queue.length, speed, slow: engine === 'local' && slow(), engine, why });
  const onChange = (fn) => { listeners.push(fn); };

  // Keep the lines kept on the device to a sensible number (about 40 MB): the oldest go first.
  const tidyDisk = async () => {
    try {
      if (!('caches' in window) || localStorage.getItem('learn-voice-tidy') === new Date().toDateString()) return;
      localStorage.setItem('learn-voice-tidy', new Date().toDateString());
      const disk = await caches.open(DISK);
      const keys = await disk.keys();
      for (const k of keys.slice(0, Math.max(0, keys.length - 2500))) await disk.delete(k);
    } catch { /* fine */ }
  };
  setTimeout(tidyDisk, 5000);

  // Start loading quietly once the page has settled.
  if (/read\.html$/.test(location.pathname)) window.addEventListener('learn:ears-ready', () => setTimeout(load, 800), { once: true });
  else if (document.readyState === 'complete') setTimeout(load, 800);
  else window.addEventListener('load', () => setTimeout(load, 800));

  return { VOICES, speak, prefetch, stop, setMode, setVoice, retry, status, onChange, clean };
})();
