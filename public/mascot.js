// Nara: pembawa acara Frame and Tale. Sosok manusia 2D berheadphone kuning, digambar dengan kode
// supaya selalu identik di setiap video. drawNara = tubuh penuh, drawNaraHead = badge kepala (pojok layar).
const NAVY = '#14213d', YEL = '#ffc72c', YEL2 = '#e7a800', SKIN = '#f6c9a0', SKIN2 = '#e2a77f', PAPER = '#f4f7fb', PINK = '#ff8aa1';
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const ell = (g, x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), 0, 0, 6.283); };

/** Kepala, titik tengah di (0,0), jari-jari wajah 21u. */
function head(g, u, t, talk) {
  const bt = t % 3.6, blink = bt < 0.14 ? 1 - Math.sin(bt / 0.14 * Math.PI) * 0.92 : 1;
  g.fillStyle = NAVY; ell(g, 0, -3 * u, 24.5 * u, 24 * u); g.fill();                       // rambut belakang
  g.fillStyle = SKIN; for (const sx of [-1, 1]) { ell(g, sx * 21 * u, 3 * u, 4 * u, 5 * u); g.fill(); }  // telinga
  ell(g, 0, 0, 21 * u, 22 * u); g.fill();                                                    // wajah
  g.fillStyle = NAVY; g.beginPath();                                                         // poni menyamping
  g.moveTo(-23 * u, 1 * u); g.bezierCurveTo(-27 * u, -31 * u, 27 * u, -33 * u, 23 * u, 0);
  g.bezierCurveTo(20 * u, -9 * u, 12 * u, -13 * u, 3 * u, -13 * u); g.bezierCurveTo(-4 * u, -12 * u, -13 * u, -8 * u, -23 * u, 1 * u); g.closePath(); g.fill();
  g.strokeStyle = YEL; g.lineWidth = 4.6 * u; g.lineCap = 'round';                           // band headphone
  g.beginPath(); g.arc(0, -2 * u, 25.5 * u, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
  for (const sx of [-1, 1]) { g.fillStyle = YEL; g.strokeStyle = NAVY; g.lineWidth = 1.8 * u; rr(g, sx * 25.5 * u - 4.4 * u, -8 * u, 8.8 * u, 18 * u, 4 * u); g.fill(); g.stroke(); }
  g.fillStyle = PINK; g.globalAlpha = .45; for (const sx of [-1, 1]) { ell(g, sx * 12.5 * u, 9 * u, 3.8 * u, 2.8 * u); g.fill(); } g.globalAlpha = 1;
  g.fillStyle = NAVY;                                                                         // mata
  for (const sx of [-1, 1]) { ell(g, sx * 8 * u, 2 * u, 2.9 * u, 3.9 * u * blink); g.fill(); }
  if (blink > .5) { g.fillStyle = '#fff'; for (const sx of [-1, 1]) { ell(g, sx * 8 * u - .9 * u, 0.4 * u, 1.05 * u, 1.05 * u); g.fill(); } }
  g.strokeStyle = NAVY; g.lineWidth = 1.7 * u;                                                // alis
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * 8 * u - 4 * u, (-5 - 1.6 * talk) * u); g.lineTo(sx * 8 * u + 4 * u, (-5.8 - 1.6 * talk) * u); g.stroke(); }
  g.fillStyle = SKIN2; ell(g, 0, 6 * u, 1.2 * u, 1 * u); g.fill();                            // hidung
  if (talk > 0.05) {
    g.fillStyle = NAVY; ell(g, 0, 12 * u, 4.8 * u, (1 + 5 * talk) * u); g.fill();
    g.fillStyle = PINK; ell(g, 0, (12 + 1.8 + 2.4 * talk) * u, 2.8 * u, (0.6 + 2.2 * talk) * u); g.fill();
  } else { g.strokeStyle = NAVY; g.lineWidth = 1.9 * u; g.beginPath(); g.arc(0, 8.5 * u, 5.4 * u, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); }
}
function stripes(g, x, y, w, h, u) {
  g.save(); rr(g, x, y, w, h, 1.2 * u); g.fillStyle = NAVY; g.fill(); g.clip(); g.fillStyle = YEL;
  for (let i = -1; i < 8; i++) { const x0 = x + i * 7 * u; g.beginPath(); g.moveTo(x0, y + h); g.lineTo(x0 + 3.5 * u, y + h); g.lineTo(x0 + 3.5 * u + h * .6, y); g.lineTo(x0 + h * .6, y); g.closePath(); g.fill(); }
  g.restore();
}

