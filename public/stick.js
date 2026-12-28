// Mesin animasi stickman: latar, karakter, gerakan, ekspresi, benda. Semua digambar dengan kode, tanpa gambar luar.
export const LATAR = {taman: 'Taman', jalan: 'Jalan', kota: 'Kota', stasiun: 'Stasiun', kamar: 'Kamar', dapur: 'Dapur', sekolah: 'Sekolah', kantor: 'Kantor', pantai: 'Pantai', hutan: 'Hutan', toko: 'Toko', kosong: 'Panggung polos', kereta: 'Kereta', halte: 'Halte bus', kafe: 'Kafe'};
export const WAKTU = ['siang', 'sore', 'malam'];
export const CUACA = ['cerah', 'hujan', 'salju', 'berawan'];
export const AKSI = ['diam', 'jalan', 'lari', 'lambai', 'tunjuk', 'duduk', 'lompat', 'berpikir', 'kaget', 'tertawa', 'sedih', 'marah', 'angguk'];
export const EKSPRESI = ['biasa', 'senang', 'sedih', 'marah', 'kaget', 'bingung', 'takut'];
export const BENDA = ['pohon', 'rumah', 'pintu', 'lampu', 'bulan', 'matahari', 'awan', 'bintang', 'bangku', 'meja', 'kursi', 'mobil', 'kereta', 'surat', 'hati', 'tanda_tanya', 'tanda_seru', 'bola', 'bunga', 'jam', 'buku', 'telepon', 'kue', 'hadiah', 'hp'];

const INK = '#1c2540', TAU = Math.PI * 2;
const CHAR_COLORS = ['#ff7043', '#29b6f6', '#66bb6a', '#ab47bc', '#ffb300', '#ec407a'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

// ---------- latar ----------
const SKY = {siang: ['#6fc7ff', '#e3f6ff'], sore: ['#ff8a65', '#ffe0a8'], malam: ['#0a1230', '#2c3f7d']};
const INDOOR = {kamar: ['#f2dfc0', '#b58455'], dapur: ['#cfe8ef', '#c9a77c'], sekolah: ['#e6efcd', '#b6925f'], kantor: ['#dbe3ee', '#8f98a6'], toko: ['#f5dcc0', '#a8754a']};

function ellipse(g, x, y, rx, ry, fill) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); }
function box(g, x, y, w, h, fill, r = 0) {
  g.fillStyle = fill; g.beginPath();
  if (r && g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h);
  g.fill();
}
function cloud(g, x, y, s, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = '#fff'; for (const [dx, dy, r] of [[0, 0, 1], [-1.1, .3, .75], [1.1, .25, .8], [.4, -.45, .8]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, TAU); g.fill(); } g.restore(); }
function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

function sky(g, W, H, hz, waktu, t) {
  const c = SKY[waktu] || SKY.siang, gr = g.createLinearGradient(0, 0, 0, hz);
  gr.addColorStop(0, c[0]); gr.addColorStop(1, c[1]); g.fillStyle = gr; g.fillRect(0, 0, W, hz + 2);
  if (waktu === 'malam') {
    for (let i = 0; i < 40; i++) { g.globalAlpha = .5 + .5 * Math.sin(t * 2 + i * 3.1); g.fillStyle = '#fff'; g.beginPath(); g.arc(((i * 0.618) % 1) * W, ((i * 0.37) % 1) * hz * .8, 1.5 + (i % 3), 0, TAU); g.fill(); }
    g.globalAlpha = 1; ellipse(g, W * .8, H * .12, W * .06, W * .06, '#fff6c8'); ellipse(g, W * .8 + W * .02, H * .12 - W * .01, W * .055, W * .055, '#16224d');
  } else if (waktu === 'sore') ellipse(g, W * .72, hz - H * .03, W * .12, W * .12, '#fff1b8');
  else { ellipse(g, W * .8, H * .12, W * .075, W * .075, 'rgba(255,255,255,.55)'); ellipse(g, W * .8, H * .12, W * .05, W * .05, '#ffe36e'); }
  if (waktu !== 'malam') { cloud(g, ((t * 6) % (W * 1.4)) - W * .2, H * .1, W * .06, .9); cloud(g, ((t * 4 + W * .6) % (W * 1.4)) - W * .2, H * .2, W * .05, .8); }
}
function tree(g, x, y, s, c1 = '#2e9a4f') { box(g, x - s * .07, y - s * .5, s * .14, s * .5, '#7a5230'); ellipse(g, x, y - s * .72, s * .38, s * .36, c1); ellipse(g, x - s * .2, y - s * .55, s * .26, s * .24, c1); ellipse(g, x + s * .22, y - s * .56, s * .26, s * .24, c1); }
function building(g, x, y, w, h, c, lit, t) {
  box(g, x, y - h, w, h, c);
  const cols = Math.max(2, Math.floor(w / 34)), rows = Math.max(2, Math.floor(h / 46));
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const on = lit && (hash(`${x}${i}${j}`) % 3) > 0; box(g, x + 10 + i * (w - 20) / cols, y - h + 14 + j * (h - 24) / rows, (w - 20) / cols * .55, (h - 24) / rows * .5, on ? '#ffe9a0' : 'rgba(255,255,255,.28)'); }
}

