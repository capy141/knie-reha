// Dokumentscanner: Foto aufnehmen, Blattkanten finden, geradeziehen, aufhellen, mehrere Seiten zu einem PDF.
// Läuft komplett auf dem Gerät, es wird nichts hochgeladen.
(() => {
  "use strict";
  const MAX_IN = 2600, MAX_OUT = 2000, A4 = Math.SQRT2;

  async function loadImage(file) {
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch {
      src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });
    }
    const w = src.width, h = src.height, k = Math.min(1, MAX_IN / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext("2d", { willReadFrequently: true }).drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close(); else URL.revokeObjectURL(src.src);
    return c;
  }

  // Blatt suchen: viele Vorschläge (helle Fläche bzw. Fläche ohne Kanten), dann an jeder Blattkante nachmessen,
  // ob es innen wirklich heller ist als außen. Ist kein Vorschlag sicher, gilt das ganze Bild – lieber zu viel als abgeschnitten.
  function findCorners(canvas) {
    const full = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const k = 240 / Math.max(canvas.width, canvas.height), w = Math.max(8, Math.round(canvas.width * k)), h = Math.max(8, Math.round(canvas.height * k)), N = w * h;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(canvas, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, raw = new Float32Array(N), g = new Float32Array(N), edge = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const r = d[i * 4], gr = d[i * 4 + 1], b = d[i * 4 + 2];
      raw[i] = .3 * r + .59 * gr + .11 * b - .6 * (Math.max(r, gr, b) - Math.min(r, gr, b));   // Papier ist hell und kaum farbig, Holz ist farbig
    }
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {   // 3x3 glätten
      let t = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = q + i, Y = y + j; if (X >= 0 && Y >= 0 && X < w && Y < h) { t += raw[Y * w + X]; n++; } } g[y * w + q] = t / n;
    }
    for (let y = 1; y < h - 1; y++) for (let q = 1; q < w - 1; q++) { const p = y * w + q; edge[p] = Math.hypot(g[p + 1] - g[p - 1], g[p + w] - g[p - w]); }

    const seen = new Uint8Array(N), stack = new Int32Array(N);
    const grow = (ok, start) => {   // zusammenhängende Fläche mit ihren vier äußersten Ecken
      let n = 0, sp = 0; stack[sp++] = start; seen[start] = 1;
      const e = [[1e9, 0, 0], [-1e9, 0, 0], [-1e9, 0, 0], [1e9, 0, 0]];
      while (sp) {
        const p = stack[--sp], px = p % w, py = (p / w) | 0, s1 = px + py, s2 = px - py; n++;
        if (s1 < e[0][0]) e[0] = [s1, px, py]; if (s2 > e[1][0]) e[1] = [s2, px, py]; if (s1 > e[2][0]) e[2] = [s1, px, py]; if (s2 < e[3][0]) e[3] = [s2, px, py];
        if (px > 0 && !seen[p - 1] && ok(p - 1)) { seen[p - 1] = 1; stack[sp++] = p - 1; } if (px < w - 1 && !seen[p + 1] && ok(p + 1)) { seen[p + 1] = 1; stack[sp++] = p + 1; }
        if (py > 0 && !seen[p - w] && ok(p - w)) { seen[p - w] = 1; stack[sp++] = p - w; } if (py < h - 1 && !seen[p + w] && ok(p + w)) { seen[p + w] = 1; stack[sp++] = p + w; }
      }
      return { n, q: e.map(v => [v[1], v[2]]) };
    };
    const at = (px, py) => { const X = Math.round(px), Y = Math.round(py); return X < 0 || Y < 0 || X >= w || Y >= h ? null : g[Y * w + X]; };
    const rate = q => {   // schwächste Kante zählt: Anteil der Messpunkte, an denen es innen deutlich heller ist
      let worst = 1, sum = 0;
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4], len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len; let hit = 0, n = 0;
        for (let s = 1; s < 24; s++) {
          const mx = ax + (bx - ax) * s / 24, my = ay + (by - ay) * s / 24, inn = at(mx + nx * 3, my + ny * 3), out = at(mx - nx * 3, my - ny * 3);
          if (inn == null || out == null) continue; n++; if (inn - out > 9) hit++;
        }
        const v = n < 6 ? .55 : hit / n; worst = Math.min(worst, v); sum += v;   // Kante am Bildrand: nicht prüfbar, neutral
      }
      return { worst, mean: sum / 4 };
    };
    let best = null;
    const consider = r => {
      if (!r || r.n < N * .1) return;
      const q = r.q.map(p => [p[0] / (w - 1), p[1] / (h - 1)]); if (!convex(q)) return;
      let area = 0; for (let i = 0; i < 4; i++) { const A = q[i], B = q[(i + 1) % 4]; area += A[0] * B[1] - B[0] * A[1]; } area = Math.abs(area) / 2;
      if (area < .12 || area > .985) return;
      const m = rate(r.q); if (m.worst < 0.88 || m.mean < 0.93) return;
      const score = m.worst + m.mean + area * .6; if (!best || score > best.score) best = { score, q };
    };
    for (let t = 40; t < 240; t += 8) { seen.fill(0); let top = null; for (let s = 0; s < N; s += 3) if (!seen[s] && g[s] > t) { const r = grow(p => g[p] > t, s); if (!top || r.n > top.n) top = r; } consider(top); }
    for (const t of [5, 8, 12, 17, 24]) {
      seen.fill(0); const ok = p => edge[p] < t;
      for (const [u, v] of [[.5, .5], [.4, .4], [.6, .4], [.4, .6], [.6, .6]]) { const s = Math.round(v * h) * w + Math.round(u * w); if (!seen[s] && ok(s)) consider(grow(ok, s)); }
    }
    if (!best) return full;
    // ein Hauch nach außen, damit am Rand nichts fehlt
    const cx = best.q.reduce((s, p) => s + p[0], 0) / 4, cy = best.q.reduce((s, p) => s + p[1], 0) / 4;
    return best.q.map(p => [Math.min(1, Math.max(0, p[0] + (p[0] - cx) * .012)), Math.min(1, Math.max(0, p[1] + (p[1] - cy) * .012))]);
  }
  function convex(q) {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (Math.abs(z) < 1e-5) return false; if (!s) s = Math.sign(z); else if (Math.sign(z) !== s) return false;
    }
    return true;
  }

  // Ausschnitt geradeziehen (Perspektive) und Papier aufhellen
  function flatten(canvas, corners, mode) {
    const W = canvas.width, H = canvas.height, p = corners.map(c => [c[0] * (W - 1), c[1] * (H - 1)]);
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let w = (dist(p[0], p[1]) + dist(p[3], p[2])) / 2, h = (dist(p[0], p[3]) + dist(p[1], p[2])) / 2;
    const ratio = h / w, tilted = corners.some((c, i) => Math.abs(c[0] - [0, 1, 1, 0][i]) > .01 || Math.abs(c[1] - [0, 0, 1, 1][i]) > .01);
    // Schräg fotografiert wirkt ein Blatt gestaucht. Rezepte und Befunde haben praktisch immer das Seitenverhältnis A4/A5.
    if (tilted && ratio > 1.1 && ratio < 1.75) h = w * A4; else if (tilted && 1 / ratio > 1.1 && 1 / ratio < 1.75) w = h * A4;
    const k = Math.min(1, MAX_OUT / Math.max(w, h)), ow = Math.max(2, Math.round(w * k)), oh = Math.max(2, Math.round(h * k));
    // Abbildung Einheitsquadrat -> Viereck (geschlossene Form)
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1;
    const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
    const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
    const src = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data;
    const out = document.createElement("canvas"); out.width = ow; out.height = oh;
    const ctx = out.getContext("2d", { willReadFrequently: true }), img = ctx.createImageData(ow, oh), o = img.data;
    for (let y = 0, i = 0; y < oh; y++) {
      const v = (y + .5) / oh;
      for (let x = 0; x < ow; x++, i += 4) {
        const u = (x + .5) / ow, z = g * u + hh * v + 1;
        const fx = Math.min(W - 1.001, Math.max(0, (a * u + b * v + x0) / z)), fy = Math.min(H - 1.001, Math.max(0, (d * u + e * v + y0) / z));
        const ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy, j = (iy * W + ix) * 4, j2 = j + W * 4;
        const w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
        o[i] = src[j] * w00 + src[j + 4] * w10 + src[j2] * w01 + src[j2 + 4] * w11;
        o[i + 1] = src[j + 1] * w00 + src[j + 5] * w10 + src[j2 + 1] * w01 + src[j2 + 5] * w11;
        o[i + 2] = src[j + 2] * w00 + src[j + 6] * w10 + src[j2 + 2] * w01 + src[j2 + 6] * w11;
        o[i + 3] = 255;
      }
    }
    if (mode !== "photo") brighten(o, ow, oh, mode === "bw");
    ctx.putImageData(img, 0, 0);
    return out;
  }
  // Schatten entfernen: Papierhelligkeit je Kachel schätzen, glätten, darauf normieren
  function brighten(o, w, h, bw) {
    const T = 32, gw = Math.ceil(w / T) + 1, gh = Math.ceil(h / T) + 1; let bg = new Float32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      const hist = new Uint16Array(256); let n = 0;
      const ya = Math.max(0, gy * T - T), yb = Math.min(h, gy * T + T), xa = Math.max(0, gx * T - T), xb = Math.min(w, gx * T + T);
      for (let y = ya; y < yb; y += 4) for (let x = xa; x < xb; x += 4) { const i = (y * w + x) * 4; hist[(o[i] * 77 + o[i + 1] * 151 + o[i + 2] * 28) >> 8]++; n++; }
      let c = 0, v = 255; for (; v > 0; v--) { c += hist[v]; if (c >= n * .18) break; }
      bg[gy * gw + gx] = Math.max(70, v);
    }
    for (let r = 0; r < 2; r++) {
      const s = new Float32Array(bg.length);
      for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { let t = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < gw && Y < gh) { t += bg[Y * gw + X]; n++; } } s[y * gw + x] = t / n; }
      bg = s;
    }
    const lut = new Uint8ClampedArray(1024);   // leichte Kontrastkurve: Papier weiß, Schrift dunkel
    for (let i = 0; i < 1024; i++) { const v = i / 1023 * 1.25; lut[i] = 255 * Math.min(1, Math.max(0, (v - .12) / .8)) ** 1.15; }
    for (let y = 0, i = 0; y < h; y++) {
      const fy = y / T, iy = fy | 0, ty = fy - iy;
      for (let x = 0; x < w; x++, i += 4) {
        const fx = x / T, ix = fx | 0, tx = fx - ix, j = iy * gw + ix;
        const m = 818.4 / ((bg[j] * (1 - tx) + bg[j + 1] * tx) * (1 - ty) + (bg[j + gw] * (1 - tx) + bg[j + gw + 1] * tx) * ty);
        if (bw) { const v = lut[Math.min(1023, ((o[i] * 77 + o[i + 1] * 151 + o[i + 2] * 28) >> 8) * m | 0)]; o[i] = o[i + 1] = o[i + 2] = v; }
        else { o[i] = lut[Math.min(1023, o[i] * m | 0)]; o[i + 1] = lut[Math.min(1023, o[i + 1] * m | 0)]; o[i + 2] = lut[Math.min(1023, o[i + 2] * m | 0)]; }
      }
    }
  }

  const jpeg = (c, q) => new Promise(r => c.toBlob(r, "image/jpeg", q));

  // Schlichtes PDF: je Seite ein JPEG, A4 hoch oder quer
  async function toPdf(canvases, quality = .74) {
    const te = new TextEncoder(), chunks = [], xref = []; let pos = 0;
    const put = x => { const b = typeof x === "string" ? te.encode(x) : x; chunks.push(b); pos += b.length; };
    const obj = (n, body) => { xref[n] = pos; put(`${n} 0 obj\n${body}\nendobj\n`); };
    put("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n");
    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, `<< /Type /Pages /Count ${canvases.length} /Kids [${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
    for (let i = 0; i < canvases.length; i++) {
      const c = canvases[i], n = 3 + i * 3, land = c.width > c.height, pw = land ? 841.89 : 595.28, ph = land ? 595.28 : 841.89;
      const k = Math.min(pw / c.width, ph / c.height), w = c.width * k, h = c.height * k;
      const cm = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((pw - w) / 2).toFixed(2)} ${((ph - h) / 2).toFixed(2)} cm /I Do Q`;
      const data = new Uint8Array(await (await jpeg(c, quality)).arrayBuffer());
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /I ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
      obj(n + 1, `<< /Length ${cm.length} >>\nstream\n${cm}\nendstream`);
      xref[n + 2] = pos;
      put(`${n + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>\nstream\n`);
      put(data); put("\nendstream\nendobj\n");
    }
    const start = pos, total = 3 + canvases.length * 3;
    put(`xref\n0 ${total}\n0000000000 65535 f \n` + Array.from({ length: total - 1 }, (_, i) => String(xref[i + 1]).padStart(10, "0") + " 00000 n \n").join(""));
    put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
    return new Blob(chunks, { type: "application/pdf" });
  }

  // ---------- Oberfläche ----------
  // Scan.open({ files, title, action, onDone(pdf, { pages, thumb }) })
  function open({ files, title = "Dokument", action = "Senden", onDone }) {
    const box = document.createElement("div"); box.className = "scan"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", title);
    document.body.append(box);
    const pages = []; let queue = [...files], bw = false, cleanup = () => {};
    const close = () => { cleanup(); box.remove(); pages.forEach(p => { p.c.width = 0; if (p.out) p.out.width = 0; }); };   // Bildspeicher gleich freigeben
    const pick = document.createElement("input"); pick.type = "file"; pick.accept = "image/*"; pick.setAttribute("capture", "environment");
    pick.onchange = () => { if (pick.files.length) { queue = [...pick.files]; next(); } pick.value = ""; };

    async function next() {
      cleanup(); cleanup = () => {};
      const f = queue.shift();
      if (!f) return overview();
      box.innerHTML = '<p class="scan-wait">Blatt wird gesucht …</p>';
      let c;
      try { c = await loadImage(f); } catch { box.innerHTML = '<p class="scan-wait">Dieses Bild lässt sich nicht öffnen. Bitte nochmal fotografieren.</p>'; const b = btn("Schließen", close); box.append(b); return; }
      await new Promise(r => setTimeout(r, 20));
      edit(c, findCorners(c));
    }
    const btn = (t, fn, cls = "btn ghost") => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.textContent = t; b.onclick = fn; return b; };

    function edit(c, corners) {
      box.innerHTML = `<div class="scan-head">${corners.every((p, i) => p[0] === [0, 1, 1, 0][i] && p[1] === [0, 0, 1, 1][i]) ? "<b>Blattrand nicht erkannt</b><span>Zieh die Punkte auf die Ecken oder nimm das ganze Bild. Am besten klappt es auf dunklem Untergrund.</span>" : "<b>Ecken prüfen</b><span>Zieh die Punkte auf die Ecken vom Blatt, falls etwas fehlt.</span>"}</div>
        <div class="scan-stage"><div class="scan-img"><svg preserveAspectRatio="none" viewBox="0 0 1 1" aria-hidden="true"><path fill-rule="evenodd"/></svg></div></div><canvas class="scan-loupe" width="120" height="120" hidden></canvas><div class="scan-foot"></div>`;
      const stage = box.querySelector(".scan-stage"), img = box.querySelector(".scan-img"), path = box.querySelector("path"), loupe = box.querySelector(".scan-loupe"), foot = box.querySelector(".scan-foot");
      img.prepend(c);
      const names = ["Ecke oben links", "Ecke oben rechts", "Ecke unten rechts", "Ecke unten links"];
      const dots = corners.map((_, i) => { const b = document.createElement("button"); b.type = "button"; b.className = "scan-dot"; b.setAttribute("aria-label", names[i]); img.append(b); return b; });
      const fit = () => { const k = Math.min((stage.clientWidth - 36) / c.width, (stage.clientHeight - 36) / c.height); img.style.width = c.width * k + "px"; img.style.height = c.height * k + "px"; };
      const draw = () => { path.setAttribute("d", "M0 0H1V1H0Z M" + corners.map(p => p.join(" ")).join("L") + "Z"); dots.forEach((b, i) => { b.style.left = corners[i][0] * 100 + "%"; b.style.top = corners[i][1] * 100 + "%"; }); };
      const move = (i, x, y) => { const old = corners[i]; corners[i] = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]; if (!convex(corners)) corners[i] = old; draw(); };
      dots.forEach((b, i) => {
        b.onpointerdown = e => { e.preventDefault(); b.setPointerCapture(e.pointerId); loupe.hidden = false; zoom(i); };
        b.onpointermove = e => { if (!b.hasPointerCapture(e.pointerId)) return; const r = img.getBoundingClientRect(); move(i, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); zoom(i); };
        b.onpointerup = b.onpointercancel = () => { loupe.hidden = true; };
        b.onkeydown = e => { const s = .005, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { e.preventDefault(); move(i, corners[i][0] + k[0], corners[i][1] + k[1]); } };
      });
      const zoom = i => { const x = loupe.getContext("2d"), z = Math.max(c.width, c.height) / 9; x.fillStyle = "#333"; x.fillRect(0, 0, 120, 120); x.drawImage(c, corners[i][0] * c.width - z / 2, corners[i][1] * c.height - z / 2, z, z, 0, 0, 120, 120); x.fillStyle = "#000"; x.fillRect(59, 44, 2, 32); x.fillRect(44, 59, 32, 2); loupe.classList.toggle("right", corners[i][0] < .5); };
      const onResize = () => fit(); addEventListener("resize", onResize); cleanup = () => removeEventListener("resize", onResize);
      foot.append(
        btn("Abbrechen", () => pages.length ? overview() : close()),
        btn("Drehen", () => { const r = document.createElement("canvas"); r.width = c.height; r.height = c.width; const x = r.getContext("2d", { willReadFrequently: true }); x.translate(r.width, 0); x.rotate(Math.PI / 2); x.drawImage(c, 0, 0); cleanup(); edit(r, [corners[3], corners[0], corners[1], corners[2]].map(([px, py]) => [1 - py, px])); }),
        btn("Ganzes Bild", () => { corners = [[0, 0], [1, 0], [1, 1], [0, 1]]; draw(); }),
        btn("Passt so", async e => { e.target.disabled = true; e.target.textContent = "Einen Moment …"; await new Promise(r => setTimeout(r, 30)); pages.push({ c, corners: corners.slice(), out: null }); next(); }, "btn")
      );
      fit(); draw();
    }

    async function overview() {
      cleanup(); cleanup = () => {};
      if (!pages.length) return close();
      for (const p of pages) if (!p.out || p.bw !== bw) { p.out = flatten(p.c, p.corners, bw ? "bw" : "color"); p.bw = bw; }
      box.innerHTML = `<div class="scan-head"><b>${pages.length === 1 ? "1 Seite" : pages.length + " Seiten"}</b><span>Ist alles gut lesbar?</span></div><div class="scan-pages"></div><div class="scan-foot"></div>`;
      const list = box.querySelector(".scan-pages"), foot = box.querySelector(".scan-foot");
      pages.forEach((p, i) => { const f = document.createElement("figure"); f.append(p.out); const x = btn("Seite löschen", () => { pages.splice(i, 1); overview(); }, "link"); f.append(x); list.append(f); });
      list.scrollLeft = list.scrollWidth;
      foot.append(
        btn("Abbrechen", close),
        btn(bw ? "In Farbe" : "Schwarz-weiß", () => { bw = !bw; overview(); }),
        ...(pages.length < 12 ? [btn("Weitere Seite", () => pick.click())] : []),
        btn(action, async e => {
          e.target.disabled = true; e.target.textContent = "Einen Moment …";
          let pdf = await toPdf(pages.map(p => p.out)); if (pdf.size > 9e6) pdf = await toPdf(pages.map(p => p.out), .5);
          const t = window.ChatCore.thumb(pages[0].out, pages[0].out.width, pages[0].out.height), n = pages.length;
          close(); onDone(pdf, { pages: n, thumb: t });
        }, "btn")
      );
    }
    next();
    return { close };
  }

  window.Scan = { open, loadImage, findCorners, flatten, toPdf };
})();