/** Nara tubuh penuh. cx,cy = titik tengah kepala, s = tinggi kira-kira, t = waktu (detik).
 *  o: talk 0..1 (mulut), wave 0..1 (lambai), flap 0..1 (klaker di tangan terbuka), squash (1 = normal) */
export function drawNara(g, cx, cy, s, t, o = {}) {
  const u = s / 112, talk = o.talk ?? 0, wave = o.wave ?? 0, flap = o.flap ?? 0, sq = o.squash ?? 1, bob = Math.sin(t * 3) * 1.6 * u;
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(cx, cy + 86 * u, 27 * u, 4.2 * u, 0, 0, 6.283); g.fill();
  g.translate(cx, cy + bob); g.scale(1 / sq, sq);
  // kaki dan sepatu
  for (const sx of [-1, 1]) { g.fillStyle = NAVY; rr(g, sx * 9 * u - 7 * u, 60 * u, 14 * u, 23 * u, 5 * u); g.fill(); g.fillStyle = PAPER; g.strokeStyle = NAVY; g.lineWidth = 2 * u; rr(g, sx * 9 * u - 9 * u + (sx > 0 ? 2 * u : -2 * u), 79 * u, 18 * u, 8 * u, 4 * u); g.fill(); g.stroke(); }
  // leher dan hoodie
  g.fillStyle = SKIN; rr(g, -5 * u, 19 * u, 10 * u, 10 * u, 3 * u); g.fill();
  g.fillStyle = YEL; rr(g, -23 * u, 25 * u, 46 * u, 42 * u, 11 * u); g.fill();
  g.fillStyle = YEL2; rr(g, -13 * u, 49 * u, 26 * u, 11 * u, 4 * u); g.fill();
  g.fillStyle = NAVY; ell(g, 0, 26.5 * u, 10 * u, 4.6 * u); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(-4 * u, 29 * u); g.lineTo(-5 * u, 41 * u); g.moveTo(4 * u, 29 * u); g.lineTo(5 * u, 41 * u); g.stroke();
  // lengan
  const arm = (bx, by, a, L) => { const hx = bx + Math.cos(a) * L, hy = by + Math.sin(a) * L; g.strokeStyle = YEL; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(bx, by); g.lineTo(hx, hy); g.stroke(); g.fillStyle = SKIN; ell(g, hx, hy, 4.6 * u, 4.6 * u); g.fill(); return [hx, hy]; };
  const [lx, ly] = arm(-21 * u, 33 * u, Math.PI - 1.15 + Math.sin(t * 3 + 1) * 0.04, 24 * u);
  arm(21 * u, 33 * u, 1.15 + (-2.45 + 0.4 * Math.sin(t * 12)) * wave, 24 * u);
  // klaker mini di tangan kiri
  g.save(); g.translate(lx, ly); rr(g, -11 * u, -16 * u, 22 * u, 15 * u, 2 * u); g.fillStyle = PAPER; g.fill(); g.strokeStyle = NAVY; g.lineWidth = 1.6 * u; g.stroke(); stripes(g, -11 * u, -16 * u, 22 * u, 5 * u, u * .9);
  g.save(); g.translate(-11 * u, -16 * u); g.rotate(-flap * 0.6); stripes(g, 0, -5 * u, 22 * u, 5 * u, u * .9); g.restore();
  g.fillStyle = SKIN; ell(g, 0, 0, 4.6 * u, 4.6 * u); g.fill(); g.restore();
  // kepala
  g.save(); g.translate(0, -1 * u); head(g, u, t, talk); g.restore();
  g.restore();
}

/** Badge kepala saja (untuk pojok layar): kepala di dalam lingkaran. s = diameter. */
export function drawNaraHead(g, cx, cy, s, t, o = {}) {
  const r = s / 2, u = s / 100;
  g.save();
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(cx + 1.5 * u, cy + 2.5 * u, r, 0, 6.283); g.fill();
  g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.fillStyle = '#dfe9fb'; g.fill(); g.save(); g.clip();
  g.translate(cx, cy + 6 * u); g.fillStyle = YEL; rr(g, -34 * u, 40 * u, 68 * u, 30 * u, 12 * u); g.fill(); g.fillStyle = NAVY; ell(g, 0, 41 * u, 14 * u, 6 * u); g.fill();
  head(g, u * 1.62, t, o.talk ?? 0);
  g.restore();
  g.lineWidth = 3.2 * u; g.strokeStyle = NAVY; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
  g.restore();
}