export function drawBackground(g, W, H, latar, waktu, cuaca, t) {
  const GY = H * .74, hz = GY - H * .05, night = waktu === 'malam';
  if (INDOOR[latar]) {
    const [wall, floor] = INDOOR[latar];
    g.fillStyle = wall; g.fillRect(0, 0, W, H); box(g, 0, hz, W, H - hz, floor); box(g, 0, hz - 6, W, 8, 'rgba(0,0,0,.12)');
    // jendela dengan langit di luar
    const wx = W * .56, wy = H * .12, ww = W * .34, wh = H * .3;
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); sky(g, W, H, wy + wh, waktu, t); g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(6, W * .012); g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); g.stroke();
    if (latar === 'sekolah') { box(g, W * .06, H * .13, W * .4, H * .24, '#2f5d46', 8); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * .1, H * .2); g.lineTo(W * .3, H * .2); g.moveTo(W * .1, H * .26); g.lineTo(W * .38, H * .26); g.moveTo(W * .1, H * .32); g.lineTo(W * .24, H * .32); g.stroke(); }
    else if (latar === 'kamar') { box(g, W * .1, H * .14, W * .16, H * .13, '#fff', 6); box(g, W * .115, H * .155, W * .13, H * .1, '#f4a259', 4); ellipse(g, W * .3, GY + H * .06, W * .26, H * .025, 'rgba(183,28,28,.35)'); }
    else if (latar === 'dapur') { for (let i = 0; i < 12; i++) box(g, i * W / 11, H * .45, W / 11 - 3, 6, 'rgba(255,255,255,.7)'); box(g, 0, hz - H * .08, W * .5, H * .08, '#8d6e63'); box(g, 0, hz - H * .09, W * .5, H * .015, '#d7ccc8'); }
    else if (latar === 'kantor') { for (let i = 0; i < 6; i++) building(g, wx + i * ww / 6, wy + wh, ww / 6 - 2, wh * (.3 + (i * 37 % 5) / 12), '#8aa0b8', night, t); box(g, W * .08, H * .15, W * .3, H * .1, '#fff', 6); }
    else if (latar === 'toko') { for (let i = 0; i < 9; i++) box(g, i * W / 9, 0, W / 9 + 1, H * .08, i % 2 ? '#ef5350' : '#fff'); box(g, W * .06, H * .26, W * .4, 8, '#8d6e63'); box(g, W * .06, H * .36, W * .4, 8, '#8d6e63'); for (let i = 0; i < 6; i++) ellipse(g, W * .1 + i * W * .065, H * .25, W * .022, W * .014, '#e0a458'); }
  } else {
    sky(g, W, H, hz, waktu, t);
    const grass = night ? '#1d4f3a' : '#6bbf59';
    if (latar === 'jalan' || latar === 'kota') {
      const tall = latar === 'kota';
      for (let i = 0; i < 7; i++) { const w = W * (.16 + (i * 13 % 4) * .02), h = H * ((tall ? .3 : .16) + (i * 29 % 5) * (tall ? .06 : .025)); building(g, i * W / 6.4 - W * .04, hz, w, h, night ? '#26345f' : ['#b7c6d9', '#d9c4b0', '#c3d4c0'][i % 3], night || tall, t); }
      box(g, 0, hz, W, H - hz, '#6d7480'); box(g, 0, hz, W, H * .02, '#b9bfc8');
      g.fillStyle = '#f1f1f1'; for (let i = -1; i < 8; i++) g.fillRect(((i * W / 6) + (t * 0) % 1) , GY + H * .07, W / 12, H * .008);
    } else if (latar === 'stasiun') {
      for (let i = 0; i < 4; i++) building(g, i * W / 3.2, hz - H * .03, W * .3, H * .12, night ? '#26345f' : '#c8d3df', night, t);
      box(g, 0, hz - H * .02, W, H * .05, '#59616d'); box(g, 0, hz + H * .03, W, H * .015, '#9aa3ad');
      box(g, 0, hz + H * .045, W, H - hz, '#a5afbb'); box(g, 0, GY + H * .06, W, H * .012, '#ffd54f');
      box(g, 0, 0, W, H * .08, '#37474f'); for (const px of [.12, .5, .88]) box(g, W * px - 8, 0, 16, hz, '#455a64');
    } else if (latar === 'pantai') {
      box(g, 0, hz - H * .1, W, H * .1, night ? '#12306b' : '#2aa9e0'); for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 20) g.lineTo(x, hz - H * (.01 + i * .015) + Math.sin(x * .03 + t * 2 + i) * 4); g.stroke(); }
      box(g, 0, hz, W, H - hz, night ? '#7a6a4a' : '#f1d9a0');
    } else if (latar === 'hutan') {
      g.fillStyle = night ? '#1b2a52' : '#8fb7a0'; g.beginPath(); g.moveTo(0, hz); for (let i = 0; i <= 5; i++) g.lineTo(i * W / 5 + W * .1, hz - H * (.1 + (i % 2) * .08)); g.lineTo(W, hz); g.fill();
      box(g, 0, hz, W, H - hz, night ? '#17382c' : '#4f9a52'); for (const [px, s] of [[.05, 1.1], [.3, .8], [.62, 1], [.92, 1.2]]) tree(g, W * px, hz + H * .03, H * .36 * s, night ? '#14502f' : '#2a7f43');
    } else if (latar === 'kosong') {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, night ? '#1a2550' : '#cfe4ff'); gr.addColorStop(1, night ? '#0e1636' : '#f4f9ff'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      ellipse(g, W / 2, GY + H * .03, W * .4, H * .03, 'rgba(0,0,0,.08)');
    } else { // taman
      g.fillStyle = night ? '#1c4a52' : '#8fd18a'; g.beginPath(); g.moveTo(0, hz); g.quadraticCurveTo(W * .3, hz - H * .1, W * .6, hz); g.quadraticCurveTo(W * .85, hz - H * .06, W, hz); g.lineTo(W, hz + 4); g.lineTo(0, hz + 4); g.fill();
      box(g, 0, hz, W, H - hz, grass); tree(g, W * .1, hz + H * .02, H * .34, night ? '#1b6b45' : '#2e9a4f'); tree(g, W * .88, hz + H * .03, H * .4, night ? '#1b6b45' : '#2e9a4f');
      for (let i = 0; i < 9; i++) ellipse(g, ((i * .618) % 1) * W, GY + H * (.04 + (i % 3) * .018), 5, 5, ['#ff80ab', '#fff176', '#ffffff'][i % 3]);
    }
  }
  // cuaca
  if (cuaca === 'berawan') { cloud(g, W * .2, H * .09, W * .09, .95); cloud(g, W * .55, H * .15, W * .1, .9); }
  if (cuaca === 'hujan') { g.fillStyle = 'rgba(30,40,70,.22)'; g.fillRect(0, 0, W, H); }
  if (night) { g.fillStyle = 'rgba(6,10,40,.22)'; g.fillRect(0, 0, W, H); }
}
export function drawWeatherFront(g, W, H, cuaca, t) {
  if (cuaca === 'hujan') { g.strokeStyle = 'rgba(210,230,255,.65)'; g.lineWidth = Math.max(2, W * .003); g.beginPath(); for (let i = 0; i < 90; i++) { const x = ((i * 0.618 * W) + t * W * .15) % (W + 40) - 20, y = ((i * 0.37 * H) + t * H * 1.4 + i * 17) % (H + 60) - 30; g.moveTo(x, y); g.lineTo(x - W * .012, y + H * .035); } g.stroke(); }
  if (cuaca === 'salju') { g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 70; i++) { const x = ((i * 0.618 * W) + Math.sin(t + i) * 20 + W) % W, y = ((i * 0.41 * H) + t * H * .12 + i * 23) % H; g.beginPath(); g.arc(x, y, 2 + (i % 3), 0, TAU); g.fill(); } }
}

