// Starts server.js and checks the limits and headers visitors get.
// No Resend key is set, so nothing here can send mail. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let child;
let port;

const freePort = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const p = s.address().port;
    s.close(() => resolve(p));
  });
});

const send = (method, url, { headers = {}, body } = {}) => new Promise((resolve, reject) => {
  const req = http.request({ host: '127.0.0.1', port, method, path: url, headers }, (res) => {
    let text = '';
    res.on('data', (c) => { text += c; });
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on('error', reject);
  req.end(body);
});

const signup = (ip, body = '{"email":"invalid"}') => send('POST', '/api/subscribe', {
  headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
  body,
});

test.before(async () => {
  port = await freePort();
  child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(port), RESEND_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('running on port')) resolve(); });
    child.on('exit', () => reject(new Error('server.js stopped')));
  });
});

test.after(() => child.kill());

const statuses = async (ips) => {
  const out = [];
  for (const ip of ips) out.push((await signup(ip)).status);
  return out;
};

test('a fourth signup within a minute is refused, per visitor', async () => {
  assert.deepStrictEqual(await statuses(Array(4).fill('198.51.100.1')), [400, 400, 400, 429]);
  assert.deepStrictEqual(await statuses(['198.51.100.2']), [400]);
});

test('a made-up first X-Forwarded-For entry does not reset the limit', async () => {
  const ips = [1, 2, 3, 4].map((i) => `203.0.113.${i}, 198.51.100.3`);
  assert.deepStrictEqual(await statuses(ips), [400, 400, 400, 429]);
});

test('addresses in the same IPv6 /64 count as one visitor', async () => {
  const ips = ['2001:db8:1:2::1', '2001:db8:1:2:a:b:c:d', '2001:db8:1:2::ffff', '2001:db8:1:2:1::'];
  assert.deepStrictEqual(await statuses(ips), [400, 400, 400, 429]);
  assert.deepStrictEqual(await statuses(['2001:db8:1:3::1']), [400]);
});

test('a broken request body gets a short JSON answer without internals', async () => {
  const res = await signup('198.51.100.4', '{bad');
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(JSON.parse(res.text), { error: 'Bad request.' });
});

test('a path that cannot be decoded does not show internals', async () => {
  const res = await send('GET', '/%E0%A4%A');
  assert.ok(res.status >= 400 && res.status < 500);
  assert.doesNotMatch(res.text, /node_modules|at \w+/);
});

test('pages cannot be framed by other sites and do not name the server software', async () => {
  const { headers } = await send('GET', '/');
  assert.match(headers['content-security-policy'], /frame-ancestors 'self'/);
  assert.strictEqual(headers['x-frame-options'], 'SAMEORIGIN');
  assert.strictEqual(headers['x-powered-by'], undefined);
});
