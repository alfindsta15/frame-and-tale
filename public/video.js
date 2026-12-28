// Render video di browser: gambar 2D dibuat bergerak (kamera, transisi, partikel) + suara + musik + subtitle.
import {SIZES, NARRATOR, readSpec, allLines, totalDuration} from './shared.js';
import {simScene, drawScene as drawStage} from './stick.js';
import {drawNara, drawNaraHead} from './mascot.js';
import {drawIlus} from './ilus.js';
import {playSfx} from './sfx.js';
import {SFX_KINDS} from './shared.js';
const GAP = 0.35, TAIL = 0.8, TRANS = 0.55, OUTRO = 3.2;

const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const outBack = t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
// gerak kamera tiap scene: [zoom awal, zoom akhir, geser-x awal, akhir, geser-y awal, akhir] (geser -1..1 dari ruang lebih)
const MOVES = [[1.06, 1.22, 0, 0, 0, 0], [1.2, 1.06, 0, 0, 0, 0], [1.14, 1.16, -.9, .9, 0, 0], [1.14, 1.16, .9, -.9, 0, 0], [1.1, 1.2, 0, 0, .9, -.9], [1.2, 1.1, -.5, .5, -.9, .9]];
const TRANSITIONS = ['fade', 'slide', 'zoom', 'wipe', 'fade', 'slide'];

const envCache = new WeakMap();
/** Kekuatan suara per 1/60 detik (0..1), dipakai untuk menggerakkan mulut dan mendeteksi bagian yang bersuara. */
export function envelope(buf) {
  if (envCache.has(buf)) return envCache.get(buf);
  const d = buf.getChannelData(0), win = Math.max(1, Math.round(buf.sampleRate / 60)), n = Math.floor(d.length / win), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let a = 0; for (let j = i * win; j < (i + 1) * win; j++) a += d[j] * d[j]; e[i] = Math.sqrt(a / win); }
  const sorted = Array.from(e).sort((a, b) => a - b), p95 = sorted[Math.floor(n * .95)] || 1e-6;
  for (let i = 0; i < n; i++) e[i] = Math.min(1, e[i] / (p95 || 1e-6));
  envCache.set(buf, e); return e;
}
export const envAt = (env, t) => { if (!env || t < 0) return 0; const i = t * 60, k = Math.floor(i); if (k >= env.length) return 0; return (env[k] + (env[Math.min(env.length - 1, k + 1)] || 0)) / 2; };

/** Waktu (detik) saat total durasi bersuara mencapai v, memakai envelope. */
function voicedMap(env) {
  const th = .12, gap = Math.round(.22 * 60), on = new Uint8Array(env.length);
  for (let i = 0; i < env.length; i++) on[i] = env[i] > th ? 1 : 0;
  for (let i = 0, last = -1; i < on.length; i++) { if (on[i]) { if (last >= 0 && i - last <= gap) for (let k = last; k < i; k++) on[k] = 1; last = i; } } // tutup jeda singkat
  const cum = new Float32Array(env.length + 1); for (let i = 0; i < env.length; i++) cum[i + 1] = cum[i] + on[i] / 60;
  const V = cum[env.length], ends = [];
  for (let i = 1; i <= env.length; i++) if (on[i - 1] && (i === env.length || !on[i])) ends.push(cum[i]); // nilai kumulatif di akhir tiap bagian bersuara
  const snap = (v, rad = .4) => { let best = v, d = rad; for (const e of ends) if (Math.abs(e - v) < d) { d = Math.abs(e - v); best = e; } return best; }; // geser ke jeda terdekat
  const at = v => { let lo = 0, hi = env.length; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < v) lo = m + 1; else hi = m; } return Math.min(lo, env.length) / 60; };
  return {V, at, snap};
}