// ---------- benda ----------
const FLOAT = new Set(['surat', 'hati', 'tanda_tanya', 'tanda_seru']);
let ctxH = 1280;
function drawProp(g, kind, x, y, u, t) {
  g.save(); g.translate(x, y); g.scale(u, u); g.lineJoin = 'round'; g.lineCap = 'round';
  const o = () => { g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); };
  switch (kind) {
    case 'pohon': tree(g, 0, 0, 170); break;
    case 'rumah': box(g, -60, -70, 120, 70, '#ffe0b2', 2); g.fillStyle = '#e57373'; g.beginPath(); g.moveTo(-72, -70); g.lineTo(0, -125); g.lineTo(72, -70); g.closePath(); g.fill(); box(g, -12, -38, 24, 38, '#8d6e63'); box(g, 25, -55, 22, 22, '#90caf9'); break;
    case 'pintu': box(g, -26, -118, 52, 118, '#8d5a3b', 4); box(g, -20, -112, 40, 106, '#a97150', 3); ellipse(g, 14, -58, 3.5, 3.5, '#ffd54f'); break;
    case 'lampu': box(g, -3, -130, 6, 130, '#37474f'); g.fillStyle = '#37474f'; g.fillRect(-3, -132, 26, 6); ellipse(g, 24, -122, 24, 24, 'rgba(255,236,150,.35)'); ellipse(g, 24, -122, 8, 8, '#fff3b0'); break;
    case 'bulan': case 'matahari': break; // sudah digambar otomatis oleh latar sesuai waktu
    case 'awan': g.translate(0, -(y - ctxH * .2) / u); cloud(g, 0, 0, 13, .95); break;
    case 'bintang': g.translate(0, -(y - ctxH * .16) / u); star(g, 0, 0, 14, '#ffe57f'); star(g, 40, 30, 9, '#fff59d'); break;
    case 'bangku': box(g, -45, -34, 90, 9, '#8d6e63', 3); box(g, -45, -62, 90, 8, '#8d6e63', 3); box(g, -40, -34, 7, 34, '#5d4037'); box(g, 33, -34, 7, 34, '#5d4037'); break;
    case 'meja': box(g, -48, -50, 96, 8, '#a1744b', 3); box(g, -42, -42, 7, 42, '#6d4c41'); box(g, 35, -42, 7, 42, '#6d4c41'); break;
    case 'kursi': box(g, -16, -32, 32, 6, '#a1744b', 2); box(g, -16, -66, 6, 36, '#a1744b', 2); box(g, -14, -26, 5, 26, '#6d4c41'); box(g, 9, -26, 5, 26, '#6d4c41'); break;
    case 'mobil': box(g, -70, -42, 140, 30, '#ef5350', 8); box(g, -36, -70, 72, 30, '#ef5350', 10); box(g, -28, -64, 26, 20, '#bbdefb', 3); box(g, 2, -64, 26, 20, '#bbdefb', 3); for (const wx of [-42, 42]) { ellipse(g, wx, -10, 14, 14, '#263238'); ellipse(g, wx, -10, 6, 6, '#b0bec5'); } break;
    case 'kereta': box(g, -150, -88, 300, 66, '#42a5f5', 8); box(g, -150, -50, 300, 8, '#ffca28'); for (let i = 0; i < 5; i++) box(g, -130 + i * 55, -78, 38, 24, '#e3f2fd', 4); for (let i = 0; i < 6; i++) ellipse(g, -125 + i * 50, -14, 9, 9, '#263238'); break;
    case 'surat': g.translate(0, -90 + Math.sin(t * 2.5) * 8); g.rotate(Math.sin(t * 1.5) * .12); box(g, -22, -15, 44, 30, '#fff', 3); g.beginPath(); g.moveTo(-22, -15); g.lineTo(0, 3); g.lineTo(22, -15); o(); g.strokeRect(-22, -15, 44, 30); break;
    case 'hati': g.translate(0, -100 + Math.sin(t * 3) * 8); g.scale(1 + .08 * Math.sin(t * 6), 1 + .08 * Math.sin(t * 6)); g.fillStyle = '#ff4f78'; g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-30, -10, -16, -30, 0, -14); g.bezierCurveTo(16, -30, 30, -10, 0, 14); g.fill(); break;
    case 'tanda_tanya': case 'tanda_seru': g.translate(0, -100 + Math.sin(t * 3) * 6); g.fillStyle = kind === 'tanda_seru' ? '#e53935' : '#1e88e5'; g.font = '800 70px "Segoe UI",sans-serif'; g.textAlign = 'center'; g.fillText(kind === 'tanda_seru' ? '!' : '?', 0, 24); break;
    case 'bola': ellipse(g, 0, -12 - Math.abs(Math.sin(t * 4)) * 40, 12, 12, '#fff'); g.strokeStyle = INK; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -12 - Math.abs(Math.sin(t * 4)) * 40, 12, 0, TAU); g.stroke(); break;
    case 'bunga': box(g, -1.5, -34, 3, 34, '#388e3c'); for (let i = 0; i < 5; i++) ellipse(g, Math.cos(i * 1.2566) * 9, -38 + Math.sin(i * 1.2566) * 9, 7, 7, '#ff80ab'); ellipse(g, 0, -38, 5, 5, '#ffeb3b'); break;
    case 'jam': g.translate(0, -150); ellipse(g, 0, 0, 22, 22, '#fff'); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.moveTo(0, 0); g.lineTo(Math.sin(t * .5) * 10, -Math.cos(t * .5) * 10); g.moveTo(0, 0); g.lineTo(Math.sin(t * 6) * 16, -Math.cos(t * 6) * 16); g.stroke(); break;
    case 'buku': box(g, -16, -8, 32, 8, '#5c6bc0', 2); box(g, -14, -16, 28, 8, '#ef5350', 2); box(g, -12, -24, 24, 8, '#ffa726', 2); break;
    case 'telepon': box(g, -9, -30, 18, 30, '#263238', 4); box(g, -7, -27, 14, 22, '#80deea', 2); break;
    case 'kue': box(g, -22, -18, 44, 18, '#f8bbd0', 4); box(g, -22, -22, 44, 6, '#fff', 3); box(g, -2, -36, 4, 14, '#ffd54f'); ellipse(g, 0, -40 - Math.sin(t * 9) * 1.5, 3, 5, '#ff9800'); break;
    case 'hadiah': box(g, -20, -30, 40, 30, '#7e57c2', 3); box(g, -3, -30, 6, 30, '#ffca28'); box(g, -20, -18, 40, 5, '#ffca28'); ellipse(g, -6, -34, 8, 5, '#ffca28'); ellipse(g, 6, -34, 8, 5, '#ffca28'); break;
  }
  g.restore();
}

