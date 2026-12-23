// Client-side blog search. No dependencies.
// Titles, descriptions, categories and tags come from /blog/search.json; the words
// inside the posts from /blog/search-text.json, which is larger and loads after it.
// The search is kept in the address (?q=), so it survives the back button.
(function () {
  var MAX = 30;

  /* ---- Matching (no page needed, tested in tests/blog-search.test.js) ---- */

  // Same length in, same length out: positions stay valid for cutting snippets.
  function norm(s) {
    return String(s || "").replace(/[A-Z]/g, function (c) { return c.toLowerCase(); }).replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  }
  function words(s) { return norm(s).match(/[a-z0-9]+/g) || []; }

  // Position of a term at the start of a word, so "port" finds "ports" but not "support".
  function wordStart(text, term) {
    for (var i = text.indexOf(term); i !== -1; i = text.indexOf(term, i + 1)) {
      if (i === 0 || !/[a-z0-9]/.test(text[i - 1]) || !/[a-z0-9]/.test(term[0])) return i;
    }
    return -1;
  }

  function prepare(posts) {
    return posts.map(function (p, i) {
      p._order = i;
      p._title = norm(p.title);
      p._labels = norm([].concat(p.categories || [], p.tags || []).join(" "));
      p._desc = norm(p.description);
      p._joined = p._title.replace(/-/g, ""); // "hyperv" also finds Hyper-V
      return p;
    });
  }
  function addText(posts, texts) {
    posts.forEach(function (p) { p.text = texts[p.url] || ""; p._text = norm(p.text); });
  }

  // 0 = the term isn't in this post at all.
  function termScore(p, t) {
    if (p._title.indexOf(t) !== -1) return wordStart(p._title, t) !== -1 ? 12 : 8;
    if (wordStart(p._joined, t) !== -1) return 8;
    if (p._labels.indexOf(t) !== -1 || wordStart(p._labels.replace(/-/g, ""), t) !== -1) return 5;
    if (p._desc.indexOf(t) !== -1) return 4;
    if (p._text && wordStart(p._text, t) !== -1) return 1;
    return 0;
  }

  // Best matches first; newest first when equal. any = one matching term is enough.
  function search(posts, query, any) {
    var q = norm(query).trim();
    var terms = q.split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    var hits = [];
    posts.forEach(function (p) {
      var score = 0, found = 0;
      terms.forEach(function (t) { var s = termScore(p, t); if (s) { found++; score += s; } });
      if (any ? !found : found < terms.length) return;
      if (terms.length > 1) {
        if (p._title.indexOf(q) !== -1) score += 10;
        else if (p._text && p._text.indexOf(q) !== -1) score += 3;
      }
      hits.push({ post: p, score: score + (any ? found * 20 : 0) });
    });
    return hits.sort(function (a, b) { return b.score - a.score || a.post._order - b.post._order; })
      .map(function (h) { return h.post; });
  }

  // Typing mistakes: letters added, missing, wrong or swapped. Stops counting above max.
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev2, prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        var same = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + same);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
      }
      prev2 = prev; prev = cur;
    }
    return prev[b.length];
  }

  // "conditional acess" -> "conditional access", or "" when there is nothing sensible.
  function suggest(posts, query) {
    var known = {};
    posts.forEach(function (p) {
      words(p._title + " " + p._labels + " " + p._desc).forEach(function (w) {
        if (w.length > 2) known[w] = (known[w] || 0) + 1;
      });
    });
    var changed = false;
    var fixed = norm(query).trim().split(/\s+/).map(function (t) {
      if (t.length < 4 || /\d/.test(t) || posts.some(function (p) { return termScore(p, t); })) return t;
      var max = t.length < 7 ? 1 : 2, best = null, bestDist = max + 1;
      Object.keys(known).forEach(function (w) {
        var d = distance(t, w, max);
        if (d < bestDist || (d === bestDist && d <= max && known[w] > known[best])) { best = w; bestDist = d; }
      });
      if (!best) return t;
      changed = true;
      return best;
    }).join(" ");
    return changed && search(posts, fixed).length ? fixed : "";
  }

  // The sentence around the first match inside the post, when title and description don't show it.
  function snippet(p, query) {
    var q = norm(query).trim();
    var terms = q.split(/\s+/).filter(Boolean);
    var missing = terms.filter(function (t) { return (p._title + " " + p._desc).indexOf(t) === -1; });
    if (!p._text || !missing.length) return "";
    var at = terms.length > 1 ? p._text.indexOf(q) : -1;
    if (at === -1) {
      // Prefer the longest missing word: "1221" says more than "port".
      missing.sort(function (a, b) { return b.length - a.length; });
      for (var i = 0; i < missing.length && at === -1; i++) at = wordStart(p._text, missing[i]);
    }
    if (at === -1) return "";
    var from = Math.max(0, at - 70), to = Math.min(p.text.length, at + 110);
    if (from > 0) from = p.text.indexOf(" ", from) + 1;
    if (to < p.text.length) to = Math.max(p.text.lastIndexOf(" ", to), at + 1);
    return (from > 0 ? "… " : "") + p.text.slice(from, to) + (to < p.text.length ? " …" : "");
  }

  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Escaped HTML with the search terms marked.
  function mark(text, query) {
    var terms = norm(query).trim().split(/\s+/).filter(function (t) { return t.length > 1; })
      .sort(function (a, b) { return b.length - a.length; });
    var low = norm(text), out = "", i = 0;
    while (i < text.length) {
      var hit = "";
      if (i === 0 || !/[a-z0-9]/.test(low[i - 1])) {
        hit = terms.filter(function (t) { return low.substr(i, t.length) === t; })[0] || "";
      }
      if (hit) { out += "<mark>" + esc(text.substr(i, hit.length)) + "</mark>"; i += hit.length; }
      else out += esc(text[i++]);
    }
    return out;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { prepare: prepare, addText: addText, search: search, suggest: suggest, snippet: snippet, mark: mark };
    return;
  }

  /* ---- Page ---- */

  var form = document.getElementById("search");
  var input = document.getElementById("q");
  var results = document.getElementById("search-results");
  var list = document.getElementById("post-list");
  var status = document.getElementById("search-status");
  var pager = document.querySelector(".pagination");
  if (!form || !input || !results || !list) return;

  var posts = null, textReady = false, loading = null;

  function getJson(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    });
  }
  function load() {
    if (!loading) {
      loading = getJson(form.getAttribute("data-search-index")).then(function (data) {
        posts = prepare(data);
        getJson(form.getAttribute("data-search-text")).then(function (texts) {
          addText(posts, texts);
        }).catch(function () { /* titles and tags still work */ }).then(function () {
          textReady = true;
          if (input.value.trim()) show();
        });
      }).catch(function (e) { loading = null; throw e; });
    }
    return loading;
  }

  function row(p, q) {
    var inside = snippet(p, q);
    return (
      '<a class="post-row" href="' + esc(p.url) + '">' +
        '<div class="post-row-thumb"><img src="' + esc(p.image) + '"' +
          (p.srcset ? ' srcset="' + esc(p.srcset) + '" sizes="(max-width: 600px) 85vw, 168px"' : "") + ' alt="" loading="lazy" onerror="this.remove()"></div>' +
        '<div class="post-row-body">' +
          '<p class="post-row-meta">' +
            (p.categories && p.categories.length ? '<span class="post-row-cat">' + esc(p.categories.join(" · ")) + '</span><span aria-hidden="true">·</span>' : "") +
            '<span>' + esc(p.date) + '</span>' +
          '</p>' +
          '<h2>' + mark(p.title, q) + '</h2>' +
          '<p class="post-row-excerpt">' + mark(inside || p.description, q) + '</p>' +
        '</div>' +
      '</a>'
    );
  }

  function browse(on) {
    list.hidden = !on;
    results.hidden = on;
    if (pager) pager.hidden = !on;
    if (on) { results.innerHTML = ""; status.textContent = ""; }
  }

  function show() {
    var q = input.value.trim();
    if (!q) return browse(true);
    browse(false);
    var hits = search(posts, q);
    if (hits.length) {
      status.textContent = (hits.length > MAX ? "The " + MAX + " best of " + hits.length : hits.length) +
        (hits.length === 1 ? " post" : " posts") + " for “" + q + "”";
      results.innerHTML = hits.slice(0, MAX).map(function (p) { return row(p, q); }).join("");
      return;
    }
    if (!textReady) { status.textContent = "Searching inside the posts…"; results.innerHTML = ""; return; }

    var better = suggest(posts, q);
    var close = better ? [] : search(posts, q, true).slice(0, 5);
    status.innerHTML = "Nothing found for “" + esc(q) + "”." +
      (better ? ' Did you mean <button type="button" class="search-suggest">' + esc(better) + "</button>?" : "");
    results.innerHTML = better
      ? search(posts, better).slice(0, 5).map(function (p) { return row(p, better); }).join("")
      : (close.length ? '<p class="search-note">These come closest:</p>' + close.map(function (p) { return row(p, q); }).join("") : "") +
        '<p class="search-note">Try fewer or other words, pick a category above, or <a href="/contact.html">ask me</a>.</p>';
  }

  function remember() {
    var url = new URL(window.location.href);
    var q = input.value.trim();
    if (q) { url.searchParams.set("q", q); url.hash = ""; } else url.searchParams.delete("q");
    if (url.href !== window.location.href) history.replaceState(history.state, "", url);
  }

  function run() {
    remember();
    if (!input.value.trim()) return browse(true);
    load().then(show).catch(function () {
      status.textContent = "The search didn't load. Check your connection and try again.";
    });
  }

  var timer;
  input.addEventListener("input", function () {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });
  input.addEventListener("focus", function () { load().catch(function () {}); });
  form.addEventListener("submit", function (e) { e.preventDefault(); clearTimeout(timer); run(); });
  status.addEventListener("click", function (e) {
    if (!e.target.classList.contains("search-suggest")) return;
    input.value = e.target.textContent;
    input.focus();
    run();
  });

  // /blog/?q=term: a shared search, the back button, or a search engine's search box.
  var asked = new URLSearchParams(window.location.search).get("q");
  if (asked) input.value = asked;
  if (input.value.trim()) run();
  if (window.location.hash === "#search") input.focus();
})();
