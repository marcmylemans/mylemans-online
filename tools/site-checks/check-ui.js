// Opens the built site in Chromium and checks the things that broke before
// (UI/UX audit, Dec 2026): readable cookie buttons, headings hidden behind the
// sticky header, a wrapping menu, sideways scrolling, titles below the info
// card on phones. Also runs axe for serious accessibility problems.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { serve } = require('./serve');

const PAGES = ['/', '/blog/', '/blog/page7/', '/categories/proxmox/', '/projects.html', '/hardware.html', '/youtube.html',
  '/about.html', '/services.html', '/sponsor.html', '/contact.html', '/referral-links.html', '/cluster-kit/',
  '/privacy.html', '/404.html',
  '/posts/publish-homelab-services-from-netbox/']; // long post with wide code blocks
const HERO_PAGES = ['/youtube.html', '/about.html', '/services.html', '/sponsor.html', '/contact.html'];
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };
const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

(async () => {
  const { base, publicDir, stop } = await serve();
  // CHROMIUM_PATH: use a browser that is already installed.
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const problems = [];
  const fail = (where, what) => problems.push(`${where}: ${what}`);

  // Newest published post, so new content is always covered.
  const feed = fs.readFileSync(path.join(publicDir, 'feed.xml'), 'utf8');
  const newest = new URL(feed.match(/<entry[\s\S]*?<link href="([^"]+)"/)[1]).pathname;
  const pages = [...new Set([...PAGES, newest])];

  async function context(viewport, theme, decided) {
    const c = await browser.newContext({ viewport, colorScheme: theme, bypassCSP: true, reducedMotion: 'reduce' });
    // Only our own files: no ads, analytics or comments in a test.
    await c.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()));
    if (decided) await c.addInitScript(() => { try { localStorage.setItem('cookieConsent', 'declined'); } catch { /* blocked iframe */ } });
    return c;
  }
  const serious = (page, scope) => page.evaluate(async (s) => {
    const r = await window.axe.run(s || document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] });
    return r.violations.filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => `${v.help} (${v.nodes.length}x, first: ${v.nodes[0].target.join(' ')})`);
  }, scope);

  try {
    for (const theme of ['light', 'dark']) {
      for (const [name, size] of [['phone', PHONE], ['desktop', DESKTOP]]) {
        const label = `${name}, ${theme}`;

        // Cookie banner, as a first-time visitor sees it.
        let c = await context(size, theme, false);
        let page = await c.newPage();
        await page.goto(base + '/');
        await page.waitForSelector('#cookie-banner', { state: 'visible' });
        await page.waitForTimeout(500); // fade-in
        await page.evaluate(axe);
        for (const v of await serious(page, '#cookie-banner')) fail(`cookie banner (${label})`, v);
        const height = await page.locator('#cookie-banner').evaluate((e) => e.offsetHeight / innerHeight);
        if (height > 0.3) fail(`cookie banner (${label})`, `covers ${Math.round(height * 100)}% of the screen (limit 30%)`);
        await page.click('#cookie-decline');
        await page.reload();
        if (await page.locator('#cookie-banner').isVisible()) fail(`cookie banner (${label})`, 'comes back after Decline');
        await c.close();

        // Every page.
        c = await context(size, theme, true);
        page = await c.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(e.message));
        for (const p of pages) {
          errors.length = 0;
          await page.goto(base + p);
          const where = `${p} (${label})`;
          const m = await page.evaluate(() => ({
            wide: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            h1: document.querySelectorAll('h1').length,
          }));
          if (m.wide > 0) fail(where, `scrolls sideways by ${m.wide}px`);
          if (m.h1 !== 1) fail(where, `has ${m.h1} h1 titles, expected 1`);
          for (const e of errors) fail(where, `script error: ${e}`);
          await page.evaluate(axe);
          for (const v of await serious(page)) fail(where, v);
        }
        await c.close();
      }
    }

    const c = await context(PHONE, 'light', true);
    const page = await c.newPage();
    for (const p of HERO_PAGES) {
      await page.goto(base + p);
      const ok = await page.evaluate(() => {
        const panel = document.querySelector('.hero-panel');
        return !panel || document.querySelector('h1').getBoundingClientRect().top < panel.getBoundingClientRect().top;
      });
      if (!ok) fail(`${p} (phone)`, 'the info card sits above the page title');
    }

    // Buttons big enough for a thumb.
    for (const p of pages) {
      await page.goto(base + p);
      const small = await page.evaluate(() => [...document.querySelectorAll('.btn')]
        .filter((b) => b.offsetParent && b.offsetHeight < 44).map((b) => `"${(b.innerText || b.ariaLabel || '').trim().split('\n')[0]}" ${b.offsetHeight}px`));
      if (small.length) fail(`${p} (phone)`, `buttons under 44px high: ${small.join(', ')}`);
    }

    // Local images in a post have a size, so the text doesn't jump while they load.
    for (const p of ['/posts/publish-homelab-services-from-netbox/', newest]) {
      await page.goto(base + p);
      const bare = await page.evaluate(() => [...document.querySelectorAll('.post-content img')]
        .filter((i) => i.src.startsWith(location.origin) && !(i.hasAttribute('width') || i.hasAttribute('height'))).map((i) => i.getAttribute('src')));
      if (bare.length) fail(p, `images without width and height: ${bare.join(', ')}`);
    }

    // Everything in a post stays inside the text column.
    for (const p of ['/posts/publish-homelab-services-from-netbox/', '/posts/papra-proxmox-paperless-ngx-alternative/', newest]) {
      for (const width of [390, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(base + p);
        const out = await page.evaluate(() => {
          const c = document.querySelector('.post-content').getBoundingClientRect();
          return [...document.querySelectorAll('.post-content > *, .post-content img, .post-content .yt-facade')]
            .filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < c.left - 1 || r.right > c.right + 1); })
            .map((e) => `${e.tagName.toLowerCase()}.${e.className}`).slice(0, 3);
        });
        if (out.length) fail(`${p} (${width}px)`, `sticks out of the text column: ${out.join(', ')}`);
      }
    }
    await page.setViewportSize(PHONE);

    // Searching hides the page numbers; clearing the search brings them back.
    await page.goto(base + '/blog/');
    await page.fill('#q', 'proxmox');
    await page.waitForSelector('#search-results .post-row');
    if (await page.locator('.pagination').isVisible()) fail('/blog/', 'page numbers stay visible under search results');
    await page.fill('#q', '');
    await page.waitForTimeout(400);
    if (!(await page.locator('.pagination').isVisible())) fail('/blog/', 'page numbers do not come back after a search');

    // Words inside posts, a typo, no result, and the search still there after the back button.
    const status = () => page.locator('#search-status').innerText();
    await page.fill('#q', 'port 1221');
    await page.waitForSelector('#search-results a[href*="papra-proxmox"]', { timeout: 5000 }).catch(() => fail('/blog/', 'search does not find words inside a post'));
    await page.fill('#q', 'conditional acess');
    await page.waitForSelector('.search-suggest', { timeout: 5000 }).catch(() => fail('/blog/', 'search suggests nothing for a typo'));
    await page.evaluate(axe);
    for (const v of await serious(page, 'main')) fail('/blog/ (search suggestion)', v);
    await page.click('.search-suggest');
    await page.waitForFunction(() => /for “conditional access”/.test(document.querySelector('#search-status').textContent), null, { timeout: 5000 })
      .catch(() => fail('/blog/', 'clicking the suggestion does not search for it'));
    const before = await status();
    await page.evaluate(axe);
    for (const v of await serious(page, 'main')) fail('/blog/ (search results)', v);
    await page.click('#search-results a.post-row');
    await page.waitForURL('**/posts/**');
    await page.goBack();
    await page.waitForFunction((t) => document.querySelector('#search-status').innerText === t, before, { timeout: 5000 })
      .catch(() => fail('/blog/', 'the search is gone after the back button'));
    await page.fill('#q', 'zzqxv');
    await page.waitForSelector('.search-note', { timeout: 5000 }).catch(() => fail('/blog/', 'no help when a search finds nothing'));

    // Newsletter form, with a fake answer so nothing is sent.
    for (const p of ['/', '/blog/', newest]) {
      let sent = 0;
      let status = 500;
      await page.route('**/api/subscribe', (r) => { sent++; return r.fulfill({ status, json: status === 200 ? { ok: true } : { error: 'Test error.' } }); });
      await page.goto(base + p);
      await page.fill('#newsletter-email', 'test@example.com');
      await page.click('#newsletter-form button');
      const err = await page.waitForSelector('.newsletter-error', { timeout: 3000 }).catch(() => null);
      if (!err) fail(p, 'newsletter form shows no error when signup fails');
      status = 200;
      await page.click('#newsletter-form button');
      const ok = await page.waitForSelector('.newsletter-success', { timeout: 3000 }).catch(() => null);
      if (!ok || sent !== 2) fail(p, 'newsletter form does not confirm the signup');
      else {
        await page.evaluate(axe);
        for (const v of await serious(page, '.newsletter-success')) fail(`${p} (after signup)`, v);
      }
      await page.unroute('**/api/subscribe');
    }

    // Sponsor form, also with a fake answer.
    {
      const p = '/sponsor.html';
      let sent = 0;
      let status = 500;
      await page.route('**/api/sponsor', (r) => { sent++; return r.fulfill({ status, json: status === 200 ? { ok: true } : { error: 'Test error.' } }); });
      await page.goto(base + p);
      for (const id of ['company', 'product', 'contact-name', 'message']) await page.fill('#' + id, 'Test');
      await page.fill('#email', 'test@example.com');
      await page.selectOption('#collab-type', 'other');
      await page.click('#sponsor-form button');
      const err = await page.waitForSelector('.newsletter-error', { timeout: 3000 }).catch(() => null);
      if (!err) fail(p, 'sponsor form shows no error when sending fails');
      if (await page.inputValue('#message') !== 'Test') fail(p, 'sponsor form loses the message when sending fails');
      status = 200;
      await page.click('#sponsor-form button');
      const ok = await page.waitForSelector('#sponsor-contact .newsletter-success', { timeout: 3000 }).catch(() => null);
      if (!ok || sent !== 2) fail(p, 'sponsor form does not confirm the request');
      else {
        await page.evaluate(axe);
        for (const v of await serious(page, '#sponsor-contact')) fail(`${p} (after sending)`, v);
      }
      await page.unroute('**/api/sponsor');
    }

    for (const width of [360, 390, 768, 901, 930, 960, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(base + '/');
      const h = await page.evaluate(() => {
        const left = (s) => document.querySelector(s).getBoundingClientRect().left;
        const links = [...document.querySelectorAll('.nav-list a')].map((a) => Math.round(a.getBoundingClientRect().top));
        return { off: Math.round(left('.brand') - left('h1')), lines: new Set(links).size };
      });
      if (h.off !== 0) fail(`header at ${width}px`, `logo is ${h.off}px out of line with the content`);
      if (width > 900 && h.lines !== 1) fail(`header at ${width}px`, `menu wraps to ${h.lines} lines`);
    }

    for (const size of [PHONE, DESKTOP]) {
      await page.setViewportSize(size);
      for (const p of ['/blog/#categories', '/#newsletter', '/posts/papra-proxmox-paperless-ngx-alternative/#search-then-tags']) {
        await page.goto('about:blank');
        await page.goto(base + p);
        await page.waitForTimeout(200);
        const r = await page.evaluate(() => {
          const t = document.getElementById(location.hash.slice(1));
          return t && { top: t.getBoundingClientRect().top, header: document.querySelector('.site-header').offsetHeight };
        });
        if (!r) fail(p, 'anchor not found');
        else if (r.top < r.header) fail(`${p} (${size.width}px)`, 'lands behind the sticky header');
      }
    }
  } finally {
    await browser.close();
    stop();
  }

  const unique = [...new Set(problems)];
  for (const p of unique) console.log(`${process.env.GITHUB_ACTIONS ? '::error title=UI check::' : '  '}${p}`);
  if (unique.length) { console.log(`${unique.length} problem(s).`); process.exitCode = 1; } else console.log(`All UI checks passed on ${pages.length} pages.`);
})().catch((e) => { console.error(e); process.exit(1); });