// ---------- karakter ----------
const LEG = 20, THIGH = 21, TORSO = 34, UARM = 18, LARM = 17, HEAD = 13;
function pose(act, t, seed, gest) {
  const s = Math.sin, P = {lean: 0, tilt: 0, up: 0, sit: false, ar: [.12, .25], al: [-.1, .25], lr: [.05, 0], ll: [-.05, 0], shake: 0, nod: 0, ground: 0};
  P.up = s(t * 2 + seed) * .8;
  const gestures = () => { const a = gest * (.5 + .5 * s(t * 3.1 + seed)); P.ar = [.5 + 1.1 * a, .5 + .9 * (.5 + .5 * s(t * 5.3 + seed))]; P.al = [-.15 - .5 * gest * (.5 + .5 * s(t * 2.3 + seed + 1)), .35]; P.tilt = .05 * s(t * 2 + seed) * gest; };
  switch (act) {
    case 'jalan': case 'lari': {
      const run = act === 'lari', f = run ? 9.5 : 5.5, A = run ? .95 : .5, w = s(t * f + seed), w2 = s(t * f + seed + Math.PI);
      P.lr = [w * A, Math.max(0, -w) * (run ? 1.7 : .9)]; P.ll = [w2 * A, Math.max(0, -w2) * (run ? 1.7 : .9)];
      P.ar = [-w * (run ? 1 : .45), run ? 1.5 : .25]; P.al = [-w2 * (run ? 1 : .45), run ? 1.5 : .25]; P.up = Math.abs(w) * (run ? 5 : 2.4); P.lean = run ? .2 : .04; break;
    }
    case 'lambai': P.ar = [2.55, .55 * s(t * 9 + seed)]; P.al = [-.15, .25]; P.tilt = .06; P.up = s(t * 2) * .8; break;
    case 'tunjuk': P.ar = [1.55, .05]; P.al = [-.2, .3]; P.lean = .05; break;
    case 'duduk': P.sit = true; P.lr = [1.5, 1.5]; P.ll = [1.5, 1.5]; P.ar = [.5, .9]; P.al = [.2, .9]; if (gest) gestures(); break;
    case 'lompat': { const j = Math.abs(s(t * 4.5 + seed)); P.up = j * 34; P.ar = [2.5, .3]; P.al = [-2.5, .3]; P.lr = [.3, j * .9]; P.ll = [-.3, j * .9]; break; }
    case 'berpikir': P.ar = [1.05, 2.15]; P.al = [.35, 1.5]; P.tilt = .2 + .04 * s(t * 1.5); P.lean = -.02; break;
    case 'kaget': P.ar = [2.1, .3]; P.al = [-2.1, .3]; P.lean = -.12; P.lr = [.25, 0]; P.ll = [-.25, 0]; P.shake = s(t * 40) * 1.2; P.up = 3; break;
    case 'tertawa': P.ar = [.7, 1.8]; P.al = [.4, 1.8]; P.lean = -.1 + .04 * s(t * 14); P.tilt = -.25; P.up = Math.abs(s(t * 9)) * 3; P.shake = s(t * 18) * .8; break;
    case 'sedih': P.lean = .13; P.tilt = .35; P.ar = [.05, .15]; P.al = [-.05, .15]; P.up = s(t * 1.2) * .6 - 1; break;
    case 'marah': P.ar = [.55, 1.95]; P.al = [.15, 1.9]; P.lean = .06; P.shake = s(t * 30) * .9; P.up = Math.abs(s(t * 5)) * 2; break;
    case 'angguk': P.nod = s(t * 5) * .16; if (gest) gestures(); break;
    default: if (gest) gestures();
  }
  return P;
}

