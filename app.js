(() => {
  "use strict";
  const CFG = window.APP_CONFIG || {};
  const STAGES = window.STAGES;
  const MODS = window.MODIFIERS || [];
  const $ = (s, el = document) => el.querySelector(s);
  const app = $("#app");

  // ---------- Speicher (nur Komfort, kann fehlen) ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("kr." + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("kr." + k, JSON.stringify(v)); } catch { /* egal */ } },
    del(k) { try { localStorage.removeItem("kr." + k); } catch { /* egal */ } }
  };
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const today = () => new Date().toISOString().slice(0, 10);
  const deDate = iso => { if (!iso) return ""; const [y, m, d] = String(iso).slice(0, 10).split("-"); return `${d}.${m}.${y}`; };
  const cloudReady = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);

  // ---------- Zustand ----------
  const S = { code: null, demo: false, data: null, tab: "map", loading: false };

  // ---------- Demo ----------
  function demoData() {
    const op = new Date(Date.now() - 66 * 864e5);
    const plus = d => new Date(op.getTime() + d * 864e5).toISOString().slice(0, 10);
    return {
      name: "Alex", op_date: op.toISOString().slice(0, 10), stage: 3,
      graft: "STG", meniscus: "naht", cartilage: false, mcl: "nein", plc: "nein",
      releases: [{ stage: 2, date: plus(16) }, { stage: 3, date: plus(60) }],
      shop: [
        { id: "d1", title: "Return-to-Sport-Funktionstest", description: "Ausführlicher Test von Kraft, Sprüngen und Stabilität mit Bericht für dich und deinen Trainer.", price: "149 €", pay_url: "demo" },
        { id: "d2", title: "Gerätetraining nach Rezeptende", description: "Betreutes Training an unseren Geräten, wenn dein Rezept ausgelaufen ist.", price: "39 € / Monat", pay_url: "demo" },
        { id: "d3", title: "Kinesio-Tape", description: "Unterstützendes Tape für Training oder Wettkampf.", price: "Preis auf Anfrage", pay_url: "" }
      ]
    };
  }

  // ---------- Cloud ----------
  async function rpc(fn, body) {
    const r = await fetch(`${CFG.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: CFG.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error(`Server antwortet mit ${r.status}`);
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }

  async function load() {
    if (S.demo) { S.data = demoData(); return true; }
    S.loading = true;
    try {
      const d = await rpc("patient_view", { p_code: S.code });
      S.loading = false;
      if (!d) return false;
      S.data = d;
      store.set("cache." + S.code, d);
      return true;
    } catch (e) {
      S.loading = false;
      const cached = store.get("cache." + S.code, null);
      if (cached) { S.data = cached; toast("Offline: Du siehst den letzten Stand."); return true; }
      throw e;
    }
  }

  // ---------- Start ----------
  async function init() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.has("c")) store.set("code", h.get("c").toUpperCase().trim());
    const paid = h.has("paid");
    if (h.has("demo")) S.demo = true;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);

    S.code = store.get("code", null);
    if (!S.demo && !S.code) return renderWelcome();
    if (!S.demo && !cloudReady) return renderWelcome("Die App ist noch nicht mit der Praxis verbunden. Schau dir solange die Demo an.");
    try {
      const ok = await load();
      if (!ok) { store.del("code"); return renderWelcome("Dieser Code ist nicht (mehr) gültig. Frag bitte in der Praxis nach."); }
    } catch {
      return renderWelcome("Keine Verbindung. Bitte später nochmal versuchen.");
    }
    render();
    checkLevelUp();
    if (paid) toast("Danke! Deine Zahlung ist eingegangen. 🎉");
  }

  function renderWelcome(msg = "") {
    app.innerHTML = `
      <section class="welcome">
        <div class="logo">🦵</div>
        <h1>Deine Knie-Reha</h1>
        <p>Level für Level zurück zu deinem Sport. Den Code für deinen Zugang bekommst du in der Praxis.</p>
        <label class="field">Dein Code
          <input id="codeIn" class="codeinput" autocomplete="one-time-code" autocapitalize="characters" maxlength="12" placeholder="XXXXXXXXXXXX">
        </label>
        <div class="error" id="err">${esc(msg)}</div>
        <button class="btn btn-teal btn-block" id="go">Los geht's</button>
        <div class="footer"><button class="link" id="demo">Demo ansehen</button></div>
        <p class="small">${esc(CFG.PRACTICE_NAME || "")}</p>
      </section>`;
    $("#go").onclick = async () => {
      const c = $("#codeIn").value.replace(/\s/g, "").toUpperCase();
      if (c.length < 8) { $("#err").textContent = "Bitte den vollständigen Code eingeben."; return; }
      if (!cloudReady) { $("#err").textContent = "Die App ist noch nicht mit der Praxis verbunden."; return; }
      $("#go").disabled = true;
      S.code = c; S.demo = false;
      try {
        if (await load()) { store.set("code", c); render(); checkLevelUp(); }
        else { $("#err").textContent = "Code nicht gefunden. Bitte nochmal prüfen."; }
      } catch { $("#err").textContent = "Keine Verbindung. Bitte später nochmal versuchen."; }
      $("#go").disabled = false;
    };
    $("#demo").onclick = async () => { S.demo = true; await load(); render(); checkLevelUp(); };
  }

  // ---------- Hilfen ----------
  const stageOf = n => STAGES[n - 1];
  const weeksSinceOp = () => {
    if (!S.data?.op_date) return null;
    const d = (Date.now() - new Date(S.data.op_date + "T00:00:00").getTime()) / 864e5;
    return Math.max(0, Math.floor(d / 7));
  };
  const releaseDate = n => (S.data.releases || []).find(r => r.stage === n)?.date;
  const modsFor = n => MODS.filter(m => m.stages.includes(n) && m.when(S.data)).map(m => m.text);
  const key = k => (S.demo ? "demo." : S.code + ".") + k;

  // ---------- Darstellung ----------
  function render() {
    const d = S.data, st = d.stage, w = weeksSinceOp();
    app.innerHTML = `
      ${S.demo ? '<div class="demo-banner">Demo-Modus · Beispieldaten</div>' : ""}
      <header class="top">
        <div class="avatar">${stageOf(st).icon}</div>
        <div><h1>Hi ${esc(d.name)} 👋</h1><div class="sub">${w != null ? `Woche ${w} nach deiner OP` : ""}</div></div>
      </header>
      <div class="xp">
        <div class="xp-row"><span>Dein Fortschritt</span><span><b>Level ${st}</b> von ${STAGES.length}</span></div>
        <div class="xp-bar"><div class="xp-fill" style="width:${Math.round((st - 0.5) / STAGES.length * 100)}%"></div></div>
      </div>
      <main class="wrap" id="view"></main>
      <nav class="nav"><div class="nav-inner">
        <button data-tab="map"><span>🗺️</span>Reise</button>
        <button data-tab="level"><span>⭐</span>Mein Level</button>
        <button data-tab="shop"><span>🛍️</span>Shop</button>
      </div></nav>`;
    app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { S.tab = b.dataset.tab; renderTab(); window.scrollTo(0, 0); });
    renderTab();
  }

  function renderTab() {
    app.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-current", b.dataset.tab === S.tab ? "page" : "false"));
    const v = $("#view");
    if (S.tab === "map") renderMap(v);
    else if (S.tab === "level") renderLevel(v);
    else renderShop(v);
  }

  function renderMap(v) {
    const st = S.data.stage, n = STAGES.length, gap = 150, top = 70;
    const height = top + (n - 1) * gap + 150;
    // Von unten (Level 1) nach oben (Level 6), im Zickzack
    const pos = i => ({ x: [50, 72, 30, 70, 28, 50][i] ?? 50, y: height - 110 - i * gap });
    let path = "";
    STAGES.forEach((s, i) => {
      const p = pos(i);
      if (i === 0) path += `M ${p.x} ${p.y}`;
      else { const q = pos(i - 1), my = (p.y + q.y) / 2; path += ` C ${q.x} ${my}, ${p.x} ${my}, ${p.x} ${p.y}`; }
    });
    const doneIdx = st - 1;
    let donePath = "";
    for (let i = 0; i <= doneIdx; i++) {
      const p = pos(i);
      if (i === 0) donePath += `M ${p.x} ${p.y}`;
      else { const q = pos(i - 1), my = (p.y + q.y) / 2; donePath += ` C ${q.x} ${my}, ${p.x} ${my}, ${p.x} ${p.y}`; }
    }
    v.innerHTML = `
      <div class="goal-flag">🏁 Ziel: zurück in deinen Sport</div>
      <div class="map" style="height:${height}px">
        <svg viewBox="0 0 100 ${height}" preserveAspectRatio="none" aria-hidden="true">
          <path d="${path}" fill="none" stroke="#2a4669" stroke-width="2.2" stroke-dasharray="1 3" stroke-linecap="round" vector-effect="non-scaling-stroke" style="stroke-width:7px"/>
          ${doneIdx > 0 ? `<path d="${donePath}" fill="none" stroke="#ffc94a" vector-effect="non-scaling-stroke" style="stroke-width:7px" stroke-linecap="round"/>` : ""}
        </svg>
        ${STAGES.map((s, i) => {
          const p = pos(i), state = s.n < st ? "done" : s.n === st ? "current" : "locked";
          return `<button class="node ${state}" data-stage="${s.n}" style="left:${p.x}%;top:${p.y}px">
            ${state === "current" ? '<span class="here">DU BIST HIER</span>' : ""}
            <span class="orb">${state === "locked" ? "" : s.icon}</span>
            <span class="lvl">LEVEL ${s.n}</span>
            <span class="label">${esc(s.title)}</span>
          </button>`;
        }).join("")}
      </div>
      <p class="small footer">Tippe auf ein Level für Details.</p>`;
    v.querySelectorAll(".node").forEach(b => b.onclick = () => openStage(+b.dataset.stage));
    requestAnimationFrame(() => v.querySelector(".node.current")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }

  function openStage(n) {
    const st = S.data.stage, s = stageOf(n);
    if (n > st) {
      openSheet(`<div class="kicker">Level ${n} · gesperrt 🔒</div>
        <h2 style="margin:6px 0 10px">${esc(s.title)}</h2>
        <p>${esc(s.teaser)}</p>
        <p class="small">Dieses Level schalten wir in der Praxis frei, sobald du die Tests geschafft hast. Bleib dran!</p>`);
      return;
    }
    if (n === st) { S.tab = "level"; renderTab(); window.scrollTo(0, 0); return; }
    const rd = releaseDate(n + 1);
    openSheet(`<div class="kicker">Level ${n} · geschafft ✓</div>
      <h2 style="margin:6px 0 10px">${s.icon} ${esc(s.title)}</h2>
      <p>${esc(s.goal)}</p>
      ${rd ? `<p class="small">Abgeschlossen am ${deDate(rd)}.</p>` : ""}
      <div class="quote">„${esc(s.quote)}“</div>`);
  }

  function renderLevel(v) {
    const n = S.data.stage, s = stageOf(n), next = stageOf(n + 1), mods = modsFor(n);
    const done = store.get(key("ex." + today()), []);
    const streak = calcStreak();
    v.innerHTML = `
      <section class="card hero">
        <div class="big">${s.icon}</div>
        <div class="kicker">Level ${n} von ${STAGES.length}${releaseDate(n) ? ` · seit ${deDate(releaseDate(n))}` : ""}</div>
        <h2>${esc(s.title)}</h2>
        <div>${esc(s.goal)}</div>
        <div class="quote">„${esc(s.quote)}“</div>
      </section>
      ${mods.length ? `<section class="card warn"><b>Für dich besonders wichtig</b><ul class="list">${mods.map(t => `<li><span class="ic">⚠️</span><span>${esc(t)}</span></li>`).join("")}</ul></section>` : ""}
      <div class="section-title">Das darfst du ✅</div>
      <section class="card"><ul class="list">${s.dos.map(t => `<li><span class="ic">✅</span><span>${esc(t)}</span></li>`).join("")}</ul></section>
      <div class="section-title">Lieber noch nicht ⛔</div>
      <section class="card"><ul class="list">${s.donts.map(t => `<li><span class="ic">⛔</span><span>${esc(t)}</span></li>`).join("")}</ul></section>
      <div class="section-title">Deine Übungen für heute</div>
      <section class="card">
        ${s.exercises.map((e, i) => `<div class="ex">
          <button class="tick" data-ex="${i}" aria-pressed="${done.includes(i)}" aria-label="${esc(e.name)} erledigt">${done.includes(i) ? "✓" : ""}</button>
          <div><h3>${esc(e.name)}</h3><p>${esc(e.how)}</p><span class="dose">${esc(e.dose)}</span></div></div>`).join("")}
      </section>
      <section class="card streak"><span class="flame">🔥</span><div><b>${streak}</b> ${streak === 1 ? "Tag" : "Tage"} am Stück trainiert<div class="small">Hake deine Übungen ab und halte die Serie am Leben.</div></div></section>
      ${next ? `<div class="section-title">Nächstes Level</div>
      <section class="card preview"><span class="lockbadge">🔒</span>
        <div class="blur"><div class="kicker">Level ${next.n}</div><h3 style="font-size:19px;margin:4px 0">${next.icon} ${esc(next.title)}</h3></div>
        <p style="margin:6px 0 0">${esc(next.teaser)}</p>
        <p class="small">Freigeschaltet wird es bei uns in der Praxis nach deinem nächsten Test.</p>
      </section>` : `<section class="card"><b>🏆 Du hast das letzte Level erreicht.</b><p class="small">Bleib bei deinem Kraft- und Aufwärmprogramm, damit dein Knie stark bleibt.</p></section>`}
      <p class="small footer">Allgemeine Hinweise der ${esc(CFG.PRACTICE_NAME || "Praxis")}. Was wir persönlich mit dir besprochen haben, geht immer vor. Bei starken Schmerzen, Fieber oder plötzlicher Schwellung melde dich bitte sofort.</p>
      <div class="footer"><button class="link" id="logout">${S.demo ? "Demo beenden" : "Anderen Code eingeben"}</button></div>`;
    v.querySelectorAll("[data-ex]").forEach(b => b.onclick = () => {
      const i = +b.dataset.ex, list = store.get(key("ex." + today()), []);
      const on = !list.includes(i);
      const nl = on ? [...list, i] : list.filter(x => x !== i);
      store.set(key("ex." + today()), nl);
      if (on && nl.length === s.exercises.length) toast("Stark! Alle Übungen für heute erledigt 💪");
      renderLevel(v);
    });
    $("#logout").onclick = () => { if (!S.demo) store.del("code"); S.demo = false; S.code = null; S.tab = "map"; renderWelcome(); };
  }

  function calcStreak() {
    let n = 0;
    const d = new Date();
    if (!store.get(key("ex." + d.toISOString().slice(0, 10)), []).length) d.setDate(d.getDate() - 1);
    while (n < 365 && store.get(key("ex." + d.toISOString().slice(0, 10)), []).length) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function renderShop(v) {
    const items = S.data.shop || [];
    v.innerHTML = `
      <section class="card hero"><div class="kicker">Extras der Praxis</div><h2>Shop</h2>
        <div>Zusatzleistungen für dein Comeback – direkt hier buchen.</div></section>
      ${items.length ? items.map(it => `<section class="card item">
        <h3>${esc(it.title)}</h3><p>${esc(it.description)}</p>
        <div class="row"><span class="price">${esc(it.price)}</span>
          <button class="btn ${it.pay_url ? "btn-gold" : "btn-teal"}" data-item="${esc(it.id)}">${it.pay_url ? "Jetzt kaufen" : "Anfragen"}</button></div>
      </section>`).join("") : '<section class="card">Aktuell gibt es keine Angebote.</section>'}
      <p class="small footer">Bezahlt wird sicher über Stripe (Karte, Apple Pay, Google Pay, PayPal). Angebote ohne Online-Zahlung schicken eine Anfrage an die Praxis.</p>`;
    v.querySelectorAll("[data-item]").forEach(b => b.onclick = () => openBuy(items.find(i => String(i.id) === b.dataset.item)));
  }

  function openBuy(it) {
    const pay = !!it.pay_url;
    openSheet(`<div class="kicker">${pay ? "Kaufen" : "Anfragen"}</div>
      <h2 style="margin:6px 0 4px">${esc(it.title)}</h2>
      <div class="price">${esc(it.price)}</div>
      <label class="field">Nachricht an die Praxis (optional)<textarea id="bMsg" maxlength="500" placeholder="z. B. Wunschtermin"></textarea></label>
      <label class="field">Telefon oder E-Mail für Rückfragen (optional)<input id="bContact" maxlength="120"></label>
      <div class="error" id="bErr"></div>
      <button class="btn ${pay ? "btn-gold" : "btn-teal"} btn-block" id="bGo">${pay ? "Weiter zur Bezahlung" : "Anfrage senden"}</button>
      ${pay ? '<p class="paybadges">Du wirst zur sicheren Bezahlseite von Stripe weitergeleitet.</p>' : ""}`);
    $("#bGo").onclick = async () => {
      const btn = $("#bGo"); btn.disabled = true;
      if (S.demo) {
        closeSheet();
        toast(pay ? "Demo: Hier öffnet sich die Bezahlseite von Stripe." : "Demo: Anfrage wäre jetzt gesendet.");
        return;
      }
      try {
        const id = await rpc("patient_request", { p_code: S.code, p_item: it.id, p_message: $("#bMsg").value, p_contact: $("#bContact").value });
        if (!id) { $("#bErr").textContent = "Das hat nicht geklappt. Bitte frag direkt in der Praxis nach."; btn.disabled = false; return; }
        if (pay) {
          const url = it.pay_url + (it.pay_url.includes("?") ? "&" : "?") + "client_reference_id=" + encodeURIComponent(id);
          location.href = url;
        } else {
          closeSheet();
          toast("Anfrage gesendet. Wir melden uns bei dir! 📬");
        }
      } catch {
        $("#bErr").textContent = "Keine Verbindung. Bitte später nochmal versuchen.";
        btn.disabled = false;
      }
    };
  }

  // ---------- Bottom sheet, Toast ----------
  const sheet = $("#sheet");
  function openSheet(html) { $("#sheetBody").innerHTML = html; sheet.hidden = false; }
  function closeSheet() { sheet.hidden = true; }
  sheet.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeSheet(); });
  let toastT;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 3500); }

  // ---------- Level up ----------
  function checkLevelUp() {
    const k = key("seenStage"), seen = store.get(k, null), st = S.data.stage;
    if (S.demo && seen == null) { store.set(k, st - 1); return checkLevelUp(); }
    if (seen != null && st > seen) showLevelUp(st);
    store.set(k, st);
  }
  function showLevelUp(n) {
    const s = stageOf(n);
    $("#luIcon").textContent = s.icon;
    $("#luLevel").textContent = `LEVEL ${n} FREIGESCHALTET`;
    $("#luTitle").textContent = s.title;
    $("#luQuote").textContent = s.quote;
    const box = $("#levelup"); box.hidden = false;
    const stop = confetti($("#confetti"));
    $("#luGo").onclick = () => { stop(); box.hidden = true; S.tab = "level"; renderTab(); window.scrollTo(0, 0); };
  }
  function confetti(cv) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
    const ctx = cv.getContext("2d"), dpr = window.devicePixelRatio || 1;
    const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
    const colors = ["#ffc94a", "#2fd3bf", "#ff7a7a", "#6fe39b", "#7aa7ff", "#ffffff"];
    const parts = Array.from({ length: 160 }, () => ({
      x: W / 2, y: H * 0.35, vx: (Math.random() - .5) * 18 * dpr, vy: (Math.random() * -16 - 4) * dpr,
      s: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[Math.random() * colors.length | 0]
    }));
    let raf, alive = true;
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.vy += .35 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      });
      if (alive && parts.some(p => p.y < H + 40)) raf = requestAnimationFrame(tick);
    })();
    return () => { alive = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); };
  }

  // ---------- Neu laden, wenn die App wieder in den Vordergrund kommt ----------
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !S.data || S.demo) return;
    try { if (await load()) { const keepTab = S.tab; render(); S.tab = keepTab; renderTab(); checkLevelUp(); } } catch { /* offline */ }
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  init();
})();
