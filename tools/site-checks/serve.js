// Starts the real server.js on a free port, so the checks see the same
// redirects and 404s as visitors do. Expects the built site in ./public.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const publicDir = path.join(root, 'public');

const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => resolve(port));
  });
});

async function serve() {
  if (!fs.existsSync(path.join(publicDir, 'index.html'))) {
    throw new Error('No built site in ./public. Run: bundle exec jekyll build --destination public');
  }
  const port = await freePort();
  // No Resend key: nothing in these checks can send mail.
  const child = spawn(process.execPath, [path.join(root, 'server.js')], {
    env: { ...process.env, PORT: String(port), RESEND_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('running on port')) resolve(); });
    child.on('exit', () => reject(new Error('server.js stopped. Did you run npm ci in the repo root?')));
  });
  return { base: `http://127.0.0.1:${port}`, publicDir, stop: () => child.kill() };
}

module.exports = { serve };