/** Waktu tiap kata dalam satu kalimat (detik, relatif awal kalimat), dari bagian yang benar-benar bersuara. */
export function wordTimes(sub) {
  if (sub.words) return sub.words;
  const words = sub.text.split(/\s+/).filter(Boolean), dur = Math.max(.2, sub.end - sub.start);
  const wt = words.map(w => Math.max(2, w.replace(/[^\p{L}\p{N}]/gu, '').length));
  const tot = wt.reduce((a, b) => a + b, 0);
  let at = (v) => v / tot * dur; // tanpa audio: bagi rata menurut jumlah huruf
  if (sub.env) {
    const a = Math.max(0, Math.floor(sub.es * 60)), b = Math.min(sub.env.length, Math.ceil((sub.es + dur) * 60)), seg = sub.env.subarray(a, b);
    if (seg.length > 6) {
      const vm = voicedMap(seg);
      if (vm.V > .15) { const T = v => v / tot * vm.V; at = (v, end) => Math.min(dur, (end ? vm.at(vm.snap(T(v), .15) - 0.004) : vm.at(vm.snap(T(v), .15) + 1e-3)) + (a / 60 - sub.es)); }
    }
  }
  let c = 0;
  sub.words = words.map((w, i) => { const t0 = at(c, false), t1 = at(c + wt[i], true); c += wt[i]; return {w, a: i ? t0 : Math.max(0, t0), b: Math.max(t1, t0 + .05)}; });
  return sub.words;
}

/** Susun waktu tiap scene dari audio yang ada. bufs: {lines:{key:AudioBuffer}, all:AudioBuffer|null} */
export function buildTimeline(plan, bufs, off = {intro: 0, outro: 0}) {
  const lines = allLines(plan);
  const every = lines.length > 0 && lines.every(l => bufs.lines[l.key]);
  const whole = !every && bufs.all;
  const scenes = [], clips = [];
  let t = off.intro;
  if (whole) {
    const T = bufs.all.duration, env = envelope(bufs.all), vm = voicedMap(env), tot = totalDuration(plan);
    const totalChars = plan.scene.reduce((a, s) => a + s.dialog.reduce((b, x) => b + x.teks.length, 0), 0) || 1;
    // titik awal-akhir tiap kalimat dari komposisi bagian yang bersuara (lebih akurat daripada pembagian rata)
    let c = 0; const span = plan.scene.map(s => s.dialog.map(x => { const a = c; c += x.teks.length; const va = a ? vm.snap(a / totalChars * vm.V) : 0, vb = c >= totalChars ? vm.V : vm.snap(c / totalChars * vm.V); return [vm.V > .5 ? vm.at(va + 1e-3) : a / totalChars * T, vm.V > .5 ? vm.at(vb - 0.004) : c / totalChars * T]; }));
    const bounds = [0];
    for (let i = 1; i < plan.scene.length; i++) { const prevEnd = span[i - 1].length ? span[i - 1][span[i - 1].length - 1][1] : bounds[i - 1], nextStart = span[i].length ? span[i][0][0] : prevEnd; bounds.push(Math.max(bounds[i - 1] + 1, Math.min(nextStart, (prevEnd + nextStart) / 2))); }
    bounds.push(T + TAIL);
    plan.scene.forEach((s, i) => {
      const a = bounds[i], len = Math.max(1.5, bounds[i + 1] - a);
      const subs = s.dialog.map((x, j) => ({i: j, start: Math.max(0, span[i][j][0] - a), end: Math.max(0.2, span[i][j][1] - a), text: x.teks, who: x.karakter, env, es: span[i][j][0]}));
      scenes.push({start: off.intro + a, len, subs});
    });
    t = off.intro + T + TAIL;
    clips.push({buffer: bufs.all, at: off.intro});
  } else {
    plan.scene.forEach((s, i) => {
      let o = 0, any = false;
      const subs = [];
      s.dialog.forEach((x, j) => {
        const b = bufs.lines[`${i}-${j}`];
        const d = b ? b.duration : Math.max(1.2, x.teks.split(/\s+/).length * 0.38);
        if (b) { clips.push({buffer: b, at: t + o}); any = true; }
        subs.push({i: j, start: o, end: o + d, text: x.teks, who: x.karakter, env: b ? envelope(b) : null, es: 0}); o += d + GAP;
      });
      const len = any ? Math.max(2, o + 0.3) : Math.max(s.durasi, o);
      scenes.push({start: t, len, subs}); t += len;
    });
    scenes[scenes.length - 1].len += TAIL; t += TAIL;
  }
  return {scenes, clips, total: t + off.outro, contentStart: off.intro, contentEnd: t, whole: !!whole};
}

