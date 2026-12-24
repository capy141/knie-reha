(() => {
  "use strict";
  const CFG = window.APP_CONFIG || {};
  const STAGES = window.STAGES;
  const PRE = window.PREHAB;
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
    flag: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3h14l-3 5 3 5H5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"/></svg>',
    plaster: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><path opacity=".45" transform="rotate(45 12 12)" d="M9 0h6l2 2v20l-2 2H9l-2-2V2z"/><path transform="rotate(-45 12 12)" d="M9 0h6l2 2v20l-2 2H9l-2-2V2z"/></g></svg>',
    phone: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3 2h6l2 6-3 2c1 2.6 3.4 5 6 6l2-3 6 2v6h-4C10 21 3 14 3 6z"/></svg>',
    chat: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="miter" d="M2.5 3.5h19v13H11l-5 4.5v-4.5H2.5z"/><path fill="currentColor" d="M7 8.7h2.6v2.6H7zM10.7 8.7h2.6v2.6h-2.6zM14.4 8.7H17v2.6h-2.6z"/></svg>'
  };
  // Zwei gekreuzte Pflaster in den Grautönen der Praxis, mit kantigen Enden
  const strip = (rot, tape, pad, hole, cls) => `<g class="${cls}"><g transform="rotate(${rot})">
      <path fill="${tape}" d="M-78-29H78L92-15V15L78 29H-78L-92 15V-15z"/><path fill="${pad}" d="M-27-29H27V29H-27z"/>
      ${[-76, -62, -48, 48, 62, 76].map(x => [-14, 0, 14].map(y => `<path fill="${hole}" d="M${x - 2.5} ${y - 2.5}h5v5h-5z"/>`).join("")).join("")}</g></g>`;
  const plasters = () => `<svg class="plasters${S.plasterSeen ? "" : " land"}" viewBox="-90 -90 180 180" aria-hidden="true">
      ${strip(45, "#7d7d7d", "#969696", "#5e5e5e", "p1")}${strip(-45, "#cfcfcf", "#f2f2f2", "#a3a3a3", "p2")}</svg>`;
  const small = s => s.replace('class="ic"', 'class="ic" style="width:15px;height:15px"');
  const brand = (white = true) =>
    `<div class="brand"><img src="${white ? "wordmark-white.png" : "wordmark-black.png"}" alt="Köhler Sportphysiotherapie" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'word',textContent:'KÖHLER'}))"></div>`;

  // ---------- Zustand ----------
  const S = { code: null, demo: false, demoStage: 3, data: null, tab: "map", sub: "today", sub0: "home", plasterSeen: false };

  // ---------- Demo ----------
  function demoData() {
    if (S.demoStage === 0) return {
      name: "Alex", op_date: localIso(new Date(Date.now() + 18 * 864e5)), stage: 0, start_stage: 0,
      graft: "STG", meniscus: "keine", cartilage: false, mcl: "nein", plc: "nein", releases: [], shop: []
    };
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
    if (h.has("c") && h.has("k")) chat.saveKey(h.get("c").toUpperCase().trim(), h.get("k"));   // Chat-Schlüssel, bleibt auf diesem Handy
    const wantChat = h.has("c") && h.has("k");
    const paid = h.has("paid");
    if (h.has("demo") || h.has("demo0")) { S.demo = true; S.demoStage = h.has("demo0") ? 0 : 3; }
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
    start();
    if (wantChat) go("chat");
    if (paid) toast("Danke! Deine Zahlung ist eingegangen.");
  }

  // Nach dem Laden: Vor der OP direkt auf die Level-Seite, sonst auf den Zeitstrahl
  function start() {
    S.tab = S.data.stage === 0 ? "level" : "map";
    S.sub = "today"; S.sub0 = "home"; badge = 0;
    render();
    checkLevelUp();
    chat.poll();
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
          <div class="demos"><span>Erst mal umschauen?</span>
            <button class="btn ghost" data-demo="0" type="button">Demo vor der OP</button>
            <button class="btn ghost" data-demo="3" type="button">Demo nach der OP</button></div>
          <p class="small footer">${esc(CFG.PRACTICE_NAME || "")}</p>
        </form>
      </section>`;
    $("#codeForm").onsubmit = async e => {
      e.preventDefault();
      const c = $("#codeIn").value.replace(/\s/g, "").toUpperCase();
      if (c.length < 8) { $("#err").textContent = "Bitte den vollständigen Code eingeben."; return; }
      if (!cloudReady) { $("#err").textContent = "Die App ist noch nicht mit der Praxis verbunden."; return; }
      $("#go").disabled = true;
      S.code = c; S.demo = false; chat.reset();
      try {
        if (await load()) { store.set("code", c); start(); return; }
        $("#err").textContent = "Code nicht gefunden. Bitte nochmal prüfen.";
      } catch { $("#err").textContent = "Keine Verbindung. Bitte später nochmal versuchen."; }
      $("#go").disabled = false;
    };
    app.querySelectorAll("[data-demo]").forEach(b => b.onclick = async () => { S.demo = true; S.demoStage = +b.dataset.demo; chat.reset(); await load(); start(); });
  }

  // ---------- Hilfen ----------
  const stageOf = n => n === 0 ? PRE : STAGES[n - 1];
  const hasPrehab = () => S.data.start_stage === 0 || S.data.stage === 0;
  const daysToOp = () => S.data?.op_date ? Math.round((new Date(S.data.op_date + "T00:00:00") - new Date(today() + "T00:00:00")) / 864e5) : null;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const weeksSinceOp = () => {
    if (!S.data?.op_date) return null;
    const d = (Date.now() - new Date(S.data.op_date + "T00:00:00").getTime()) / 864e5;
    return Math.max(0, Math.floor(d / 7));
  };
  const releaseDate = n => (S.data.releases || []).find(r => r.stage === n)?.date;
  const modsFor = n => MODS.filter(m => m.stages.includes(n) && m.when(S.data)).map(m => m.text);
  const key = k => (S.demo ? `demo${S.demoStage}.` : S.code + ".") + k;

  // ---------- Tägliche Aufgaben laut Verordnung (Orthese, Kompression, Thrombosespritze) ----------
  const LIMIT_TXT = { "0-0-90": "Beugung bis 90°", "0-0-60": "Beugung bis 60°", "0-0-0": "in Streckstellung" };
  function careItems() {
    const d = S.data;
    if (!d?.op_date || d.stage === 0) return [];   // vor der OP gibt es noch keine Verordnung zum Abhaken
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
  function headline() {
    const d = daysToOp(), w = weeksSinceOp();
    if (S.data.stage === 0) {
      if (d == null) return "Dein OP-Termin steht noch nicht fest";
      if (d > 0) return `Noch ${plural(d, "Tag", "Tage")} bis zu deiner OP`;
      return d === 0 ? "Heute ist dein OP-Tag" : "Schön, dass du da bist";
    }
    return w == null ? "" : w === 0 ? "Deine erste Woche nach der OP" : `Woche ${w} nach deiner OP`;
  }

  function render() {
    const d = S.data, st = d.stage;
    app.innerHTML = `
      ${S.demo ? '<div class="demo-banner">Demo mit Beispieldaten</div>' : ""}
      <header class="head"><div class="head-in">
        ${brand(true)}
        <div class="hello">
          <div><h1>Hi ${esc(d.name)}</h1><div class="sub">${headline()}</div></div>
          <div class="lvlbig"><span>Level</span><b>${st}<small>/${STAGES.length}</small></b></div>
        </div>
        <div class="segs" role="img" aria-label="Level ${st} von ${STAGES.length}">
          ${STAGES.map(s => `<i class="${s.n < st ? "on" : s.n === st ? "now" : ""}"></i>`).join("")}
        </div>
      </div></header>
      <main class="wrap" id="view"></main>
      <nav class="nav"><div class="nav-inner">
        <button data-tab="map">Zeitstrahl</button>
        <button data-tab="level">Mein Level</button>
        <button data-tab="chat">Chat<b class="badge" id="chatBadge" hidden></b></button>
        <button data-tab="shop">Shop</button>
      </div></nav>`;
    app.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => go(b.dataset.tab));
    showBadge(badge);
    renderTab();
  }
  let badge = 0;
  function showBadge(n) {
    badge = n;
    const b = $("#chatBadge"); if (!b) return;
    b.hidden = !n; b.textContent = n; b.setAttribute("aria-label", `${n} neue Nachrichten`);
  }
  function go(tab, sub) {
    S.tab = tab;
    if (sub) { if (S.data.stage === 0) S.sub0 = sub; else S.sub = sub; }
    renderTab();
    window.scrollTo(0, 0);
  }

  function renderTab() {
    app.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-current", b.dataset.tab === S.tab ? "page" : "false"));
    const v = $("#view");
    if (S.tab === "map") renderMap(v);
    else if (S.tab === "level") renderLevel(v);
    else if (S.tab === "chat") chat.render(v);
    else renderShop(v);
  }

  // ---------- Bausteine ----------
  const title = (t, right = "") => `<div class="title"><h3>${t}</h3>${right ? `<span>${right}</span>` : ""}</div>`;
  const subTabs = (list, cur) => `<div class="tabs" style="--n:${list.length}">${list.map(([k, t]) => `<button data-sub="${k}" aria-current="${k === cur}">${t}</button>`).join("")}</div>`;
  const tick = (attr, on, label) => `<button class="tick" ${attr} aria-pressed="${on}" aria-label="${esc(label)}">${on ? SVG.check : ""}</button>`;
  const exId = (n, i) => `${n}-${i}`;
  const exDone = () => store.get(key("ex." + today()), []);
  const exCount = n => stageOf(n).exercises.filter((_, i) => exDone().includes(exId(n, i))).length;
  const exercises = n => {
    const s = stageOf(n), done = exDone();
    return `${title("Deine Übungen heute", `${exCount(n)} von ${s.exercises.length}`)}
      <section class="block">${s.exercises.map((e, i) => `<div class="ex">
        ${tick(`data-ex="${exId(n, i)}"`, done.includes(exId(n, i)), e.name + " erledigt")}
        <div><h4>${esc(e.name)}</h4><span class="dose">${esc(e.dose)}</span><p>${esc(e.how)}</p></div></div>`).join("")}
      </section>`;
  };
  const streakBox = () => {
    const n = calcStreak();
    return `<section class="block mid streak"><b>${n}</b><div><h4>${n === 1 ? "Tag" : "Tage"} am Stück</h4><p>Hake jeden Tag mindestens eine Übung ab.</p></div></section>`;
  };
  // Kontakt zur Praxis. WhatsApp öffnet sich erst beim Antippen; vorher werden keine Daten übertragen.
  const digits = t => String(t || "").replace(/[^\d+]/g, "");
  const callBtn = (label = "Anrufen") => CFG.PRACTICE_PHONE ? `<a class="btn call" href="tel:${esc(digits(CFG.PRACTICE_PHONE))}">${SVG.phone}<span>${label}</span></a>` : "";
  const waBtn = () => CFG.PRACTICE_WHATSAPP ? `<a class="btn ghost call" target="_blank" rel="noopener noreferrer" href="https://wa.me/${esc(digits(CFG.PRACTICE_WHATSAPP).replace(/^\+/, ""))}?text=${encodeURIComponent("Hallo, ich habe eine Frage zu meiner Knie-Reha-App.")}">${SVG.chat}<span>WhatsApp</span></a>` : "";
  const contact = () => {
    const a = callBtn(), b = waBtn();
    return a || b ? `<div class="contact">${a}${b}</div>${b ? '<p class="small">WhatsApp passt für Termine und kurze Fragen. Bei Beschwerden ruf uns bitte an. Rezepte und Befunde schickst du besser über den Chat hier in der App.</p>' : ""}` : "";
  };
  const foot = (withContact = true) => `${withContact && contact() ? `${title("Fragen an uns?")}<section class="block">${contact()}</section>` : ""}<p class="small footer">Allgemeine Hinweise der ${esc(CFG.PRACTICE_NAME || "Praxis")}. Was dein Arzt und wir persönlich mit dir besprochen haben, geht immer vor. Bei starken Schmerzen, Fieber oder plötzlicher Schwellung melde dich bitte sofort.</p>
      <div class="footer"><button class="link" id="logout">${S.demo ? "Demo beenden" : "Anderen Code eingeben"}</button></div>`;

  function toggle(k, val) {
    const list = store.get(k, []), on = !list.includes(val);
    store.set(k, on ? [...list, val] : list.filter(x => x !== val));
    return on;
  }
  // Neu zeichnen und den Fokus auf dem angetippten Knopf lassen
  function redraw(v, sel) { renderLevel(v); v.querySelector(sel)?.focus({ preventScroll: true }); }

  // ---------- Zeitstrahl ----------
  function renderMap(v) {
    const st = S.data.stage, open = careOpen();
    const list = hasPrehab() ? [PRE, ...STAGES] : STAGES;
    v.innerHTML = `
      ${open.length ? `<button class="block carecall" id="careCall">
        <span><b>Heute noch abhaken</b><span>${open.map(x => esc(x.title.replace(/ (getragen|gesetzt)$/, ""))).join(", ")}</span></span><i aria-hidden="true"></i>
      </button>` : ""}
      <ol class="tl">
        ${list.map(s => {
          const state = s.n < st ? "done" : s.n === st ? "current" : s.n === st + 1 ? "locked next" : "locked";
          const rd = releaseDate(s.n);
          const mark = state === "done" ? SVG.check : state === "current" ? (s.n === 0 ? SVG.plaster : "") : SVG.lock;
          const since = s.n === 0 ? "Vor der OP" : s.n === 1 ? "Seit der OP" : rd ? `Seit ${deDate(rd)}` : "";
          return `<li class="${state}${s.n === 0 ? " pre" : ""}">
            <span class="mark">${mark}</span>
            <button class="stage" data-stage="${s.n}">
              <span class="meta"><span>Level ${s.n}</span><span>${state === "done" ? "Geschafft" : state === "current" ? since : state === "locked next" ? "Als Nächstes" : ""}</span></span>
              <h3>${esc(s.title)}</h3>
              ${state === "current" ? `<p>${esc(s.goal)}</p>` : state === "locked next" ? `<p>${esc(s.teaser)}</p>` : ""}
            </button>
          </li>`;
        }).join("")}
      </ol>
      <div class="goal"><span class="mark">${SVG.flag}</span><span>Ziel: zurück in deinem Sport</span></div>`;
    v.querySelectorAll("[data-stage]").forEach(b => b.onclick = () => openStage(+b.dataset.stage));
    $("#careCall")?.addEventListener("click", () => go("level", "today"));
    if (st > 2) requestAnimationFrame(() => v.querySelector(".current")?.scrollIntoView({ block: "center" }));
  }

  function openStage(n) {
    const st = S.data.stage, s = stageOf(n);
    if (n > st) {
      openSheet(`<div class="meta">${small(SVG.lock)} Level ${n}, noch gesperrt</div>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.teaser)}</p>
        <p class="small">${n === 1 ? "Dieses Level schalten wir frei, sobald deine OP geschafft ist." : "Dieses Level schalten wir in der Praxis frei, sobald du die Tests geschafft hast."}</p>`);
      return;
    }
    if (n === st) return go("level");
    const rd = releaseDate(n + 1);
    openSheet(`<div class="meta">Level ${n}, geschafft</div>
      <h2>${esc(s.title)}</h2>
      <p>${esc(s.goal)}</p>
      ${rd ? `<p class="small">Abgeschlossen am ${deDate(rd)}.</p>` : ""}
      <div class="quote">${esc(s.quote)}</div>`);
  }

  // ---------- Level-Seite ----------
  function renderLevel(v) {
    const n = S.data.stage;
    if (n === 0) renderPrehab(v); else renderRehab(v, n);
    v.querySelectorAll("[data-sub]").forEach(b => b.onclick = () => {
      if (n === 0) S.sub0 = b.dataset.sub; else S.sub = b.dataset.sub;
      redraw(v, `[data-sub="${b.dataset.sub}"]`);
    });
    v.querySelectorAll("[data-goto]").forEach(b => b.onclick = () => go("level", b.dataset.goto));
    v.querySelectorAll("[data-ex]").forEach(b => b.onclick = () => {
      const on = toggle(key("ex." + today()), b.dataset.ex);
      if (on && exCount(n) === stageOf(n).exercises.length) toast("Stark! Alle Übungen für heute erledigt.");
      redraw(v, `[data-ex="${b.dataset.ex}"]`);
    });
    v.querySelectorAll("[data-care]").forEach(b => b.onclick = () => {
      const on = toggle(key("care." + today()), b.dataset.care);
      if (on && !careOpen().length) toast("Super, alles für heute erledigt.");
      redraw(v, `[data-care="${b.dataset.care}"]`);
    });
    v.querySelectorAll("[data-prep]").forEach(b => b.onclick = () => {
      const on = toggle(key("prep"), b.dataset.prep);
      if (on && prepCount() === prepAll().length) toast("Alles vorbereitet. Du bist startklar.");
      redraw(v, `[data-prep="${b.dataset.prep}"]`);
    });
    const lo = $("#logout");
    if (lo) lo.onclick = () => { if (!S.demo) store.del("code"); S.demo = false; S.code = null; S.data = null; chat.reset(); renderWelcome(); window.scrollTo(0, 0); };
  }

  // Level 1 bis 6
  function renderRehab(v, n) {
    const s = stageOf(n), next = stageOf(n + 1), mods = modsFor(n);
    const care = careItems(), cdone = careDone();
    const thrombo = care.some(x => x.k === "heparin" || x.k === "stocking");
    const modBox = mods.length ? `<details class="block warn" id="mods" ${store.get(key("modsClosed"), 0) === n ? "" : "open"}><summary><h4>Für dich besonders wichtig</h4><i aria-hidden="true"></i></summary>
        <ul>${mods.map(t => `<li>${esc(t)}</li>`).join("")}</ul></details>` : "";
    const todayTab = `
      ${modBox}
      ${care.length ? `${title("Heute abhaken", `${care.length - careOpen().length} von ${care.length}`)}
      <section class="block">${care.map(x => `<div class="ex">
          ${tick(`data-care="${x.k}"`, cdone.includes(x.k), x.title)}
          <div><h4>${esc(x.title)}</h4><span class="dose">Noch ${plural(x.left, "Tag", "Tage")}, bis ${deDate(x.end)}</span><p>${esc(x.sub)}</p></div></div>`).join("")}
      ${thrombo ? `<p class="note"><b>Wichtig:</b> Schmerzen, Schwellung oder Wärme in der Wade, plötzliche Atemnot oder Brustschmerz sofort ärztlich abklären lassen – im Notfall 112.</p>` : ""}
      </section>` : ""}
      ${exercises(n)}
      ${streakBox()}`;
    const rulesTab = `
      ${title("Das darfst du")}
      <ul class="block list">${s.dos.map(t => `<li><span class="box yes">${small(SVG.check)}</span><span>${esc(t)}</span></li>`).join("")}</ul>
      ${title("Lieber noch nicht")}
      <ul class="block list">${s.donts.map(t => `<li><span class="box no">${small(SVG.cross)}</span><span>${esc(t)}</span></li>`).join("")}</ul>
      ${next ? `${title("Danach kommt")}
      <section class="block mid preview">${SVG.lock}<div><h4>Level ${next.n}: ${esc(next.title)}</h4>
        <p>${esc(next.teaser)}</p><p class="small">Freigeschaltet wird es bei uns in der Praxis nach deinem nächsten Test.</p></div>
      </section>` : `<section class="block mid"><h4>Letztes Level erreicht</h4><p>Bleib bei deinem Kraft- und Aufwärmprogramm, damit dein Knie stark bleibt.</p></section>`}`;
    v.innerHTML = `
      <section class="hero">
        <div class="meta">Level ${n} von ${STAGES.length}${releaseDate(n) ? `, seit ${deDate(releaseDate(n))}` : ""}</div>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.goal)}</p>
        <div class="quote">${esc(s.quote)}</div>
      </section>
      ${subTabs([["today", "Heute"], ["rules", "Regeln"]], S.sub)}
      ${S.sub === "rules" ? rulesTab : todayTab}
      ${foot()}`;
    $("#mods")?.addEventListener("toggle", e => store.set(key("modsClosed"), e.target.open ? 0 : n));
  }

  // Level 0: vor der OP
  const prepAll = () => PRE.checklist.flatMap(g => g.items);
  const prepDone = () => store.get(key("prep"), []);
  const prepCount = () => prepAll().filter(x => prepDone().includes(x.id)).length;

  function countdown() {
    const d = daysToOp();
    if (d == null) return { big: "", h: "Termin noch offen", t: "Kein Problem. Jeder Tag bis dahin hilft deinem Knie. Sag uns Bescheid, sobald du ihn hast." };
    if (d < 0) return { big: "", h: `Deine OP war für den ${deDate(S.data.op_date)} geplant`, t: "Hast du sie hinter dir? Super, sag uns kurz Bescheid. Dann schalten wir Level 1 für dich frei. Ist sie verschoben? Auch dann melde dich." };
    if (d === 0) return { big: "", h: "Heute ist es so weit", t: "Du bist vorbereitet. Dein Team in der Klinik kümmert sich um dich, und danach machen wir gemeinsam weiter." };
    return { big: d, h: `${d === 1 ? "Tag" : "Tage"} bis zur OP am ${deDate(S.data.op_date)}`,
      t: d <= 3 ? "Jetzt nur noch locker üben, Checkliste fertig machen und gut schlafen." : "Genug Zeit, um dein Knie in Ruhe vorzubereiten." };
  }

  function renderPrehab(v) {
    const sub = S.sub0, c = countdown(), pd = prepDone(), all = prepAll().length;
    const home = () => `
      <section class="hero pre-hero">
        ${plasters()}
        <h2>${esc(PRE.title)}</h2>
        <p>${esc(PRE.intro)}</p>
      </section>
      <section class="block count">${c.big !== "" ? `<b>${c.big}</b>` : ""}<div><h4>${c.h}</h4><p>${c.t}</p></div></section>
      <div class="jump">
        <button class="block" data-goto="train"><h4>Üben</h4><span>${exCount(0)} von ${PRE.exercises.length} heute</span></button>
        <button class="block" data-goto="prep"><h4>Checkliste</h4><span>${prepCount()} von ${all} erledigt</span></button>
      </div>
      ${title("Du gehst den Weg nicht allein")}
      <section class="block">
        ${PRE.company.map(t => `<p>${esc(t)}</p>`).join("")}
        <ol class="path">${PRE.path.map((x, i) => `<li class="${i === 0 ? "on" : ""}"><h4>${esc(x.t)}</h4><span>${esc(x.d)}</span></li>`).join("")}</ol>
        <p class="note">Fragen, Sorgen oder ein komisches Gefühl? Ruf an, schreib uns oder sprich uns in der Praxis an. Die App selbst schickt uns keine Nachricht.</p>
        ${contact()}
      </section>`;
    const train = () => `
      <section class="block mid"><h4>Ziel: ein ruhiges Knie</h4><p>${esc(PRE.why)}</p></section>
      ${exercises(0)}
      <section class="block warn"><p>${esc(PRE.tooMuch)}</p></section>
      ${title("Treppe mit Stützen")}
      <section class="block"><p>${esc(PRE.stairs.text)}</p>
        <div class="stairs"><div><h4>Hoch</h4><p>${esc(PRE.stairs.up)}</p></div><div><h4>Runter</h4><p>${esc(PRE.stairs.down)}</p></div></div></section>
      ${streakBox()}`;
    const prep = () => `
      <div class="bar" role="img" aria-label="${prepCount()} von ${all} erledigt"><i style="width:${prepCount() / all * 100}%"></i></div>
      ${PRE.checklist.map(g => `${title(esc(g.title), `${g.items.filter(x => pd.includes(x.id)).length} von ${g.items.length}`)}
        <section class="block">${g.items.map(x => `<div class="ex${pd.includes(x.id) ? " off" : ""}">
          ${tick(`data-prep="${x.id}"`, pd.includes(x.id), x.t)}<div><h4>${esc(x.t)}</h4><p>${esc(x.d)}</p></div></div>`).join("")}</section>`).join("")}`;
    const know = () => `
      <div class="faq">${PRE.faq.map(f => `<details class="block"><summary><h4>${esc(f.q)}</h4><i aria-hidden="true"></i></summary>${f.a.map(t => `<p>${esc(t)}</p>`).join("")}</details>`).join("")}</div>
      ${title("Dann melde dich bitte gleich")}
      <section class="block warn"><dl class="alarm">${PRE.alarm.map(x => `<div><dt>${esc(x.t)}</dt><dd>${esc(x.d)}</dd></div>`).join("")}</dl>${callBtn("Praxis anrufen")}</section>`;
    v.innerHTML = `
      ${subTabs([["home", "Überblick"], ["train", "Üben"], ["prep", "Checkliste"], ["know", "Wissen"]], sub)}
      ${{ home, train, prep, know }[sub]()}
      ${foot(sub === "train" || sub === "prep")}`;
    if (sub === "home") S.plasterSeen = true;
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
      <section class="hero"><h2>Extras der Praxis</h2><p>Zusatzleistungen für dein Comeback, direkt hier buchen.</p></section>
      ${items.length ? items.map(it => `<section class="block item">
        <h4>${esc(it.title)}</h4><p>${esc(it.description)}</p>
        <div class="row"><span class="price">${esc(it.price)}</span>
          <button class="btn ${it.pay_url ? "" : "ghost"}" data-item="${esc(it.id)}">${it.pay_url ? "Jetzt kaufen" : "Anfragen"}</button></div>
      </section>`).join("") : `<section class="block"><p>${S.data.stage === 0 ? "Vor deiner OP brauchst du hier nichts. Nach der OP findest du hier Extras für dein Comeback." : "Aktuell gibt es keine Angebote."}</p></section>`}
      ${items.length ? `<p class="small footer">Bezahlt wird sicher über Stripe (Karte, Apple Pay, Google Pay, PayPal). Angebote ohne Online-Zahlung schicken eine Anfrage an die Praxis.</p>` : ""}`;
    v.querySelectorAll("[data-item]").forEach(b => b.onclick = () => openBuy(items.find(i => String(i.id) === b.dataset.item)));
  }

  function openBuy(it) {
    const pay = !!it.pay_url;
    openSheet(`<div class="meta">${pay ? "Kaufen" : "Anfragen"}</div>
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

  const chat = window.makeChat({ S, CFG, store, rpc, esc, toast, openSheet, closeSheet, SVG, contact, onBadge: showBadge });

  // ---------- Level up ----------
  function checkLevelUp() {
    const k = key("seenStage"), seen = store.get(k, null), st = S.data.stage;
    if (S.demo && seen == null && st > 0) { store.set(k, st - 1); return checkLevelUp(); }
    if (seen != null && st > seen) showLevelUp(st);
    store.set(k, st);
  }
  function showLevelUp(n) {
    const s = stageOf(n);
    $("#luNum").textContent = n;
    $("#luTitle").textContent = s.title;
    $("#luQuote").textContent = n === 1 && hasPrehab() ? "Die OP liegt hinter dir. Ab jetzt geht es vorwärts, Schritt für Schritt und mit uns an deiner Seite." : s.quote;
    const box = $("#levelup"); box.hidden = false;
    const stop = confetti($("#confetti"));
    $("#luGo").onclick = () => { stop(); box.hidden = true; go("level", "today"); };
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
    // Im Chat nur neue Nachrichten holen, sonst ginge z. B. ein offener Scan verloren
    if (S.tab === "chat") return chat.poll(true);
    try { if (await load()) { render(); checkLevelUp(); chat.poll(); } } catch { /* offline */ }
  });

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  init();
})();
