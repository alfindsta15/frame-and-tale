// Studio edit video: musik, efek suara, dan watermark di atas video unggahan. Semua bisa digeser di timeline.
import {playSfx} from './sfx.js';
import {SFX_KINDS} from './shared.js';

const CSS = `.ed{display:grid;gap:12px}.ed canvas{width:100%;max-width:300px;margin:auto;display:block;border-radius:14px;background:#000}
.ed .tl{position:relative;user-select:none;touch-action:none;background:#0c0f22;border:1px solid var(--line);border-radius:12px;padding:6px 0 6px 74px;overflow:hidden}
.ed .tr{position:relative;height:34px;margin:4px 8px 4px 0;background:#ffffff0d;border-radius:8px}.ed .tr>b{position:absolute;left:-70px;top:8px;font-size:12px;color:var(--mute);font-weight:600}
.ed .rl{height:22px;margin-right:8px;position:relative;cursor:pointer;border-bottom:1px solid var(--line)}.ed .rl i{position:absolute;top:4px;font-size:10px;color:var(--mute);font-style:normal;transform:translateX(-50%)}
.ed .blk{position:absolute;top:3px;bottom:3px;border-radius:7px;background:linear-gradient(90deg,#7c5cff,#e0479e);color:#fff;font-size:11px;padding:3px 8px;overflow:hidden;white-space:nowrap;cursor:grab}
.ed .vo{position:absolute;inset:3px 0;border-radius:7px;background:#4cd0a055;color:#bff;font-size:11px;padding:3px 8px}
.ed .mk{position:absolute;top:2px;width:22px;height:30px;margin-left:-11px;border-radius:6px;background:#ffd23f;color:#17223b;font-size:10px;text-align:center;line-height:30px;cursor:grab;font-weight:800}
.ed .mk.on{outline:3px solid #fff}.ed .ph{position:absolute;top:0;bottom:0;width:2px;background:#ff4d6d;pointer-events:none}
.ed .grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.ed label.f{display:grid;gap:4px;font-size:13px}`;

