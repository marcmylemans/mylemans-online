// Behaviour of the PrivateGlue hosted waitlist endpoint, with a fake Resend
// client so nothing is sent. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const { createWaitlist, SEGMENT_NAME } = require('../privateglue-waitlist');

function fakeResend({ segments = [], contactError = null, sendError = null } = {}) {
  const calls = { contacts: [], emails: [], created: [] };
  return {
    calls,
    audiences: {
      list: async () => ({ data: { data: segments } }),
      create: async ({ name }) => { calls.created.push(name); return { data: { id: 'seg-new' } }; },
    },
    contacts: {
      create: async (c) => { calls.contacts.push(c); return contactError ? { error: { message: contactError } } : { data: { id: 'c1' } }; },
    },
    emails: {
      send: async (m) => { calls.emails.push(m); return sendError ? { error: { message: sendError } } : { data: { id: 'e1' } }; },
    },
  };
}

function fakeRes() {
  return {
    statusCode: 200, headers: {}, body: undefined,
    status(c) { this.statusCode = c; return this; },
    set(k, v) { this.headers[k] = v; return this; },
    json(b) { this.body = b; return this; },
    end() { return this; },
  };
}

const quiet = { log() {}, warn() {}, error() {} };
const req = (body, origin = 'https://privateglue.app') => ({ body, headers: origin ? { origin } : {} });

function make(resend, env = {}) {
  return createWaitlist({ getResend: () => resend, env, log: quiet });
}

test('a signup adds the contact to the PrivateGlue segment and sends two mails from mail.privateglue.app', async () => {
  const resend = fakeResend({ segments: [{ id: 'seg-pg', name: SEGMENT_NAME }, { id: 'seg-mo', name: 'Mylemans Online' }] });
  const res = fakeRes();
  await make(resend).submit(req({ email: ' Someone@Example.com ', note: 'homelab' }), res);

  assert.strictEqual(res.statusCode, 200);
  assert.deepStrictEqual(res.body, { ok: true });
  assert.deepStrictEqual(resend.calls.contacts, [{ audienceId: 'seg-pg', email: 'someone@example.com' }]);
  assert.strictEqual(resend.calls.emails.length, 2);
  for (const m of resend.calls.emails) {
    assert.match(m.from, /@mail\.privateglue\.app>$/);
  }
  const [notify, confirm] = resend.calls.emails;
  assert.strictEqual(notify.to, 'info@mylemans.online');
  assert.match(notify.text, /homelab/);
  assert.strictEqual(confirm.to, 'someone@example.com');
  assert.strictEqual(confirm.replyTo, 'info@mylemans.online');
  assert.ok(!/[—]|--/.test(confirm.text), 'no em dashes or double hyphens in the mail');
});

test('the segment is created when it does not exist yet', async () => {
  const resend = fakeResend({ segments: [{ id: 'seg-mo', name: 'Mylemans Online' }] });
  await make(resend).submit(req({ email: 'a@b.co' }), fakeRes());
  assert.deepStrictEqual(resend.calls.created, [SEGMENT_NAME]);
  assert.strictEqual(resend.calls.contacts[0].audienceId, 'seg-new');
});

test('a segment id from the environment is used as is', async () => {
  const resend = fakeResend();
  await make(resend, { RESEND_SEGMENT_ID_PRIVATEGLUE: 'seg-env' }).submit(req({ email: 'a@b.co' }), fakeRes());
  assert.strictEqual(resend.calls.contacts[0].audienceId, 'seg-env');
  assert.deepStrictEqual(resend.calls.created, []);
});

test('an invalid address is refused and nothing is sent', async () => {
  const resend = fakeResend();
  const res = fakeRes();
  await make(resend).submit(req({ email: 'not-an-email' }), res);
  assert.strictEqual(res.statusCode, 400);
  assert.strictEqual(resend.calls.emails.length, 0);
});

test('the honeypot field makes it look fine but sends nothing', async () => {
  const resend = fakeResend();
  const res = fakeRes();
  await make(resend).submit(req({ email: 'a@b.co', website: 'spam' }), res);
  assert.deepStrictEqual(res.body, { ok: true });
  assert.strictEqual(resend.calls.contacts.length + resend.calls.emails.length, 0);
});

test('other sites are refused', async () => {
  const resend = fakeResend();
  const res = fakeRes();
  await make(resend).submit(req({ email: 'a@b.co' }, 'https://evil.example'), res);
  assert.strictEqual(res.statusCode, 403);
  assert.strictEqual(resend.calls.emails.length, 0);
});

test('privateglue.app gets CORS headers, also on the preflight', () => {
  const w = make(fakeResend());
  const res = fakeRes();
  w.preflight(req({}, 'https://privateglue.app'), res);
  assert.strictEqual(res.statusCode, 204);
  assert.strictEqual(res.headers['Access-Control-Allow-Origin'], 'https://privateglue.app');
  const bad = fakeRes();
  w.preflight(req({}, 'https://evil.example'), bad);
  assert.strictEqual(bad.statusCode, 403);
});

test('an address already on the list still gets its confirmation', async () => {
  const resend = fakeResend({ segments: [{ id: 'seg-pg', name: SEGMENT_NAME }], contactError: 'Contact already exists' });
  const res = fakeRes();
  await make(resend).submit(req({ email: 'a@b.co' }), res);
  assert.strictEqual(res.statusCode, 200);
  assert.strictEqual(resend.calls.emails.length, 2);
});

test('a Resend send error answers 502 instead of pretending it worked', async () => {
  const resend = fakeResend({ segments: [{ id: 'seg-pg', name: SEGMENT_NAME }], sendError: 'domain not verified' });
  const res = fakeRes();
  await make(resend).submit(req({ email: 'a@b.co' }), res);
  assert.strictEqual(res.statusCode, 502);
});

test('without an API key it answers 503', async () => {
  const res = fakeRes();
  await createWaitlist({ getResend: () => null, env: {}, log: quiet }).submit(req({ email: 'a@b.co' }), res);
  assert.strictEqual(res.statusCode, 503);
});

test('a long note is cut to 500 characters', async () => {
  const resend = fakeResend({ segments: [{ id: 'seg-pg', name: SEGMENT_NAME }] });
  await make(resend).submit(req({ email: 'a@b.co', note: 'x'.repeat(2000) }), fakeRes());
  const line = resend.calls.emails[0].text.split('\n').find(l => l.startsWith("How they'd use it"));
  assert.ok(line.length < 530);
});