function limb(g, x, y, a1, l1, a2, l2, w) {
  const x1 = x + Math.sin(a1) * l1, y1 = y + Math.cos(a1) * l1, x2 = x1 + Math.sin(a2) * l2, y2 = y1 + Math.cos(a2) * l2;
  g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  return [x2, y2];
}

function face(g, expr, mouth, t, seed) {
  const blink = ((t + seed * .37) % 3.6) < .12, sx = 2.5;
  g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 2.2;
  const eye = (x, y, big) => {
    if (blink && expr !== 'kaget') { g.beginPath(); g.moveTo(x - 2.4, y); g.lineTo(x + 2.4, y); g.stroke(); return; }
    if (expr === 'senang') { g.beginPath(); g.arc(x, y + 1.2, 2.8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); return; }
    if (big) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 3.8, 0, TAU); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(x + 1, y, 1.3, 0, TAU); g.fill(); return; }
    g.beginPath(); g.arc(x, y, 1.9, 0, TAU); g.fill();
  };
  const big = expr === 'kaget' || expr === 'takut';
  eye(sx + 1, -2, big); eye(sx + 8, -2, big);
  g.lineWidth = 1.8;
  const brow = (x, a) => { g.beginPath(); g.moveTo(x - 3, -7 + a); g.lineTo(x + 3, -7 - a); g.stroke(); };
  if (expr === 'marah') { brow(sx + 1, -2.4); brow(sx + 8, 2.4); } else if (expr === 'sedih') { brow(sx + 1, 2); brow(sx + 8, -2); } else if (expr === 'kaget' || expr === 'takut') { brow(sx + 1, 1); brow(sx + 8, 1); g.save(); g.translate(0, -2); brow(sx + 1, 0); brow(sx + 8, 0); g.restore(); } else if (expr === 'bingung') { brow(sx + 1, -1.5); g.save(); g.translate(0, -2); brow(sx + 8, 1); g.restore(); }
  g.lineWidth = 2.2; const mx = sx + 5;
  if (mouth > .08) { g.fillStyle = '#8b1e2d'; g.beginPath(); g.ellipse(mx, 6.2, 2.6 + mouth * 1.6, .8 + mouth * 4.2, 0, 0, TAU); g.fill(); g.stroke(); }
  else if (expr === 'senang') { g.beginPath(); g.arc(mx, 4, 4.2, .15 * Math.PI, .85 * Math.PI); g.stroke(); }
  else if (expr === 'sedih') { g.beginPath(); g.arc(mx, 9, 3.6, 1.15 * Math.PI, 1.85 * Math.PI); g.stroke(); }
  else if (expr === 'marah') { g.beginPath(); g.moveTo(mx - 3.5, 7); g.lineTo(mx + 3.5, 6); g.stroke(); }
  else if (expr === 'kaget' || expr === 'takut') { g.beginPath(); g.ellipse(mx, 7, 2.4, 3.2, 0, 0, TAU); g.stroke(); }
  else if (expr === 'bingung') { g.beginPath(); g.moveTo(mx - 4, 7); g.quadraticCurveTo(mx - 2, 4.5, mx, 7); g.quadraticCurveTo(mx + 2, 9.5, mx + 4, 7); g.stroke(); }
  else { g.beginPath(); g.moveTo(mx - 3, 6.5); g.lineTo(mx + 3, 6.5); g.stroke(); }
}

