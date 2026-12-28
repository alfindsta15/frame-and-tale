// Gaya "ilustrasi": tokoh setengah badan dengan wajah ekspresif, latar yang terisi (kamar, kereta, halte, kafe),
// layar HP (galeri, story, chat), kotak teks di atas, dan kartu pilihan A/B/C di akhir.
import {drawBackground as bgStick, drawWeatherFront} from './stick.js';

const TAU = Math.PI * 2, FONT = '"Segoe UI","Helvetica Neue",Arial,sans-serif', SERIF = 'Georgia,"Times New Roman",serif';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const outBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const pop = (t, d = .45) => { const k = clamp(t / d, 0, 1); return k <= 0 ? 0 : outBack(k); };
function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function wrapText(g, text, maxW) {
  const rows = []; let cur = '';
  for (const w of String(text).split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (g.measureText(t).width > maxW && cur) { rows.push(cur); cur = w; } else cur = t; }
  if (cur) rows.push(cur); return rows;
}
const mix = (a, b, k) => { const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };

// ---------- tampilan tokoh ----------
const SKINS = ['#f6cfae', '#f0c09a', '#e8b48a', '#dca57c'];
const HAIRS = {hitam: '#1b2038', cokelat: '#5a3a2a', coklat: '#5a3a2a', pirang: '#d9b25f', merah: '#9c3b2e', abu: '#8c8f99', putih: '#e4e4e8', biru: '#2f4f8f', ungu: '#5a3a7a', pink: '#d9748f'};
const JACKETS = ['#5f87b3', '#8a5a3c', '#6b7f5e', '#b0566a', '#4f5d7a', '#a9774a'];
export function lookOf(plan, name, idx = 0) {
  const info = (plan?.karakter || []).find(k => k.nama === name) || {}, t = `${info.tampilan || ''} ${info.peran || ''}`.toLowerCase(), h = hash(name);
  const girl = /perempuan|gadis|ibu|wanita|nenek|putri|cewek|girl|woman|rambut panjang|bob|poni/.test(t) || (!/laki|pria|cowok|ayah|bapak|kakek|pemuda|boy|man\b/.test(t) && idx % 2 === 0);
  let hair = girl ? '#4a2c3a' : '#1b2038';
  for (const [k, v] of Object.entries(HAIRS)) if (t.includes(k)) hair = v;
  return {girl, hair, skin: SKINS[h % SKINS.length], jacket: JACKETS[(h + idx * 2) % JACKETS.length], tee: '#f7f2ea', glasses: /kacamata|glasses/.test(t), small: /anak|kecil|bocah|kid|child/.test(t), seed: (h % 100) / 10};
}

