// Chat in der Patienten-App. Alles wird auf dem Handy ver- und entschlüsselt (siehe chatcore.js).
"use strict";
window.makeChat = ({ S, CFG, store, rpc, esc, toast, openSheet, closeSheet, SVG, contact, onBadge }) => {
  const C = window.ChatCore;
  const st = { key: null, keyFor: "", enabled: null, list: [], last: 0, filed: new Set(), staffSeen: 0, unread: 0, out: [], bad: false, busy: false, view: null, draft: "", urls: [] };
  const timeText = iso => { const d = new Date(iso), t = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }); return d.toDateString() === new Date().toDateString() ? t : `${d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}, ${t}`; };
  const secretKey = () => "chatkey." + S.code;
  const icon = {
    plus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M4 12h16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>',
    send: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square" stroke-linejoin="miter"/></svg>',
    doc: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2h10l4 4v16H5zM14 2v5h5M8 12h8M8 16h8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter"/></svg>'
  };

  function reset() {
    st.urls.forEach(u => URL.revokeObjectURL(u));
    Object.assign(st, { key: null, keyFor: "", enabled: null, list: [], last: 0, filed: new Set(), staffSeen: 0, unread: 0, out: [], bad: false, draft: "", urls: [] });
  }

  // ---------- Abholen ----------
  async function ensureKey() {
    const sec = store.get(secretKey(), null);
    if (!sec) { st.key = null; return false; }
    if (st.keyFor !== S.code + sec) { st.key = await C.patientKey(sec, S.code); st.keyFor = S.code + sec; st.list = []; st.last = 0; st.bad = false; }
    return true;
  }
  async function poll(seen = false) {
    if (S.demo || !S.code || st.busy) return;
    st.busy = true;
    try {
      const has = await ensureKey();
      const r = await rpc("chat_poll", { p_code: S.code, p_after: st.last, p_seen: seen && has && !st.bad });
      const before = JSON.stringify([st.enabled, st.staffSeen, st.filed.size, st.list.length, st.bad]);
      st.enabled = !!r?.enabled;
      if (st.enabled) {
        st.staffSeen = r.staff_seen; st.filed = new Set(r.filed);
        if (has) for (const m of r.messages) {
          try { st.list.push({ ...m, p: await C.decJson(st.key, m.iv, m.body, `${m.id}|${m.sender}`), body: undefined }); st.bad = false; }
          catch { if (!st.list.some(x => x.p)) st.bad = true; st.list.push({ ...m, p: null, body: undefined }); }
          st.last = Math.max(st.last, m.seq); st.out = st.out.filter(o => o.id !== m.id);
        }
        st.unread = seen && has ? 0 : r.unread;
      }
      onBadge(st.unread);
      if (st.view?.isConnected && before !== JSON.stringify([st.enabled, st.staffSeen, st.filed.size, st.list.length, st.bad])) paint();
    } catch { /* offline: beim nächsten Mal */ } finally { st.busy = false; }
  }
  setInterval(() => { if (document.visibilityState === "visible" && !S.demo && S.code) { if (st.view?.isConnected) poll(true); else if (Date.now() % 60000 < 8000) poll(); } }, 8000);

  // ---------- Senden ----------
  async function send(p, blob) {
    const o = { id: C.uuid(), sender: "patient", at: new Date().toISOString(), p: { v: 1, ...p }, blob, progress: 0, state: "senden" };
    if (blob) o.p.size = blob.size;
    st.out.push(o); paint(true);
    if (S.demo) { setTimeout(() => demoSent(o), 700); return; }
    await deliver(o);
  }
  async function deliver(o) {
    o.state = "senden"; paint();
    try {
      if (!await ensureKey()) throw 0;
      let file = null;
      if (o.blob) {
        if (!o.enc) { o.fileId = C.uuid(); o.enc = await C.encFile(st.key, o.blob, o.fileId); o.p.fiv = o.enc.iv; o.next = 0; }
        for (; o.next < o.enc.parts.length; o.next++) {
          if (!await rpc("chat_file_put", { p_code: S.code, p_file: o.fileId, p_n: o.next, p_total: o.enc.parts.length, p_data: o.enc.parts[o.next] })) throw 0;
          o.progress = (o.next + 1) / o.enc.parts.length; paint();
        }
        file = o.fileId;
      }
      const e = await C.encJson(st.key, o.p, `${o.id}|patient`);
      if (!await rpc("chat_send", { p_code: S.code, p_id: o.id, p_iv: e.iv, p_body: e.body, p_file: file })) throw 0;
      o.state = "gesendet"; o.enc = null; paint(); poll(true);
    } catch { o.state = "fehler"; paint(); }
  }

  // ---------- Dateien ----------
  async function fetchFile(m) {
    if (m.blob) return m.blob;
    const parts = [];
    for (let n = 0; n < m.parts; n++) { const t = await rpc("chat_file_get", { p_code: S.code, p_file: m.file, p_n: n }); if (!t) throw new Error("fehlt"); parts.push(t); }
    return m.blob = await C.decFile(st.key, m.p.fiv, parts, m.file, C.TYPES[m.p.mime] ? m.p.mime : "application/octet-stream");
  }
  async function openFile(m, el) {
    if (!m.blob && !m.file) return toast(S.demo ? "Demo: Hier öffnet sich das Dokument." : "Die Datei wurde nach der Übernahme gelöscht.");
    el.setAttribute("aria-busy", "true");
    try {
      const b = await fetchFile(m), url = URL.createObjectURL(b), name = m.p.name || "Dokument"; st.urls.push(url);
      openSheet(`<div class="meta">${esc(C.KINDS[m.p.kind] || "Dokument")}</div><h2>${esc(name)}</h2>
        ${b.type.startsWith("image/") ? `<img class="chat-full" src="${url}" alt="${esc(name)}">` : m.p.thumb ? `<img class="chat-full small-img" src="${esc(m.p.thumb)}" alt="Vorschau">` : ""}
        <a class="btn btn-block call" href="${url}" target="_blank" rel="noopener" ${b.type === "application/pdf" ? "" : `download="${esc(name)}"`}>${b.type === "application/pdf" ? "PDF öffnen" : "Speichern"}</a>`);
    } catch { toast("Die Datei lässt sich gerade nicht laden."); }
    el.removeAttribute("aria-busy");
  }

  function attachMenu() {
    openSheet(`<h2>Was möchtest du schicken?</h2>
      <div class="chat-menu">
        <button class="block" data-a="rezept">${icon.doc}<span><b>Rezept scannen</b><small>Vorder- und Rückseite fotografieren</small></span></button>
        <button class="block" data-a="befund">${icon.doc}<span><b>Befund scannen</b><small>OP-Bericht, MRT, Nachbehandlungsplan</small></span></button>
        <button class="block" data-a="datei">${icon.doc}<span><b>Datei auswählen</b><small>PDF oder Bild vom Handy</small></span></button>
      </div>
      <p class="small">Fotos für den Scan landen direkt in der App. Vor dem Senden werden sie verschlüsselt.</p>
      <input type="file" id="chatCam" accept="image/*" capture="environment" hidden><input type="file" id="chatFile" accept="application/pdf,image/*" hidden>`);
    let kind = "befund";
    const cam = document.getElementById("chatCam"), pick = document.getElementById("chatFile");
    document.querySelectorAll("[data-a]").forEach(b => b.onclick = () => { kind = b.dataset.a; (kind === "datei" ? pick : cam).click(); });
    cam.onchange = () => { if (cam.files.length) { const f = [...cam.files]; closeSheet(); scan(f, kind); } };
    pick.onchange = async () => {
      const f = pick.files[0]; if (!f) return; closeSheet();
      if (f.size > C.MAX_FILE && !f.type.startsWith("image/")) return toast("Die Datei ist zu groß. Möglich sind bis 12 MB.");
      if (f.type === "application/pdf") return askKind(k => send({ kind: k, name: f.name.slice(0, 80), mime: f.type }, f));
      if (!f.type.startsWith("image/")) return toast("Bitte ein PDF oder ein Bild auswählen.");
      askKind(k => k === "foto" ? sendPhoto(f) : scan([f], k), true);
    };
  }
  function askKind(done, image = false) {
    openSheet(`<h2>Was ist das?</h2><div class="chat-kinds">${["rezept", "befund", image ? "foto" : "datei"].map(k => `<button class="btn ghost" data-k="${k}">${C.KINDS[k] === "Dokument" ? "Etwas anderes" : C.KINDS[k]}</button>`).join("")}</div>`);
    document.querySelectorAll("[data-k]").forEach(b => b.onclick = () => { closeSheet(); done(b.dataset.k); });
  }
  const dayName = k => `${C.KINDS[k]} vom ${new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
  const scan = (files, kind) => window.Scan.open({ files, title: C.KINDS[kind] || "Dokument", onDone: (pdf, i) => send({ kind, name: dayName(kind) + ".pdf", mime: "application/pdf", pages: i.pages, thumb: i.thumb }, pdf) });
  async function sendPhoto(f) {
    try {
      const c = await window.Scan.loadImage(f);
      const b = await new Promise(r => c.toBlob(r, "image/jpeg", .82));
      send({ kind: "foto", name: dayName("foto") + ".jpg", mime: "image/jpeg", thumb: C.thumb(c, c.width, c.height) }, b);
    } catch { toast("Dieses Bild lässt sich nicht öffnen."); }
  }

  // ---------- Demo ----------
  function demoStart() {
    if (st.list.length) return;
    const ago = h => new Date(Date.now() - h * 36e5).toISOString();
    st.enabled = true; st.staffSeen = 2; st.filed = new Set(["d2"]);
    st.list = [
      { seq: 1, id: "d1", sender: "praxis", at: ago(27), p: { text: "Hallo Alex, hier erreichst du uns direkt. Schick uns gern dein neues Rezept, bevor du zum Termin kommst." } },
      { seq: 2, id: "d2", sender: "patient", at: ago(26), p: { kind: "rezept", name: "Rezept.pdf", mime: "application/pdf", pages: 2, size: 412000 } },
      { seq: 3, id: "d3", sender: "praxis", at: ago(25), p: { text: "Danke, das Rezept ist da und passt. Bis Donnerstag!" } }
    ];
  }
  function demoSent(o) {
    o.state = "gesendet"; st.out = st.out.filter(x => x !== o); const seq = st.list.length + 1;
    st.list.push({ ...o, seq }); paint(true);
    setTimeout(() => { st.staffSeen = seq; st.list.push({ seq: seq + 1, id: C.uuid(), sender: "praxis", at: new Date().toISOString(), p: { text: o.p.kind ? "Danke, das Dokument ist gut lesbar angekommen. (Beispielantwort)" : "Danke für deine Nachricht, wir melden uns. (Beispielantwort)" } }); if (st.view?.isConnected) paint(true); }, 1600);
  }

  // ---------- Darstellung ----------
  function bubble(m) {
    const p = m.p;
    if (!p) return `<li class="msg ${m.sender}"><div class="bub">Diese Nachricht lässt sich nicht entschlüsseln.</div></li>`;
    const mine = m.sender === "patient", gone = p.mime && !m.file && !m.blob && !S.demo;
    const state = !mine ? "" : m.state === "senden" ? (m.blob ? `Wird gesendet, ${Math.round((m.progress || 0) * 100)} %` : "Wird gesendet") : m.state === "fehler" ? "Nicht gesendet" : st.filed.has(m.id) ? "In deiner Akte" : m.seq && m.seq <= st.staffSeen ? "Gelesen" : "Gesendet";
    return `<li class="msg ${m.sender}" data-id="${esc(m.id)}"><div class="bub">
      ${p.mime ? `<button class="att" data-open="${esc(m.id)}" ${gone ? "disabled" : ""}>${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : `<i>${icon.doc}</i>`}<span><b>${esc(C.KINDS[p.kind] || "Dokument")}</b><small>${gone ? "Übernommen und hier gelöscht" : [p.pages ? (p.pages === 1 ? "1 Seite" : p.pages + " Seiten") : "", p.size ? C.sizeText(p.size) : ""].filter(Boolean).join(", ")}</small></span></button>` : ""}
      ${p.text ? `<p>${esc(p.text).replace(/\n/g, "<br>")}</p>` : ""}</div>
      <small class="when">${timeText(m.at)}${state ? `, ${state}` : ""}${m.state === "fehler" ? ` <button class="link" data-retry="${esc(m.id)}">Nochmal senden</button>` : ""}</small></li>`;
  }

  function paint(toEnd = false) {
    const v = st.view; if (!v?.isConnected) return;
    const test = CFG.CHAT_TEST && !S.demo ? '<p class="chat-test"><b>Testbetrieb.</b> Bitte schick noch keine echten Rezepte oder Befunde.</p>' : "";
    if (!S.demo && st.enabled === null) { v.innerHTML = '<section class="block"><p>Chat wird geladen …</p></section>'; return; }
    if (!st.enabled) {
      v.innerHTML = `<section class="hero"><h2>Chat mit der Praxis</h2><p>Schreib uns und schick Rezepte oder Befunde direkt vom Handy.</p></section>
        <section class="block"><h4>Noch nicht eingerichtet</h4><p>Lass dir an der Anmeldung deinen Chat-Code zeigen. Einmal scannen, dann geht es los.</p>${contact()}</section>`; return;
    }
    if (!S.demo && (!st.key || st.bad)) {
      v.innerHTML = `<section class="hero"><h2>Chat freischalten</h2><p>Deine Nachrichten sind verschlüsselt. Dein Chat-Schlüssel öffnet sie auf diesem Handy.</p></section>
        <form class="block" id="keyForm"><label class="field" style="margin-top:0">Chat-Schlüssel (steht unter deinem QR-Code)<input id="keyIn" class="codeinput" autocapitalize="characters" autocomplete="off" maxlength="24" placeholder="XXXX XXXX XXXX XXXX"></label>
        <div class="error" id="keyErr">${st.bad ? "Dieser Schlüssel passt nicht. Bitte nochmal prüfen." : ""}</div><button class="btn btn-block">Chat öffnen</button></form>`;
      document.getElementById("keyForm").onsubmit = async e => {
        e.preventDefault(); const k = C.normSecret(document.getElementById("keyIn").value);
        if (k.length !== 16) { document.getElementById("keyErr").textContent = "Der Schlüssel hat 16 Zeichen."; return; }
        store.set(secretKey(), k); st.keyFor = ""; st.last = 0; st.list = []; await poll(true); paint(true);
      }; return;
    }
    const active = v.querySelector("#chatText");
    if (!active) {
      v.innerHTML = `${test}<ol class="msgs" id="msgs" aria-live="polite"></ol>
        <form class="composer" id="composer"><div class="composer-in"><button type="button" class="cbtn" id="attach" aria-label="Rezept, Befund oder Datei schicken">${icon.plus}</button>
        <textarea id="chatText" rows="1" maxlength="2000" placeholder="Nachricht an die Praxis" aria-label="Nachricht"></textarea><button class="cbtn dark" aria-label="Senden">${icon.send}</button></div></form>`;
      const t = v.querySelector("#chatText"); t.value = st.draft;
      const grow = () => { t.style.height = "auto"; t.style.height = Math.min(140, t.scrollHeight + 4) + "px"; };
      t.oninput = () => { st.draft = t.value; grow(); }; grow();
      v.querySelector("#attach").onclick = attachMenu;
      v.querySelector("#composer").onsubmit = e => { e.preventDefault(); const x = t.value.trim(); if (!x) return; t.value = st.draft = ""; grow(); send({ text: x }); };
      toEnd = true;
    }
    const all = [...st.list, ...st.out], box = v.querySelector("#msgs"), near = innerHeight + scrollY > document.documentElement.scrollHeight - 160;
    box.innerHTML = `<li class="chat-info"><p>Nur du und die Praxis können hier mitlesen. Wir antworten, sobald wir in der Praxis sind. <b>Bei akuten Beschwerden ruf uns an, im Notfall 112.</b></p></li>` + all.map(bubble).join("");
    box.querySelectorAll("[data-open]").forEach(b => b.onclick = () => openFile(all.find(m => m.id === b.dataset.open), b));
    box.querySelectorAll("[data-retry]").forEach(b => b.onclick = () => deliver(st.out.find(o => o.id === b.dataset.retry)));
    if (toEnd || near) requestAnimationFrame(() => scrollTo(0, document.documentElement.scrollHeight));
  }

  function render(v) {
    st.view = document.createElement("div"); st.view.className = "chat"; v.replaceChildren(st.view);
    if (S.demo) demoStart();
    paint(true); poll(true);
    if (S.demo) onBadge(0);
  }
  return { render, poll, reset, saveKey: (code, k) => store.set("chatkey." + code, C.normSecret(k)), leave: () => { st.view = null; } };
};
