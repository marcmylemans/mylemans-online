// Checks every internal link, image, script and stylesheet in the built site,
// including #anchors. External links are left alone: other sites being down
// should not block a pull request.
const fs = require('node:fs');
const path = require('node:path');
const { serve } = require('./serve');

const SITE = 'https://mylemans.online';

const htmlFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? htmlFiles(p) : e.name.endsWith('.html') ? [p] : [];
});

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1');
const idsOf = (html) => new Set([...html.matchAll(/\s(?:id|name)=["']([^"']+)["']/g)].map((m) => decode(m[1])));

(async () => {
  const { base, publicDir, stop } = await serve();
  const problems = [];
  try {
    const targets = new Map(); // "path#anchor" -> Set of pages linking to it
    const files = htmlFiles(publicDir);
    for (const file of files) {
      const page = '/' + path.relative(publicDir, file).split(path.sep).join('/').replace(/index\.html$/, '');
      for (const [, , raw] of strip(fs.readFileSync(file, 'utf8')).matchAll(/<[a-z][^>]*?\s(href|src)=["']([^"']*)["']/gi)) {
        if (!raw || /^(mailto|tel|data|javascript):/i.test(raw)) continue;
        let url;
        try { url = new URL(decode(raw), SITE + page); } catch { problems.push(`${page}: not a valid address: ${raw}`); continue; }
        if (url.origin !== SITE || url.pathname.startsWith('/cdn-cgi/')) continue;
        const key = url.pathname + url.search + url.hash;
        if (!targets.has(key)) targets.set(key, new Set());
        targets.get(key).add(page);
      }
    }

    const cache = new Map();
    const load = (p) => {
      if (!cache.has(p)) {
        cache.set(p, (async () => {
          let url = base + p;
          for (let hop = 0; hop < 5; hop++) {
            const res = await fetch(url, { redirect: 'manual' });
            const to = res.headers.get('location');
            if (res.status >= 300 && res.status < 400 && to) {
              const next = new URL(to, url);
              if (next.origin !== base && next.origin !== SITE) return { status: 200, external: true };
              url = base + next.pathname + next.search;
              continue;
            }
            const isHtml = (res.headers.get('content-type') || '').includes('text/html');
            const body = isHtml ? await res.text() : (await res.arrayBuffer(), '');
            return { status: res.status, ids: isHtml ? idsOf(body) : null };
          }
          return { status: 'redirect loop' };
        })());
      }
      return cache.get(p);
    };

    for (const [key, pages] of targets) {
      const [p, hash] = key.split(/#(.*)/s);
      const r = await load(p);
      const where = [...pages].slice(0, 3).join(', ') + (pages.size > 3 ? ` and ${pages.size - 3} more` : '');
      if (r.status !== 200) problems.push(`${key} gives ${r.status} (linked from ${where})`);
      else if (hash && hash !== 'top' && r.ids && !r.ids.has(hash) && !r.ids.has(decodeURIComponent(hash))) {
        problems.push(`${key}: the page exists, but has no #${hash} (linked from ${where})`);
      }
    }
    // Not an error: without small versions the site shows the normal cover.
    const posts = JSON.parse(fs.readFileSync(path.join(publicDir, 'blog/search.json'), 'utf8'));
    for (const p of posts.filter((x) => !x.srcset)) {
      console.log(`${process.env.GITHUB_ACTIONS ? '::warning title=No small cover::' : '  note: '}${p.url} has no small cover. Run: python3 tools/thumbs/make_thumbs.py`);
    }
    console.log(`Checked ${targets.size} internal links on ${files.length} pages.`);
  } finally { stop(); }

  for (const p of problems) console.log(`${process.env.GITHUB_ACTIONS ? '::error title=Broken link::' : '  '}${p}`);
  if (problems.length) { console.log(`${problems.length} broken.`); process.exitCode = 1; } else console.log('No broken links.');
})().catch((e) => { console.error(e); process.exit(1); });
