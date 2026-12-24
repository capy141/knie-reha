// Übergabe an THEORG über THEDEX 2.1 (ClientReport): eine .TDX-Nachricht plus Anhang im Ordner THEDEX\THEORG.
// Grundlage: THEDEX – Informationen für Entwickler, Version 2.1, Stand 15.01.2015.
(() => {
  "use strict";
  const PROVIDER = "KNIEREHA";   // höchstens 8 Zeichen, wird von SOVDWAER bestätigt

  // Windows-1252 (ANSI). Zeichen, die es dort nicht gibt, werden vereinfacht.
  const EXTRA = { "€": 128, "‚": 130, "„": 132, "…": 133, "Š": 138, "Ž": 142, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "š": 154, "ž": 158, "Ÿ": 159 };
  function ansi(text) {
    const out = [];
    for (const ch of text.normalize("NFC")) {
      const c = ch.codePointAt(0);
      if (c < 128 || (c >= 160 && c < 256)) out.push(c);
      else if (EXTRA[ch]) out.push(EXTRA[ch]);
      else { const b = ch.normalize("NFD").codePointAt(0); out.push(b < 128 ? b : 63); }
    }
    return new Uint8Array(out);
  }
  const p2 = n => String(n).padStart(2, "0");
  const dmy = d => `${p2(d.getDate())}${p2(d.getMonth() + 1)}${d.getFullYear()}`;
  const hm = d => `${p2(d.getHours())}:${p2(d.getMinutes())}`;
  const line = v => String(v || "").replace(/[\r\n]+/g, " ").trim();   // ein Wert darf keine neue Zeile beginnen

  function tdx({ last, first, birth, description, date, type, file, verification, now = new Date() }) {
    const [y, m, d] = birth.split("-");
    return ansi([
      "[Thedex]", "ThedexVersionNumber=2.1",
      "[Sender]", `SenderIdentification=${PROVIDER}`, `SenderVerification=${line(verification)}`, "SenderDescription=Knie-Reha Praxis-Postfach", "SenderSoftwareVersionInformation=1.0", `SenderLanIdentification=${PROVIDER}`,
      "[Message]", "MessageType=ClientReport", "MessageCountryInformation=049", "MessageCodePageInformation=ANSI", `MessageDate=${dmy(now)}`, `MessageTime=${hm(now)}`,
      "[Client]", `CLastName=${line(last)}`, `CFirstName=${line(first)}`, `CBirthday=${d}${m}${y}`,
      "[ReportData]", `ReportDate=${dmy(date)}`, `ReportTime=${hm(date)}`, `ReportDescription=${line(description)}`, "ReportTherapist=", `ReportType=${type}`, `ReportFile=${file}`, ""
    ].join("\r\n"));
  }

  // Dateiname nach 8+3: KR + 6 Zeichen aus der Uhrzeit, frei im Zielordner
  async function freeName(dir, ext) {
    for (let t = Math.floor(Date.now() / 1000); ; t++) {
      const base = "KR" + t.toString(36).toUpperCase().slice(-6);
      const used = await Promise.all([ext, "TDX"].map(e => dir.getFileHandle(`${base}.${e}`).then(() => true, () => false)));
      if (!used.includes(true)) return base;
    }
  }
  async function write(dir, name, data) {
    const h = await dir.getFileHandle(name, { create: true }), w = await h.createWritable();
    await w.write(data); await w.close();
  }
  // Der gewählte Ordner darf THEDEX sein (dann geht es nach THEDEX\THEORG) oder direkt der Zielordner
  async function target(root) {
    try { return { dir: await root.getDirectoryHandle("THEORG"), path: `${root.name}\\THEORG` }; } catch { return { dir: root, path: root.name }; }
  }
  // Erst der Anhang, dann die Nachricht: THEORG sieht die Nachricht nie ohne Datei
  async function deliver(root, blob, type, data) {
    const { dir, path } = await target(root), base = await freeName(dir, type), file = `${base}.${type}`;
    await write(dir, file, blob);
    await write(dir, `${base}.TDX`, tdx({ ...data, type, file }));
    return { path, file };
  }
  window.Theorg = { PROVIDER, tdx, target, deliver, supported: "showDirectoryPicker" in window, iniLine: `${PROVIDER}=Knie-Reha Praxis-Postfach (Koehler)` };
})();
