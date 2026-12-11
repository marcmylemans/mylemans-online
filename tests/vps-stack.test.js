// The VPS stack is written twice: the files in deploy/vps and the copies that
// bootstrap.sh writes on a fresh box. These checks keep both in step for the
// privateglue.app site. Run with: npm test
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const compose = read('deploy/vps/docker-compose.yml');
const caddy = read('deploy/vps/Caddyfile');
const bootstrap = read('deploy/vps/bootstrap.sh');

const between = (s, start, end) => s.slice(s.indexOf(start), s.indexOf(end, s.indexOf(start)));

test('privateglue-site runs from its GHCR image with Watchtower on', () => {
  for (const [name, src] of [['docker-compose.yml', compose], ['bootstrap.sh', bootstrap]]) {
    const block = between(src, '  privateglue-site:\n', 'logging: *logging');
    assert.ok(block, `${name} has no privateglue-site service`);
    assert.match(block, /image: ghcr\.io\/marcmylemans\/privateglue-site:latest/, name);
    assert.match(block, /<<: \*watched/, `${name}: Watchtower label missing`);
    assert.match(block, /healthcheck:/, `${name}: health check missing`);
  }
});

test('Caddy serves privateglue.app and routes the waitlist to the main site', () => {
  for (const [name, src] of [['Caddyfile', caddy], ['bootstrap.sh', between(bootstrap, "cat > Caddyfile <<'CADDY'", '\nCADDY\n')]]) {
    const block = between(src, 'privateglue.app {', '\n}\n');
    assert.ok(block.length > 0, `${name} has no privateglue.app block`);
    assert.match(block, /handle \/api\/waitlist \{\s*rewrite \* \/api\/privateglue\/waitlist\s*reverse_proxy site:80/, name);
    assert.match(block, /reverse_proxy privateglue-site:80/, name);
  }
});

test('the bootstrap Caddyfile matches deploy/vps/Caddyfile', () => {
  const written = between(bootstrap, "cat > Caddyfile <<'CADDY'\n", '\nCADDY\n').replace("cat > Caddyfile <<'CADDY'\n", '');
  assert.strictEqual(written.trim(), caddy.trim());
});
