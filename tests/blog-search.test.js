const test = require('node:test');
const assert = require('node:assert/strict');
const s = require('../assets/js/blog-search.js');

const make = () => {
  const posts = s.prepare([
    { title: 'Papra on Proxmox', url: '/a/', description: 'A small document archive.', categories: ['Self-hosting'], tags: ['papra'] },
    { title: 'Conditional Access for Small Teams', url: '/b/', description: 'Policies in Entra ID.', categories: ['Entra ID & Intune'], tags: [] },
    { title: 'Getting support', url: '/c/', description: 'Where to ask.', categories: [], tags: ['proxmox'] },
  ]);
  s.addText(posts, {
    '/a/': 'When it is done it prints the address, on port 1221. Use <b> & go.',
    '/b/': 'Block legacy sign-ins. Proxmox is not involved.',
    '/c/': 'Support is here.',
  });
  return posts;
};
const urls = (hits) => hits.map((p) => p.url);

test('finds words inside a post', () => assert.deepEqual(urls(s.search(make(), 'port 1221')), ['/a/']));
test('inside a post a word has to start with the term: sign finds sign-ins, ign does not', () => {
  assert.deepEqual(urls(s.search(make(), 'sign')), ['/b/']);
  assert.deepEqual(s.search(make(), 'ign'), []);
});
test('title beats tag beats text', () => assert.deepEqual(urls(s.search(make(), 'proxmox')), ['/a/', '/c/', '/b/']));
test('every word has to match, unless any is asked', () => {
  assert.deepEqual(s.search(make(), 'papra kubernetes'), []);
  assert.deepEqual(urls(s.search(make(), 'papra kubernetes', true)), ['/a/']);
});
test('hyphens are optional: hyperv finds Hyper-V', () => {
  const posts = s.prepare([{ title: 'Hyper-V Networking', url: '/h/', description: '', categories: [], tags: [] }]);
  assert.deepEqual(urls(s.search(posts, 'hyperv')), ['/h/']);
});
test('suggests a fix for a typo', () => {
  assert.equal(s.suggest(make(), 'conditional acess'), 'conditional access');
  assert.equal(s.suggest(make(), 'porxmox'), 'proxmox');
  assert.equal(s.suggest(make(), 'kubernetes'), '');
});
test('snippet shows the match, only when title and description do not', () => {
  const [a] = make();
  assert.match(s.snippet(a, 'port 1221'), /on port 1221/);
  assert.equal(s.snippet(a, 'papra'), '');
});
test('marks matches and escapes everything else', () => {
  assert.equal(s.mark('Use <b> & Go', 'go'), 'Use &lt;b&gt; &amp; <mark>Go</mark>');
  assert.equal(s.mark('<img onerror=x>', 'img'), '&lt;<mark>img</mark> onerror=x&gt;');
});
test('works before the post text has loaded', () => {
  const posts = s.prepare([{ title: 'Papra', url: '/a/', description: '', categories: null, tags: null }]);
  assert.deepEqual(urls(s.search(posts, 'papra')), ['/a/']);
  assert.equal(s.snippet(posts[0], 'papra'), '');
});