function wrap(g, text, maxW) {
  const rows = [''];
  for (const w of text.split(/\s+/)) {
    const next = (rows[rows.length - 1] + ' ' + w).trim();
    if (g.measureText(next).width > maxW && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = next;
  }
  return rows;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

export async function renderVideo(p, {audUrl, music, brand, sfx, onProgress, preview = false, canvas = null, ctl = {}}) {
  const plan = p.plan, spec = readSpec(p.idea, p.opts), [W, H] = SIZES[spec.rasio];
  const cv = canvas || document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const ac = new (window.AudioContext || window.webkitAudioContext)();
  try {
    await ac.resume().catch(() => {});
    const dest = ac.createMediaStreamDestination(), out = preview ? ac.destination : dest;
    const decode = async url => ac.decodeAudioData(await (await fetch(url)).arrayBuffer());
    onProgress?.(0, 'Menyiapkan suara…');
    const bufs = {lines: {}, all: null};
    for (const l of allLines(plan)) { const u = audUrl(l.key); if (u) try { bufs.lines[l.key] = await decode(u); } catch {} }
    const au = allLines(plan).length && allLines(plan).every(l => bufs.lines[l.key]) ? null : audUrl('all'); if (au) try { bufs.all = await decode(au); } catch {}
    let bgm = null; if (music?.url) { try { bgm = await decode(music.url); } catch { throw new Error('Musik latar tidak bisa dibaca. Coba file MP3 atau WAV lain.'); } }
    const ILUS = plan.tampil !== 'stickman', tl = buildTimeline(plan, bufs, {intro: 0, outro: brand && !ILUS ? OUTRO : 0}), cs = tl.contentStart, ce = tl.contentEnd, bname = (brand?.name || 'Frame & Tale').trim();
    const abps = tl.total > 300 ? 64000 : 128000, bps = Math.max(2e5, Math.min(5e6, Math.floor(40 * 8e6 / tl.total) - abps));
    const type = preview ? 'x' : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    if (!type) throw new Error('Browser ini tidak bisa merekam video. Pakai Chrome atau Edge terbaru.');

    const vignette = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,0,0,.32)');

    // opsi pilihan (Pilihan A, ..., Pilihan B, ...): ditampilkan sebagai kartu animasi saat narator membacakannya
    const polls = [];
    tl.scenes.forEach(sc => sc.subs.forEach(x => { const m = String(x.text).match(/^\s*pilihan\s+([A-D])\s*[,.:]\s*(.+)$/i); if (m) polls.push({a: sc.start + x.start, b: sc.start + x.end, k: m[1].toUpperCase(), t: m[2].replace(/\.+\s*$/, '')}); }));
    const POLL_C = {A: '#ffc72c', B: '#4cc9f0', C: '#ff6b9d', D: '#7bd88f'};
    const pollOverlay = e => {
      if (polls.length < 2) return;
      const t0 = polls[0].a - .15, t1 = polls[polls.length - 1].b + 1.4; if (e < t0 || e > t1) return;
      const fade = Math.min(1, (e - t0) / .4, (t1 - e) / .4), fs = W * .043, lh = fs * 1.22, padY = fs * .55, gap = H * .022, x0 = W * .07, cw = W * .86, R = fs * .95;
      g.save(); g.fillStyle = `rgba(6,10,24,${.52 * fade})`; g.fillRect(0, 0, W, H);
      g.font = `800 ${Math.round(fs)}px "Segoe UI",sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.globalAlpha = fade; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 ${Math.round(W * .06)}px "Segoe UI",sans-serif`; g.fillText('Pilih kelanjutannya!', W / 2, H * .14); g.textAlign = 'left';
      let y = H * .19;
      for (const p of polls) {
        g.font = `800 ${Math.round(fs)}px "Segoe UI",sans-serif`;
        const rows = wrap(g, p.t, cw - R * 2 - fs * 1.9), ch = Math.max(R * 2 + padY, rows.length * lh + padY * 2);
        const k = Math.min(1, (e - p.a + .05) / .45), live = e >= p.a - .05 && e < p.b + .2;
        if (k > 0) {
          const pop = outBack(k), pulse = live ? 1 + .025 * Math.sin((e - p.a) * 9) : 1;
          g.save(); g.globalAlpha = fade * Math.min(1, k * 2); g.translate(W / 2 + (1 - pop) * W * .5, y + ch / 2); g.scale(pulse, pulse); g.translate(-W / 2, -(y + ch / 2));
          g.fillStyle = live ? 'rgba(255,255,255,.97)' : 'rgba(20,30,58,.88)'; rr(g, x0, y, cw, ch, fs * .8); g.fill();
          g.lineWidth = live ? fs * .16 : fs * .08; g.strokeStyle = POLL_C[p.k]; g.stroke();
          g.fillStyle = POLL_C[p.k]; g.beginPath(); g.arc(x0 + fs * .6 + R, y + ch / 2, R, 0, 6.283); g.fill();
          g.fillStyle = '#10182e'; g.textAlign = 'center'; g.font = `900 ${Math.round(fs * 1.3)}px "Segoe UI",sans-serif`; g.fillText(p.k, x0 + fs * .6 + R, y + ch / 2 + fs * .45); g.textAlign = 'left';
          g.font = `800 ${Math.round(fs)}px "Segoe UI",sans-serif`; g.fillStyle = live ? '#10182e' : '#fff';
          rows.forEach((r, j) => g.fillText(r, x0 + fs * 1.2 + R * 2, y + ch / 2 - (rows.length - 1) * lh / 2 + j * lh + fs * .34));
          g.restore();
        }
        y += ch + gap;
      }
      g.restore();
    };
    const sims = [];
    const mouthOf = (si, local) => {
      const sub = tl.scenes[si].subs.find(x => local >= x.start && local < x.end);
      if (!sub) return {sub: null, v: 0};
      const v = envAt(sub.env, local - sub.start + sub.es);
      return {sub, v: sub.env ? Math.min(1, v * 1.25) : (.5 + .5 * Math.sin(local * 14)) * .8};
    };
    // satu scene pada waktu lokal tertentu: panggung stickman dengan gerak dan lip-sync dari suara
    const drawScene = (i, local, len) => {
      const sc = tl.scenes[i], clock = sc.start + local;
      const sim = sims[i] ??= simScene(plan, plan.scene[i], sc.subs.map(x => ({i: x.i, start: x.start, end: x.end, who: x.who})), sc.len + 1);
      const m = mouthOf(i, local), who = m.sub && m.sub.who !== NARRATOR ? m.sub.who : '';
      if (ILUS) {
        const prior = sc.subs.filter(x => local >= x.start), last = prior[prior.length - 1], cap = last ? {who: last.who === NARRATOR ? '' : last.who, words: wordTimes(last), rel: local - last.start, k: (local - last.start + .1) / .3} : null;
        return drawIlus(g, {W, H, scene: plan.scene[i], sim, local, clock, plan, speaker: who, mouth: () => m.v, cap, brand: brand ? (plan.merek || bname) : ''});
      }
      drawStage(g, {W, H, scene: plan.scene[i], sim, local, clock, speaker: who, mouth: () => m.v});
    };
    // partikel halus yang melayang, memberi kesan hidup
    const particles = e => {
      g.save(); g.fillStyle = '#fff';
      for (let n = 0; n < 22; n++) {
        const speed = 18 + (n % 5) * 9, x = ((n * 0.6180339) % 1) * W + Math.sin(e * 0.6 + n) * 14, y = H - ((e * speed + n * 97) % (H + 60)) + 30, r = 2 + (n % 4) * 1.6;
        g.globalAlpha = 0.10 + 0.08 * Math.sin(e * 1.3 + n);
        g.beginPath(); g.arc(x, y, r * (W / 720), 0, 6.283); g.fill();
      }
      g.restore();
    };
    // subtitle karaoke: kata yang sudah diucapkan, sedang diucapkan, dan belum punya warna berbeda
    const C_DONE = '#ffd23f', C_NOW = '#ff7a2f', C_TODO = '#ffffff';
    const subtitle = (sub, local) => {
      const a = Math.min(1, (local - sub.start) / 0.25), fs = Math.round(W * 0.05), rel = local - sub.start, ws = wordTimes(sub);
      g.font = `800 ${fs}px "Segoe UI",sans-serif`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      const sp = g.measureText(' ').width * 1.35, maxW = W * 0.8, rows = [[]]; let rw = 0;
      ws.forEach((w, k) => { const ww = g.measureText(w.w).width; if (rw + ww > maxW && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push({...w, k, ww}); rw += ww + sp; });
      const rowW = r => r.reduce((x, w) => x + w.ww, 0) + sp * (r.length - 1), lh = fs * 1.28, bw = Math.max(...rows.map(rowW)) + fs * 1.2, bh = rows.length * lh + fs * 0.7, yc = H * 0.86 - bh / 2;
      g.save(); g.globalAlpha = Math.min(1, a * 1.6); g.translate(W / 2, yc); const sc = 0.82 + 0.18 * outBack(Math.min(1, a)); g.scale(sc, sc);
      g.fillStyle = 'rgba(10,18,40,.7)'; rr(g, -bw / 2, -bh / 2, bw, bh, fs * 0.5); g.fill();
      g.lineJoin = 'round'; g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = Math.max(3, fs * .09);
      rows.forEach((r, ri) => {
        let x = -rowW(r) / 2; const y = -bh / 2 + fs * 0.35 + (ri + 0.82) * lh;
        for (const w of r) {
          if (rel >= w.b) { g.fillStyle = C_DONE; g.strokeText(w.w, x, y); g.fillText(w.w, x, y); }
          else if (rel < w.a) { g.fillStyle = C_TODO; g.strokeText(w.w, x, y); g.fillText(w.w, x, y); }
          else { // kata yang sedang diucapkan: satu kata penuh berwarna oranye, sedikit membesar
            const f = (rel - w.a) / Math.max(.05, w.b - w.a), pop = 1 + .08 * Math.sin(Math.min(1, f * 4) * Math.PI / 2);
            g.save(); g.translate(x + w.ww / 2, y); g.scale(pop, pop); g.translate(-w.ww / 2, 0);
            g.fillStyle = C_NOW; g.strokeText(w.w, 0, 0); g.fillText(w.w, 0, 0); g.restore();
          }
          x += w.ww + sp;
        }
      });
      g.restore();
    };
    const navyBg = e => {
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1d2f55'); gr.addColorStop(1, '#0d1526'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const glow = g.createRadialGradient(W / 2, H * .4, 10, W / 2, H * .4, W * .8); glow.addColorStop(0, `rgba(255,199,44,${0.16 + 0.04 * Math.sin(e * 2)})`); glow.addColorStop(1, 'rgba(255,199,44,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, H);
    };
    const centered = (txt, y, fs, color, alpha = 1, maxW = W * .84) => {
      g.save(); g.globalAlpha = Math.max(0, Math.min(1, alpha)); g.font = `700 ${Math.round(fs)}px "Segoe UI",sans-serif`; g.textAlign = 'center'; g.fillStyle = color;
      const rows = wrap(g, txt, maxW); rows.forEach((r, j) => g.fillText(r, W / 2, y + j * fs * 1.2)); g.restore(); return rows.length;
    };
    const outro = o => {
      navyBg(o);
      const k = Math.min(1, o / 0.5);
      drawNara(g, W / 2, H * 0.3, W * 0.62, o, {wave: 1, flap: (o % 1.6) < 0.3 ? 1 : 0, talk: o < 1.8 ? 0.5 + 0.5 * Math.sin(o * 16) : 0, squash: 1 + 0.02 * Math.sin(o * 6)});
      centered('Terima kasih sudah menonton!', H * 0.67 + (1 - k) * 30, W * 0.05, '#fff', k, W * 0.94);
      centered(bname, H * 0.75 + (1 - k) * 30, W * 0.085, '#ffc72c', (o - 0.3) / 0.5);
      centered('Ikuti untuk cerita berikutnya', H * 0.82 + (1 - k) * 30, W * 0.04, 'rgba(255,255,255,.75)', (o - 0.6) / 0.5);
    };
    const content = e => {
      let si = tl.scenes.findIndex(s => e < s.start + s.len); if (si < 0) si = tl.scenes.length - 1;
      const sc = tl.scenes[si], local = Math.max(0, e - sc.start);
      if (si > 0 && local < TRANS) {
        const t = ease(local / TRANS), prev = tl.scenes[si - 1], kind = TRANSITIONS[si % TRANSITIONS.length];
        if (kind === 'fade') { drawScene(si - 1, prev.len, prev.len); g.globalAlpha = t; drawScene(si, local, sc.len); g.globalAlpha = 1; }
        else if (kind === 'slide') { g.save(); g.translate(-t * W, 0); drawScene(si - 1, prev.len, prev.len); g.restore(); g.save(); g.translate((1 - t) * W, 0); drawScene(si, local, sc.len); g.restore(); }
        else if (kind === 'zoom') { drawScene(si, local, sc.len); g.save(); g.translate(W / 2, H / 2); g.scale(1 + t * .6, 1 + t * .6); g.translate(-W / 2, -H / 2); g.globalAlpha = 1 - t; drawScene(si - 1, prev.len, prev.len); g.restore(); g.globalAlpha = 1; }
        else { drawScene(si - 1, prev.len, prev.len); g.save(); g.beginPath(); g.rect(0, 0, W * t, H); g.clip(); drawScene(si, local, sc.len); g.restore(); }
      } else drawScene(si, local, sc.len);
      if (ILUS) return;
      g.fillStyle = vignette; g.fillRect(0, 0, W, H);
      particles(e);
      titleCard(e);
      pollOverlay(e);
      const sub = sc.subs.find(x => local >= x.start && local < x.end) || sc.subs.find(x => local >= x.start && local < x.end + GAP);
      if (brand) {
        g.fillStyle = '#ffc72c'; g.fillRect(0, 0, W * Math.min(1, Math.max(0, (e - cs) / (ce - cs))), Math.max(5, H * 0.006));
        const pop = Math.min(1, (e - cs) / 0.5), mm = mouthOf(si, local), talking = mm.sub && mm.sub.who === NARRATOR && e < ce - 0.2 ? mm.v : 0;
        drawNaraHead(g, W * 0.115, H * 0.068, W * 0.17 * (0.001 + outBack(pop)), e, {talk: talking});
      }
      if (sub) subtitle(sub, local);
    };
    const titleCard = e => {
      const a = e - 0.3; if (a < 0 || a > 3.8) return;
      const inK = Math.min(1, a / 0.6), k = Math.min(inK, a > 3.1 ? 1 - (a - 3.1) / 0.7 : 1), fs = W * 0.085, y = H * 0.4;
      g.save(); g.fillStyle = `rgba(8,14,32,${0.55 * k})`; g.fillRect(0, 0, W, H);
      const sc = 0.78 + 0.22 * outBack(inK); g.translate(W / 2, y); g.scale(sc, sc); g.translate(-W / 2, -y);
      const n = centered(plan.judul, y, fs, '#fff', k, W * 0.84);
      g.globalAlpha = k; g.fillStyle = '#ffc72c'; const uw = W * 0.26 * inK; g.fillRect(W / 2 - uw / 2, y + (n - 1) * fs * 1.2 + fs * 0.45, uw, Math.max(6, W * 0.009));
      g.restore();
    };
    const draw = e => {
      if (brand && !ILUS && e >= ce) { const o = e - ce; content(ce - 0.001); g.globalAlpha = Math.min(1, o / 0.45); outro(o); g.globalAlpha = 1; }
      else content(e);
      if (e < 0.4) { g.fillStyle = `rgba(0,0,0,${1 - e / 0.4})`; g.fillRect(0, 0, W, H); }
      if (e > tl.total - 0.6) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (e - (tl.total - 0.6)) / 0.6)})`; g.fillRect(0, 0, W, H); }
    };

    const rec = preview ? {start() {}, stop() {}, mimeType: ''} : new MediaRecorder(new MediaStream([...cv.captureStream(30).getTracks(), ...dest.stream.getTracks()]), {mimeType: type, videoBitsPerSecond: bps, audioBitsPerSecond: abps});
    let src0 = null; const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    draw(0); rec.start(1000);
    const t0 = ac.currentTime + 0.15, w0 = performance.now() + 150;
    for (const c of tl.clips) { const s = ac.createBufferSource(); s.buffer = c.buffer; s.connect(out); s.start(t0 + c.at); }
    if (bgm) {
      // musik berulang, fade masuk/keluar, mengecil saat ada suara
      const vol = Math.min(1, Math.max(0, music.vol ?? 0.18)), gain = ac.createGain(), src = ac.createBufferSource();
      src.buffer = bgm; src.loop = true; src.connect(gain); gain.connect(out);
      gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(tl.whole ? vol * .55 : vol, t0 + 1.5);
      if (!tl.whole) for (const c of [...tl.clips].sort((a, b) => a.at - b.at)) { gain.gain.setTargetAtTime(vol * .35, t0 + c.at - 0.15, 0.12); gain.gain.setTargetAtTime(vol, t0 + c.at + c.buffer.duration + 0.1, 0.25); }
      gain.gain.setTargetAtTime(0, t0 + tl.total - 1.4, 0.4);
      src.start(t0); src.stop(t0 + tl.total + 0.3);
    }
    if (sfx?.on) {
      const sg = ac.createGain(); sg.gain.value = Math.min(1, Math.max(0, (sfx.vol ?? 60) / 100)) * 0.75; sg.connect(out);
      plan.scene.forEach((s, i) => (s.sfx || []).forEach(x => {
        if (!SFX_KINDS[x.jenis]) return;
        const at = tl.scenes[i].start + Math.min(x.mulai || 0, Math.max(0, tl.scenes[i].len - 0.3));
        playSfx(ac, sg, x.jenis, t0 + at, SFX_KINDS[x.jenis].amb ? Math.max(1.5, tl.scenes[i].start + tl.scenes[i].len - at + 0.3) : 3, 1);
      }));
    }
    await new Promise(done => {
      const tick = () => {
        const e = (performance.now() - w0) / 1000;
        if (e >= tl.total || ctl.stop) return done();
        draw(Math.max(0, e));
        onProgress?.(e / tl.total, document.hidden ? 'Tab tersembunyi, buka kembali tab ini agar video tidak macet' : `Merekam video, ${Math.round(e)} dari ${Math.round(tl.total)} detik${tl.total > 120 ? ` (sekitar ${Math.max(1, Math.ceil((tl.total - e) / 60))} menit lagi)` : ''}. Biarkan tab ini terbuka.`);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    if (preview) { try { src0?.stop?.(); } catch {} return {preview: true}; }
    await new Promise(r => { rec.onstop = r; rec.stop(); });
    const actual = (rec.mimeType || type).split(';')[0], ext = actual === 'video/mp4' ? 'mp4' : 'webm';
    let blob = new Blob(chunks, {type: actual});
    if (ext === 'webm') blob = await fixWebmDuration(blob, tl.total);
    return {blob, ext, seconds: Math.round(tl.total)};
  } finally { ac.close().catch(() => {}); }
}

/** Rekaman WEBM dari browser tidak punya durasi, jadi tidak bisa digeser. Sisipkan elemen Duration ke Info. */
async function fixWebmDuration(blob, seconds) {
  try {
    const b = new Uint8Array(await blob.arrayBuffer());
    const vint = p => { let n = 1, m = 0x80; while (n <= 8 && !(b[p] & m)) { m >>= 1; n++; } let v = b[p] & (m - 1), unk = v === m - 1; for (let i = 1; i < n; i++) { v = v * 256 + b[p + i]; if (b[p + i] !== 0xFF) unk = false; } return {len: n, val: v, unk}; };
    const idLen = p => { let n = 1, m = 0x80; while (n <= 4 && !(b[p] & m)) { m >>= 1; n++; } return n; };
    const same = (p, id) => id.every((x, i) => b[p + i] === x);
    let p = 0;
    if (!same(0, [0x1A, 0x45, 0xDF, 0xA3])) return blob;
    let sz = vint(4); p = 4 + sz.len + sz.val;
    if (!same(p, [0x18, 0x53, 0x80, 0x67])) return blob;
    const seg = vint(p + 4); let q = p + 4 + seg.len;
    while (q < b.length) {
      const il = idLen(q), sv = vint(q + il);
      if (same(q, [0x15, 0x49, 0xA9, 0x66])) {
        if (sv.unk) return blob;
        const ds = q + il + sv.len, de = ds + sv.val;
        for (let r = ds; r < de;) { const l2 = idLen(r), s2 = vint(r + l2); if (same(r, [0x44, 0x89])) return blob; r += l2 + s2.len + s2.val; }
        const dur = new Uint8Array(11); dur.set([0x44, 0x89, 0x88]); new DataView(dur.buffer).setFloat64(3, seconds * 1000);
        const newLen = sv.val + dur.length, size = new Uint8Array(8); size[0] = 0x01; for (let i = 7; i >= 1; i--) size[i] = Math.floor(newLen / Math.pow(256, 7 - i)) & 0xFF;
        return new Blob([b.slice(0, q + il), size, b.slice(ds, de), dur, b.slice(de)], {type: 'video/webm'});
      }
      if (sv.unk) return blob;
      q += il + sv.len + sv.val;
    }
  } catch {}
  return blob;
}
