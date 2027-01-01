// Sends sponsor enquiries to server.js with a fake Resend behind it, so the
// mail can be checked without sending one. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

let child;
let base;
let fake;
let mails = [];
let refuse = false;
let visitor = 0;

const listen = (server) => new Promise((resolve) => {
  server.listen(0, '127.0.0.1', () => resolve(server.address().port));
});

test.before(async () => {
  fake = http.createServer((req, res) => {
    let text = '';
    req.on('data', (c) => { text += c; });
    req.on('end', () => {
      if (req.method === 'POST' && req.url === '/emails') mails.push(JSON.parse(text));
      res.writeHead(refuse ? 422 : 200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(refuse ? { name: 'validation_error', message: 'Refused' } : { id: 'x', data: [] }));
    });
  });
  const fakePort = await listen(fake);
  const s = net.createServer();
  const port = await listen(s);
  await new Promise((r) => s.close(r));
  base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: {
      ...process.env, PORT: String(port), RESEND_API_KEY: 're_test', RESEND_BASE_URL: `http://127.0.0.1:${fakePort}`,
      NOTIFY_TO: 'inbox@example.com',
    },
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  await new Promise((resolve, reject) => {
    child.stdout.on('data', (d) => { if (String(d).includes('running on port')) resolve(); });
    child.on('exit', () => reject(new Error('server.js stopped')));
  });
});

test.after(() => { child.kill(); fake.close(); });
test.beforeEach(() => { mails = []; refuse = false; });

const good = {
  company: 'Contoso', product: 'Contoso Backup', 'contact-name': 'Ann', email: 'ann@example.com',
  'collab-type': 'product-review', message: 'Hello\nsecond line', 'contact-extra': '',
};
// A new address each time, so the rate limit stays out of the way.
const post = (data, { form = false, ip = `198.51.100.${++visitor}` } = {}) => fetch(`${base}/api/sponsor`, {
  method: 'POST',
  headers: { 'X-Forwarded-For': ip, 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
  body: form ? new URLSearchParams(data).toString() : JSON.stringify(data),
});

test('an enquiry is mailed to the inbox, with the sender as Reply-To', async () => {
  const res = await post(good);
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(await res.json(), { ok: true });
  assert.strictEqual(mails.length, 1);
  assert.strictEqual(mails[0].to, 'inbox@example.com');
  assert.strictEqual(mails[0].reply_to, 'ann@example.com');
  assert.strictEqual(mails[0].subject, 'Sponsor enquiry: Contoso');
  assert.match(mails[0].text, /Production \+ placement[\s\S]*Hello\nsecond line/);
});

test('the form also works without JavaScript', async () => {
  const res = await post(good, { form: true });
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /^Thanks/);
  assert.strictEqual(mails.length, 1);
});

test('a filled honeypot looks like success but sends nothing', async () => {
  const res = await post({ ...good, 'contact-extra': 'x' });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(mails.length, 0);
});

test('missing, wrong or oversized fields are refused', async () => {
  const bad = [{ company: ' ' }, { message: { a: 1 } }, { email: 'nope' }, { 'collab-type': 'toString' },
    { 'collab-type': '' }, { message: 'x'.repeat(5001) }];
  for (const change of bad) assert.strictEqual((await post({ ...good, ...change })).status, 400, JSON.stringify(change).slice(0, 60));
  assert.strictEqual(mails.length, 0);
});

test('a mail Resend refuses is reported as an error, not as sent', async () => {
  refuse = true;
  assert.strictEqual((await post(good)).status, 500);
});

test('a fourth enquiry within a minute is refused', async () => {
  const out = [];
  for (let i = 0; i < 4; i++) out.push((await post(good, { ip: '203.0.113.9' })).status);
  assert.deepStrictEqual(out, [200, 200, 200, 429]);
});
