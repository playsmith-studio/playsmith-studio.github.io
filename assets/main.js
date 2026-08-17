/* PLAYSMITH landing — embers, stamp sparks, demo modal, reveal, analytics stub */
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- analytics stub: umami later, console always ---- */
  const track = (event, data) => {
    try { window.umami && window.umami.track(event, data); } catch (_) {}
    console.log("[LANDING]", event, data ? JSON.stringify(data) : "");
  };

  /* ---- hero live game: defer load a beat after first paint ---- */
  const heroGame = document.getElementById("heroGame");
  if (heroGame) setTimeout(() => { heroGame.src = heroGame.dataset.src; }, 650);

  /* ---- embers + stamp sparks (one canvas) ---- */
  const cv = document.getElementById("embers");
  if (cv && !reduced) {
    const ctx = cv.getContext("2d");
    const hero = cv.parentElement;
    let W = 0, H = 0, parts = [];
    const fit = () => { W = cv.width = hero.clientWidth; H = cv.height = hero.clientHeight; };
    fit(); addEventListener("resize", fit);

    const AMBER = ["255,183,71", "255,150,60", "255,122,61", "255,217,143"];
    const spawnAmbient = () => ({
      x: Math.random() * W, y: H + 8,
      vx: (Math.random() - 0.5) * 0.22, vy: -(0.25 + Math.random() * 0.55),
      r: 0.7 + Math.random() * 1.7, c: AMBER[(Math.random() * AMBER.length) | 0],
      life: 1, decay: 0.0016 + Math.random() * 0.0022, sway: Math.random() * 6.28,
    });
    const burst = (x, y, n) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const s = 1.2 + Math.random() * 2.6;
        parts.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6,
          r: 0.8 + Math.random() * 1.6, c: AMBER[(Math.random() * AMBER.length) | 0],
          life: 1, decay: 0.02 + Math.random() * 0.02, sway: 0, grav: 0.05,
        });
      }
    };

    const MAXA = innerWidth < 720 ? 14 : 30;
    let last = performance.now();
    const tick = (now) => {
      if (window.__LAND_PAUSED) { last = now; requestAnimationFrame(tick); return; }
      const dt = Math.min(32, now - last) / 16.7; last = now;
      ctx.clearRect(0, 0, W, H);
      if (parts.filter(p => !p.grav).length < MAXA && Math.random() < 0.4) parts.push(spawnAmbient());
      for (const p of parts) {
        p.sway += 0.02 * dt;
        p.x += (p.vx + (p.grav ? 0 : Math.sin(p.sway) * 0.12)) * dt;
        p.y += p.vy * dt;
        if (p.grav) p.vy += p.grav * dt;
        p.life -= p.decay * dt;
        if (p.life <= 0) continue;
        ctx.globalAlpha = Math.min(1, p.life) * 0.8;
        ctx.fillStyle = `rgba(${p.c},1)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
      }
      parts = parts.filter(p => p.life > 0 && p.y > -12);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    /* sparks synced to each wordmark letter stamping in */
    document.querySelectorAll(".wordmark .ch").forEach((ch, i) => {
      setTimeout(() => {
        const r = ch.getBoundingClientRect(), h = hero.getBoundingClientRect();
        burst(r.left - h.left + r.width / 2, r.top - h.top + r.height * 0.72, 7);
      }, 150 + i * 75 + 330);
    });
  }

  /* ---- scroll reveal ---- */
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

  /* ---- demo modal ---- */
  const demo = document.getElementById("demo");
  const screen = document.getElementById("demoScreen");
  const head = document.getElementById("demoHead");
  const title = document.getElementById("demoTitle");
  const kb = document.getElementById("demoKb");
  let openedAt = 0, openSlug = "";

  const openDemo = (card) => {
    const slug = card.dataset.game;
    openSlug = slug; openedAt = Date.now();
    const skin = [...card.classList].find(c => c.startsWith("g-"));
    head.className = "demo-head" + (skin ? " " + skin : "");
    title.textContent = card.dataset.title;
    kb.textContent = card.dataset.kb + " · single file";
    const f = document.createElement("iframe");
    f.title = card.dataset.title + " — live playable";
    f.src = "games/" + slug + ".html";
    screen.replaceChildren(f);
    demo.hidden = false;
    document.body.style.overflow = "hidden";
    document.getElementById("demoClose").focus();
    track("demo_open", { game: slug });
  };
  const closeDemo = () => {
    if (demo.hidden) return;
    demo.hidden = true;
    screen.replaceChildren();
    document.body.style.overflow = "";
    track("demo_close", { game: openSlug, seconds: Math.round((Date.now() - openedAt) / 1000) });
  };

  document.querySelectorAll(".card").forEach(card => {
    card.addEventListener("click", () => openDemo(card));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDemo(card); }
    });
  });
  document.getElementById("demoClose").addEventListener("click", closeDemo);
  demo.addEventListener("click", (e) => { if (e.target === demo) closeDemo(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") closeDemo(); });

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
    el.addEventListener("click", () => track("cta_click", { place: el.dataset.track })));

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
