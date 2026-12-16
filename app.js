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
  const localIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const today = () => localIso();
  const deDate = iso => { if (!iso) return ""; const [y, m, d] = String(iso).slice(0, 10).split("-"); return `${d}.${m}.${y}`; };
  const cloudReady = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);

  // ---------- Symbole: gerade Linien, eckig ----------
  const SVG = {
    lock: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V3h10v8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" stroke-linejoin="miter"/><path fill="currentColor" fill-rule="evenodd" d="M3 11h18v12H3z M11 14.5h2v5h-2z"/></svg>',
    check: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',
    cross: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>',
    flag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3h14l-3 5 3 5H5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>'
  };
  const small = s => s.replace('class="ic"', 'class="ic" style="width:15px;height:15px"');
  const brand = (white = true) =>
    `<div class="brand"><img src="${white ? "wordmark-white.png" : "wordmark-black.png"}" alt="Köhler Sportphysiotherapie" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'word',textContent:'KÖHLER'}))"></div>`;

  // ---------- Zustand ----------
  const S = { code: null, demo: false, data: null, tab: "map" };

  // ---------- Demo ----------
  function demoData() {
    const op = new Date(Date.now() - 66 * 864e5);
    const plus = d => localIso(new Date(op.getTime() + d * 864e5));
    return {
      name: "Alex", op_date: localIso(op), stage: 3,
      graft: "STG", meniscus: "naht", meniscus_tear: "komplex_vertikal", cartilage: false, mcl: "nein", plc: "nein",
      brace_weeks: 12, brace_limit: "0-0-90", stocking_weeks: 12, heparin_weeks: 12,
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
    try {
      const d = await rpc("patient_view", { p_code: S.code });
      if (!d) return false;
      S.data = d;
      store.set("cache." + S.code, d);
      return true;
    } catch (e) {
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
    if (paid) toast("Danke! Deine Zahlung ist eingegangen.");
  }

  function renderWelcome(msg = "") {
    app.innerHTML = `
      <section class="welcome">
        <header class="head"><div class="head-in">
          <img src="logo-white.png" alt="Köhler Sportphysiotherapie" style="width:min(260px,70%);display:block">
          <h1>Deine Knie-Reha</h1>
          <p class="lead">Level für Level zurück zu deinem Sport.</p>
        </div></header>
        <form id="codeForm" novalidate>
          <label class="field">Dein Zugangscode aus der Praxis
            <input id="codeIn" class="codeinput" autocomplete="one-time-code" autocapitalize="characters" maxlength="12" placeholder="XXXXXXXXXXXX">
          </label>
          <div class="error" id="err">${esc(msg)}</div>
          <button class="btn btn-block" id="go" type="submit">Los geht's</button>
          <div class="footer"><button class="link" id="demo" type="button">Demo ansehen</button></div>
          <p class="small footer">${esc(CFG.PRACTICE_NAME || "")}</p>
        </form>
      </section>`;
    $("#codeForm").onsubmit = async e => {
      e.preventDefault();
      const c = $("#codeIn").value.replace(/\s/g, "").toUpperCase();
      if (c.length < 8) { $("#err").textContent = "Bitte den vollständigen Code eingeben."; return; }
      if (!cloudReady) { $("#err").textContent = "Die App ist noch nicht mit der Praxis verbunden."; return; }
      $("#go").disabled = true;
      S.code = c; S.demo = false;
      try {
        if (await load()) { store.set("code", c); render(); checkLevelUp(); return; }
        $("#err").textContent = "Code nicht gefunden. Bitte nochmal prüfen.";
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

  // ---------- Tägliche Aufgaben laut Verordnung (Orthese, Kompression, Thrombosespritze) ----------
  const LIMIT_TXT = { "0-0-90": "Beugung bis 90°", "0-0-60": "Beugung bis 60°", "0-0-0": "in Streckstellung" };
  function careItems() {
    const d = S.data;
    if (!d?.op_date) return [];
    const op = new Date(d.op_date + "T00:00:00");
    const now = new Date(today() + "T00:00:00");
    const list = [
      { k: "brace", w: d.brace_weeks, title: "Orthese getragen", sub: LIMIT_TXT[d.brace_limit] ? `Einstellung: ${LIMIT_TXT[d.brace_limit]}` : "So wie verordnet" },
      { k: "stocking", w: d.stocking_weeks, title: "Kompressionsstrumpf getragen", sub: "Tagsüber, so wie verordnet" },
      { k: "heparin", w: d.heparin_weeks, title: "Thrombosespritze gesetzt", sub: "Einmal täglich bzw. so wie verordnet" }
    ];
    return list.filter(x => x.w > 0).map(x => {
      const end = new Date(op.getTime() + x.w * 7 * 864e5);
      const left = Math.round((end - now) / 864e5);
      return { ...x, end: localIso(end), left };
    }).filter(x => x.left > 0);
  }
  const careDone = () => store.get(key("care." + today()), []);
  const careOpen = () => careItems().filter(x => !careDone().includes(x.k));

  // ---------- Darstellung ----------
  function render() {
    const d = S.data, st = d.stage, w = weeksSinceOp();
    app.innerHTML = `
      ${S.demo ? '<div class="demo-banner">Demo · Beispieldaten</div>' : ""}
      <header class="head"><div class="head-in">
        ${brand(true)}
        <div class="hello">
          <div><h1>Hi ${esc(d.name)}</h1><div class="sub">${w != null ? `Woche ${w} nach deiner OP` : ""}</div></div>
          <div class="lvlbig"><span>LEVEL</span><b>${st}/${STAGES.length}</b></div>
        </div>
        <div class="segs" aria-label="Level ${st} von ${STAGES.length}">
          ${STAGES.map(s => `<i class="${s.n < st ? "on" : s.n === st ? "now" : ""}"></i>`).join("")}
        </div>
      </div></header>
      <main class="wrap" id="view"></main>
      <nav class="nav"><div class="nav-inner">
        <button data-tab="map">Zeitstrahl</button>
        <button data-tab="level">Mein Level</button>
        <button data-tab="shop">Shop</button>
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
    const st = S.data.stage;
    const open = careOpen();
    v.innerHTML = `
      ${open.length ? `<button class="block inv carecall" id="careCall">
        <span class="cap">Heute noch abhaken</span>
        <span class="carecall-t">${open.map(x => esc(x.title.replace(/ (getragen|gesetzt)$/, ""))).join(" · ")}</span>
      </button>` : ""}
      <ol class="tl">
        ${STAGES.map(s => {
          const state = s.n < st ? "done" : s.n === st ? "current" : "locked";
          const rd = releaseDate(s.n);
          const label = state === "done" ? "Geschafft" : state === "current" ? '<span class="tag">Aktuell</span>' : "Gesperrt";
          const mark = state === "done" ? SVG.check : state === "locked" ? SVG.lock : "";
          return `<li class="${state}">
            <span class="mark">${mark}</span>
            <button class="stage" data-stage="${s.n}">
              <span class="cap"><span>Level ${s.n}${state !== "locked" && (rd || s.n === 1) ? ` · ${s.n === 1 ? "ab OP" : "ab " + deDate(rd)}` : ""}</span><span>${label}</span></span>
              <h3>${esc(s.title)}</h3>
              ${state === "current" ? `<p>${esc(s.goal)}</p>` : state === "locked" ? `<p>${esc(s.teaser)}</p>` : ""}
            </button>
          </li>`;
        }).join("")}
      </ol>
      <div class="goal"><span class="mark">${SVG.flag}</span><span>Ziel: zurück in deinem Sport</span></div>`;
    v.querySelectorAll("[data-stage]").forEach(b => b.onclick = () => openStage(+b.dataset.stage));
    $("#careCall")?.addEventListener("click", () => { S.tab = "level"; renderTab(); window.scrollTo(0, 0); });
    requestAnimationFrame(() => v.querySelector(".current")?.scrollIntoView({ block: "center", behavior: "smooth" }));
  }

  function openStage(n) {
    const st = S.data.stage, s = stageOf(n);
    if (n > st) {
      openSheet(`<div class="cap" style="display:flex;gap:8px;align-items:center">${small(SVG.lock)} Level ${n} · gesperrt</div>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.teaser)}</p>
        <p class="small">Dieses Level schalten wir in der Praxis frei, sobald du die Tests geschafft hast.</p>`);
      return;
    }
    if (n === st) { S.tab = "level"; renderTab(); window.scrollTo(0, 0); return; }
    const rd = releaseDate(n + 1);
    openSheet(`<div class="cap">Level ${n} · geschafft</div>
      <h2>${esc(s.title)}</h2>
      <p>${esc(s.goal)}</p>
      ${rd ? `<p class="small">Abgeschlossen am ${deDate(rd)}.</p>` : ""}
      <div class="quote">${esc(s.quote)}</div>`);
  }

  function renderLevel(v) {
    const n = S.data.stage, s = stageOf(n), next = stageOf(n + 1), mods = modsFor(n);
    const done = store.get(key("ex." + today()), []);
    const streak = calcStreak();
    const care = careItems(), cdone = careDone();
    const thrombo = care.some(x => x.k === "heparin" || x.k === "stocking");
    v.innerHTML = `
      <section class="block inv hero">
        <div class="cap">Level ${n} von ${STAGES.length}${releaseDate(n) ? ` · seit ${deDate(releaseDate(n))}` : ""}</div>
        <h2>${esc(s.title)}</h2>
        <div>${esc(s.goal)}</div>
        <div class="quote">${esc(s.quote)}</div>
      </section>
      ${care.length ? `<h3 class="title cap">Heute abhaken</h3>
      <section>
        ${care.map(x => `<div class="ex">
          <button class="tick" data-care="${x.k}" aria-pressed="${cdone.includes(x.k)}" aria-label="${esc(x.title)}">${cdone.includes(x.k) ? SVG.check : ""}</button>
          <div><h3>${esc(x.title)}</h3><p>${esc(x.sub)}</p><span class="dose">Noch ${x.left} ${x.left === 1 ? "Tag" : "Tage"} · bis ${deDate(x.end)}</span></div></div>`).join("")}
      </section>
      ${thrombo ? `<p class="small" style="margin-top:12px"><b>Wichtig:</b> Schmerzen, Schwellung oder Wärme in der Wade, plötzliche Atemnot oder Brustschmerz sofort ärztlich abklären lassen – im Notfall 112.</p>` : ""}` : ""}
      ${mods.length ? `<section class="block warn"><div class="cap">Für dich besonders wichtig</div><ul class="list">${mods.map(t => `<li><span class="box yes">!</span><span>${esc(t)}</span></li>`).join("")}</ul></section>` : ""}
      <h3 class="title cap">Das darfst du</h3>
      <ul class="list">${s.dos.map(t => `<li><span class="box yes">${small(SVG.check)}</span><span>${esc(t)}</span></li>`).join("")}</ul>
      <h3 class="title cap">Lieber noch nicht</h3>
      <ul class="list">${s.donts.map(t => `<li><span class="box">${small(SVG.cross)}</span><span>${esc(t)}</span></li>`).join("")}</ul>
      <h3 class="title cap">Deine Übungen heute</h3>
      <section>
        ${s.exercises.map((e, i) => `<div class="ex">
          <button class="tick" data-ex="${i}" aria-pressed="${done.includes(i)}" aria-label="${esc(e.name)} erledigt">${done.includes(i) ? SVG.check : ""}</button>
          <div><h3>${esc(e.name)}</h3><p>${esc(e.how)}</p><span class="dose">${esc(e.dose)}</span></div></div>`).join("")}
      </section>
      <section class="block soft streak" style="margin-top:20px"><b>${streak}</b><div><div class="cap">${streak === 1 ? "Tag" : "Tage"} am Stück</div><div class="small">Hake deine Übungen ab und halte die Serie.</div></div></section>
      ${next ? `<h3 class="title cap">Nächstes Level</h3>
      <section class="block preview"><span class="lk">${SVG.lock}</span>
        <div class="cap">Level ${next.n}</div>
        <h3>${esc(next.title)}</h3>
        <p style="margin:8px 0 0">${esc(next.teaser)}</p>
        <p class="small">Freigeschaltet wird es bei uns in der Praxis nach deinem nächsten Test.</p>
      </section>` : `<section class="block inv"><div class="cap">Letztes Level erreicht</div><p style="margin:6px 0 0">Bleib bei deinem Kraft- und Aufwärmprogramm, damit dein Knie stark bleibt.</p></section>`}
      <p class="small footer">Allgemeine Hinweise der ${esc(CFG.PRACTICE_NAME || "Praxis")}. Was wir persönlich mit dir besprochen haben, geht immer vor. Bei starken Schmerzen, Fieber oder plötzlicher Schwellung melde dich bitte sofort.</p>
      <div class="footer"><button class="link" id="logout">${S.demo ? "Demo beenden" : "Anderen Code eingeben"}</button></div>`;
    v.querySelectorAll("[data-care]").forEach(b => b.onclick = () => {
      const k = b.dataset.care, list = careDone();
      const on = !list.includes(k);
      const nl = on ? [...list, k] : list.filter(x => x !== k);
      store.set(key("care." + today()), nl);
      if (on && nl.length >= care.length) toast("Super, alles für heute erledigt.");
      renderLevel(v);
    });
    v.querySelectorAll("[data-ex]").forEach(b => b.onclick = () => {
      const i = +b.dataset.ex, list = store.get(key("ex." + today()), []);
      const on = !list.includes(i);
      const nl = on ? [...list, i] : list.filter(x => x !== i);
      store.set(key("ex." + today()), nl);
      if (on && nl.length === s.exercises.length) toast("Stark! Alle Übungen für heute erledigt.");
      renderLevel(v);
    });
    $("#logout").onclick = () => { if (!S.demo) store.del("code"); S.demo = false; S.code = null; S.tab = "map"; renderWelcome(); };
  }

  function calcStreak() {
    let n = 0;
    const d = new Date();
    if (!store.get(key("ex." + localIso(d)), []).length) d.setDate(d.getDate() - 1);
    while (n < 365 && store.get(key("ex." + localIso(d)), []).length) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function renderShop(v) {
    const items = S.data.shop || [];
    v.innerHTML = `
      <section class="block inv"><div class="cap">Extras der Praxis</div><h2 style="font-size:34px;margin-top:4px">Shop</h2>
        <div>Zusatzleistungen für dein Comeback, direkt hier buchen.</div></section>
      ${items.length ? items.map(it => `<section class="block item">
        <h3>${esc(it.title)}</h3><p>${esc(it.description)}</p>
        <div class="row"><span class="price">${esc(it.price)}</span>
          <button class="btn ${it.pay_url ? "" : "ghost"}" data-item="${esc(it.id)}">${it.pay_url ? "Jetzt kaufen" : "Anfragen"}</button></div>
      </section>`).join("") : '<section class="block">Aktuell gibt es keine Angebote.</section>'}
      <p class="small footer">Bezahlt wird sicher über Stripe (Karte, Apple Pay, Google Pay, PayPal). Angebote ohne Online-Zahlung schicken eine Anfrage an die Praxis.</p>`;
    v.querySelectorAll("[data-item]").forEach(b => b.onclick = () => openBuy(items.find(i => String(i.id) === b.dataset.item)));
  }

  function openBuy(it) {
    const pay = !!it.pay_url;
    openSheet(`<div class="cap">${pay ? "Kaufen" : "Anfragen"}</div>
      <h2>${esc(it.title)}</h2>
      <div class="price">${esc(it.price)}</div>
      <label class="field">Nachricht an die Praxis (optional)<textarea id="bMsg" maxlength="500" placeholder="z. B. Wunschtermin"></textarea></label>
      <label class="field">Telefon oder E-Mail für Rückfragen (optional)<input id="bContact" maxlength="120"></label>
      <div class="error" id="bErr"></div>
      <button class="btn btn-block" id="bGo">${pay ? "Weiter zur Bezahlung" : "Anfrage senden"}</button>
      ${pay ? '<p class="small">Du wirst zur sicheren Bezahlseite von Stripe weitergeleitet.</p>' : ""}`);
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
          location.href = it.pay_url + (it.pay_url.includes("?") ? "&" : "?") + "client_reference_id=" + encodeURIComponent(id);
        } else {
          closeSheet();
          toast("Anfrage gesendet. Wir melden uns bei dir.");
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
    $("#luNum").textContent = n;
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
    const colors = ["#ffffff", "#ffffff", "#bdbdbd", "#6e6e6e"];
    const parts = Array.from({ length: 140 }, () => ({
      x: W / 2, y: H * 0.3, vx: (Math.random() - .5) * 18 * dpr, vy: (Math.random() * -16 - 4) * dpr,
      s: (5 + Math.random() * 7) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .25, c: colors[Math.random() * colors.length | 0]
    }));
    let raf, alive = true;
    (function tick() {
      ctx.clearRect(0, 0, W, H);
      parts.forEach(p => {
        p.vy += .35 * dpr; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); ctx.restore();
      });
      if (alive && parts.some(p => p.y < H + 40)) raf = requestAnimationFrame(tick);
    })();
    return () => { alive = false; cancelAnimationFrame(raf); ctx.clearRect(0, 0, W, H); };
  }

  // ---------- Neu laden, wenn die App wieder in den Vordergrund kommt ----------
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !S.data || S.demo) return;
    try { if (await load()) { render(); checkLevelUp(); } } catch { /* offline */ }
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  init();
})();