/** Gambar satu karakter. (x, gy) = titik kaki di layar. u = skala. */
function drawChar(g, c, st, t, u, mouth, speaking, W) {
  const P = pose(st.act, t - st.t0 * 0 , st.seed, speaking ? .35 + .65 * mouth : 0);
  const hipH = P.sit ? THIGH + 1 : LEG + THIGH, up = P.up, sh = P.shake;
  g.save();
  // bayangan
  ellipse(g, st.x, st.gy + 3 * u, 30 * u, 6 * u, 'rgba(0,0,0,.18)');
  g.translate(st.x + sh * u, st.gy); g.scale(u * st.dir * c.scale, u * c.scale); g.lineCap = 'round'; g.lineJoin = 'round';
  if (P.sit) { box(g, -26, -THIGH - 1, 40, 5, '#8d6e63', 2); box(g, -22, -THIGH + 3, 4, THIGH - 3, '#6d4c41'); box(g, 6, -THIGH + 3, 4, THIGH - 3, '#6d4c41'); }
  const hx = 0, hy = -hipH - up, lean = P.lean;
  const sx = hx + Math.sin(lean) * TORSO, sy = hy - Math.cos(lean) * TORSO;
  const ha = lean + P.tilt + P.nod;
  const K = 1.35, gaya = Math.floor(c.seed * 10) % 3, rok = c.acc.hair;
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); };
  const bulat = (x, y, rx, ry, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.2; g.stroke(); };
  // anggota badan bergaris tepi: tinta dulu, lalu warna di atasnya
  const tebal = (x, y, a1, l1, a2, l2, warna) => { g.strokeStyle = INK; g.lineWidth = 9; limb(g, x, y, a1, l1, a2, l2, 9); g.strokeStyle = warna; g.lineWidth = 5; return limb(g, x, y, a1, l1, a2, l2, 5); };
  const lengan = a => { const e = tebal(sx, sy + 4, a[0], UARM, a[0] + a[1], LARM, c.color); bulat(e[0], e[1], 4.2, 4.2, '#ffe0bd'); };
  const kaki = a => { const e = tebal(hx, hy, a[0], THIGH, a[0] - a[1], LEG, '#34406b'); bulat(e[0] + 4, e[1] - 1, 8, 4.5, c.color); };
  const nx = Math.cos(lean), ny = Math.sin(lean), lebar = rok ? 15 : 10;
  lengan(P.al); kaki(P.ll); kaki(P.lr);
  poly([[sx - nx * 8, sy - ny * 8], [sx + nx * 8, sy + ny * 8], [hx + nx * lebar, hy + ny * lebar + 3], [hx - nx * lebar, hy - ny * lebar + 3]], c.color);
  if (c.name === 'Si Lidi') { poly([[sx - 11, sy - 3], [sx + 11, sy - 3], [sx + 9, sy + 6], [sx - 9, sy + 6]], '#e53935'); poly([[sx - 5, sy + 5], [sx - 20, sy + 22], [sx - 9, sy + 25], [sx + 1, sy + 7]], '#e53935'); }
  if (c.acc.tie) poly([[sx, sy + 2], [sx + 4, sy + 13], [sx, sy + 19], [sx - 4, sy + 13]], '#c62828');
  lengan(P.ar);
  const hxp = sx + Math.sin(ha) * (HEAD * K + 1), hyp = sy - Math.cos(ha) * (HEAD * K + 1);
  g.save(); g.translate(hxp, hyp); g.rotate(ha); g.scale(K, K);
  if (c.acc.hair) poly([[-HEAD, -6], [-HEAD - 7, 18], [-4, 16], [0, -4]], c.hairColor);
  bulat(0, 0, HEAD, HEAD, '#ffe8cf');
  const R = HEAD + 1;
  if (c.acc.hat) { g.beginPath(); g.arc(0, -4, R, Math.PI, TAU); g.fillStyle = c.color; g.fill(); g.stroke(); box(g, -R - 5, -6, R * 2 + 12, 4, c.color, 2); }
  else {
    g.beginPath(); g.arc(0, -1, R, Math.PI * .95, Math.PI * 1.9);
    if (gaya === 0 && !rok) { g.lineTo(R + 3, -R - 2); g.lineTo(4, -R + 2); g.lineTo(2, -R - 7); g.lineTo(-4, -R); g.lineTo(-10, -R - 5); }
    else g.quadraticCurveTo(2, -3, -R + 1, -2);
    g.closePath(); g.fillStyle = c.hairColor; g.fill(); g.stroke();
    if (gaya === 1 && rok) bulat(-HEAD + 1, -HEAD + 1, 6, 6, c.hairColor);
    if (gaya === 2 && rok) poly([[-6, -HEAD - 1], [-14, -HEAD - 8], [-12, -HEAD + 2]], '#ff4f78');
  }
  g.globalAlpha = .45; ellipse(g, -2, 4, 3, 2, '#ff6f91'); ellipse(g, 13, 4, 2.5, 2, '#ff6f91'); g.globalAlpha = 1;
  g.strokeStyle = INK; g.lineWidth = 3;
  face(g, st.expr, speaking ? mouth : 0, t, st.seed);
  if (c.acc.glasses) { g.strokeStyle = INK; g.lineWidth = 1.8; for (const ex of [3.5, 10.5]) { g.beginPath(); g.arc(ex, -2, 3.6, 0, TAU); g.stroke(); } }
  g.restore();
  g.restore();
  // emote di atas kepala (tidak ikut terbalik)
  const wx = st.x + sh * u + st.dir * u * c.scale * hxp, wy = st.gy + u * c.scale * hyp, r = u * c.scale;
  emote(g, st.expr, st.act, wx, wy - 38 * r, r, t);
  if (speaking && c.name) nameTag(g, c, wx, wy - 78 * r, u, W);
}
function emote(g, expr, act, x, y, r, t) {
  g.save(); g.translate(x, y); g.textAlign = 'center'; g.font = `800 ${34 * r}px "Segoe UI",sans-serif`;
  if (expr === 'kaget' || act === 'kaget') { g.fillStyle = '#e53935'; g.fillText('!', 0, 0); }
  else if (expr === 'bingung') { g.fillStyle = '#1e88e5'; g.fillText('?', 0, Math.sin(t * 4) * 3 * r); }
  else if (act === 'berpikir') { ellipse(g, -8 * r, 8 * r, 3 * r, 3 * r, '#fff'); ellipse(g, 0, -2 * r, 5 * r, 5 * r, '#fff'); ellipse(g, 14 * r, -16 * r, 14 * r, 10 * r, '#fff'); g.fillStyle = INK; g.fillText('…', 14 * r, -9 * r); }
  else if (expr === 'marah') { g.strokeStyle = '#e53935'; g.lineWidth = 3 * r; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(d * 8 * r, 4 * r); g.lineTo(d * 14 * r, -4 * r); g.moveTo(d * 14 * r, 4 * r); g.lineTo(d * 8 * r, -4 * r); } g.stroke(); }
  else if (expr === 'sedih') { const k = (t * 1.3) % 1; ellipse(g, 12 * r, 40 * r + k * 30 * r, 3 * r, 4.5 * r, `rgba(100,181,246,${1 - k})`); }
  else if (act === 'tertawa' || expr === 'senang') { g.fillStyle = '#ff4f78'; g.globalAlpha = .75 + .25 * Math.sin(t * 5); g.font = `800 ${24 * r}px "Segoe UI",sans-serif`; if (act === 'tertawa') g.fillText('ha ha', 0, 0); else star(g, 0, 0, 10 * r, '#ffd740'); }
  else if (expr === 'takut') { ellipse(g, 16 * r, 12 * r + Math.sin(t * 6) * 2 * r, 3 * r, 5 * r, '#81d4fa'); }
  g.restore();
}
function nameTag(g, c, x, y, u, W) {
  const fs = Math.max(14, u * 11.5); g.save(); g.font = `700 ${fs}px "Segoe UI",sans-serif`; g.textAlign = 'center';
  const w = g.measureText(c.name).width + fs * 1.1, h = fs * 1.7, px = clamp(x, w / 2 + 6, W - w / 2 - 6);
  g.fillStyle = c.color; box(g, px - w / 2, y - h, w, h, c.color, h / 2); g.fillStyle = '#fff'; g.fillText(c.name, px, y - h * .3); g.restore();
}

