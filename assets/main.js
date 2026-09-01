/* PLAYSMITH landing — score HUD, demo modal, reveal, contacts, analytics */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- analytics stub: umami later, console always ---- */
  const track = (event, data) => {
    try { window.umami && window.umami.track(event, data); } catch (_) {}
    console.log("[LANDING]", event, data ? JSON.stringify(data) : "");
  };

  /* ---- deep link: ?play=<slug> opens that demo straight away ---- */
  const linkedSlug = new URLSearchParams(location.search).get("play");

  /* ---- hero live game: defer load a beat after first paint ---- */
  const heroGame = document.getElementById("heroGame");
  const heroPlay = document.getElementById("heroPlay");
  let heroAsked = false;
  const loadHero = () => {
    if (heroAsked || !heroGame) return;
    heroAsked = true;
    heroGame.addEventListener("load", () => heroPlay.classList.add("off"), { once: true });
    heroGame.src = heroGame.dataset.src;
  };
  /* a linked demo gets the bandwidth to itself; the hero starts once it closes */
  if (!linkedSlug) setTimeout(loadHero, 650);

  /* ---- page score: the landing itself keeps score ---- */
  const scoreHud = document.getElementById("scoreHud");
  const scoreNum = document.getElementById("scoreNum");
  const scoreSlab = document.getElementById("scoreSlab");
  const pad = (n) => String(Math.min(n, 99999)).padStart(5, "0");
  let score = 0;
  try { score = parseInt(localStorage.getItem("ps_score"), 10) || 0; } catch (_) {}
  const renderScore = () => { scoreNum.textContent = pad(score); scoreSlab.textContent = pad(score); };
  const addPts = (n) => {
    score += n;
    try { localStorage.setItem("ps_score", score); } catch (_) {}
    renderScore();
    if (!reduced) { scoreHud.classList.remove("pop"); void scoreHud.offsetWidth; scoreHud.classList.add("pop"); }
  };
  renderScore();

  /* ---- scroll reveal (+5 pts the first time each section shows up) ---- */
  const rvs = document.querySelectorAll(".rv");
  if (reduced || !("IntersectionObserver" in window)) {
    rvs.forEach(el => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rvs.forEach(el => io.observe(el));
    document.querySelectorAll(".grid .card").forEach((c, i) => c.style.setProperty("--d", (i % 4) * 70));
  }
  if ("IntersectionObserver" in window) {
    const sio = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { sio.unobserve(e.target); addPts(5); } });
    }, { threshold: 0.2 });
    ["work", "proof", "process", "contact"].forEach(id => {
      const s = document.getElementById(id);
      if (s) sio.observe(s);
    });
  }

  /* ---- demo modal (+25 pts per game played), shareable as ?play=<slug> ---- */
  const demo = document.getElementById("demo");
  const screen = document.getElementById("demoScreen");
  const head = document.getElementById("demoHead");
  const title = document.getElementById("demoTitle");
  const kb = document.getElementById("demoKb");
  let openedAt = 0, openSlug = "", linkedEntry = false;

  /* builds with no card in the grid — reachable by direct link only */
  const UNLISTED = {
    "marble-woka-woka": { title: "MARBLE WOKA WOKA", kb: "2.6 MB" },
  };
  const cards = new Map([...document.querySelectorAll(".card")].map(c => [c.dataset.game, c]));
  const metaFor = (slug) => {
    const card = cards.get(slug);
    if (card) return {
      title: card.dataset.title,
      kb: card.dataset.kb,
      skin: [...card.classList].find(c => c.startsWith("g-")),
    };
    return UNLISTED[slug] || null;
  };
  const urlFor = (slug) => {
    const u = new URL(location.href);
    if (slug) u.searchParams.set("play", slug);
    else u.searchParams.delete("play");
    return u.pathname + u.search + u.hash;
  };

  const openDemo = (slug, push) => {
    const meta = metaFor(slug);
    if (!meta || openSlug === slug) return;
    openSlug = slug; openedAt = Date.now();
    head.className = "demo-head" + (meta.skin ? " " + meta.skin : "");
    title.textContent = meta.title;
    kb.textContent = meta.kb + " · single file";
    const f = document.createElement("iframe");
    f.title = meta.title + " — live playable";
    f.src = "games/" + slug + ".html";
    screen.replaceChildren(f);
    demo.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("demoClose").focus();
    if (push) history.pushState({ play: slug }, "", urlFor(slug));
    addPts(25);
    track("demo_open", { game: slug, via: push ? "card" : "link" });
  };
  const closeDemo = (fromPop) => {
    if (demo.hidden) return;
    demo.hidden = true;
    screen.replaceChildren();
    document.body.style.overflow = "";
    track("demo_close", { game: openSlug, seconds: Math.round((Date.now() - openedAt) / 1000) });
    openSlug = "";
    if (!fromPop) {
      /* a demo this page pushed steps back; one the visitor landed on just drops the param */
      if (linkedEntry) history.replaceState({}, "", urlFor(null));
      else history.back();
    }
    linkedEntry = false;
    loadHero();
  };

  cards.forEach((card, slug) => {
    card.addEventListener("click", () => openDemo(slug, true));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDemo(slug, true); }
    });
  });
  document.getElementById("demoClose").addEventListener("click", () => closeDemo(false));
  demo.addEventListener("click", (e) => { if (e.target === demo) closeDemo(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeDemo(false); });
  addEventListener("popstate", () => {
    const slug = new URLSearchParams(location.search).get("play");
    if (slug) openDemo(slug, false);
    else closeDemo(true);
  });

  if (linkedSlug) {
    if (metaFor(linkedSlug)) {
      linkedEntry = true;
      history.replaceState({ play: linkedSlug }, "", urlFor(linkedSlug));
      openDemo(linkedSlug, false);
    } else {
      history.replaceState({}, "", urlFor(null));   /* unknown slug: plain landing */
      loadHero();
    }
  }

  /* ---- contact: email assembled at runtime (keeps HTML free of the address) ---- */
  const ADDR = ["playablemaker0", "gmail.com"].join("@");
  const toast = document.getElementById("toast");
  let toastT = 0;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove("show"), 2800);
  };

  document.getElementById("mailAddr").textContent = ADDR;
  const footMail = document.getElementById("footMail");
  footMail.textContent = ADDR;
  footMail.href = "mailto:" + ADDR;

  document.getElementById("contactBtn").addEventListener("click", () => {
    addPts(50);
    track("cta_click", { place: "slab" });
    location.href = "mailto:" + ADDR + "?subject=" + encodeURIComponent("Playable ad for our game");
    /* no mail client configured -> the page keeps focus -> point at the copy chip */
    setTimeout(() => {
      if (document.hasFocus()) showToast("No mail app? Copy the address below instead.");
    }, 1400);
  });

  const mailCp = document.getElementById("mailCp");
  let cpT = 0;
  document.getElementById("mailChip").addEventListener("click", () => {
    addPts(50);
    track("email_copy");
    const done = () => {
      mailCp.textContent = "copied";
      clearTimeout(cpT);
      cpT = setTimeout(() => { mailCp.textContent = "copy"; }, 1600);
    };
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = ADDR;
      ta.style.cssText = "position:fixed;opacity:0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (_) {}
      ta.remove();
      ok ? done() : showToast(ADDR);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(ADDR).then(done, fallback);
    } else fallback();
  });
  document.querySelectorAll("[data-track]").forEach(el =>
    el.addEventListener("click", () => { addPts(50); track("cta_click", { place: el.dataset.track }); }));

  /* ---- in-page anchors: native jump is a no-op when the hash already matches ---- */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener("click", (e) => {
      const t = document.querySelector(a.getAttribute("href"));
      if (!t) return;
      e.preventDefault();
      t.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    });
  });

  /* ---- QA hook: freeze all motion for deterministic screenshots ---- */
  window.__QA = {
    pause(b) {
      window.__LAND_PAUSED = !!b;
      const f = document.getElementById("heroGame");
      try { f && f.contentWindow.__QA && f.contentWindow.__QA.pause(!!b); } catch (_) {}
      document.body.classList.toggle("qa-frozen", !!b);
    },
  };
})();
