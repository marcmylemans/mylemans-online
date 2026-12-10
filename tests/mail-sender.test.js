// Checks that every outbound mail sender points at the verified
// mail.mylemans.online Resend domain and that the old safetunnel.app
// sender is gone. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const files = [
  'server.js',
  'deploy/vps/docker-compose.yml',
  'deploy/vps/bootstrap.sh',
  'deploy/vps/.env.example',
];

test('no file still sends from mail.safetunnel.app', () => {
  for (const file of files) {
    assert.ok(!read(file).includes('mail.safetunnel.app'), `${file} still mentions mail.safetunnel.app`);
  }
});

test('server.js defaults both senders to mail.mylemans.online', () => {
  const src = read('server.js');
  for (const name of ['NOTIFY_FROM', 'NEWSLETTER_FROM']) {
    const re = new RegExp(`process\\.env\\.${name} \\|\\| 'Mylemans Online <noreply@mail\\.mylemans\\.online>'`);
    assert.match(src, re, `${name} default is not noreply@mail.mylemans.online`);
  }
});

test('confirmation mail no longer mentions safetunnel.app', () => {
  assert.ok(!read('server.js').includes('safetunnel.app,'), 'footer still says "Sent via our mail service safetunnel.app"');
});

test('Labs sender defaults to mail.mylemans.online', () => {
  for (const file of ['deploy/vps/docker-compose.yml', 'deploy/vps/bootstrap.sh']) {
    assert.match(read(file), /EMAIL_FROM: \$\{LABS_EMAIL_FROM:-noreply@mail\.mylemans\.online\}/, file);
  }
  assert.match(read('deploy/vps/.env.example'), /^LABS_EMAIL_FROM=noreply@mail\.mylemans\.online$/m);
});

test('site container passes the sender overrides through', () => {
  for (const file of ['deploy/vps/docker-compose.yml', 'deploy/vps/bootstrap.sh']) {
    const src = read(file);
    assert.match(src, /NOTIFY_FROM: \$\{SITE_NOTIFY_FROM:-/, file);
    assert.match(src, /NEWSLETTER_FROM: \$\{SITE_NEWSLETTER_FROM:-/, file);
  }
});