// ---------- simulasi gerak per scene ----------
const STEP = 1 / 20;
const dirOf = (a, b) => (b >= a ? 1 : -1);

/** Susun cast scene: nama, warna, aksesori, posisi awal. */
export function castOf(plan, scene) {
  const names = [];
  for (const p of scene.pemeran || []) if (p.nama && !names.includes(p.nama)) names.push(p.nama);
  for (const d of scene.dialog) if (d.karakter !== 'Narator' && !names.includes(d.karakter)) names.push(d.karakter);
  if (!names.length) { const main = (plan.karakter || []).find(k => k.nama !== 'Narator'); names.push(main ? main.nama : 'Tokoh'); }
  const list = names.slice(0, 4), n = list.length, xs = [[.5], [.3, .7], [.2, .5, .8], [.14, .38, .62, .86]][n - 1];
  return list.map((nm, i) => {
    const info = (plan.karakter || []).find(k => k.nama === nm) || {}, look = `${info.tampilan || ''} ${info.peran || ''}`.toLowerCase();
    const idx = Math.max(0, (plan.karakter || []).filter(k => k.nama !== 'Narator').findIndex(k => k.nama === nm));
    const girl = /perempuan|gadis|ibu|wanita|nenek|putri|kakak perempuan|girl|woman/.test(look);
    const acc = {hat: /topi|caping|helm|hat|cap\b/.test(look), glasses: /kacamata|glasses/.test(look), hair: girl || /rambut panjang|long hair/.test(look), tie: /dasi|seragam|jas\b|kemeja|tie\b|suit/.test(look)};
    const sp = (scene.pemeran || []).find(p => p.nama === nm);
    return {name: nm === 'Tokoh' ? '' : nm, color: CHAR_COLORS[idx % CHAR_COLORS.length], hairColor: ['#3b2a20', '#5d4037', '#1c2540', '#8d4b2a'][hash(nm) % 4], acc,
      scale: /anak|kecil|bocah|child|kid/.test(look) ? .78 : /tua|kakek|nenek|old/.test(look) ? .94 : 1, x0: clamp(sp?.x ?? xs[i], .08, .92), seed: (hash(nm) % 100) / 10, act0: sp?.aksi || 'diam', expr0: sp?.ekspresi || 'biasa'};
  });
}

