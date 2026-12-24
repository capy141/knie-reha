// Gemeinsamer Kern für Patienten-Chat und Praxis-Postfach: Verschlüsselung und Dateien.
// Der Server bekommt nur verschlüsselte Daten (AES-256-GCM, Web Crypto des Browsers).
(() => {
  "use strict";
  const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";   // ohne 0/O und 1/I
  const PART = 690000;                                    // Zeichen je Dateiteil (Base64)
  const MAX_FILE = 12 * 1024 * 1024;                      // 12 MB je Datei
  const te = new TextEncoder(), td = new TextDecoder();

  const newSecret = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => ALPHABET[b % 32]).join("");
  const normSecret = s => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const group = (s, n = 4) => (s.match(new RegExp(`.{1,${n}}`, "g")) || []).join(" ");

  function toB64(bytes) {
    let s = "";
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
    return btoa(s);
  }
  function fromB64(b64) {
    const s = atob(b64), out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }

  // Schlüssel aus dem lesbaren Code ableiten. Der fertige Schlüssel lässt sich nicht mehr auslesen.
  async function deriveKey(secret, salt) {
    const base = await crypto.subtle.importKey("raw", te.encode(normSecret(secret)), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", iterations: 250000, salt: te.encode("koehler-chat|" + salt) },
      base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  const patientKey = (secret, code) => deriveKey(secret, "patient|" + normSecret(code));
  const practiceKey = secret => deriveKey(secret, "praxis");

  async function encBytes(key, bytes, aad) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: te.encode(aad) }, key, bytes);
    return { iv: toB64(iv), data: new Uint8Array(ct) };
  }
  const decBytes = async (key, iv, data, aad) =>
    new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromB64(iv), additionalData: te.encode(aad) }, key, data));

  async function encJson(key, obj, aad) {
    const r = await encBytes(key, te.encode(JSON.stringify(obj)), aad);
    return { iv: r.iv, body: toB64(r.data) };
  }
  const decJson = async (key, iv, body, aad) => JSON.parse(td.decode(await decBytes(key, iv, fromB64(body), aad)));

  // Datei verschlüsseln und in Teile zerlegen. iv steht später in der (ebenfalls verschlüsselten) Nachricht.
  async function encFile(key, blob, id) {
    const r = await encBytes(key, new Uint8Array(await blob.arrayBuffer()), "file|" + id);
    const b64 = toB64(r.data), parts = [];
    for (let i = 0; i < b64.length; i += PART) parts.push(b64.slice(i, i + PART));
    return { iv: r.iv, parts };
  }
  async function decFile(key, iv, parts, id, mime) {
    return new Blob([await decBytes(key, iv, fromB64(parts.join("")), "file|" + id)], { type: mime });
  }

  // Nur diese Typen werden angenommen und angezeigt
  const TYPES = Object.assign(Object.create(null), { "application/pdf": "PDF", "image/jpeg": "JPG", "image/png": "PNG" });
  const KINDS = Object.assign(Object.create(null), { rezept: "Rezept", befund: "Befund", foto: "Foto", datei: "Dokument" });
  const sizeText = n => n > 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

  // Kleines Vorschaubild (steht verschlüsselt in der Nachricht)
  function thumb(source, w, h, max = 220) {
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(source, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", .6);
  }

  window.ChatCore = { ALPHABET, MAX_FILE, TYPES, KINDS, newSecret, normSecret, group, patientKey, practiceKey, encJson, decJson, encFile, decFile, sizeText, uuid, thumb };
})();
