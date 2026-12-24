// Praxis-Postfach: Chat und Dokumente am PC. Entschlüsselt wird nur hier im Browser.
(() => {
  "use strict";
  const CFG = window.APP_CONFIG, C = window.ChatCore, T = window.Theorg;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $("#app"), dlg = $("#dlg");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ls = { get(k, d) { try { const v = localStorage.getItem("px." + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem("px." + k, JSON.stringify(v)); } catch { /* egal */ } }, del(k) { try { localStorage.removeItem("px." + k); } catch { /* egal */ } } };
  const base = CFG.SUPABASE_URL.replace(/\/$/, "");
  const de = d => new Date(d).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
  const hm = d => new Date(d).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const when = d => new Date(d).toDateString() === new Date().toDateString() ? hm(d) : `${de(d)}, ${hm(d)}`;
  const short = d => new Date(d).toDateString() === new Date().toDateString() ? hm(d) : de(d).slice(0, 6);
  const icon = {
    doc: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h10l4 4v16H5zM14 2v5h5M8 12h8M8 16h8" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    clip: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>'
  };
  const REPLIES = ["Danke, das Dokument ist gut lesbar angekommen.", "Danke, dein Rezept ist da und passt. Bis zum nächsten Termin!", "Das Rezept ist leider nicht vollständig. Bitte ruf uns kurz an.", "Bitte scanne das Dokument nochmal, die Schrift ist nicht lesbar.", "Bitte bring das Original zum nächsten Termin mit."];

  // ---------- Gerätespeicher für Schlüssel und Ordner (IndexedDB, Schlüssel nicht auslesbar) ----------
  const kv = (() => {
    const open = new Promise((ok, no) => { const r = indexedDB.open("praxis-postfach", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    const run = async (mode, f) => { const db = await open; return new Promise((ok, no) => { const r = f(db.transaction("kv", mode).objectStore("kv")); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
    return { get: k => run("readonly", s => s.get(k)), set: (k, v) => run("readwrite", s => s.put(v, k)), clear: () => run("readwrite", s => s.clear()) };
  })();

  const S = { demo: false, ses: null, key: null, patients: [], threads: {}, msgs: {}, last: 0, view: "chats", sel: null, filter: "open", q: "", doc: null, docFilter: "new", drafts: {}, dir: null, loaded: false, sending: 0 };

  // ---------- Cloud ----------
  async function login(email, password) {
    const r = await fetch(`${base}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: CFG.SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    if (!r.ok) throw new Error(r.status === 400 ? "E-Mail oder Passwort stimmt nicht." : "Die Anmeldung klappt gerade nicht. Bitte später nochmal versuchen.");
    keep(await r.json());
    if (!(await api("GET", `staff?select=user_id&user_id=eq.${S.ses.uid}`)).length) { ls.del("ses"); S.ses = null; throw new Error("Dieses Konto ist nicht für die Praxis freigeschaltet."); }
  }
  function keep(j) { S.ses = { at: j.access_token, rt: j.refresh_token, exp: Date.now() + (j.expires_in - 60) * 1000, uid: j.user.id, email: j.user.email }; ls.set("ses", S.ses); }
  let refreshing = null;
  function refresh() {
    return refreshing ||= (async () => {
      const r = await fetch(`${base}/auth/v1/token?grant_type=refresh_token`, { method: "POST", headers: { apikey: CFG.SUPABASE_ANON_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: S.ses.rt }) });
      if (r.ok) return keep(await r.json());
      if (r.status >= 400 && r.status < 500) { ls.del("ses"); S.ses = null; renderLogin("Bitte neu anmelden."); }
      throw new Error("Anmeldung abgelaufen");
    })().finally(() => { refreshing = null; });
  }
  async function api(method, path, body, again = true) {
    if (!S.ses) throw new Error("Nicht angemeldet");
    if (Date.now() > S.ses.exp) await refresh();
    const r = await fetch(`${base}/rest/v1/${path}`, { method, headers: { apikey: CFG.SUPABASE_ANON_KEY, Authorization: "Bearer " + S.ses.at, "Content-Type": "application/json", Prefer: method === "GET" ? "" : "return=minimal" }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (r.status === 401 && again) { await refresh(); return api(method, path, body, false); }
    if (!r.ok) throw new Error(`Die Cloud antwortet mit Fehler ${r.status}.`);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }

  // ---------- Start ----------
  async function init() {
    if (location.hash === "#demo") return startDemo();
    S.ses = ls.get("ses", null);
    if (!S.ses) return renderLogin();
    app.innerHTML = '<p class="center">Postfach wird geladen …</p>';
    try { await afterLogin(); } catch (e) { if (S.ses) renderLogin(e.message === "Failed to fetch" ? "Keine Verbindung zur Cloud." : e.message); }
  }
  async function afterLogin() {
    const cfg = (await api("GET", "chat_config?select=check_iv,check_text"))[0];
    const key = await kv.get("practice").catch(() => null);
    if (cfg && key && await C.decJson(key, cfg.check_iv, cfg.check_text, "check").then(() => true, () => false)) { S.key = key; return enter(); }
    return cfg ? renderUnlock(cfg) : renderSetup();
  }
  async function enter() {
    S.dir = await kv.get("dir").catch(() => null) || null;
    S.patients = []; S.threads = {}; S.msgs = {}; S.last = 0; S.loaded = false;
    renderShell(); await sync(); S.loaded = true; renderAll();
    api("POST", "rpc/chat_cleanup", {}).catch(() => { });
  }

  const frame = html => { app.innerHTML = `<header class="top"><img src="../wordmark-white.png" alt="Köhler"><b>Praxis-Postfach</b></header><main class="gate">${html}</main>`; };
  function renderLogin(msg = "") {
    document.title = "Praxis-Postfach · Köhler";
    frame(`<h1>Anmelden</h1><p>Mit demselben Konto wie in der Therapeuten-App.</p>
      <form id="f"><label class="field">E-Mail<input id="em" type="email" autocomplete="username" required value="${esc(ls.get("email", ""))}"></label>
      <label class="field">Passwort<input id="pw" type="password" autocomplete="current-password" required></label>
      <div class="error" id="er" role="alert">${esc(msg)}</div><button class="btn btn-block">Anmelden</button></form>
      <button class="link" id="demo">Demo mit Beispieldaten ansehen</button>`);
    $("#demo").onclick = startDemo;
    $("#f").onsubmit = async e => {
      e.preventDefault(); const b = $("#f button"); b.disabled = true;
      try { await login($("#em").value.trim(), $("#pw").value); ls.set("email", $("#em").value.trim()); await afterLogin(); }
      catch (x) { const er = $("#er"); if (er) { er.textContent = x.message === "Failed to fetch" ? "Keine Verbindung zur Cloud." : x.message; b.disabled = false; } }
    };
  }

  // Erstes Gerät: Praxis-Schlüssel erzeugen
  function renderSetup() {
    const sec = C.newSecret(30);
    frame(`<h1>Praxis-Schlüssel anlegen</h1>
      <p>Alle Nachrichten sind verschlüsselt. Mit diesem Schlüssel öffnet ihr sie, auf jedem Praxis-PC einmal eingeben.</p>
      <p class="secret">${C.group(sec, 5)}</p>
      <p><b>Druckt ihn aus und legt ihn sicher weg.</b> Geht er verloren, kann niemand die Chats wieder öffnen, auch nicht der Betreiber der Cloud.</p>
      <button class="btn ghost btn-block" id="pr">Schlüssel drucken</button>
      <label class="chk"><input type="checkbox" id="ok"> Der Schlüssel ist ausgedruckt und liegt sicher.</label>
      <div class="error" id="er" role="alert"></div><button class="btn btn-block" id="go" disabled>Postfach öffnen</button>`);
    $("#pr").onclick = () => printHtml(`<img src="../logo-black.png" alt="" class="plogo"><h1>Praxis-Schlüssel für den Chat</h1><p class="secret">${C.group(sec, 5)}</p><p>Erstellt am ${de(Date.now())}. Vertraulich aufbewahren, nicht am PC anheften und nicht per E-Mail verschicken.</p>`);
    $("#ok").onchange = e => { $("#go").disabled = !e.target.checked; };
    $("#go").onclick = async () => {
      $("#go").disabled = true;
      try {
        const k = await C.practiceKey(sec), c = await C.encJson(k, { ok: 1 }, "check");
        await api("POST", "chat_config", { check_iv: c.iv, check_text: c.body });
        await kv.set("practice", k); S.key = k; await enter();
      } catch (e) { $("#er").textContent = "Das hat nicht geklappt. " + e.message; $("#go").disabled = false; }
    };
  }
  function renderUnlock(cfg) {
    frame(`<h1>Praxis-Schlüssel eingeben</h1><p>Dieser PC kennt den Schlüssel noch nicht. Ihr findet ihn auf eurem Ausdruck.</p>
      <form id="f"><label class="field">Praxis-Schlüssel<input id="k" class="codeinput" autocomplete="off" maxlength="40" placeholder="XXXXX XXXXX …"></label>
      <div class="error" id="er" role="alert"></div><button class="btn btn-block">Postfach öffnen</button></form><button class="link" id="out">Abmelden</button>`);
    $("#out").onclick = logout;
    $("#f").onsubmit = async e => {
      e.preventDefault(); const k = await C.practiceKey($("#k").value);
      try { await C.decJson(k, cfg.check_iv, cfg.check_text, "check"); } catch { $("#er").textContent = "Dieser Schlüssel passt nicht. Bitte nochmal prüfen."; return; }
      await kv.set("practice", k); S.key = k; await enter();
    };
  }
  async function logout() { ls.del("ses"); S.ses = null; S.key = null; S.demo = false; location.hash = ""; closeDoc(); renderLogin(); }

  // ---------- Daten abgleichen ----------
  let syncing = false;
  async function sync() {
    if (S.demo || syncing || !S.key) return false;
    syncing = true; let changed = false;
    try {
      const [pts, ths] = await Promise.all([api("GET", "patients?select=id,display_name,access_code&archived=eq.false&order=display_name.asc"), api("GET", "chat_threads?select=*")]);
      const sig = JSON.stringify([pts, ths]); if (sig !== S.sig) { S.sig = sig; changed = true; }
      S.patients = pts;
      const old = S.threads; S.threads = {}; for (const t of ths) S.threads[t.patient_id] = Object.assign(old[t.patient_id]?.wrapped_iv === t.wrapped_iv ? old[t.patient_id] : {}, t);
      for (const pid of Object.keys(S.msgs)) if (!S.threads[pid]) delete S.msgs[pid];
      for (; ;) {
        const rows = await api("GET", `chat_messages?select=seq,id,patient_id,sender,iv,body,file_id,filed_at,created_at,chat_files(parts)&seq=gt.${S.last}&order=seq.asc&limit=200`);
        for (const m of rows) {
          S.last = m.seq; if (!S.threads[m.patient_id]) continue; changed = true;
          let p = null; try { p = await C.decJson(await threadKey(m.patient_id), m.iv, m.body, `${m.id}|${m.sender}`); } catch { /* bleibt unlesbar */ }
          const list = S.msgs[m.patient_id] ||= [], o = { seq: m.seq, id: m.id, pid: m.patient_id, sender: m.sender, at: m.created_at, file: m.file_id, parts: m.chat_files?.parts || 0, filed: m.filed_at, p };
          const i = list.findIndex(x => x.id === m.id); if (i >= 0) list[i] = Object.assign(list[i], o, { state: null }); else list.push(o);
          if (S.loaded && m.sender === "patient") notify();
        }
        if (rows.length < 200) break;
      }
      // Übernahmen von anderen Praxis-PCs
      for (const x of await api("GET", "chat_messages?select=id,patient_id,filed_at&filed_at=not.is.null&order=filed_at.desc&limit=50")) {
        const m = (S.msgs[x.patient_id] || []).find(y => y.id === x.id); if (m && !m.filed) { m.filed = x.filed_at; changed = true; }
      }
    } finally { syncing = false; }
    return changed;
  }
  async function threadKey(pid) {
    const t = S.threads[pid]; if (t.k) return t.k;
    const slot = `pk|${pid}|${t.wrapped_iv}`; t.k = await kv.get(slot).catch(() => null);
    if (!t.k) { t.k = await C.patientKey(await threadSecret(pid), patient(pid).access_code); kv.set(slot, t.k).catch(() => { }); }
    return t.k;
  }
  const threadSecret = async pid => (await C.decJson(S.key, S.threads[pid].wrapped_iv, S.threads[pid].wrapped_key, `wrap|${pid}`)).k;
  async function threadMeta(pid) { const t = S.threads[pid]; if (S.demo) return t.demoMeta || {}; if (!t?.meta) return {}; return C.decJson(S.key, t.meta_iv, t.meta, `meta|${pid}`).catch(() => ({})); }
  setInterval(async () => { if (S.loaded && !S.demo && S.key) try { if (await sync()) { renderAll(); } offline(false); } catch { offline(true); } }, 5000);
  const offline = on => { const el = $("#off"); if (el) el.hidden = !on; };

  function notify() {
    if (document.hasFocus() || !("Notification" in window) || Notification.permission !== "granted") return;
    const n = new Notification("Praxis-Postfach", { body: "Es ist eine neue Nachricht da.", icon: "../icon-192.png", tag: "praxis-postfach" });   // ohne Namen, weil die Meldung auf dem Bildschirm steht
    n.onclick = () => { window.focus(); n.close(); };
  }

  // ---------- Hilfen ----------
  const patient = pid => S.patients.find(p => p.id === pid);
  const unread = pid => (S.msgs[pid] || []).filter(m => m.sender === "patient" && m.seq > (S.threads[pid]?.staff_seen || 0)).length;
  const lastMsg = pid => (S.msgs[pid] || []).at(-1);
  const docs = () => Object.values(S.msgs).flat().filter(m => m.sender === "patient" && m.p?.mime && patient(m.pid));
  const newDocs = () => docs().filter(m => !m.filed && (m.file || m.blob));
  const preview = m => !m ? "" : !m.p ? "Nicht lesbar" : (m.sender === "praxis" ? "Wir: " : "") + (m.p.mime ? C.KINDS[m.p.kind] || "Dokument" : m.p.text);
  let toastT; function toast(t) { const el = $("#toast"); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 4500); }
  function printHtml(html) { $("#print").innerHTML = html; const im = $$("#print img"); Promise.all(im.map(i => i.decode().catch(() => { }))).then(() => { document.body.classList.add("printing"); window.print(); document.body.classList.remove("printing"); }); }
  function openDlg(html) { dlg.innerHTML = `<button class="sheet-close" aria-label="Schließen">✕</button>${html}`; $(".sheet-close", dlg).onclick = () => dlg.close(); if (!dlg.open) dlg.showModal(); }
  dlg.addEventListener("close", () => { dlg.innerHTML = ""; });

  // ---------- Rahmen ----------
  function renderShell() {
    app.innerHTML = `<header class="top"><img src="../wordmark-white.png" alt="Köhler"><nav>
        <button data-v="chats">Unterhaltungen<b class="badge" id="bC" hidden></b></button><button data-v="docs">Dokumente<b class="badge" id="bD" hidden></b></button>
        <button data-v="paper">Papier einlesen</button><button data-v="settings">Einstellungen</button></nav><span id="off" hidden>Keine Verbindung</span></header>
      ${S.demo ? '<p class="strip">Demo mit Beispieldaten. Nichts wird gespeichert oder übertragen.</p>' : CFG.CHAT_TEST ? '<p class="strip"><b>Testbetrieb.</b> Bitte nur mit Testpatienten und Beispieldokumenten arbeiten.</p>' : ""}
      <div class="work" id="work"></div>`;
    $$("[data-v]").forEach(b => b.onclick = () => { S.view = b.dataset.v; closeDoc(); renderWork(); });
    renderWork();
  }
  function renderAll() {
    const n = Object.keys(S.threads).reduce((s, pid) => s + (patient(pid) ? unread(pid) : 0), 0), d = newDocs().length;
    for (const [id, v] of [["#bC", n], ["#bD", d]]) { const el = $(id); if (el) { el.hidden = !v; el.textContent = v; } }
    document.title = (n ? `(${n}) ` : "") + "Praxis-Postfach · Köhler";
    if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => { });
    if (S.view === "chats") { renderList(); renderThread(); } else if (S.view === "docs") renderDocList();
  }
  function renderWork() {
    $$("[data-v]").forEach(b => b.setAttribute("aria-current", b.dataset.v === S.view ? "page" : "false"));
    const w = $("#work");
    if (S.view === "chats") {
      w.className = "work chats"; w.innerHTML = `<aside class="side"><div class="side-top"><input id="q" type="search" placeholder="Patient suchen" aria-label="Patient suchen"><div class="tabs" style="--n:2"><button data-f="open">Offen</button><button data-f="all">Alle Patienten</button></div></div><ul class="rows" id="rows"></ul></aside><section class="mid" id="mid"></section><section class="viewer" id="viewer" hidden></section>`;
      const q = $("#q"); q.value = S.q; q.oninput = () => { S.q = q.value; renderList(); };
      $$("[data-f]").forEach(b => b.onclick = () => { S.filter = b.dataset.f; renderList(); });
      S.threadSig = null;
    } else if (S.view === "docs") {
      w.className = "work docs"; w.innerHTML = `<aside class="side"><div class="side-top"><div class="tabs" style="--n:2"><button data-d="new">Neu</button><button data-d="all">Alle</button></div></div><ul class="rows" id="rows"></ul></aside><section class="viewer" id="viewer"><p class="center">Wähle links ein Dokument.</p></section>`;
      $$("[data-d]").forEach(b => b.onclick = () => { S.docFilter = b.dataset.d; renderDocList(); });
    } else if (S.view === "paper") renderPaper(w); else renderSettings(w);
    renderAll();
  }

  // ---------- Unterhaltungen ----------
  function renderList() {
    $$("[data-f]").forEach(b => b.setAttribute("aria-current", b.dataset.f === S.filter));
    const q = S.q.trim().toLowerCase();
    let list = S.patients.filter(p => p.display_name.toLowerCase().includes(q));
    if (S.filter === "open" && !q) list = list.filter(p => S.threads[p.id] && (unread(p.id) || (!S.threads[p.id].done && lastMsg(p.id)) || p.id === S.sel));
    list.sort((a, b) => (lastMsg(b.id)?.seq || 0) - (lastMsg(a.id)?.seq || 0) || a.display_name.localeCompare(b.display_name, "de"));
    $("#rows").innerHTML = list.map(p => {
      const m = lastMsg(p.id), n = unread(p.id), t = S.threads[p.id];
      return `<li><button data-p="${p.id}" aria-current="${p.id === S.sel}" class="${n ? "new" : ""}"><span class="r1"><b>${esc(p.display_name)}</b><small>${m ? short(m.at) : ""}</small></span><span class="r2"><span>${esc(t ? preview(m) || "Noch keine Nachricht" : "Chat noch nicht eingerichtet")}</span>${n ? `<b class="badge">${n}</b>` : t?.done ? "<small>Erledigt</small>" : ""}</span></button></li>`;
    }).join("") || `<li class="empty">${!S.loaded ? "Wird geladen …" : S.filter === "open" && !q ? "Alles erledigt. Unter „Alle Patienten“ richtest du neue Chats ein." : "Kein Patient gefunden."}</li>`;
    $$("[data-p]").forEach(b => b.onclick = () => { S.sel = b.dataset.p; S.threadSig = null; closeDoc(); renderAll(); $("#msg")?.focus(); });
  }

  function renderThread() {
    const mid = $("#mid"), p = patient(S.sel), t = p && S.threads[p.id];
    if (!p) { S.threadSig = null; mid.innerHTML = '<p class="center">Wähle links eine Unterhaltung.</p>'; return; }
    const list = S.msgs[p.id] || [], sig = JSON.stringify([p.id, !!t, t?.done, t?.patient_seen, list.map(m => [m.id, m.state, m.progress, m.filed, m.file])]);
    if (sig !== S.threadSig) {
      const fresh = !S.threadSig || !S.threadSig.startsWith(`["${p.id}",${!!t}`); S.threadSig = sig;
      if (!t) {
        mid.innerHTML = `<div class="setup"><h2>${esc(p.display_name)}</h2><p>Für diesen Patienten ist noch kein Chat eingerichtet. Er bekommt dafür einen eigenen QR-Code, den er einmal mit seinem Handy scannt.</p><button class="btn" id="mk">Chat einrichten</button></div>`;
        $("#mk").onclick = () => createThread(p.id); return;
      }
      if (fresh) {
        mid.innerHTML = `<header class="th"><h2>${esc(p.display_name)}</h2><div><button class="btn ghost" id="qr">QR-Code</button><button class="btn ghost" id="done"></button><button class="btn ghost" id="more" aria-label="Weitere Aktionen">…</button></div></header>
          <div class="scroll" id="scroll"><ol class="msgs" id="msgs"></ol></div>
          <form class="write" id="write"><div class="quick"><select id="rep" aria-label="Textbaustein einfügen"><option value="">Textbaustein einfügen</option>${ls.get("replies", REPLIES).map(r => `<option>${esc(r)}</option>`).join("")}</select></div>
          <div class="wr"><button type="button" class="cbtn" id="att" aria-label="Datei anhängen">${icon.clip}</button><textarea id="msg" rows="2" maxlength="2000" placeholder="Nachricht an ${esc(p.display_name)}. Enter sendet, Umschalt+Enter macht eine neue Zeile."></textarea><button class="btn">Senden</button></div>
          <input type="file" id="file" accept="application/pdf,image/jpeg,image/png" hidden></form>`;
        const tx = $("#msg"); tx.value = S.drafts[p.id] || ""; tx.oninput = () => { S.drafts[p.id] = tx.value; };
        const go = () => { const x = tx.value.trim(); if (x) { tx.value = S.drafts[p.id] = ""; send(p.id, { text: x }); } };
        tx.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } };
        $("#write").onsubmit = e => { e.preventDefault(); go(); };
        $("#rep").onchange = e => { if (e.target.value) { tx.value = (tx.value ? tx.value.trimEnd() + " " : "") + e.target.value; S.drafts[p.id] = tx.value; e.target.value = ""; tx.focus(); } };
        $("#att").onclick = () => $("#file").click(); $("#file").onchange = e => { [...e.target.files].forEach(f => sendFile(p.id, f)); e.target.value = ""; };
        mid.ondragover = e => { e.preventDefault(); mid.classList.add("drop"); }; mid.ondragleave = e => { if (!mid.contains(e.relatedTarget)) mid.classList.remove("drop"); };
        mid.ondrop = e => { e.preventDefault(); mid.classList.remove("drop"); if (S.threads[S.sel]) [...e.dataTransfer.files].forEach(f => sendFile(S.sel, f)); };
        $("#qr").onclick = () => showQr(p.id); $("#more").onclick = () => moreMenu(p.id);
        $("#done").onclick = async () => { const v = !S.threads[p.id].done; await patchThread(p.id, { done: v }); if (v && S.filter === "open") S.sel = null; renderAll(); };
      }
      $("#done").textContent = t.done ? "Wieder öffnen" : "Erledigt";
      const box = $("#msgs"), sc = $("#scroll"), end = fresh || sc.scrollHeight - sc.scrollTop - sc.clientHeight < 140;
      box.innerHTML = list.map(m => bubble(m, t)).join("") || '<li class="center">Noch keine Nachrichten. Zeig dem Patienten seinen QR-Code, dann kann es losgehen.</li>';
      $$("[data-doc]", box).forEach(b => b.onclick = () => openDoc(list.find(m => m.id === b.dataset.doc)));
      $$("[data-retry]", box).forEach(b => b.onclick = () => deliver(list.find(m => m.id === b.dataset.retry)));
      if (end) sc.scrollTop = sc.scrollHeight;
    }
    const top = Math.max(0, ...list.filter(m => m.sender === "patient").map(m => m.seq));
    if (t && top > t.staff_seen && document.visibilityState === "visible" && document.hasFocus()) patchThread(p.id, { staff_seen: top }).then(renderAll, () => { });
  }
  window.addEventListener("focus", () => { if (S.loaded) renderAll(); });

  function bubble(m, t) {
    const p = m.p; if (!p) return `<li class="msg ${m.sender}"><div class="bub">Diese Nachricht lässt sich nicht entschlüsseln.</div></li>`;
    const gone = p.mime && !m.file && !m.blob;
    const st = m.state === "senden" ? `Wird gesendet${m.progress ? `, ${Math.round(m.progress * 100)} %` : ""}` : m.state === "fehler" ? "Nicht gesendet" : m.sender === "praxis" ? (m.seq <= t.patient_seen ? "Gelesen" : "Gesendet") : m.filed ? "In der Akte" : "";
    return `<li class="msg ${m.sender}"><div class="bub">${p.mime ? `<button class="att" data-doc="${esc(m.id)}" ${gone ? "disabled" : ""}>${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : `<i>${icon.doc}</i>`}<span><b>${esc(C.KINDS[p.kind] || "Dokument")}</b><small>${gone ? "In der Akte, hier gelöscht" : [p.pages ? (p.pages === 1 ? "1 Seite" : p.pages + " Seiten") : esc(p.name || ""), p.size ? C.sizeText(p.size) : ""].filter(Boolean).join(", ")}</small></span></button>` : ""}${p.text ? `<p>${esc(p.text).replace(/\n/g, "<br>")}</p>` : ""}</div><small class="when">${when(m.at)}${st ? `, ${st}` : ""}${m.state === "fehler" ? ` <button class="link" data-retry="${esc(m.id)}">Nochmal senden</button>` : ""}</small></li>`;
  }

  async function patchThread(pid, o) { Object.assign(S.threads[pid], o); S.sig = null; if (!S.demo) await api("PATCH", `chat_threads?patient_id=eq.${pid}`, o); }

  async function createThread(pid) {
    try {
      if (S.demo) { S.threads[pid] = { patient_id: pid, done: false, staff_seen: 0, patient_seen: 0, demoSecret: C.newSecret(16) }; }
      else {
        const w = await C.encJson(S.key, { k: C.newSecret(16) }, `wrap|${pid}`);
        await api("POST", "chat_threads", { patient_id: pid, wrapped_iv: w.iv, wrapped_key: w.body }); await sync();
      }
      renderAll(); showQr(pid);
    } catch (e) { toast("Der Chat konnte nicht eingerichtet werden. " + e.message); }
  }
  async function showQr(pid) {
    const p = patient(pid), sec = S.demo ? S.threads[pid].demoSecret || "DEMODEMODEMODEMO" : await threadSecret(pid);
    const link = `${new URL("../", location.href.split("#")[0]).href}#c=${p.access_code}&k=${sec}`;
    const q = window.qrcode(0, "M"); q.addData(link); q.make(); const svg = q.createSvgTag({ cellSize: 5, margin: 10, scalable: true });
    const codes = `<dl class="codes"><div><dt>Zugangscode</dt><dd>${C.group(p.access_code)}</dd></div><div><dt>Chat-Schlüssel</dt><dd>${C.group(sec)}</dd></div></dl>`;
    openDlg(`<h2>Zugang für ${esc(p.display_name)}</h2><div class="qr">${svg}</div><p>Mit der Handykamera scannen, dann öffnet sich die App mit dem Chat.</p>${codes}<p class="small">Wer diesen Code hat, kann mitlesen. Bitte nur persönlich zeigen oder mitgeben.</p><button class="btn btn-block" id="pq">Zettel drucken</button>`);
    $("#pq").onclick = () => printHtml(`<img src="../logo-black.png" alt="" class="plogo"><h1>Deine Knie-Reha-App</h1><div class="qr">${svg}</div><ol><li>QR-Code mit der Handykamera scannen.</li><li>Im Browser-Menü „Zum Startbildschirm“ wählen.</li><li>Fragt die App nach einem Code, gib diese beiden ein:</li></ol>${codes}<p>Bewahre den Zettel sicher auf. Wer ihn hat, kann deinen Chat lesen.</p>`);
  }
  function moreMenu(pid) {
    const p = patient(pid);
    openDlg(`<h2>${esc(p.display_name)}</h2><p>Löscht alle Nachrichten und Dateien dieses Chats, auch auf dem Handy des Patienten. Das lässt sich nicht rückgängig machen. In THEORG abgelegte Dokumente bleiben dort.</p><button class="btn ghost btn-block" id="del">Chat löschen</button>`);
    let armed = false;
    $("#del").onclick = async e => {
      if (!armed) { armed = true; e.target.textContent = "Wirklich endgültig löschen?"; e.target.classList.remove("ghost"); return; }
      try { if (!S.demo) await api("DELETE", `chat_threads?patient_id=eq.${pid}`); delete S.threads[pid]; delete S.msgs[pid]; dlg.close(); closeDoc(); renderAll(); toast("Der Chat ist gelöscht."); } catch (x) { toast(x.message); }
    };
  }

  // ---------- Senden ----------
  function sendFile(pid, f) {
    if (!C.TYPES[f.type]) return toast("Möglich sind PDF, JPG und PNG.");
    if (f.size > C.MAX_FILE) return toast("Die Datei ist zu groß. Möglich sind bis 12 MB.");
    send(pid, { kind: "datei", name: f.name.slice(0, 80), mime: f.type, size: f.size }, f);
  }
  function send(pid, p, blob) {
    const m = { id: C.uuid(), pid, sender: "praxis", at: new Date().toISOString(), p: { v: 1, ...p }, blob, seq: S.last + .5, state: "senden", progress: 0 };
    (S.msgs[pid] ||= []).push(m); renderAll(); return deliver(m);
  }
  async function deliver(m) {
    m.state = "senden"; renderAll();
    try {
      if (S.demo) { await new Promise(r => setTimeout(r, 400)); m.seq = ++S.last; m.state = null; renderAll(); return; }
      const k = await threadKey(m.pid); let file = null;
      if (m.blob) {
        if (!m.enc) { m.fileId = C.uuid(); m.enc = await C.encFile(k, m.blob, m.fileId); m.p.fiv = m.enc.iv; m.next = -1; }
        if (m.next < 0) { await api("POST", "chat_files", { id: m.fileId, patient_id: m.pid, parts: m.enc.parts.length }); m.next = 0; }
        for (; m.next < m.enc.parts.length; m.next++) { await api("POST", "chat_file_parts", { file_id: m.fileId, n: m.next, data: m.enc.parts[m.next] }); m.progress = (m.next + 1) / m.enc.parts.length; renderAll(); }
        file = m.fileId;
      }
      const e = await C.encJson(k, m.p, `${m.id}|praxis`);
      await api("POST", "chat_messages", { id: m.id, patient_id: m.pid, sender: "praxis", iv: e.iv, body: e.body, file_id: file });
      m.enc = null; m.state = null; m.file = file; await sync(); renderAll();
    } catch { m.state = "fehler"; renderAll(); }
  }

  // ---------- Dokumente ----------
  function renderDocList() {
    $$("[data-d]").forEach(b => b.setAttribute("aria-current", b.dataset.d === S.docFilter));
    const list = (S.docFilter === "new" ? newDocs() : docs()).sort((a, b) => b.seq - a.seq);
    $("#rows").innerHTML = list.map(m => `<li><button data-m="${m.id}" aria-current="${m.id === S.doc?.id}" class="${m.filed ? "" : "new"}"><span class="docrow">${m.p.thumb ? `<img src="${esc(m.p.thumb)}" alt="">` : `<i>${icon.doc}</i>`}<span><b>${esc(C.KINDS[m.p.kind] || "Dokument")}</b><span>${esc(patient(m.pid).display_name)}</span><small>${when(m.at)}${m.filed ? ", in der Akte" : ""}</small></span></span></button></li>`).join("") || `<li class="empty">${S.docFilter === "new" ? "Keine neuen Dokumente." : "Noch keine Dokumente."}</li>`;
    $$("[data-m]").forEach(b => b.onclick = () => { openDoc(docs().find(m => m.id === b.dataset.m)); renderDocList(); });
  }
  async function fetchFile(m) {
    if (m.blob) return m.blob;
    const parts = [];
    for (let n = 0; n < m.parts; n++) parts.push((await api("GET", `chat_file_parts?select=data&file_id=eq.${m.file}&n=eq.${n}`))[0].data);
    return m.blob = await C.decFile(await threadKey(m.pid), m.p.fiv, parts, m.file, C.TYPES[m.p.mime] ? m.p.mime : "application/octet-stream");
  }
  let docUrl = null;
  function closeDoc() { if (docUrl) URL.revokeObjectURL(docUrl); docUrl = null; S.doc = null; const v = $("#viewer"); if (v) { if (S.view === "docs") v.innerHTML = '<p class="center">Wähle links ein Dokument.</p>'; else { v.hidden = true; v.innerHTML = ""; $("#work").classList.remove("with-doc"); } } }
  async function openDoc(m) {
    const v = $("#viewer"); if (!v || !m) return;
    if (docUrl) URL.revokeObjectURL(docUrl); docUrl = null; S.doc = m;
    v.hidden = false; if (S.view === "chats") $("#work").classList.add("with-doc");
    if (!m.file && !m.blob) { v.innerHTML = '<p class="center">Die Datei wurde nach der Übernahme in die Akte hier gelöscht.</p>'; return; }
    v.innerHTML = '<p class="center">Dokument wird entschlüsselt …</p>';
    let b; try { b = await fetchFile(m); } catch { if (S.doc === m) v.innerHTML = '<p class="center">Das Dokument lässt sich gerade nicht laden.</p>'; return; }
    if (S.doc !== m) return;
    docUrl = URL.createObjectURL(b); const name = fileName(m), pdf = b.type === "application/pdf";
    v.innerHTML = `<header class="dh"><div><h3>${esc(C.KINDS[m.p.kind] || "Dokument")}</h3><small>${esc(patient(m.pid)?.display_name)}, ${when(m.at)}</small></div>${S.view === "chats" ? '<button class="sheet-close" id="dx" aria-label="Dokument schließen">✕</button>' : ""}</header>
      <div class="show">${pdf ? `<iframe src="${docUrl}#navpanes=0&view=FitH" title="${esc(name)}"></iframe>` : `<img src="${docUrl}" alt="${esc(name)}">`}</div>
      <footer class="df"><button class="btn" id="th">${m.filed ? "Nochmal in THEORG ablegen" : "In THEORG ablegen"}</button><a class="btn ghost" href="${docUrl}" download="${esc(name)}">Herunterladen</a>${m.sender === "patient" ? `<button class="btn ghost" id="fl">${m.filed ? "Als neu markieren" : "Als erledigt markieren"}</button>` : ""}</footer>`;
    if ($("#dx")) $("#dx").onclick = closeDoc;
    $("#th").onclick = () => fileDialog({ blob: b, kind: m.p.kind, date: new Date(m.at), pid: m.pid, msg: m });
    if ($("#fl")) $("#fl").onclick = async () => { await setFiled(m, !m.filed); openDoc(m); };
  }
  const fileName = m => `${C.KINDS[m.p.kind] || "Dokument"} ${patient(m.pid)?.display_name || ""} ${de(m.at)}.${(C.TYPES[m.p.mime] || "PDF").toLowerCase()}`.replace(/[^\p{L}\p{N} ._-]/gu, "");
  async function setFiled(m, on) {
    const at = on ? new Date().toISOString() : null;
    try { if (!S.demo) await api("PATCH", `chat_messages?id=eq.${m.id}`, { filed_at: at }); m.filed = at; renderAll(); } catch (e) { toast(e.message); }
  }

  // ---------- Ablage in THEORG ----------
  async function pickDir() {
    try { S.dir = await window.showDirectoryPicker({ id: "thedex", mode: "readwrite" }); await kv.set("dir", S.dir).catch(() => { }); return true; } catch { return false; }
  }
  async function fileDialog({ blob, kind, date, pid, msg, onDone }) {
    const meta = pid && S.threads[pid] ? await threadMeta(pid) : {};
    openDlg(`<h2>In THEORG ablegen</h2><p>THEORG ordnet das Dokument über Name und Geburtsdatum zu. Bitte genau so schreiben wie in THEORG.</p>
      <form id="tf"><div class="two"><label class="field">Nachname<input id="tl" required autocomplete="off" value="${esc(meta.last || "")}"></label><label class="field">Vorname<input id="tn" required autocomplete="off" value="${esc(meta.first || "")}"></label></div>
      <div class="two"><label class="field">Geburtsdatum<input id="tb" type="date" required max="${new Date().toISOString().slice(0, 10)}" value="${esc(meta.birth || "")}"></label><label class="field">Bezeichnung<input id="td" required maxlength="80" value="${esc(`${C.KINDS[kind] || "Dokument"} vom ${de(date)}`)}"></label></div>
      ${pid ? '<label class="chk"><input type="checkbox" id="tr" checked> Name und Geburtsdatum für diesen Patienten merken (verschlüsselt)</label>' : ""}
      <div class="folder" id="fo"></div><div class="error" id="te" role="alert"></div><button class="btn btn-block" id="tg">Ablegen</button></form>`);
    const paintDir = async () => {
      const fo = $("#fo"); if (!fo) return;
      if (!T.supported) { fo.innerHTML = "<p>Dieser Browser kann nicht direkt in den THEORG-Ordner schreiben. Bitte Chrome oder Edge benutzen.</p>"; $("#tg").disabled = true; return; }
      fo.innerHTML = S.dir ? `<p>Ordner: <b>${esc((await T.target(S.dir).catch(() => ({ path: S.dir.name }))).path)}</b></p><button type="button" class="link" id="pd">Ändern</button>` : '<p>Wähle einmal den THEDEX-Ordner von THEORG. Zum Ausprobieren geht jeder leere Ordner.</p><button type="button" class="btn ghost" id="pd">Ordner wählen</button>';
      $("#pd").onclick = async () => { if (await pickDir()) paintDir(); }; $("#tg").disabled = !S.dir;
    };
    await paintDir();
    $("#tf").onsubmit = async e => {
      e.preventDefault(); const er = $("#te"), g = $("#tg"); er.textContent = ""; g.disabled = true;
      const d = { last: $("#tl").value.trim(), first: $("#tn").value.trim(), birth: $("#tb").value, description: $("#td").value.trim(), date, verification: ls.get("verification", "") };
      try {
        if (S.dir.queryPermission && await S.dir.queryPermission({ mode: "readwrite" }) !== "granted" && await S.dir.requestPermission({ mode: "readwrite" }) !== "granted") throw new Error("Der Browser darf nicht in den Ordner schreiben. Bitte erlauben.");
        const r = await T.deliver(S.dir, blob, C.TYPES[blob.type] || "PDF", d);
        if (pid && S.threads[pid] && $("#tr")?.checked) {
          const v = { last: d.last, first: d.first, birth: d.birth };
          if (S.demo) S.threads[pid].demoMeta = v; else { const m = await C.encJson(S.key, v, `meta|${pid}`); await patchThread(pid, { meta_iv: m.iv, meta: m.body }); }
        }
        dlg.close(); toast(`Abgelegt in ${r.path} als ${r.file}.`);
        if (msg?.sender === "patient") { await setFiled(msg, true); openDoc(msg); } onDone?.();
      } catch (x) { er.textContent = x.name === "NotFoundError" ? "Der Ordner ist nicht erreichbar. Bitte neu wählen." : x.message; g.disabled = false; }
    };
  }

  // ---------- Papier einlesen ----------
  function renderPaper(w) {
    w.className = "work page"; w.innerHTML = `<div class="col"><h2>Papier einlesen</h2><p>Für Rezepte und Befunde, die am Tresen abgegeben werden. Das Dokument geht direkt von diesem PC in THEORG und nicht über die Cloud.</p>
      <div class="dropzone" id="dz"><b>PDF oder Fotos hierher ziehen</b><span>zum Beispiel aus dem Ordner eures Scanners</span><button class="btn" id="pb">Dateien wählen</button><input type="file" id="pf" accept="application/pdf,image/*" multiple hidden></div>
      <label class="field">Art des Dokuments<select id="pk"><option value="rezept">Rezept</option><option value="befund">Befund</option><option value="datei">Anderes Dokument</option></select></label></div>`;
    const take = files => {
      const f = [...files], kind = $("#pk").value; if (!f.length) return;
      const file = blob => fileDialog({ blob, kind, date: new Date() });
      if (f[0].type === "application/pdf") return file(new Blob([f[0]], { type: "application/pdf" }));
      const im = f.filter(x => x.type.startsWith("image/")); if (!im.length) return toast("Möglich sind PDF und Bilder.");
      window.Scan.open({ files: im, title: C.KINDS[kind], action: "Weiter", onDone: file });
    };
    const z = $("#dz"); $("#pb").onclick = () => $("#pf").click(); $("#pf").onchange = e => { take(e.target.files); e.target.value = ""; };
    z.ondragover = e => { e.preventDefault(); z.classList.add("drop"); }; z.ondragleave = () => z.classList.remove("drop"); z.ondrop = e => { e.preventDefault(); z.classList.remove("drop"); take(e.dataTransfer.files); };
  }

  // ---------- Einstellungen ----------
  function renderSettings(w) {
    const np = "Notification" in window ? Notification.permission : "denied";
    w.className = "work page"; w.innerHTML = `<div class="col"><h2>Einstellungen</h2>
      <section class="block"><h4>Übergabe an THEORG</h4><p>Über die Schnittstelle THEDEX. Ordner: <b id="sd">${S.dir ? esc(S.dir.name) : "noch nicht gewählt"}</b></p>${T.supported ? '<button class="btn ghost" id="sp">THEDEX-Ordner wählen</button>' : "<p>Bitte Chrome oder Edge benutzen, dieser Browser kann nicht in Ordner schreiben.</p>"}
        <label class="field">Vierstellige Kennung von SOVDWAER (kostenlos, einmal anfragen)<input id="sv" maxlength="8" value="${esc(ls.get("verification", ""))}"></label>
        <p class="small">In der Datei THEDEX.INI muss unter [THEDEX-Providers] diese Zeile stehen: <code>${T.iniLine}</code></p></section>
      <section class="block"><h4>Meldungen</h4><p>${np === "granted" ? "Neue Nachrichten werden auf diesem PC gemeldet." : np === "default" ? "Dieser PC kann neue Nachrichten melden, solange das Postfach geöffnet ist." : "Meldungen sind in diesem Browser gesperrt. Ihr könnt sie in den Website-Einstellungen erlauben."}</p>${np === "default" ? '<button class="btn ghost" id="sn">Meldungen einschalten</button>' : ""}</section>
      <section class="block"><h4>Textbausteine</h4><label class="field">Eine Zeile je Baustein<textarea id="sr" rows="7">${esc(ls.get("replies", REPLIES).join("\n"))}</textarea></label></section>
      <section class="block"><h4>Dieser PC</h4><p>${S.demo ? "Demo" : `Angemeldet als ${esc(S.ses?.email)}.`} Der Praxis-Schlüssel ist auf diesem PC gespeichert und lässt sich nicht auslesen. Für weitere PCs braucht ihr euren Ausdruck.</p><div class="btns"><button class="btn ghost" id="so">Abmelden</button><button class="btn ghost" id="sf">Abmelden und Schlüssel vom PC löschen</button></div></section></div>`;
    if ($("#sp")) $("#sp").onclick = async () => { if (await pickDir()) renderSettings(w); };
    $("#sv").oninput = e => ls.set("verification", e.target.value.trim());
    if ($("#sn")) $("#sn").onclick = async () => { await Notification.requestPermission(); renderSettings(w); };
    $("#sr").oninput = e => ls.set("replies", e.target.value.split("\n").map(x => x.trim()).filter(Boolean));
    $("#so").onclick = logout;
    $("#sf").onclick = async e => { if (e.target.dataset.a) { await kv.clear().catch(() => { }); logout(); } else { e.target.dataset.a = 1; e.target.textContent = "Ausdruck vorhanden? Dann nochmal klicken"; } };
  }

  // ---------- Demo ----------
  async function sample(kind) {
    const c = document.createElement("canvas"); c.width = 1240; c.height = 1754; const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.fillRect(0, 0, 1240, 1754); x.fillStyle = "#222"; x.font = "700 56px 'Barlow Condensed', sans-serif"; x.fillText(kind === "rezept" ? "Heilmittelverordnung" : "OP-Bericht", 100, 160);
    x.font = "400 30px Barlow, sans-serif"; (kind === "rezept" ? ["Beispiel, kein echtes Rezept", "", "Patient: Mia Muster, geb. 14.03.1995", "Diagnose: Zustand nach Kreuzbandplastik links", "Heilmittel: Krankengymnastik, 6 Einheiten", "Ergänzend: Manuelle Lymphdrainage 30 Minuten"] : ["Beispiel, kein echter Befund", "", "Patient: Ben Beispiel, geb. 02.09.1988", "Eingriff: Kreuzbandplastik rechts, Innenmeniskusnaht", "Nachbehandlung: Teilbelastung 4 Wochen", "Orthese 0-0-90 für 6 Wochen"]).forEach((t, i) => x.fillText(t, 100, 280 + i * 62));
    x.save(); x.translate(250, 1300); x.rotate(-.35); x.fillStyle = "rgba(0,0,0,.09)"; x.font = "800 230px 'Barlow Condensed', sans-serif"; x.fillText("BEISPIEL", 0, 0); x.restore();
    return { blob: await window.Scan.toPdf([c]), thumb: C.thumb(c, c.width, c.height) };
  }
  async function startDemo() {
    await Promise.all(["700 20px 'Barlow Condensed'", "800 20px 'Barlow Condensed'", "400 20px Barlow"].map(f => document.fonts.load(f))).catch(() => { });
    const ago = h => new Date(Date.now() - h * 36e5).toISOString(), [r, b] = [await sample("rezept"), await sample("befund")];
    const f = (kind, s) => ({ p: { kind, name: C.KINDS[kind] + ".pdf", mime: "application/pdf", pages: 1, size: s.blob.size, thumb: s.thumb }, blob: s.blob });
    Object.assign(S, {
      demo: true, loaded: true, view: "chats", sel: "d1", last: 9, dir: null, drafts: {},
      patients: [{ id: "d1", display_name: "Mia", access_code: "DEMO3MIA9XYZ" }, { id: "d2", display_name: "Ben", access_code: "DEMO7BEN4KLM" }, { id: "d3", display_name: "Alex", access_code: "DEMO2ALEX7KQ" }, { id: "d4", display_name: "Lena", access_code: "DEMO5LENA8PQ" }],
      threads: { d1: { done: false, staff_seen: 0, patient_seen: 1, demoMeta: { last: "Muster", first: "Mia", birth: "1995-03-14" } }, d2: { done: false, staff_seen: 0, patient_seen: 0, demoMeta: { last: "Beispiel", first: "Ben", birth: "1988-09-02" } }, d3: { done: true, staff_seen: 9, patient_seen: 9 } },
      msgs: {
        d1: [{ seq: 1, id: "a1", pid: "d1", sender: "praxis", at: ago(28), p: { text: "Hallo Mia, schick uns gern dein neues Rezept vorab hier." } }, { seq: 6, id: "a2", pid: "d1", sender: "patient", at: ago(1), ...f("rezept", r) }, { seq: 7, id: "a3", pid: "d1", sender: "patient", at: ago(.95), p: { text: "Hier ist mein Folgerezept. Passt das so?" } }],
        d2: [{ seq: 8, id: "b1", pid: "d2", sender: "patient", at: ago(.4), ...f("befund", b) }],
        d3: [{ seq: 4, id: "c1", pid: "d3", sender: "patient", at: ago(50), p: { text: "Danke, bis Donnerstag!" } }]
      }
    });
    renderShell(); renderAll();
  }

  init();
})();
