// Where the sync server lives. When testing on this computer (localhost) it uses
// the local test server; on the real site it uses the Cloudflare Worker.
const LEARN_CONFIG = {
  api: ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://127.0.0.1:8787'
    : 'https://learn-api.freters.workers.dev',
};