// ---------- tokoh ----------
function portrait(g, L, o) {
  const {cx, R, t, expr, act, mouth, speaking, look} = o;
  let headY = o.headY; const base = o.base;
  let tilt = Math.sin(t * .8 + L.seed) * .015;
  if (act === 'angguk') headY += Math.sin(t * 7) * R * .035;
  if (act === 'tertawa') { headY -= Math.abs(Math.sin(t * 11)) * R * .04; tilt += Math.sin(t * 11) * .03; }
  if (act === 'sedih' || expr === 'sedih') { headY += R * .05; tilt += .035 * (L.seed > 5 ? -1 : 1); }
  if (act === 'berpikir') tilt += .05;
  headY += Math.sin(t * 1.7 + L.seed) * R * .012;
  const neckY = headY + R * .85, skin = L.skin, hairC = L.hair, shade = mix(skin, '#b0654a', .22);
  g.save();
  if (L.girl) { g.fillStyle = hairC; rr(g, cx - R * 1.12, headY - R * .9, R * 2.24, R * 2.25, R * .95); g.fill(); }
  g.fillStyle = shade; g.fillRect(cx - R * .27, headY + R * .6, R * .54, R * .6);
  g.fillStyle = skin; g.fillRect(cx - R * .27, headY + R * .6, R * .54, R * .45);
  g.fillStyle = L.jacket;
  g.beginPath(); g.moveTo(cx - R * 1.62, base + R * .2);
  g.bezierCurveTo(cx - R * 1.62, neckY + R * .85, cx - R * 1.3, neckY + R * .3, cx - R * .5, neckY + R * .1); g.lineTo(cx + R * .5, neckY + R * .1);
  g.bezierCurveTo(cx + R * 1.3, neckY + R * .3, cx + R * 1.62, neckY + R * .85, cx + R * 1.62, base + R * .2); g.closePath(); g.fill();
  g.fillStyle = L.tee; g.beginPath(); g.moveTo(cx - R * .52, neckY + R * .08); g.quadraticCurveTo(cx, neckY + R * .55, cx + R * .52, neckY + R * .08); g.lineTo(cx + R * .46, base + R * .2); g.lineTo(cx - R * .46, base + R * .2); g.closePath(); g.fill();
  g.strokeStyle = mix(L.jacket, '#000000', .22); g.lineWidth = R * .03; g.beginPath(); g.moveTo(cx - R * .5, neckY + R * .1); g.lineTo(cx - R * .46, base); g.moveTo(cx + R * .5, neckY + R * .1); g.lineTo(cx + R * .46, base); g.stroke();
  g.fillStyle = shade; g.beginPath(); g.ellipse(cx, neckY + R * .1, R * .3, R * .12, 0, 0, Math.PI); g.fill();
  if (act === 'lambai') {
    const wy = Math.sin(t * 9) * R * .1; g.fillStyle = L.jacket; rr(g, cx + R * 1.1, base - R * 1.3 + wy, R * .42, R * 1.2, R * .2); g.fill();
    g.fillStyle = skin; g.beginPath(); g.arc(cx + R * 1.31, base - R * 1.38 + wy, R * .22, 0, TAU); g.fill();
  }
  g.translate(cx, headY + R * .9); g.rotate(tilt); g.translate(-cx, -(headY + R * .9));
  g.fillStyle = skin; g.beginPath(); g.ellipse(cx - R * .97, headY + R * .1, R * .13, R * .18, 0, 0, TAU); g.ellipse(cx + R * .97, headY + R * .1, R * .13, R * .18, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(cx, headY, R * .99, R * 1.03, 0, 0, TAU); g.fill();
  g.fillStyle = hairC;
  if (L.girl) {
    g.beginPath(); g.moveTo(cx - R * 1.08, headY + R * .2); g.bezierCurveTo(cx - R * 1.2, headY - R * 1.6, cx + R * 1.2, headY - R * 1.6, cx + R * 1.08, headY + R * .2);
    g.lineTo(cx + R * .98, headY + R * .95); g.lineTo(cx + R * .93, headY - R * .08);
    g.bezierCurveTo(cx + R * .6, headY - R * .42, cx + R * .35, headY - R * .5, cx, headY - R * .3);
    g.bezierCurveTo(cx - R * .3, headY - R * .5, cx - R * .6, headY - R * .42, cx - R * .93, headY - R * .08);
    g.lineTo(cx - R * .98, headY + R * .95); g.closePath(); g.fill();
  } else {
    g.beginPath(); g.moveTo(cx - R * 1.02, headY + R * .12); g.bezierCurveTo(cx - R * 1.15, headY - R * 1.55, cx + R * 1.15, headY - R * 1.55, cx + R * 1.02, headY + R * .12);
    g.lineTo(cx + R * .9, headY - R * .12); g.lineTo(cx + R * .62, headY - R * .38); g.lineTo(cx + R * .28, headY - R * .2); g.lineTo(cx - R * .1, headY - R * .5);
    g.lineTo(cx - R * .4, headY - R * .22); g.lineTo(cx - R * .72, headY - R * .38); g.lineTo(cx - R * .9, headY - R * .1); g.closePath(); g.fill();
  }
  g.globalAlpha = .18; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(cx - R * .35, headY - R * .78, R * .38, R * .09, -.25, 0, TAU); g.fill(); g.globalAlpha = 1;
  for (const sx of [-1, 1]) { const bx = cx + sx * R * .6, by = headY + R * .38, gr = g.createRadialGradient(bx, by, 1, bx, by, R * .26); gr.addColorStop(0, 'rgba(240,120,140,.75)'); gr.addColorStop(1, 'rgba(240,120,140,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(bx, by, R * .27, R * .19, 0, 0, TAU); g.fill(); }
  const ey = headY + R * .1, ex = R * .42, blink = (t + L.seed) % 3.8 < .13 ? .12 : 1, dark = '#2a1d26', lx = look * R * .035;
  g.strokeStyle = mix(hairC, '#000000', .1); g.lineWidth = R * .045; g.lineCap = 'round';
  const brow = (sx, dy, ang) => { g.beginPath(); g.moveTo(cx + sx * ex - R * .15, ey - R * .24 + dy - ang * R * sx * .6); g.lineTo(cx + sx * ex + R * .15, ey - R * .24 + dy + ang * R * sx * .6); g.stroke(); };
  const E = {biasa: [0, 0], senang: [-.02, 0], sedih: [-.02, .1], marah: [.03, -.12], kaget: [-.1, 0], bingung: [0, 0], takut: [-.07, .07]}[expr] || [0, 0];
  if (expr === 'bingung') { brow(-1, -R * .03, 0); brow(1, -R * .12, .05); } else { brow(-1, E[0] * R, E[1]); brow(1, E[0] * R, E[1]); }
  for (const sx of [-1, 1]) {
    const x = cx + sx * ex + lx, y = ey; g.fillStyle = dark;
    if (expr === 'senang' || act === 'tertawa') { g.strokeStyle = dark; g.lineWidth = R * .055; g.beginPath(); g.arc(x, y + R * .04, R * .1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (expr === 'kaget' || expr === 'takut') { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, R * .12, 0, TAU); g.fill(); g.strokeStyle = dark; g.lineWidth = R * .03; g.stroke(); g.fillStyle = dark; g.beginPath(); g.arc(x + lx * .6, y, R * (expr === 'takut' ? .035 : .055), 0, TAU); g.fill(); }
    else {
      g.beginPath(); g.ellipse(x, y + (expr === 'sedih' ? R * .02 : 0), R * .065, R * (expr === 'marah' ? .06 : .088) * blink, 0, 0, TAU); g.fill();
      if (blink === 1) { g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(x - R * .02, y - R * .03, R * .022, 0, TAU); g.fill(); }
    }
    if (L.glasses) { g.strokeStyle = '#3a3040'; g.lineWidth = R * .035; g.beginPath(); g.arc(cx + sx * ex, ey, R * .2, 0, TAU); g.stroke(); }
  }
  if (L.glasses) { g.strokeStyle = '#3a3040'; g.lineWidth = R * .035; g.beginPath(); g.moveTo(cx - ex + R * .2, ey); g.lineTo(cx + ex - R * .2, ey); g.stroke(); }
  if (act === 'sedih') { g.fillStyle = 'rgba(120,190,240,.85)'; const k = (t * .8) % 1; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(cx + sx * ex, ey + R * .15 + k * R * .45, R * .035, R * .06, 0, 0, TAU); g.fill(); } }
  g.strokeStyle = shade; g.lineWidth = R * .035; g.beginPath(); g.arc(cx + R * .02, headY + R * .26, R * .045, .2, Math.PI * .9); g.stroke();
  const my = headY + R * .52; g.strokeStyle = '#8c4a4f'; g.lineWidth = R * .045;
  if (speaking && mouth > .08) { g.fillStyle = '#9b3f4b'; g.beginPath(); g.ellipse(cx, my, R * (.1 + .06 * mouth), R * (.03 + .12 * mouth), 0, 0, TAU); g.fill(); g.fillStyle = '#e88a8a'; g.beginPath(); g.ellipse(cx, my + R * .05 * mouth, R * .06, R * .03 * mouth, 0, 0, TAU); g.fill(); }
  else if (expr === 'senang' || act === 'tertawa') { g.beginPath(); g.arc(cx, my - R * .04, R * .14, .15, Math.PI - .15); g.stroke(); }
  else if (expr === 'sedih') { g.beginPath(); g.arc(cx, my + R * .12, R * .11, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (expr === 'kaget' || expr === 'takut') { g.fillStyle = '#9b3f4b'; g.beginPath(); g.ellipse(cx, my + R * .03, R * .07, R * .09, 0, 0, TAU); g.fill(); }
  else if (expr === 'marah') { g.beginPath(); g.moveTo(cx - R * .12, my + R * .03); g.lineTo(cx + R * .12, my - R * .01); g.stroke(); }
  else if (expr === 'bingung') { g.beginPath(); g.moveTo(cx - R * .12, my + R * .02); g.quadraticCurveTo(cx - R * .04, my - R * .04, cx, my + R * .02); g.quadraticCurveTo(cx + R * .05, my + R * .07, cx + R * .12, my); g.stroke(); }
  else { g.beginPath(); g.moveTo(cx - R * .1, my); g.quadraticCurveTo(cx, my + R * .045, cx + R * .1, my); g.stroke(); }
  g.restore();
}

// ---------- latar ----------
const SKY = {malam: ['#14204a', '#2a3f7a'], sore: ['#6b4a8f', '#f6a66b'], siang: ['#8fd0f5', '#e2f3fb']};
function skyline(g, x, y, w, h, waktu, off, clock) {
  const [a, b] = SKY[waktu] || SKY.siang, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, a); gr.addColorStop(1, b);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = gr; g.fillRect(x, y, w, h);
  if (waktu === 'malam') { g.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { g.globalAlpha = .4 + .4 * Math.sin(clock * 1.5 + i * 2.1); g.fillRect(x + ((i * 97) % 100) / 100 * w, y + ((i * 53) % 55) / 100 * h, 2, 2); } g.globalAlpha = 1; }
  for (const [k, col, sp] of [[0, waktu === 'malam' ? '#1b2650' : '#7a6a9a', .5], [1, waktu === 'malam' ? '#10183a' : '#4f4570', 1]]) {
    const bw = w * (.14 - k * .03), n = Math.ceil(w / bw) + 2, o = (off * sp) % bw, sh = Math.floor(off * sp / bw);
    for (let i = -1; i < n; i++) {
      const hh = h * (.2 + ((hash('b' + k + (i + sh)) % 40) / 100)), bx = x + i * bw - o; g.fillStyle = col; g.fillRect(bx, y + h - hh, bw * .92, hh);
      if (waktu !== 'siang') { g.fillStyle = 'rgba(255,214,120,.7)'; for (let j = 0; j < 4; j++) if ((hash('w' + k + i + j + sh) % 3) === 0) g.fillRect(bx + bw * .2, y + h - hh + 10 + j * 22, 5, 7); }
    }
  }
  g.restore();
}
function steam(g, x, y, s, clock) {
  g.save(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = s * .07; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { const p = (clock * .5 + i / 3) % 1, x0 = x + (i - 1) * s * .3; g.globalAlpha = (1 - p) * .55; g.beginPath(); g.moveTo(x0, y); g.bezierCurveTo(x0 + Math.sin(p * 6 + i) * s * .2, y - s * .5 * p, x0 - Math.sin(p * 5) * s * .2, y - s * .9 * p, x0, y - s * 1.2 * p - s * .2); g.stroke(); }
  g.restore();
}
function kalenderBox(g, x, y, s, txt) {
  const [bln, hari] = String(txt).split(/\s+/); g.fillStyle = 'rgba(0,0,0,.18)'; rr(g, x + 4, y + 6, s, s * 1.08, s * .1); g.fill();
  g.fillStyle = '#f4efe6'; rr(g, x, y, s, s * 1.08, s * .1); g.fill(); g.fillStyle = '#6b86b0'; rr(g, x, y, s, s * .3, s * .1); g.fill(); g.fillRect(x, y + s * .15, s, s * .15);
  g.fillStyle = '#fff'; g.font = `800 ${s * .16}px ${FONT}`; g.textAlign = 'center'; g.fillText((bln || '').toUpperCase(), x + s / 2, y + s * .22);
  g.fillStyle = '#3a3a4a'; g.font = `800 ${s * .5}px ${FONT}`; g.fillText(hari || '', x + s / 2, y + s * .87);
}
const BG = {
  kamar(g, W, H, t, waktu, cuaca, sc) {
    const night = waktu === 'malam', wall = night ? '#2f4b46' : waktu === 'sore' ? '#7a5f57' : '#e8d8c3';
    g.fillStyle = wall; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < W; x += W * .1) g.fillRect(x, 0, 3, H);
    const wx = W * .08, wy = H * .2, ww = W * .42, wh = H * .27; skyline(g, wx, wy, ww, wh, waktu, t * 3, t);
    if (night) { g.fillStyle = '#f4e2a8'; g.beginPath(); g.arc(wx + ww * .8, wy + wh * .25, W * .028, 0, TAU); g.fill(); g.fillStyle = '#1e2f66'; g.beginPath(); g.arc(wx + ww * .8 + W * .014, wy + wh * .25 - W * .006, W * .026, 0, TAU); g.fill(); }
    if (cuaca === 'hujan') { g.strokeStyle = 'rgba(200,220,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = wx + ((i * 47) % 100) / 100 * ww, p = (t * .6 + i * .13) % 1; g.beginPath(); g.moveTo(x, wy + p * wh * .7); g.lineTo(x, wy + p * wh * .7 + wh * .25); g.stroke(); } }
    g.strokeStyle = '#8a6a4a'; g.lineWidth = W * .02; g.strokeRect(wx, wy, ww, wh); g.lineWidth = W * .01; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * .5); g.lineTo(wx + ww, wy + wh * .5); g.stroke();
    g.fillStyle = '#cdbf9f'; g.beginPath(); g.moveTo(wx - W * .01, wy - H * .01); g.lineTo(wx + ww * .12, wy - H * .01); g.quadraticCurveTo(wx + ww * .05, wy + wh * .5, wx + ww * .13, wy + wh * 1.05); g.lineTo(wx - W * .01, wy + wh * 1.05); g.fill();
    g.beginPath(); g.moveTo(wx + ww + W * .01, wy - H * .01); g.lineTo(wx + ww * .88, wy - H * .01); g.quadraticCurveTo(wx + ww * .95, wy + wh * .5, wx + ww * .87, wy + wh * 1.05); g.lineTo(wx + ww + W * .01, wy + wh * 1.05); g.fill();
    if (night || waktu === 'sore') {
      g.strokeStyle = 'rgba(70,50,30,.7)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 20; i++) { const x = wx + ww * i / 20, y = wy + H * .005 + Math.sin(i / 20 * Math.PI) * H * .02; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      for (let i = 1; i < 12; i++) { const k = i / 12, x = wx + ww * k, y = wy + H * .005 + Math.sin(k * Math.PI) * H * .02 + 6, tw = .75 + .25 * Math.sin(t * 2 + i * 1.7); const gr = g.createRadialGradient(x, y, 0, x, y, W * .02); gr.addColorStop(0, `rgba(255,226,150,${.9 * tw})`); gr.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = gr; g.fillRect(x - W * .02, y - W * .02, W * .04, W * .04); }
    }
    if (sc.kalender) kalenderBox(g, W * .76, H * .19, W * .15, sc.kalender);
    return {headY: H * .6, front(g) {
      const dy = H * .85; g.fillStyle = '#a06f48'; g.fillRect(0, dy, W, H - dy); g.fillStyle = '#b98558'; g.fillRect(0, dy, W, H * .012); g.fillStyle = 'rgba(0,0,0,.1)'; for (let x = 0; x < W; x += W * .17) g.fillRect(x, dy + H * .02, 2, H);
      const lx = W * .1, ly = dy; g.fillStyle = '#6b5240'; g.beginPath(); g.ellipse(lx, ly, W * .045, H * .008, 0, 0, TAU); g.fill(); g.fillRect(lx - 3, ly - H * .09, 6, H * .09);
      if (night) { const gr = g.createRadialGradient(lx, ly - H * .1, 0, lx, ly - H * .1, W * .4); gr.addColorStop(0, 'rgba(255,214,140,.38)'); gr.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gr; g.fillRect(0, ly - H * .5, W * .8, H * .6); }
      g.fillStyle = night ? '#f6e7bf' : '#efe3c8'; g.beginPath(); g.moveTo(lx - W * .04, ly - H * .1); g.lineTo(lx + W * .04, ly - H * .1); g.lineTo(lx + W * .06, ly - H * .17); g.lineTo(lx - W * .06, ly - H * .17); g.closePath(); g.fill();
      const mx = W * .24, my = dy + H * .035; g.fillStyle = '#f7f3ec'; rr(g, mx - W * .03, my - H * .04, W * .06, H * .045, W * .012); g.fill(); g.strokeStyle = '#f7f3ec'; g.lineWidth = 5; g.beginPath(); g.arc(mx + W * .032, my - H * .02, W * .014, -1.2, 1.2); g.stroke(); steam(g, mx, my - H * .045, W * .05, t);
      g.save(); g.translate(W * .85, dy + H * .04); g.rotate(-.1); g.fillStyle = '#3f5578'; rr(g, -W * .08, -H * .012, W * .16, H * .03, 4); g.fill(); g.fillStyle = '#d7d1c4'; g.fillRect(-W * .075, H * .014, W * .15, H * .006); g.restore();
    }};
  },
  kereta(g, W, H, t, waktu, cuaca, sc) {
    g.fillStyle = '#d9cdb9'; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, 0, H * .6); gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H * .6);
    const wx = W * .1, wy = H * .15, ww = W * .8, wh = H * .27; skyline(g, wx, wy, ww, wh, waktu === 'siang' ? 'siang' : 'sore', t * 90, t);
    g.strokeStyle = '#5b5568'; g.lineWidth = W * .022; rr(g, wx, wy, ww, wh, W * .02); g.stroke(); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(wx + ww * .2, wy); g.lineTo(wx + ww * .35, wy); g.lineTo(wx + ww * .2, wy + wh); g.lineTo(wx + ww * .05, wy + wh); g.fill();
    g.fillStyle = '#9ea1a8'; g.fillRect(0, H * .105, W, H * .01);
    for (const x of [W * .17, W * .83]) { const sw = Math.sin(t * 2 + x) * W * .006; g.strokeStyle = '#8a8d94'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H * .115); g.lineTo(x + sw, H * .15); g.stroke(); g.strokeStyle = '#f2f2f2'; g.lineWidth = W * .012; g.beginPath(); g.arc(x + sw, H * .165, W * .022, 0, TAU); g.stroke(); }
    if (sc.kalender) { g.fillStyle = '#2b2a38'; rr(g, W * .66, H * .26, W * .26, H * .028, H * .014); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${W * .026}px ${FONT}`; g.textAlign = 'center'; g.fillText(sc.kalender.toUpperCase(), W * .79, H * .2795); }
    g.fillStyle = '#3f5a80'; rr(g, W * .12, H * .5, W * .76, H * .5, W * .06); g.fill();
    return {headY: H * .64, front(g) {
      const dy = H * .86; g.fillStyle = '#a47c58'; g.fillRect(0, dy, W, H - dy); g.fillStyle = '#bb9166'; g.fillRect(0, dy, W, H * .012);
      g.fillStyle = '#f4f0ea'; rr(g, W * .07, dy - H * .05, W * .08, H * .06, W * .012); g.fill(); g.fillStyle = '#9a6a45'; g.fillRect(W * .07, dy - H * .03, W * .08, H * .018); steam(g, W * .11, dy - H * .05, W * .05, t);
      g.save(); g.translate(W * .84, dy + H * .04); g.rotate(.18); g.fillStyle = '#e9e4d8'; rr(g, -W * .06, -H * .018, W * .12, H * .036, 4); g.fill(); g.fillStyle = '#c4b99f'; g.fillRect(-W * .05, -H * .006, W * .07, 3); g.restore();
    }};
  },
  halte(g, W, H, t, waktu, cuaca, sc) {
    const [a, b] = waktu === 'malam' ? ['#2f3a56', '#6a7a96'] : waktu === 'sore' ? ['#6b4a8f', '#f2a671'] : ['#8fb4d9', '#dceaf5'], gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(W * (.1 + i * .25), 0); g.lineTo(W * (.2 + i * .25), 0); g.lineTo(W * (.05 + i * .25), H * .6); g.lineTo(W * (-.05 + i * .25), H * .6); g.fill(); }
    for (const [x, y, r] of [[W * .82, H * .2, W * .05], [W * .3, H * .22, W * .035]]) { const gl = g.createRadialGradient(x, y, 0, x, y, r * 4); gl.addColorStop(0, 'rgba(255,230,160,.5)'); gl.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = gl; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); g.fillStyle = '#ffe8a8'; g.beginPath(); g.arc(x, y, r * .5, 0, TAU); g.fill(); }
    g.fillStyle = '#1e2538'; g.fillRect(0, H * .135, W, H * .022); g.fillRect(W * .05, H * .135, W * .02, H); g.fillRect(W * .93, H * .135, W * .02, H);
    g.fillStyle = '#e8edf6'; g.beginPath(); g.arc(W * .1, H * .21, W * .035, 0, TAU); g.fill(); g.fillStyle = '#4b5e86'; rr(g, W * .083, H * .2, W * .034, H * .018, 4); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `700 ${W * .016}px ${FONT}`; g.textAlign = 'center'; g.fillText('HALTE', W * .1, H * .255);
    if (waktu !== 'siang') { g.fillStyle = 'rgba(255,170,90,.85)'; for (let i = 0; i < 7; i++) { const p = (t * .08 + i * .15) % 1; g.fillRect(((i * 211) % 100) / 100 * W + Math.sin(t + i) * 12, H * .3 + p * H * .5, 6, 4); } }
    if (cuaca === 'hujan') { g.strokeStyle = 'rgba(220,235,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 30; i++) { const x = ((i * 137) % 100) / 100 * W, p = (t * 1.4 + i * .07) % 1; g.beginPath(); g.moveTo(x, p * H); g.lineTo(x - 8, p * H + H * .05); g.stroke(); } }
    return {headY: H * .57, front(g) {
      const dy = H * .86; g.fillStyle = '#5b4a3c'; g.fillRect(0, dy, W, H * .022); g.fillStyle = '#4a3b30'; for (let i = 0; i < 3; i++) g.fillRect(0, dy + H * .03 + i * H * .035, W, H * .022);
    }};
  },
  kafe(g, W, H, t, waktu, cuaca, sc) {
    g.fillStyle = waktu === 'malam' ? '#4a3228' : '#c9966a'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = H * .1; y < H * .6; y += H * .07) g.fillRect(0, y, W, 3);
    skyline(g, W * .55, H * .16, W * .36, H * .25, waktu, t * 4, t); g.strokeStyle = '#6b4a35'; g.lineWidth = W * .016; g.strokeRect(W * .55, H * .16, W * .36, H * .25);
    if (cuaca === 'hujan') { g.strokeStyle = 'rgba(200,220,255,.5)'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const x = W * .55 + ((i * 53) % 100) / 100 * W * .36, p = (t * .7 + i * .12) % 1; g.beginPath(); g.moveTo(x, H * .16 + p * H * .15); g.lineTo(x, H * .16 + p * H * .15 + H * .07); g.stroke(); } }
    for (const x of [W * .2, W * .4]) { g.strokeStyle = '#2b2118'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * .1 + Math.sin(t + x) * 3); g.stroke(); const gl = g.createRadialGradient(x, H * .12, 0, x, H * .12, W * .16); gl.addColorStop(0, 'rgba(255,214,140,.5)'); gl.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = gl; g.fillRect(x - W * .16, 0, W * .32, H * .3); g.fillStyle = '#f2c46d'; g.beginPath(); g.arc(x, H * .115, W * .026, Math.PI, 0); g.fill(); }
    g.fillStyle = '#7a5238'; g.fillRect(W * .04, H * .33, W * .4, H * .012); for (let i = 0; i < 4; i++) { g.fillStyle = ['#5f9a62', '#d9a35a', '#e8e0d0', '#6aa0a8'][i]; rr(g, W * (.07 + i * .09), H * .29, W * .055, H * .04, 6); g.fill(); }
    return {headY: H * .62, front(g) {
      const dy = H * .86; g.fillStyle = '#8a5d3c'; g.fillRect(0, dy, W, H - dy); g.fillStyle = '#a2714b'; g.fillRect(0, dy, W, H * .012);
      g.fillStyle = '#fbf6ee'; rr(g, W * .1, dy - H * .045, W * .09, H * .05, W * .012); g.fill(); steam(g, W * .145, dy - H * .045, W * .05, t);
      g.fillStyle = '#e9c9a0'; g.beginPath(); g.ellipse(W * .82, dy + H * .03, W * .07, H * .016, 0, 0, TAU); g.fill();
    }};
  },
};
const ALIAS = {dapur: 'kamar', sekolah: 'kamar', kantor: 'kamar', toko: 'kafe', stasiun: 'kereta', jalan: 'halte', kota: 'halte'};

// ---------- layar HP ----------
function miniCouple(g, x, y, w, h, i) {
  const bgc = ['#dfe7f1', '#f3d9d9', '#e8e1c8', '#d9e8e3'][i % 4]; g.save(); rr(g, x, y, w, h, w * .04); g.clip(); g.fillStyle = bgc; g.fillRect(x, y, w, h);
  const R = w * .17; for (const [k, sx] of [[0, -1], [1, 1]]) {
    const cx = x + w / 2 + sx * w * .2, cy = y + h * .4; g.fillStyle = k ? '#8a5a3c' : '#5f87b3'; rr(g, cx - R * 1.3, cy + R * 1.1, R * 2.6, h, R * .8); g.fill();
    g.fillStyle = '#f0c09a'; g.beginPath(); g.ellipse(cx, cy, R, R * 1.05, 0, 0, TAU); g.fill(); g.fillStyle = k ? '#1b2038' : '#4a2c3a'; g.beginPath(); g.ellipse(cx, cy - R * .3, R * 1.05, R * .8, 0, Math.PI, TAU); g.fill();
    g.fillStyle = '#2a1d26'; g.beginPath(); g.arc(cx - R * .35, cy + R * .1, R * .07, 0, TAU); g.arc(cx + R * .35, cy + R * .1, R * .07, 0, TAU); g.fill(); g.fillStyle = 'rgba(240,120,140,.5)'; g.beginPath(); g.ellipse(cx - R * .6, cy + R * .4, R * .2, R * .12, 0, 0, TAU); g.ellipse(cx + R * .6, cy + R * .4, R * .2, R * .12, 0, 0, TAU); g.fill();
  }
  g.restore();
}
function phone(g, W, H, ly, local) {
  const pw = W * .72, ph = H * .74, px = (W - pw) / 2, py = H * .17, s = pw / 380;
  g.save(); g.shadowColor = 'rgba(20,20,40,.35)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#241c3a'; rr(g, px, py, pw, ph, 34 * s); g.fill(); g.restore();
  const sx = px + 9 * s, sy = py + 9 * s, sw = pw - 18 * s, sh = ph - 18 * s; g.save(); rr(g, sx, sy, sw, sh, 26 * s); g.clip();
  const T = (txt, x, y, size, color, weight = 600, align = 'left', fam = FONT) => { g.fillStyle = color; g.font = `${weight} ${size * s}px ${fam}`; g.textAlign = align; g.fillText(txt, x, y); };
  const jenis = ly.jenis, dark = jenis === 'story';
  if (dark) { const gr = g.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#1d2b4f'); gr.addColorStop(.55, '#4a3f78'); gr.addColorStop(1, '#d9a08a'); g.fillStyle = gr; } else g.fillStyle = '#fff';
  g.fillRect(sx, sy, sw, sh);
  T('18.15', sx + 22 * s, sy + 24 * s, 11, dark ? '#fff' : '#222', 700); T('5G', sx + sw - 22 * s, sy + 24 * s, 10, dark ? '#fff' : '#222', 700, 'right');
  if (jenis === 'galeri') {
    T(ly.judul || 'Album', sx + 24 * s, sy + 68 * s, 17, '#1c1c28', 800); T(ly.sub || '', sx + 24 * s, sy + 86 * s, 10, '#8a8a99', 500);
    if (ly.tag) { g.fillStyle = '#e4ecf8'; rr(g, sx + sw - 96 * s, sy + 54 * s, 74 * s, 22 * s, 11 * s); g.fill(); T(ly.tag.toUpperCase(), sx + sw - 59 * s, sy + 69 * s, 9, '#5a6b92', 800, 'center'); }
    const items = (ly.baris || []).slice(0, 6), tw = (sw - 24 * s * 2 - 12 * s) / 2, th = tw * 1.25;
    items.forEach((c, i) => {
      const col = i % 2, row = Math.floor(i / 2), x = sx + 24 * s + col * (tw + 12 * s), y = sy + 104 * s + row * (th + 30 * s), k = pop(local - .5 - i * .45); if (k <= 0) return;
      g.save(); g.translate(x + tw / 2, y + th / 2); g.scale(k, k); g.translate(-tw / 2, -th / 2); miniCouple(g, 0, 0, tw, th, i);
      if (i === items.length - 1 && items.length > 1) { g.strokeStyle = '#2b3a67'; g.lineWidth = 3 * s; rr(g, 0, 0, tw, th, tw * .04); g.stroke(); }
      T(c.toUpperCase(), tw / 2, th + 16 * s, 8.5, '#6b6b7a', 700, 'center'); g.restore();
    });
    if (ly.kecil) T(ly.kecil, sx + sw / 2, sy + sh - 22 * s, 9.5, '#6b6b7a', 600, 'center');
  } else if (jenis === 'story') {
    g.fillStyle = 'rgba(255,255,255,.35)'; rr(g, sx + 18 * s, sy + 44 * s, sw - 36 * s, 3 * s, 2); g.fill(); g.fillStyle = '#fff'; rr(g, sx + 18 * s, sy + 44 * s, (sw - 36 * s) * clamp(local / 6, .15, 1), 3 * s, 2); g.fill();
    g.fillStyle = '#e8c2b0'; g.beginPath(); g.arc(sx + 34 * s, sy + 70 * s, 12 * s, 0, TAU); g.fill(); T(ly.pemilik || 'andini.r', sx + 54 * s, sy + 74 * s, 11, '#fff', 700); T('0m', sx + 124 * s, sy + 74 * s, 10, 'rgba(255,255,255,.7)', 500);
    const k = pop(local - .3, .6); g.save(); g.globalAlpha = clamp(k, 0, 1);
    if (ly.tag) { g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, sx + sw / 2 - 42 * s, sy + sh * .36, 84 * s, 18 * s, 9 * s); g.fill(); T(ly.tag.toUpperCase(), sx + sw / 2, sy + sh * .36 + 13 * s, 8.5, '#fff', 700, 'center'); }
    g.font = `500 ${30 * s}px ${SERIF}`; const rows = wrapText(g, ly.judul || '', sw * .72); rows.forEach((r, i) => T(r, sx + sw / 2, sy + sh * .36 + 62 * s + i * 36 * s, 30, '#fff', 500, 'center', SERIF));
    if (ly.sub) T(ly.sub, sx + sw / 2, sy + sh * .36 + 62 * s + rows.length * 36 * s + 6 * s, 10.5, 'rgba(255,255,255,.8)', 500, 'center'); g.restore();
    const reps = (ly.baris || []).slice(0, 3);
    reps.forEach((r, i) => {
      const kk = pop(local - 1.6 - i * .9); if (kk <= 0) return; const h = 30 * s, y = sy + sh - 24 * s - (reps.length - i) * (h + 8 * s) - 46 * s;
      if (i === 0) { g.fillStyle = 'rgba(251,246,236,.97)'; rr(g, sx + 20 * s, y - 52 * s, sw - 40 * s, reps.length * (h + 8 * s) + 62 * s, 14 * s); g.fill(); g.fillStyle = '#8a7a6a'; g.beginPath(); g.arc(sx + 38 * s, y - 34 * s, 9 * s, 0, TAU); g.fill(); T(ly.nama || 'Rangga', sx + 54 * s, y - 31 * s, 9.5, '#2b2438', 800); T(ly.waktu || 'membalas story kamu', sx + 54 * s, y - 20 * s, 8, '#8a8a99', 500); }
      g.save(); g.globalAlpha = clamp(kk, 0, 1); g.fillStyle = '#efe6d6'; rr(g, sx + 34 * s, y + i * (h + 8 * s) - 4 * s, sw - 68 * s, h, 13 * s); g.fill(); T(r, sx + 46 * s, y + i * (h + 8 * s) + 15 * s, 10.5, '#2b2438', 600); g.restore();
    });
  } else {
    g.fillStyle = '#f3f5f9'; g.fillRect(sx, sy, sw, sh); g.fillStyle = '#fff'; g.fillRect(sx, sy, sw, 78 * s); T(ly.judul || 'Chat', sx + sw / 2, sy + 62 * s, 14, '#1c1c28', 800, 'center');
    const first = (ly.baris || [])[0]?.split(':')[0]; let y = sy + 100 * s;
    (ly.baris || []).slice(0, 6).forEach((ln, i) => {
      const m = ln.match(/^([^:]{1,20}):\s*(.+)$/), who = m ? m[1] : '', txt = m ? m[2] : ln, mine = who && who !== first, k = pop(local - .5 - i * .9);
      g.font = `600 ${11 * s}px ${FONT}`; const rows = wrapText(g, txt, sw * .55), bh = rows.length * 15 * s + 16 * s, bw = Math.min(sw * .7, Math.max(...rows.map(r => g.measureText(r).width)) + 26 * s);
      if (k > 0) { g.save(); g.globalAlpha = clamp(k, 0, 1); const bx = mine ? sx + sw - 18 * s - bw : sx + 18 * s; g.fillStyle = mine ? '#4b78c8' : '#fff'; rr(g, bx, y, bw, bh, 14 * s); g.fill(); rows.forEach((r, j) => T(r, bx + 13 * s, y + 20 * s + j * 15 * s, 11, mine ? '#fff' : '#2b2438', 600)); g.restore(); }
      y += bh + 10 * s;
    });
  }
  g.restore();
  g.fillStyle = '#241c3a'; rr(g, px + pw / 2 - 40 * s, py + 14 * s, 80 * s, 14 * s, 7 * s); g.fill();
}

// ---------- teks atas, merek, pilihan ----------
export function drawBrand(g, W, H, text, dark) {
  if (!text) return; g.save(); g.font = `600 ${W * .0165}px ${FONT}`; g.fillStyle = dark ? 'rgba(40,50,80,.7)' : 'rgba(255,255,255,.78)'; g.textAlign = 'left'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 4;
  if ('letterSpacing' in g) g.letterSpacing = `${W * .0035}px`; g.fillText(String(text).toUpperCase(), W * .045, H * .0225); g.restore();
}
function chip(g, W, y, text, bg, fg, fs) {
  g.save(); g.font = `800 ${fs}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = `${fs * .1}px`; const w = g.measureText(text).width + fs * 2.2, h = fs * 1.9;
  g.fillStyle = bg; rr(g, W / 2 - w / 2, y, w, h, h / 2); g.fill(); g.fillStyle = fg; g.textAlign = 'center'; g.fillText(text, W / 2, y + h * .68); g.restore(); return h;
}
const CAP = {done: '#2b2438', now: '#e0662a', todo: '#9a93a6'};
/** cap: {who, words:[{w,a,b}], rel, k} */
export function drawCaption(g, W, H, label, cap) {
  const fs = W * .0365; let y = H * .033;
  if (label) y += chip(g, W, y, label.toUpperCase(), 'rgba(226,234,248,.94)', '#56688f', W * .0155) + H * .008;
  if (!cap || !cap.words?.length) return;
  g.save(); g.font = `700 ${fs}px ${FONT}`; const sp = g.measureText(' ').width * 1.15, maxW = W * .62, rows = [[]]; let rw = 0;
  cap.words.forEach((w, k) => { const ww = g.measureText(w.w).width; if (rw + ww > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push({...w, k, ww}); rw += ww + sp; });
  const rowW = r => r.reduce((x, w) => x + w.ww, 0) + sp * (r.length - 1), lh = fs * 1.38, bw = Math.max(W * .4, Math.max(...rows.map(rowW)) + fs * 2.4), bh = rows.length * lh + fs * (cap.who ? 2.3 : 1.5);
  const k = clamp(cap.k ?? 1, 0, 1), s = .94 + .06 * outBack(k); g.globalAlpha = clamp(k * 1.5, 0, 1); g.translate(W / 2, y + bh / 2); g.scale(s, s); g.translate(-W / 2, -(y + bh / 2));
  g.shadowColor = 'rgba(30,20,50,.28)'; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = '#fbf6ec'; rr(g, W / 2 - bw / 2, y, bw, bh, fs * .75); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#d6c9b2'; g.lineWidth = 2; g.stroke();
  let ty = y + fs * .8;
  if (cap.who) { g.font = `800 ${fs * .42}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = `${fs * .06}px`; g.fillStyle = '#a79b88'; g.textAlign = 'center'; g.fillText(cap.who.toUpperCase(), W / 2, ty); ty += fs * .55; if ('letterSpacing' in g) g.letterSpacing = '0px'; }
  g.font = `700 ${fs}px ${FONT}`; g.textAlign = 'left';
  rows.forEach((r, ri) => { let x = W / 2 - rowW(r) / 2; const yy = ty + (ri + .85) * lh - fs * .12; for (const w of r) { g.fillStyle = cap.rel >= w.b ? CAP.done : cap.rel < w.a ? CAP.todo : CAP.now; g.fillText(w.w, x, yy); x += w.ww + sp; } });
  g.restore();
}
const PIL = {A: '#6b86b0', B: '#d98a6a', C: '#c9a26a', D: '#7bb08a'};
export function drawPilihan(g, W, H, pl, local, clock) {
  const gr = g.createLinearGradient(0, H * .45, 0, H); gr.addColorStop(0, 'rgba(10,18,22,0)'); gr.addColorStop(.35, 'rgba(10,18,22,.78)'); gr.addColorStop(1, 'rgba(10,18,22,.95)'); g.fillStyle = gr; g.fillRect(0, H * .45, W, H * .55);
  const k0 = pop(local, .5); g.save(); g.globalAlpha = clamp(k0, 0, 1);
  chip(g, W, H * .033, 'PILIHAN DI TANGANMU', 'rgba(240,214,200,.95)', '#b0654a', W * .0155);
  g.font = `500 ${W * .043}px ${SERIF}`; g.fillStyle = '#fff'; g.textAlign = 'center'; wrapText(g, pl.judul || '', W * .72).forEach((r, i) => g.fillText(r, W / 2, H * .105 + i * W * .056)); g.restore();
  const opsi = (pl.opsi || []).slice(0, 4), cw = W * .84, ch = H * .062, gap = H * .012, y0 = H * .655;
  opsi.forEach((o, i) => {
    const k = pop(local - .9 - i * .5); if (k <= 0) return; const y = y0 + i * (ch + gap);
    g.save(); g.globalAlpha = clamp(k, 0, 1); g.translate(0, (1 - Math.min(1, k)) * 30); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = '#fbf6ec'; rr(g, (W - cw) / 2, y, cw, ch, ch * .22); g.fill(); g.shadowColor = 'transparent';
    g.fillStyle = PIL[o.k] || PIL.A; g.beginPath(); g.arc(W * .08 + ch * .5, y + ch / 2, ch * .3, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `800 ${ch * .3}px ${FONT}`; g.textAlign = 'center'; g.fillText(o.k, W * .08 + ch * .5, y + ch * .6);
    g.textAlign = 'left'; g.fillStyle = '#2b2438'; g.font = `700 ${ch * .26}px ${FONT}`; const tx = W * .08 + ch * 1.0, mw = cw - ch * 1.25; let t = o.t; while (g.measureText(t).width > mw && t.length > 8) t = t.slice(0, -2); if (t !== o.t) t += '…';
    g.fillText(t, tx, y + (o.s ? ch * .44 : ch * .6)); if (o.s) { g.fillStyle = '#8a8a99'; g.font = `500 ${ch * .2}px ${FONT}`; let s2 = o.s; while (g.measureText(s2).width > mw && s2.length > 8) s2 = s2.slice(0, -2); g.fillText(s2, tx, y + ch * .75); } g.restore();
  });
  const ky = pop(local - 1.2 - opsi.length * .5);
  if (ky > 0 && pl.cta) {
    const by = y0 + opsi.length * (ch + gap) + H * .012; g.save(); g.globalAlpha = clamp(ky, 0, 1); g.font = `800 ${W * .02}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = `${W * .002}px`;
    const w = g.measureText(pl.cta.toUpperCase()).width + W * .08, h = H * .034, pulse = 1 + .03 * Math.sin(clock * 4);
    g.translate(W / 2, by + h / 2); g.scale(pulse, pulse); g.fillStyle = '#e8dfd0'; rr(g, -w / 2, -h / 2, w, h, h / 2); g.fill(); g.fillStyle = '#3a3044'; g.textAlign = 'center'; g.fillText(pl.cta.toUpperCase(), 0, h * .22); g.restore();
    if (pl.catatan) { g.save(); g.globalAlpha = clamp(ky, 0, 1); g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `500 ${W * .0165}px ${FONT}`; g.textAlign = 'center'; wrapText(g, pl.catatan, W * .8).forEach((r, i) => g.fillText(r, W / 2, by + h + H * .022 + i * W * .024)); g.restore(); }
  }
}

// ---------- satu scene ----------
/** ctx: {W,H,scene,sim,local,clock,speaker,mouth,plan,cap,brand} */
export function drawIlus(g, ctx) {
  const {W, H, scene, sim, local, clock, plan} = ctx, waktu = scene.waktu || 'malam', cuaca = scene.cuaca || 'cerah';
  g.save();
  const layar = scene.layar && scene.layar.jenis;
  if (layar) {
    g.fillStyle = layar === 'story' ? '#0f1a1e' : '#e3e9f1'; g.fillRect(0, 0, W, H); const gl = g.createRadialGradient(W / 2, H * .5, 10, W / 2, H * .5, W * .9); gl.addColorStop(0, layar === 'story' ? 'rgba(74,63,120,.35)' : 'rgba(255,255,255,.7)'); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    g.translate(0, Math.sin(clock * 1.1) * H * .004); phone(g, W, H, scene.layar, local);
  } else {
    const zoom = 1.015 + .02 * Math.min(1, local / 2) + .006 * Math.sin(clock * .4); g.translate(W / 2, H * .6); g.scale(zoom, zoom); g.translate(-W / 2, -H * .6);
    const fn = BG[scene.latar] || BG[ALIAS[scene.latar]];
    let bg; if (fn) bg = fn(g, W, H, clock, waktu, cuaca, scene); else { bgStick(g, W, H, scene.latar || 'taman', waktu, cuaca, clock); bg = {headY: H * .6, front() {}}; }
    const n = Math.min(4, sim.cast.length), R = (n === 1 ? .26 : n === 2 ? .205 : .15) * W, xs = {1: [.5], 2: [.26, .74], 3: [.17, .5, .83], 4: [.13, .38, .62, .87]}[n];
    const sp = sim.states.findIndex(z => z.c.name === ctx.speaker);
    sim.states.slice(0, n).forEach((S, i) => {
      const st = S.arr[clamp(Math.round(local * 20), 0, S.arr.length - 1)], L = lookOf(plan, S.c.name, i), speaking = i === sp;
      const look = sp >= 0 && !speaking ? Math.sign(xs[sp] - xs[i]) : Math.sin(clock * .5 + L.seed) * .6;
      portrait(g, L, {cx: xs[i] * W, R: L.small ? R * .82 : R, headY: bg.headY + (L.small ? R * .25 : 0), base: H, t: clock, expr: st.expr, act: st.act, mouth: speaking ? (ctx.mouth ? ctx.mouth() : 0) : 0, speaking, look});
    });
    bg.front(g);
    if ((scene.benda || []).some(b => b.jenis === 'hp')) { const x = W * .5, y = H * .88 + Math.sin(clock * 1.7) * 3, pw = W * .17, ph = W * .21; g.fillStyle = '#f2c63d'; rr(g, x - pw / 2, y - ph / 2, pw, ph, pw * .14); g.fill(); g.fillStyle = '#d9ad22'; rr(g, x - pw * .38, y - ph * .42, pw * .34, pw * .34, pw * .1); g.fill(); g.fillStyle = '#3a3040'; g.beginPath(); g.arc(x - pw * .27, y - ph * .33, pw * .06, 0, TAU); g.arc(x - pw * .15, y - ph * .33, pw * .06, 0, TAU); g.arc(x - pw * .21, y - ph * .22, pw * .06, 0, TAU); g.fill(); }
    if (!fn) drawWeatherFront(g, W, H, cuaca, clock);
    const vg = g.createLinearGradient(0, 0, 0, H * .22); vg.addColorStop(0, 'rgba(0,0,0,.28)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = vg; g.fillRect(0, 0, W, H * .22);
  }
  g.restore();
  if (scene.pilihan && scene.pilihan.opsi?.length) drawPilihan(g, W, H, scene.pilihan, local, clock);
  else drawCaption(g, W, H, scene.label || '', ctx.cap || null);
  drawBrand(g, W, H, ctx.brand, layar && layar !== 'story');
}