export function mountEditor(root, c) {
  if (!root) return;
  const p = c.p;
  if (!document.getElementById('edcss')) document.head.insertAdjacentHTML('beforeend', `<style id="edcss">${CSS}</style>`);
  p.edit ??= {sfx: [], wm: {on: true, pos: 'ka', size: 3.2, op: 75}, off: 0, duck: 30, auto: false};
  const E = p.edit, asli = p.video.asli || {f: p.video.f, v: p.video.v, size: p.video.size};
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = c.fileUrl(asli);
  let total = 0, sel = -1, from = 0, ctl = null, cache = {};
  const $ = s => root.querySelector(s), fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const get = async ref => (await fetch(c.fileUrl(ref))).arrayBuffer();

  v.onloadedmetadata = () => { total = Number.isFinite(v.duration) ? v.duration : (p.video.seconds || 0); build(); };
  v.onerror = () => { root.textContent = 'Video tidak bisa dibaca.'; };

  function autoSfx() {
    const T = c.times; if (!T) return c.toast('Detik kalimat belum siap. Unggah audio utuh di langkah Suara.', true);
    const out = [], map = [[/lari|jalan|langkah|kabur/, 'langkah'], [/ketuk|gedor/, 'ketukan'], [/pintu/, 'pintu'], [/petir|kilat|jedar/, 'petir'], [/alarm|bel\b|lonceng/, 'lonceng'], [/jam\b|waktu/, 'jam'], [/angin/, 'angin'], [/hujan/, 'hujan'], [/api\b|terbakar|kebakar/, 'api'], [/burung|ayam/, 'burung']];
    let k = 0;
    p.plan.scene.forEach((s, i) => {
      const t0 = T[k]?.[0] ?? 0;
      if (i > 0) out.push({jenis: 'whoosh', at: Math.max(0, t0 - .15), vol: 70});
      (s.sfx || []).forEach(x => out.push({jenis: x.jenis, at: t0 + (+x.mulai || 0), vol: 70}));
      s.dialog.forEach(d => { const a = T[k]?.[0]; const m = map.find(([re]) => re.test(d.teks.toLowerCase())); if (m && a != null && !out.some(o => o.jenis === m[1] && Math.abs(o.at - a) < 3)) out.push({jenis: m[1], at: a, vol: 70}); k++; });
    });
    E.sfx = out.filter(o => o.at < total - .3 && SFX_KINDS[o.jenis]).sort((a, b) => a.at - b.at).slice(0, 14); E.auto = true; sel = -1; c.save(); build();
    c.toast(`${E.sfx.length} efek ditambahkan. Geser atau hapus sesuai selera.`);
  }

  function drawWM(g, W, H) {
    if (!E.wm.on) return;
    const name = (p.brand?.name || 'Frame & Tale').trim(), fs = H * E.wm.size / 100, m = W * .04;
    g.save(); g.globalAlpha = E.wm.op / 100; g.font = `800 ${fs}px 'Segoe UI',sans-serif`; g.textBaseline = 'middle';
    const tw = g.measureText(name).width, bw = tw + fs * 2.3, bh = fs * 1.7, kanan = E.wm.pos === 'ka' || E.wm.pos === 'kb', atas = E.wm.pos === 'ka' || E.wm.pos === 'ki';
    const x = kanan ? W - m - bw : m, y = atas ? H * .05 : H * .86 - bh;
    g.fillStyle = '#0b0d1fb3'; g.beginPath(); g.roundRect(x, y, bw, bh, bh / 2); g.fill();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(x + fs * .6, y + bh / 2 - fs * .45); g.lineTo(x + fs * .6, y + bh / 2 + fs * .45); g.lineTo(x + fs * 1.4, y + bh / 2); g.fill();
    g.fillStyle = '#fff'; g.fillText(name, x + fs * 1.7, y + bh / 2 + 1); g.restore();
  }

  async function prep() {
    const ac = cache.ac || (cache.ac = new AudioContext()); await ac.resume();
    if (!cache.voice) {
      cache.voice = await ac.decodeAudioData(await get(asli)).catch(() => { throw new Error('Video ini tidak punya suara. Minta Claude menggabungkan audionya.'); });
      const d = cache.voice.getChannelData(0), n = Math.floor(cache.voice.sampleRate * .05); cache.rms = [];
      for (let i = 0; i < d.length; i += n) { let x = 0; for (let k = i; k < Math.min(i + n, d.length); k++) x += d[k] * d[k]; cache.rms.push(Math.sqrt(x / n)); }
      cache.gate = [...cache.rms].sort((a, b) => a - b)[Math.floor(cache.rms.length * .95)] * .1;
    }
    if (p.music && cache.mk !== p.music.v) { cache.music = await ac.decodeAudioData(await get(p.music)); cache.mk = p.music.v; }
    return ac;
  }

  async function play(record) {
    if (ctl) return;
    let ac; try { ac = await prep(); } catch (e) { return c.toast(e.message, true); }
    const cv = $('canvas'), g = cv.getContext('2d'), start = record ? 0 : from, W = cv.width = v.videoWidth, H = cv.height = v.videoHeight;
    const master = ac.createGain(), dest = ac.createMediaStreamDestination(), vo = ac.createBufferSource(), duck = ac.createGain();
    master.connect(dest); if (!record) master.connect(ac.destination);
    vo.buffer = cache.voice; vo.connect(master);
    const keras = (p.music?.vol ?? 0) / 100, kecil = keras * (E.duck / 100), t0 = ac.currentTime + .1, srcs = [vo];
    const bicara = i => cache.rms.slice(Math.max(0, i - 8), i + 4).some(x => x > cache.gate);
    if (p.music && cache.music) {
      const m = ac.createBufferSource(); m.buffer = cache.music; m.loop = true; m.connect(duck).connect(master); srcs.push(m);
      const at = E.off - start; at >= 0 ? m.start(t0 + at, 0) : m.start(t0, (-at) % cache.music.duration);
      const first = Math.floor(start / .05); let last = bicara(first);
      duck.gain.setValueAtTime(last ? kecil : keras, t0);
      cache.rms.forEach((_, i) => { if (i <= first) return; const b = bicara(i); if (b !== last) duck.gain.setTargetAtTime(b ? kecil : keras, t0 + i * .05 - start, b ? .08 : .3); last = b; });
      duck.gain.setTargetAtTime(0, t0 + Math.max(0, total - start - 1), .25);
    }
    const sg = ac.createGain(); sg.connect(master);
    E.sfx.forEach(x => { if (x.at >= start) playSfx(ac, sg, x.jenis, t0 + x.at - start, 3, x.vol / 100); });
    vo.start(t0, start); v.currentTime = start;
    const chunks = []; let rec;
    if (record) {
      const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
      rec = new MediaRecorder(new MediaStream([...cv.captureStream(30).getTracks(), ...dest.stream.getTracks()]), {mimeType: type, videoBitsPerSecond: Math.min(5e6, Math.floor(40 * 8e6 / total))});
      rec.ondataavailable = e => chunks.push(e.data); rec.type = type; rec.start(1000);
    }
    await v.play();
    const frame = () => { g.drawImage(v, 0, 0, W, H); drawWM(g, W, H); };
    ctl = {stop: false, rec, chunks, srcs};
    const ph = $('.ph'), pps = () => $('.rl').clientWidth / total;
    await new Promise(done => {
      const tick = () => {
        const t = start + ac.currentTime - t0;
        if (ctl.stop || t >= total) return done();
        frame(); ph.style.left = Math.max(0, t) * pps() + 'px'; $('#edt').textContent = fmt(Math.max(0, t));
        if (record) c.setProgress?.(t / total);
        if (record) setTimeout(tick, 33); else requestAnimationFrame(tick);
      };
      tick();
    });
    v.pause(); srcs.forEach(s => { try { s.stop(); } catch {} });
    const mine = ctl; ctl = null; $('#edplay').textContent = 'Putar';
    if (record) {
      await new Promise(ok => { mine.rec.onstop = ok; mine.rec.state !== 'inactive' ? mine.rec.stop() : ok(); });
      if (mine.stop) return c.toast('Dibatalkan.');
      const ext = mine.rec.type.includes('mp4') ? 'mp4' : 'webm';
      const f = await c.putFile(`edit.${ext}`, new Blob(mine.chunks, {type: mine.rec.type.split(';')[0]}));
      p.video = {f: f.f, v: f.v, size: f.size, seconds: total, asli}; c.save(); await c.flush(); c.setBusy(false); c.render(); c.toast('Video hasil edit tersimpan. Tonton, lalu kirim.');
    }
  }

  function build() {
    const pct = x => (x / total * 100) + '%', M = p.music;
    root.innerHTML = `<div class="ed"><canvas width="540" height="960"></canvas>
      <div class="row"><button class="btn primary" id="edplay">Putar</button><button class="btn" id="edrec">Simpan hasil edit</button><span class="hint" id="edt">0:00.0</span><span class="hint">Klik penggaris untuk memilih titik mulai.</span></div>
      <div class="tl"><div class="rl">${Array.from({length: Math.floor(total / 5) + 1}, (_, i) => `<i style="left:${pct(i * 5)}">${i * 5}s</i>`).join('')}</div>
        <div class="tr"><b>Suara</b><div class="vo">Suara video (tetap)</div></div>
        <div class="tr" id="trm"><b>Musik</b>${M ? `<div class="blk" id="mblk" style="left:${pct(Math.min(E.off, total))};right:0">${M.name}</div>` : ''}</div>
        <div class="tr" id="trs"><b>Efek</b>${E.sfx.map((x, i) => `<div class="mk ${i === sel ? 'on' : ''}" data-i="${i}" style="left:${pct(x.at)}" title="${SFX_KINDS[x.jenis]?.label || x.jenis}">${i + 1}</div>`).join('')}</div>
        <div class="ph" style="left:${from / total * 100}%"></div></div>
      <div class="grid2">
        <div><b>Musik</b><div class="row"><label class="btn">${M ? 'Ganti musik' : 'Unggah musik'}<input type="file" accept="audio/*" hidden data-music></label></div>
          ${M ? `<label class="f">Volume: <span id="vv">${M.vol}%</span><input type="range" min="0" max="100" id="vm" value="${M.vol}"></label>
          <label class="f">Mulai di detik: <span id="vo">${E.off.toFixed(1)}</span> (geser blok musik)<input type="range" min="0" max="${Math.floor(total * 10)}" id="mo" value="${E.off * 10}"></label>
          <label class="f">Saat ada suara, musik jadi: <span id="vd">${E.duck}%</span><input type="range" min="0" max="100" id="md" value="${E.duck}"></label>` : '<p class="hint">Musik otomatis mengecil saat narator bicara.</p>'}</div>
        <div><b>Efek suara</b><div class="row"><button class="btn" id="sauto">Efek otomatis</button><button class="btn" id="sadd">Tambah di titik mulai</button></div>
          ${sel >= 0 && E.sfx[sel] ? `<label class="f">Efek ${sel + 1}<select id="sk">${Object.entries(SFX_KINDS).map(([k, x]) => `<option value="${k}" ${k === E.sfx[sel].jenis ? 'selected' : ''}>${x.label}</option>`).join('')}</select></label>
          <label class="f">Volume: <span id="sv">${E.sfx[sel].vol}%</span><input type="range" min="0" max="100" id="svr" value="${E.sfx[sel].vol}"></label>
          <div class="row"><button class="btn small" id="shear">Dengar</button><button class="btn small danger" id="sdel">Hapus</button></div>` : '<p class="hint">Geser angka kuning untuk mengepaskan. Klik untuk mengubah.</p>'}</div>
        <div><b>Watermark</b><label class="row" style="gap:8px"><input type="checkbox" id="wo" ${E.wm.on ? 'checked' : ''}> Tampilkan nama channel</label>
          <label class="f">Posisi<select id="wp">${[['ka', 'Kanan atas'], ['ki', 'Kiri atas'], ['kb', 'Kanan bawah'], ['kib', 'Kiri bawah']].map(([k, n]) => `<option value="${k}" ${E.wm.pos === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
          <label class="f">Ukuran<input type="range" min="2" max="6" step=".2" id="ws" value="${E.wm.size}"></label>
          <label class="f">Kejelasan<input type="range" min="20" max="100" id="wa" value="${E.wm.op}"></label></div></div></div>`;
    const cv = $('canvas'); cv.width = v.videoWidth || 540; cv.height = v.videoHeight || 960;
    const still = () => { v.currentTime = from; v.onseeked = () => { const g = cv.getContext('2d'); g.drawImage(v, 0, 0, cv.width, cv.height); drawWM(g, cv.width, cv.height); }; }; still();
    const pps = () => $('.rl').clientWidth / total, keep = () => { c.save(); if (!ctl) still(); };
    $('#edplay').onclick = () => ctl ? (ctl.stop = true) : ($('#edplay').textContent = 'Berhenti', play(false));
    $('#edrec').onclick = () => { if (ctl || c.busy()) return; c.setBusy(true); c.toast('Merekam hasil edit. Biarkan tab ini terbuka di layar.', false, 0); play(true).catch(e => { c.setBusy(false); c.toast(e.message, true); }); };
    $('.rl').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); from = Math.max(0, Math.min(total - .2, (e.clientX - r.left) / pps())); $('.ph').style.left = from * pps() + 'px'; still(); };
    // seret blok musik dan penanda efek
    const drag = (el, get, set) => el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId); const x0 = e.clientX, v0 = get(), mv = ev => set(Math.max(0, Math.min(total - .2, v0 + (ev.clientX - x0) / pps())));
      const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); keep(); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
    });
    const mb = $('#mblk'); if (mb) drag(mb, () => E.off, t => { E.off = t; mb.style.left = t * pps() + 'px'; $('#vo').textContent = t.toFixed(1); $('#mo').value = t * 10; });
    root.querySelectorAll('.mk').forEach(el => {
      const i = +el.dataset.i; drag(el, () => E.sfx[i].at, t => { E.sfx[i].at = t; el.style.left = t * pps() + 'px'; });
      el.addEventListener('click', () => { if (sel !== i) { sel = i; build(); } });
    });
    const on = (id, fn) => { const x = $(id); if (x) x.oninput = x.onchange = fn; };
    on('#vm', e => { M.vol = +e.target.value; $('#vv').textContent = M.vol + '%'; keep(); });
    on('#mo', e => { E.off = e.target.value / 10; mb.style.left = E.off * pps() + 'px'; $('#vo').textContent = E.off.toFixed(1); keep(); });
    on('#md', e => { E.duck = +e.target.value; $('#vd').textContent = E.duck + '%'; keep(); });
    on('#wo', e => { E.wm.on = e.target.checked; keep(); }); on('#wp', e => { E.wm.pos = e.target.value; keep(); });
    on('#ws', e => { E.wm.size = +e.target.value; keep(); }); on('#wa', e => { E.wm.op = +e.target.value; keep(); });
    on('#sk', e => { E.sfx[sel].jenis = e.target.value; c.save(); build(); }); on('#svr', e => { E.sfx[sel].vol = +e.target.value; $('#sv').textContent = e.target.value + '%'; c.save(); });
    $('#sauto') && ($('#sauto').onclick = autoSfx);
    $('#sadd').onclick = () => { E.sfx.push({jenis: 'whoosh', at: from, vol: 70}); sel = E.sfx.length - 1; c.save(); build(); };
    $('#sdel') && ($('#sdel').onclick = () => { E.sfx.splice(sel, 1); sel = -1; c.save(); build(); });
    $('#shear') && ($('#shear').onclick = async () => { const ac = await prep().catch(() => new AudioContext()); const o = ac.createGain(); o.gain.value = .8; o.connect(ac.destination); playSfx(ac, o, E.sfx[sel].jenis, ac.currentTime + .05, 2, E.sfx[sel].vol / 100); });
    if (!E.auto && !E.sfx.length && c.times) autoSfx();
  }
}
