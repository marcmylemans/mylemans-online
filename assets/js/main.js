// assets/js/main.js
(async function () {
    /****************************************************
   * FOURTHWALL CONFIG
   ****************************************************/
  const FW_SHOP_URL = "https://shop.mylemans.online";
  const FW_STOREFRONT_TOKEN = "ptkn_3d579261-dbce-41fd-a853-dc0f4d9c8b71"; // <- SET THIS
  const FW_COLLECTION_SLUG = "all"; // or another public collection handle

  /****************************************************
   * CATEGORY HELPERS
   ****************************************************/
  function escapeHtml(str) {
    if (typeof str !== "string") return "";
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function cleanDescription(html) {
    if (!html) return "";

    let text = html.replace(/<[^>]+>/g, " ");
    text = text.replace(/\s+/g, " ").trim();

    text = text
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&#34;/gi, '"')
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">");

    return text;
  }

  function determineCategory(product) {
    const tags = (product.tags || []).map((t) => String(t).toLowerCase());
    const title = (product.name || "").toLowerCase();

    const hasTag = (...candidates) =>
      tags.some((t) => candidates.includes(t)) ||
      candidates.some((c) => title.includes(c));

    if (hasTag("docs", "documentation", "template", "checklist"))
      return "docs";
    if (hasTag("script", "scripts", "automation", "powershell"))
      return "scripts";
    if (hasTag("stl", "3d", "3d-print", "3d print")) return "stl";
    if (hasTag("merch", "shirt", "hoodie", "apparel")) return "merch";

    return "all";
  }

  /****************************************************
   * FILTER UI
   ****************************************************/
  function setupProductFilters() {
    const grid = document.getElementById("fw-products-grid");
    if (!grid) return;

    const buttons = document.querySelectorAll(".filter-btn");
    const cards = grid.querySelectorAll(".card");

    if (!buttons.length || !cards.length) return;

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter || "all";

        buttons.forEach((b) =>
          b.classList.toggle("active", b === btn)
        );

        cards.forEach((card) => {
          const cat = card.dataset.category || "all";
          card.style.display =
            filter === "all" || filter === cat ? "" : "none";
        });
      });
    });

    // Mark "All" as active by default
    const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
    if (allBtn) allBtn.classList.add("active");
  }

  /****************************************************
   * AUTO PRODUCT CATALOG (Storefront API)
   * Renders into #fw-products-grid
   ****************************************************/
  async function loadFourthwallProducts() {
    const grid = document.getElementById("fw-products-grid");
    if (!grid) return;

    grid.innerHTML = "<p>Loading products…</p>";

    if (!FW_STOREFRONT_TOKEN || FW_STOREFRONT_TOKEN.includes("YOUR_")) {
      grid.innerHTML =
        '<p>Storefront token not configured yet. Set it in <code>main.js</code>.</p>';
      return;
    }

    try {
      const url =
        `https://storefront-api.fourthwall.com/v1/collections/` +
        `${encodeURIComponent(FW_COLLECTION_SLUG)}/products` +
        `?storefront_token=${encodeURIComponent(FW_STOREFRONT_TOKEN)}`;

      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch products");

      const data = await res.json();
      const products = data.results || [];

      if (!Array.isArray(products) || products.length === 0) {
        grid.innerHTML = "<p>No products found in this collection.</p>";
        return;
      }

      const cardsHtml = products
        .map((product) => {
          const title = product.name || "Untitled product";

          const descriptionRaw = cleanDescription(
            product.description ||
              "Digital product from Mylemans Online."
          );
          const description =
            descriptionRaw.length > 150
              ? descriptionRaw.slice(0, 150) + "…"
              : descriptionRaw;

          const image =
            product.images &&
            product.images[0] &&
            (product.images[0].transformedUrl ||
              product.images[0].url);

          const firstVariant =
            product.variants && product.variants[0]
              ? product.variants[0]
              : null;
          let price = "";
          if (firstVariant && firstVariant.unitPrice) {
            const value = firstVariant.unitPrice.value;
            const currency = firstVariant.unitPrice.currency;
            price = `${value} ${currency}`;
          }

          const slug = product.slug || "";
          const productUrl =
            product.url || `${FW_SHOP_URL}/products/${slug}`;

          const category = determineCategory(product);

          return `
            <article class="card merch-card"
                     data-category="${escapeHtml(category)}">
              ${
                image
                  ? `<img src="${image}" alt="${escapeHtml(
                      title
                    )}" class="merch-image" loading="lazy">`
                  : ""
              }
              <h3>${escapeHtml(title)}</h3>
              <p class="card-description">${escapeHtml(description)}</p>
              ${
                price
                  ? `<p class="merch-price">${escapeHtml(price)}</p>`
                  : ""
              }
              <a href="${productUrl}?utm_source=site&utm_medium=catalog"
                 class="btn btn-secondary"
                 target="_blank"
                 rel="noreferrer">
                View on Fourthwall
              </a>
            </article>
          `;
        })
        .join("");

      grid.innerHTML = cardsHtml;
      setupProductFilters();
    } catch (err) {
      console.error(err);
      grid.innerHTML = `
        <p>
          Could not load products right now. You can still
          visit the store on
          <a href="${FW_SHOP_URL}" target="_blank" rel="noreferrer">
            Fourthwall
          </a>.
        </p>
      `;
    }
  }

  /****************************************************
   * OPTIONAL: SIMPLE MERCH GRID (if you ever add
   * #fw-merch-grid somewhere else)
   ****************************************************/
  async function loadFourthwallMerchGrid() {
    const grid = document.getElementById("fw-merch-grid");
    if (!grid) return;

    grid.innerHTML = "<p>Loading merch…</p>";

    try {
      const res = await fetch(`${FW_SHOP_URL}/collections/all.json`);
      if (!res.ok) throw new Error("Failed to fetch merch");

      const data = await res.json();
      const products = data.products || [];

      if (!Array.isArray(products) || products.length === 0) {
        grid.innerHTML = "<p>No merch available right now.</p>";
        return;
      }

      grid.innerHTML = products
        .slice(0, 6)
        .map((prod) => {
          const title = prod.title || "Unnamed product";
          const image =
            (prod.images &&
              prod.images[0] &&
              (prod.images[0].src || prod.images[0].url)) ||
            "";
          const price =
            prod.price ||
            (prod.variants &&
              prod.variants[0] &&
              prod.variants[0].price) ||
            "";
          const url =
            FW_SHOP_URL +
            (prod.url ||
              `/products/${prod.handle || prod.slug || ""}`);

          return `
            <article class="card merch-card">
              ${
                image
                  ? `<img src="${image}" alt="${escapeHtml(
                      title
                    )}" class="merch-image" loading="lazy">`
                  : ""
              }
              <h3>${escapeHtml(title)}</h3>
              ${
                price
                  ? `<p class="merch-price">${escapeHtml(price)}</p>`
                  : ""
              }
              <a href="${url}?utm_source=site&utm_medium=merch_section"
                 class="btn btn-secondary"
                 target="_blank"
                 rel="noreferrer">
                View product
              </a>
            </article>
          `;
        })
        .join("");
    } catch (err) {
      console.error(err);
      grid.innerHTML = `
        <p>
          Unable to load merch right now.
          You can still visit the full store on
          <a href="${FW_SHOP_URL}" target="_blank" rel="noreferrer">
            Fourthwall
          </a>.
        </p>
      `;
    }
  }


/* Blog cards are rendered by Jekyll at build time (see index.html). */

  let fourthwallProductsLoaded = false;
  let fourthwallMerchLoaded = false;

  function initFourthwallProducts() {
    const productsGridEl = document.getElementById("fw-products-grid");
    if (!productsGridEl || fourthwallProductsLoaded) return;
    fourthwallProductsLoaded = true;
    loadFourthwallProducts();
  }

  function initFourthwallMerchGrid() {
    const merchGridEl = document.getElementById("fw-merch-grid");
    if (!merchGridEl || fourthwallMerchLoaded) return;
    fourthwallMerchLoaded = true;
    loadFourthwallMerchGrid();
  }

  // -----------------------------
  // 4) Main site init
  // -----------------------------
  // Code blocks: header bar with the language and a copy button, Chirpy style.
  const LANG_NAMES = { powershell: "PowerShell", ps1: "PowerShell", bash: "Bash", sh: "Shell",
    shell: "Shell", python: "Python", yaml: "YAML", yml: "YAML", json: "JSON", xml: "XML",
    ini: "INI", csv: "CSV", plaintext: "Text", text: "Text", html: "HTML", css: "CSS",
    javascript: "JavaScript", js: "JavaScript", dockerfile: "Dockerfile", sql: "SQL", console: "Console" };
  const ICON_COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const ICON_DONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }

  function initCodeBlocks() {
    document.querySelectorAll(".post-content div.highlighter-rouge, .post-content figure.highlight").forEach((block) => {
      const pre = block.querySelector("pre");
      if (!pre || block.querySelector(".code-head")) return;
      const m = (block.className || "").match(/language-([\w+-]+)/) ||
                ((pre.querySelector("code") || {}).className || "").match(/language-([\w+-]+)/);
      const key = m ? m[1].toLowerCase() : "plaintext";
      const label = LANG_NAMES[key] || key;

      const head = document.createElement("div");
      head.className = "code-head";
      head.innerHTML = '<span class="code-lang"></span><button type="button" class="code-copy" aria-label="Copy code">' + ICON_COPY + '<span>Copy</span></button>';
      head.querySelector(".code-lang").textContent = label;
      block.insertBefore(head, block.firstChild);

      const btn = head.querySelector(".code-copy");
      btn.addEventListener("click", () => {
        const code = pre.querySelector("code") || pre;
        copyText(code.innerText.replace(/\n$/, "")).then(() => {
          btn.classList.add("is-copied");
          btn.innerHTML = ICON_DONE + "<span>Copied</span>";
          clearTimeout(btn._t);
          btn._t = setTimeout(() => { btn.classList.remove("is-copied"); btn.innerHTML = ICON_COPY + "<span>Copy</span>"; }, 1800);
        }).catch(() => {});
      });
    });

    // A code block that scrolls sideways has to be reachable by keyboard.
    const scrollable = () => document.querySelectorAll(".post-content pre").forEach((pre) => {
      if (pre.scrollWidth > pre.clientWidth) pre.tabIndex = 0;
      else pre.removeAttribute("tabindex");
    });
    scrollable();
    window.addEventListener("resize", scrollable);
  }

  function initSite() {
    const root = document.documentElement;

    // === Theme handling ===
    const themeToggle = document.querySelector(".theme-toggle");

    function getPreferredTheme() {
      const stored = window.localStorage.getItem("theme");
      if (stored === "light" || stored === "dark") return stored;

      if (
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches
      ) {
        return "dark";
      }
      return "light";
    }

    // Only an explicit toggle click is remembered; otherwise the site follows the OS.
    function setTheme(theme, persist) {
      root.setAttribute("data-theme", theme);
      if (themeToggle) themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
      if (persist) { try { window.localStorage.setItem("theme", theme); } catch (e) {} }
    }

    function toggleTheme() {
      const current = root.getAttribute("data-theme") || "light";
      setTheme(current === "light" ? "dark" : "light", true);
    }

    setTheme(getPreferredTheme());

    if (themeToggle) {
      themeToggle.addEventListener("click", toggleTheme);
    }

    // React to system scheme if user hasn't chosen manually
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq && mq.addEventListener) {
      mq.addEventListener("change", (event) => {
        const stored = window.localStorage.getItem("theme");
        if (!stored) {
          setTheme(event.matches ? "dark" : "light");
        }
      });
    }

    // === Mobile nav ===
    const navToggle = document.querySelector(".nav-toggle");
    const navClose = document.querySelector(".nav-close");
    const body = document.body;

    const navEl = document.getElementById("site-nav");

    function openNav() {
      body.classList.add("nav-open");
      if (navToggle) { navToggle.setAttribute("aria-expanded", "true"); navToggle.setAttribute("aria-label", "Close menu"); }
      const first = navEl && navEl.querySelector(".nav-list a");
      if (first) setTimeout(() => first.focus(), 50);
    }

    function closeNav(returnFocus) {
      if (!body.classList.contains("nav-open")) return;
      body.classList.remove("nav-open");
      if (navToggle) {
        navToggle.setAttribute("aria-expanded", "false");
        navToggle.setAttribute("aria-label", "Open menu");
        if (returnFocus) navToggle.focus();
      }
    }

    if (navToggle) {
      navToggle.addEventListener("click", () => {
        body.classList.contains("nav-open") ? closeNav(true) : openNav();
      });
    }
    if (navClose) navClose.addEventListener("click", () => closeNav(true));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNav(true);
    });

    // A link inside the menu (including same-page anchors like /#newsletter)
    // closes it, otherwise the overlay stays over the section you jumped to.
    if (navEl) {
      navEl.addEventListener("click", (e) => {
        if (e.target.closest("a")) closeNav(false);
      });
      // Keep Tab inside the open overlay.
      navEl.addEventListener("keydown", (e) => {
        if (e.key !== "Tab" || !body.classList.contains("nav-open")) return;
        const items = [...navEl.querySelectorAll("a[href], button:not([disabled])")].filter((el) => el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }

    // Going back to desktop width with the menu open: drop the open state.
    const wide = window.matchMedia("(min-width: 901px)");
    if (wide.addEventListener) wide.addEventListener("change", (e) => { if (e.matches) closeNav(false); });

    // === Links that open a new tab: tell screen-reader users ===
    document.querySelectorAll('a[target="_blank"]').forEach((a) => {
      if (a.querySelector(".sr-new-tab")) return;
      const s = document.createElement("span");
      s.className = "sr-only sr-new-tab";
      s.textContent = " (opens in a new tab)";
      a.appendChild(s);
    });

    // === Dynamic year ===
    const yearSpan = document.getElementById("year");
    if (yearSpan) {
      yearSpan.textContent = new Date().getFullYear();
    }

    // === Newsletter (sends via Resend) ===
    function initNewsletter() {
      const form = document.getElementById("newsletter-form");
      if (!form) return;

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailInput = form.querySelector("input[type='email']");
        const email = emailInput ? emailInput.value.trim() : "";
        if (!email) return;

        const button = form.querySelector("button[type='submit']");
        const originalText = button.textContent;
        const prevErr = form.parentNode.querySelector(".newsletter-error");
        if (prevErr) prevErr.remove();
        button.textContent = "Subscribing…";
        button.disabled = true;

        try {
          var res = await fetch("/api/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email }),
          });

          if (!res.ok) {
            var data = await res.json().catch(function () { return {}; });
            throw new Error(data.error || "Something went wrong.");
          }

          // Key event: counted only after the API accepted the address.
          trackEvent("newsletter_signup", {
            signup_source: location.pathname === "/" ? "home" : location.pathname.indexOf("/blog/") === 0 ? "blog" : "post",
          });

          // Subscribers can download the cluster planner without a second signup.
          try { window.localStorage.setItem("cp-unlocked", "1"); } catch (e2) {}

          var card = form.closest(".newsletter-card, .sidebar-card");
          if (card) {
            var formEl = card.querySelector(".newsletter-form-inline");
            if (formEl) {
              formEl.outerHTML =
                '<div class="newsletter-success" role="status">' +
                  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>' +
                  '<span>Subscribed. <a href="/cluster-kit/#u=1">Open the cluster planner</a> (the link is in your inbox too).</span>' +
                '</div>';
            }
          }
        } catch (err) {
          button.textContent = originalText;
          button.disabled = false;
          var old = form.parentNode.querySelector(".newsletter-error");
          if (old) old.remove();
          var msg = document.createElement("p");
          msg.className = "newsletter-error";
          msg.setAttribute("role", "alert");
          var invalidEmail = /valid email/i.test(err.message || "");
          msg.textContent = invalidEmail
            ? err.message
            : (err.message || "Something went wrong.") + " Please try again in a moment, or email info@mylemans.online.";
          form.insertAdjacentElement("afterend", msg);
          if (emailInput) {
            emailInput.setAttribute("aria-invalid", invalidEmail ? "true" : "false");
            if (invalidEmail) emailInput.focus();
          }
        }
      });
    }

    // === SafeTunnel email capture (sends via Resend) ===
    function initSafeTunnelForm() {
      const form = document.getElementById("safetunnel-form");
      if (!form) return;

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const emailInput = form.querySelector("input[type='email']");
        const email = emailInput ? emailInput.value.trim() : "";
        if (!email) return;

        const button = form.querySelector("button[type='submit']");
        const originalText = button.textContent;
        button.textContent = "Sending…";
        button.disabled = true;

        try {
          const res = await fetch("/api/notify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || "Something went wrong.");
          }

          const cta = form.closest(".safetunnel-cta");
          if (cta) {
            cta.innerHTML =
              '<div class="safetunnel-success">' +
                '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' +
                '<div>' +
                  '<p class="safetunnel-success-title">You’re on the list.</p>' +
                  '<p class="safetunnel-success-detail">I’ll send one email to <strong>' + escapeHtml(email) + '</strong> when SafeTunnel opens.</p>' +
                '</div>' +
              '</div>';
          }
        } catch (err) {
          button.textContent = originalText;
          button.disabled = false;
          var old = form.querySelector(".safetunnel-error");
          if (old) old.remove();
          var msg = document.createElement("p");
          msg.className = "safetunnel-error";
          msg.textContent = err.message || "Something went wrong. Try again.";
          form.appendChild(msg);
          setTimeout(function () { msg.remove(); }, 4000);
        }
      });
    }

    // === Sponsor enquiry (sponsor.html, sends via Resend) ===
    function initSponsorForm() {
      const form = document.getElementById("sponsor-form");
      if (!form) return;

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const button = form.querySelector("button[type='submit']");
        const originalText = button.textContent;
        const prevErr = form.querySelector(".newsletter-error");
        if (prevErr) prevErr.remove();
        button.textContent = "Sending…";
        button.disabled = true;

        try {
          const res = await fetch("/api/sponsor", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(new FormData(form))),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || "Something went wrong.");
          }

          // Key event: counted only after the mail went out.
          trackEvent("sponsor_enquiry_submit", { page_path: location.pathname });

          const done = document.createElement("div");
          done.className = "newsletter-success";
          done.setAttribute("role", "status");
          done.tabIndex = -1;
          done.textContent = "Thanks, your request is in. I'll reply by email.";
          form.replaceWith(done);
          done.focus();
        } catch (err) {
          button.textContent = originalText;
          button.disabled = false;
          const msg = document.createElement("p");
          msg.className = "newsletter-error";
          msg.setAttribute("role", "alert");
          msg.textContent = (err.message || "Something went wrong.") + " If it keeps failing, email info@mylemans.online.";
          button.insertAdjacentElement("afterend", msg);
        }
      });
    }

    initNewsletter();
    initSponsorForm();
    initSafeTunnelForm();


  // === Collapsible category pills (blog index, phone width) ===
  document.querySelectorAll(".pill-row-collapsible .pill-more").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var row = btn.closest(".pill-row-collapsible");
      var open = row.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.textContent = open ? "Less" : "More";
    });
  });

  // === YouTube facades: thumbnail + play button, player only on click ===
  function ytFacadeFrom(id, title) {
    var wrap = document.createElement("div");
    wrap.className = "yt-facade";
    wrap.setAttribute("data-yt-id", id);
    wrap.innerHTML =
      '<img src="https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg\'">' +
      '<button type="button" class="yt-facade-play" aria-label="Play video"><svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button>' +
      (title ? '<span class="yt-facade-title"></span>' : "");
    if (title) wrap.querySelector(".yt-facade-title").textContent = title;
    return wrap;
  }
  function activateFacade(el) {
    var id = el.getAttribute("data-yt-id");
    if (!id) return;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
    f.title = el.getAttribute("data-yt-title") || "YouTube video";
    f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    f.allowFullscreen = true;
    el.innerHTML = "";
    el.appendChild(f);
  }
  // Replace embedded iframes inside posts with facades
  document.querySelectorAll('.post-content iframe[src*="youtube.com/embed/"], .post-content iframe[src*="youtube-nocookie.com/embed/"]').forEach(function (fr) {
    var m = fr.src.match(/embed\/([\w-]{11})/);
    if (!m) return;
    var fac = ytFacadeFrom(m[1], fr.title && fr.title !== "YouTube video player" ? fr.title : "");
    var parent = fr.parentNode;
    if (parent && (parent.classList.contains("videoWrapper") || parent.classList.contains("youtube-wrap"))) {
      parent.parentNode.replaceChild(fac, parent);
    } else {
      parent.replaceChild(fac, fr);
    }
  });
  document.addEventListener("click", function (e) {
    var play = e.target.closest(".yt-facade-play");
    if (play) activateFacade(play.closest(".yt-facade"));
  });

    // === Fourthwall products ===
    initFourthwallProducts();
    initFourthwallMerchGrid();
  }

  // -----------------------------
  // 5) Run everything
  // -----------------------------
  // Links into Labs carry the current theme; Labs reads ?theme= once and stores it.
  document.addEventListener("click", (evt) => {
    const a = evt.target.closest('a[href^="https://labs.mylemans.online"]');
    if (!a) return;
    try {
      const u = new URL(a.href);
      // Only pass an explicit choice; without one both sites follow the OS anyway.
      const t = window.localStorage.getItem("theme");
      if (t === "dark" || t === "light") { u.searchParams.set("theme", t); a.href = u.toString(); }
    } catch (e) { /* ignore */ }
  });

  // AdSense: load on pages that declare slots (default-layout pages only). Google's
  // GDPR consent message, published in AdSense > Privacy & messaging, is shown by
  // adsbygoogle.js itself, so it must not wait for our analytics banner.
  document.addEventListener("DOMContentLoaded", loadAds);

  // "Privacy settings" in the footer: on pages with ads, reopen Google's consent
  // dialog so visitors can change or withdraw their choice; elsewhere go to the
  // cookie section of the privacy page.
  document.addEventListener("click", (evt) => {
    const a = evt.target.closest("[data-privacy-settings]");
    if (!a || !window.googlefc || !window.MO_ADSENSE) return;
    evt.preventDefault();
    window.googlefc.callbackQueue = window.googlefc.callbackQueue || [];
    window.googlefc.callbackQueue.push({ CONSENT_DATA_READY: () => window.googlefc.showRevocationMessage() });
  });

  document.addEventListener("DOMContentLoaded", async () => {
    initSite();
    initCodeBlocks();
    initCookieConsent();
    initConversionTracking();
  });

  // ---- Google Analytics with cookie consent ---- //
  const GA_MEASUREMENT_ID = "G-NKK7TC3YZ7";
  const COOKIE_CONSENT_KEY = "cookieConsent";
  const COOKIE_CONSENT_ACCEPTED = "accepted";

  // Google AdSense, loaded only after cookie consent and only when the
  // layout exposed window.MO_ADSENSE (adsense.enabled in _config.yml).
  function loadAds() {
    var cfg = window.MO_ADSENSE;
    if (!cfg || !cfg.client || window.adsLoaded) return;
    window.adsLoaded = true;
    var s = document.createElement("script");
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(cfg.client);
    s.onload = function () {
      // Show the slots (they're hidden until now, so an ad blocker leaves no
      // gap) before asking for ads: AdSense skips zero-width slots.
      document.documentElement.classList.add("ads-ready");
      var slots = document.querySelectorAll("ins.adsbygoogle");
      for (var i = 0; i < slots.length; i++) {
        try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
      }
    };
    document.head.appendChild(s);
  }

  // Google Consent Mode v2.
  // gtag loads on every page with all storage DENIED. In that state GA sets
  // no cookies and sends cookieless pings only (no client id, no user id),
  // which GA4 uses to model totals in reports. Accepting the banner flips
  // analytics_storage to "granted"; declining keeps the cookieless pings.
  // Ad consent is not handled here: Google's own consent message, delivered
  // by adsbygoogle.js on ad pages, owns ad_storage / ad_user_data.
  const COOKIE_CONSENT_DECLINED = "declined";

  function consentState() {
    try { return localStorage.getItem(COOKIE_CONSENT_KEY); } catch (e) { return null; }
  }

  function gtag() { (window.dataLayer = window.dataLayer || []).push(arguments); }

  function loadAnalytics() {
    if (window.gtagLoaded) return;
    window.gtagLoaded = true;

    window.dataLayer = window.dataLayer || [];
    window.gtag = gtag;
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
      functionality_storage: "denied",
      personalization_storage: "denied",
      security_storage: "granted",
      wait_for_update: 500,
    });
    if (consentState() === COOKIE_CONSENT_ACCEPTED) grantAnalytics();
    gtag("js", new Date());
    gtag("config", GA_MEASUREMENT_ID, { anonymize_ip: true });

    const gaScript = document.createElement("script");
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
    document.head.appendChild(gaScript);
  }

  // ---- Conversion events ---- //
  // Sent through the consent-mode tag above: cookieless (modelled) unless the
  // visitor accepted the banner. Never put email addresses or form contents
  // in event parameters.
  function trackEvent(name, params) {
    try {
      if (typeof window.gtag === "function") {
        window.gtag("event", name, Object.assign({ transport_type: "beacon" }, params || {}));
      }
    } catch (e) {}
  }

  const SHOP_HOSTS = ["shop.mylemans.online", "buy.stripe.com"];
  const AFFILIATE_HOSTS = ["amazon.com", "digitalocean.com", "m.do.co", "hetzner.cloud",
    "hetzner.com", "hostinger.com", "fygonas.com", "fygo.io", "vidiq.com"];
  // Sites Marc links to in an unpaid swap: not affiliate, still worth counting.
  const PARTNER_HOSTS = ["runahomelab.com"];

  function hostMatches(host, list) {
    return list.some(function (h) { return host === h || host.endsWith("." + h); });
  }

  function initConversionTracking() {
    document.addEventListener("click", function (e) {
      const a = e.target.closest && e.target.closest("a[href]");
      if (!a) return;
      const href = a.getAttribute("href") || "";

      if (/^mailto:/i.test(href)) {
        trackEvent("contact_email_click", { page_path: location.pathname });
        return;
      }

      let url;
      try { url = new URL(href, location.href); } catch (err) { return; }
      if (url.hostname === location.hostname) return;
      const host = url.hostname.replace(/^www\./, "");
      const linkParams = { link_domain: host, page_path: location.pathname };

      if (hostMatches(host, SHOP_HOSTS)) {
        trackEvent("shop_click", linkParams);
      } else if (hostMatches(host, AFFILIATE_HOSTS)) {
        trackEvent("affiliate_click", linkParams);
      } else if (hostMatches(host, PARTNER_HOSTS)) {
        trackEvent("partner_click", linkParams);
      } else if (host === "labs.mylemans.online") {
        trackEvent("labs_click", linkParams);
      }
    }, true);

  }

  function grantAnalytics() {
    gtag("consent", "update", { analytics_storage: "granted" });
  }

  function initCookieConsent() {
    const banner = document.getElementById("cookie-banner");
    const acceptBtn = document.getElementById("cookie-accept");
    const declineBtn = document.getElementById("cookie-decline");
    const state = consentState();
    const decided = state === COOKIE_CONSENT_ACCEPTED || state === COOKIE_CONSENT_DECLINED;

    // Always load: denied by default, granted if previously accepted.
    loadAnalytics();

    if (banner) banner.style.display = decided ? "none" : "flex";

    if (acceptBtn) {
      acceptBtn.addEventListener("click", () => {
        try { localStorage.setItem(COOKIE_CONSENT_KEY, COOKIE_CONSENT_ACCEPTED); } catch (e) {}
        grantAnalytics();
        if (banner) banner.style.display = "none";
      }, { once: true });
    }
    if (declineBtn) {
      declineBtn.addEventListener("click", () => {
        try { localStorage.setItem(COOKIE_CONSENT_KEY, COOKIE_CONSENT_DECLINED); } catch (e) {}
        if (banner) banner.style.display = "none";
      }, { once: true });
    }
  }
})();