/** Hitung posisi/aksi/ekspresi tiap karakter di tiap 1/20 detik. subs: [{i,start,end,who}] */
export function simScene(plan, scene, subs, len) {
  const cast = castOf(plan, scene), n = Math.ceil(len / STEP) + 2;
  const states = cast.map(c => ({c, arr: []}));
  for (const S of states) {
    let x = S.c.x0, dir = S.c.x0 > .5 ? -1 : 1, act = S.c.act0, expr = S.c.expr0, lookAt = null;
    const faceTo = () => { const others = cast.filter(o => o !== S.c); if (!others.length) return; const sub = subs.find(s0 => (s0.start <= 0) ); void sub; };
    for (let k = 0; k < n; k++) {
      const tt = k * STEP, sub = subs.find(s => tt >= s.start && tt < s.end + .25), line = sub ? scene.dialog[sub.i] : null, mine = sub && (sub.who === S.c.name || (sub.who === 'Narator' && line && (line.tokoh ? line.tokoh === S.c.name : S === states[0])));
      if (line && mine) { if (line.aksi) act = line.aksi; if (line.ekspresi) expr = line.ekspresi; }
      else if (line && !mine && sub.who !== 'Narator') { // pendengar: menoleh ke pembicara, bereaksi ringan
        if (['jalan', 'lari', 'lompat', 'lambai', 'tunjuk', 'tertawa'].includes(act) && line.aksi !== act) act = 'diam';
        const sp = states.find(z => z.c.name === sub.who); if (sp && sp.arr.length) lookAt = sp.arr[sp.arr.length - 1].x; else lookAt = null;
      }
      else if (line && !mine) act = 'diam';
      if (act === 'jalan' || act === 'lari') {
        const sp = (act === 'lari' ? .24 : .1) * STEP; x += dir * sp; if (x > .9) { x = .9; dir = -1; } if (x < .1) { x = .1; dir = 1; }
      } else if (lookAt != null && Math.abs(lookAt - x) > .02) dir = dirOf(x, lookAt);
      else if (!line && cast.length > 1) { const o = cast.find(q => q !== S.c); const ox = states.find(z => z.c === o)?.arr[k - 1]?.x ?? o.x0; dir = dirOf(x, ox); }
      S.arr.push({x, dir, act: (act === 'jalan' || act === 'lari') ? act : act, expr});
      void faceTo;
    }
  }
  return {cast, states};
}

export const stateAt = (S, local) => S.arr[clamp(Math.round(local / STEP), 0, S.arr.length - 1)];

/** Gambar scene. ctx: {W,H,scene,sim,local,clock,mouth(name)->0..1, speaker, props} */
export function drawScene(g, ctx) {
  const {W, H, scene, sim, local, clock} = ctx; ctxH = H; const GY = H * .74, u = Math.min(H * .37, W * (sim.cast.length > 2 ? .5 : .62)) / 116;
  g.save();
  // kamera halus: dorong masuk ke arah pembicara
  const sp = ctx.speaker ? sim.states.find(z => z.c.name === ctx.speaker) : null, fx = sp ? stateAt(sp, local).x : .5, zoom = 1.02 + (sp ? .05 : .02) * Math.min(1, local / 1.2) + .01 * Math.sin(clock * .5);
  g.translate(W / 2, H * .6); g.scale(zoom, zoom); g.translate(-W / 2 + (.5 - fx) * W * .06, -H * .6);
  drawBackground(g, W, H, scene.latar || 'taman', scene.waktu || 'siang', scene.cuaca || 'cerah', clock);
  const props = [...(scene.benda || [])];
  const needsSeat = sim.states.some(z => stateAt(z, local).act === 'duduk');
  for (const b of props) drawProp(g, b.jenis, W * clamp(b.x ?? .5, .05, .95), FLOAT.has(b.jenis) ? GY - H * .03 : GY, u * .72, clock);
  void needsSeat;
  // karakter terurut dari belakang (x kecil) agar tumpang tindih wajar
  const order = [...sim.states].sort((a, b) => a.c.scale - b.c.scale);
  for (const S of order) {
    const st = stateAt(S, local), speaking = ctx.speaker && S.c.name === ctx.speaker;
    drawChar(g, S.c, {x: st.x * W, gy: GY + (S.c.scale < 1 ? 0 : H * .012), dir: st.dir, act: st.act, expr: st.expr, seed: S.c.seed, t0: 0}, clock, u, speaking ? (ctx.mouth ? ctx.mouth() : 0) : 0, speaking, W);
  }
  drawWeatherFront(g, W, H, scene.cuaca, clock);
  g.restore();
}
