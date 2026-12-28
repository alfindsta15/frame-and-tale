import {NARRATOR, VOICES, SITES, LINKS, SIZES, DEFAULT_OPTS, readSpec, planPrompt, parsePlan, FIX_PROMPT, allLines, voiceOf, styleOf, voicePrompt, voiceNotes, directorPrompt, applyDirection, novelToPlan, ceritaPrompt, KATEGORI, claudeVideoPrompt, manualPrompt, linePrompt, publishPrompt, parsePublish, totalDuration, musicPrompt, SFX_KINDS, looksLikeScript, scriptToPlan} from './shared.js';
import {LATAR, WAKTU, CUACA, AKSI, EKSPRESI, BENDA, simScene, drawScene} from './stick.js';
import {drawIlus} from './ilus.js';
import {renderVideo, buildTimeline} from './video.js';
import {mountEditor} from './editor.js';
const hash = t => { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) | 0; return h; };

// Detik tiap kalimat dihitung dari audio utuh
const TIMES = {};
function timesFor(p) {
  if (!p.audio.all) return null;
  const key = [p.id, p.audio.all.f, p.audio.all.v, ...allLines(p.plan).map(l => l.text)].join('|');
  if (!(key in TIMES)) {
    TIMES[key] = null;
    (async () => {
      const ac = new AudioContext();
      try {
        const all = await ac.decodeAudioData(await (await fetch(fileUrl(p.audio.all))).arrayBuffer());
        TIMES[key] = buildTimeline(p.plan, {lines: {}, all}).scenes.flatMap(s => s.subs.map(x => [s.start + x.start, s.start + x.end]));
        render();
      } catch { delete TIMES[key]; toast('Audio tidak bisa dibaca untuk menghitung detik.', true); }
      finally { ac.close(); }
    })();
  }
  return TIMES[key];
}
import {playSfx} from './sfx.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const S = {cfg: {}, list: [], p: null, step: 1, draft: {idea: '', durasi: 15, rasio: '9:16', bahasa: 'Indonesia', gaya: ''}, paste: '', pastePub: '', err: '', busy: false, sel: 0, previewing: false, ctl: null, runOn: false};
const STEPS = ['Cerita', 'Suara', 'Video', 'Telegram'];
const IMG = ['png', 'jpg', 'jpeg', 'webp', 'gif'], AUD = ['wav', 'mp3', 'm4a', 'ogg', 'aac', 'flac'], VID = ['mp4', 'webm', 'mov'];
const extOf = f => (f.name.split('.').pop() || '').toLowerCase();
const num = t => t.hasAttribute('data-num') ? Math.min(+t.max || 60, Math.max(+t.min || 0, Number.isNaN(+t.value) ? 8 : +t.value)) : t.value;

// ---------- util ----------
const VERSI = '15.8.0';
const LAMA = 'Aplikasi versi lama masih berjalan di latar belakang. Tutup SEMUA jendela hitam (atau restart komputer), lalu klik jalankan.bat lagi.';
async function api(method, path, body) {
  const r = await fetch('/api' + path, {method, headers: {'x-ft': '1', ...(body !== undefined && {'content-type': 'application/json'})}, body: body === undefined ? undefined : JSON.stringify(body)});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(r.status === 404 && d.error === 'Tidak ditemukan' ? LAMA : d.error || `Gagal (${r.status})`);
  if (path === '/config' && d.versi !== undefined && d.versi !== VERSI && !window.__lamaShown) { window.__lamaShown = true; setTimeout(() => toast(LAMA, true, 20000), 600); }
  return d;
}
async function putFile(name, blob) {
  const r = await fetch(`/api/projects/${S.p.id}/file?name=${encodeURIComponent(name)}`, {method: 'POST', headers: {'x-ft': '1', 'content-type': 'application/octet-stream'}, body: blob});
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Gagal mengunggah file');
  return d;
}
function toast(msg, bad = false, ms = 4500) {
  const el = $('#status'); el.textContent = msg; el.className = 'show' + (bad ? ' bad' : '');
  clearTimeout(toast.t); if (ms) toast.t = setTimeout(() => { el.className = ''; }, ms);
}
let saveT, saving = Promise.resolve();
const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 400); };
function flush() {
  clearTimeout(saveT); const p = S.p; if (!p) return saving;
  saving = saving.then(() => api('PUT', '/projects/' + p.id, p)).then(r => { if (S.p?.id === p.id) S.p.telegram = r.telegram; }).catch(e => toast(e.message, true));
  return saving;
}
const fileUrl = ref => ref ? `/files/${S.p.id}/${ref.f}?v=${ref.v}` : '';
function normalise(p) {
  p.audio ??= {}; p.audio.lines ??= {}; p.audio.all ??= null; p.music ??= null; p.sfx ??= {on: true, vol: 60}; p.brand ??= {on: true, name: 'Frame & Tale'}; p.publish ??= {judul: '', deskripsi: '', hashtag: ''}; p.opts = {...DEFAULT_OPTS, ...p.opts};
  return p;
}
const setPath = (obj, path, v) => { const k = path.split('.'); const last = k.pop(); let o = obj; for (const x of k) o = o[x]; o[last] = v; };
async function refreshList() { S.list = await api('GET', '/projects'); }
async function refreshCfg() { S.cfg = await api('GET', '/config'); }

// ---------- hitung kemajuan ----------
const audCount = p => allLines(p.plan).filter(l => p.audio.lines[l.key]).length;
const audioReady = p => !!p.audio.all || (allLines(p.plan).length > 0 && audCount(p) === allLines(p.plan).length);
function stripInfo(p, i) {
  if (!p?.plan) return {done: false, text: i === 0 ? 'Mulai di sini' : 'Selesaikan cerita dulu'};
  const m = allLines(p.plan).length;
  return [
    {done: true, text: `${p.plan.scene.length} scene`},
    {done: audioReady(p), text: p.audio.all ? 'Audio utuh siap' : audCount(p) === m ? 'Suara lengkap' : `${audCount(p)} dari ${m} suara`},
    {done: !!p.video, text: p.video ? 'Video siap' : 'Belum dibuat'},
    {done: !!p.telegram, text: p.telegram ? 'Tersimpan' : 'Belum dikirim'},
  ][i];
}

// ---------- komponen ----------
function promptBlock(id, text, {speech = false, hint = ''} = {}) {
  return `<label class="visually-hidden" for="${id}">Prompt</label>
  <textarea id="${id}" class="prompt" readonly rows="9">${esc(text)}</textarea>
  <div class="ai">
    <button class="btn" data-act="copy" data-target="${id}">Salin prompt</button>
    ${speech ? `<button class="btn primary" data-act="ai" data-target="${id}" data-url="${LINKS.speech}">Salin &amp; buka Google AI Studio (suara)</button>` : ''}
    ${Object.values(SITES).map(s => `<button class="btn" data-act="ai" data-target="${id}" data-url="${s.url}">Salin &amp; buka ${s.name}</button>`).join('')}
  </div>
  <p class="hint">Tombol akan menyalin prompt dan membuka situsnya. Di situs itu, tekan <b>Ctrl+V</b> lalu Enter.${hint ? ' ' + hint : ''}</p>`;
}
const meter = id => `<div class="meter" hidden id="${id}"><i></i></div><p class="hint" id="${id}t"></p>`;
function setMeter(id, frac, text) {
  if (S.runOn) { const b = $('#runbar'); if (b) b.style.width = Math.round(frac * 100) + '%'; const t = $('#runtxt'); if (t && text != null) t.textContent = text; }
  const m = $('#' + id); if (!m) return; m.hidden = false; m.firstElementChild.style.width = Math.round(frac * 100) + '%'; const t = $('#' + id + 't'); if (t && text != null) t.textContent = text;
}

// ---------- tampilan ----------
function viewHome() {
  const d = S.draft, siap = S.cfg.hasOpenAI || S.cfg.nGroq || S.cfg.hasGemini, aktif = [S.cfg.hasGemini && 'Gemini', S.cfg.hasOpenAI && 'ChatGPT', S.cfg.nGroq && 'Groq'].filter(Boolean);
  return `<div class="work solo"><section class="sheet">
  <h1>Cerita Jatmiko</h1>
  <div class="block"><h2>1. Pilih jenis konten</h2>
    <p class="hint">Cerita semua umur dan edukasi anak paling aman ditonton siapa saja.</p>
    <div class="stage-bar">${Object.entries(KATEGORI).map(([k, x]) => `<button class="chip ${(S.kat || 'umum') === k ? 'on' : ''}" data-act="pilihKat" data-k="${k}">${x.label}${k === 'umum' ? ' (disarankan)' : ''}</button>`).join('')}</div>
    <p class="hint">${(KATEGORI[S.kat || 'umum'].nyata ? 'Mode: berdasarkan cerita nyata yang ada, dikembangkan sedikit.' : ['edukasi', 'fakta'].includes(S.kat) ? 'Mode: fakta harus benar, ceritanya boleh dikarang.' : 'Mode: boleh karangan sendiri, terinspirasi dari bahan di internet.')}</p>
  </div>
  <div class="block"><h2>2. Cari ide dari internet atau dari link</h2>
    <div class="row"><input class="grow" data-paste="kata" value="${esc(S.kata)}" placeholder="Topik, atau tempel link berita atau website (boleh kosong)" aria-label="Topik ide"><button class="btn primary" data-act="cariIde">Buatkan ide konten</button><label class="btn ${S.busy ? 'disabled' : ''}" title="MP4, MOV, atau WEBM. Gemini menonton videonya, atau Groq menyalin suaranya.">Unggah video<input type="file" accept="video/*" hidden data-videoide></label></div>
    <p class="hint">${siap ? `AI aktif: ${aktif.join(', ')}.` : 'Belum ada API key yang terbaca.'} <button class="btn small" data-act="openSettings">Pengaturan API key</button></p>
    ${S.linkInfo ? `<div class="note"><b>Isi ${S.linkInfo.url === 'video unggahan' ? 'video' : 'link'}:</b> ${esc(S.linkInfo.judul)}<p>${esc(S.linkInfo.penjelasan)}</p>${S.linkInfo.sensitif ? '<p class="err">Topiknya sensitif, jadi ide hanya memakai tema umumnya.</p>' : ''}<button class="btn primary" data-act="storyLink">Langsung tulis cerita dari ini</button></div>` : ''}
    ${S.ide?.length ? `<p class="hint">${S.linkInfo ? 'Atau pilih ide dari sumber di atas.' : S.ideBahan ? `Ide dibuat dari ${S.ideBahan} sumber di internet${S.ideDari?.length ? ` (${S.ideDari.join(', ')})` : ''}.` : 'Ide dibuat dengan pencarian AI.'} Pilih satu, ceritanya langsung ditulis di bawah:</p>${S.ide.map((o, i) => `<div class="row"><button class="btn ${S.pilih === o ? 'primary' : ''}" data-act="pickIde" data-i="${i}">${esc(o.judul)}</button><span class="grow">${esc(o.ringkas)}${o.sumber ? ` <i>Dasar: ${esc(o.sumber)}</i>` : ''}${o.pemicu === 'tebak' ? ` <b>Serial ${o.total} bagian</b>` : o.pemicu === 'pilih' ? ' <b>Ajak pilih A/B</b>' : o.pemicu === 'tanya' ? ' <b>Ajak komentar</b>' : o.pemicu === 'subscribe' ? ' <b>Ajak like dan subscribe</b>' : ''}</span></div>`).join('')}` : ''}
  </div>
  <div class="block"><h2>3. Cerita</h2>
    ${S.pilih ? `<p class="hint">Ide terpilih: <b>${esc(S.pilih.judul)}</b>${S.pilih.sumber ? `. Dasar cerita: ${esc(S.pilih.sumber)}` : ''}</p>` : '<p class="hint">Pilih ide di atas, atau tempel ceritamu sendiri. Baris pertama boleh berisi judul.</p>'}
    <label class="visually-hidden" for="idea">Teks cerita</label>
    <textarea id="idea" class="idea" rows="14" data-draft="idea" placeholder="Cerita muncul di sini">${esc(d.idea)}</textarea>
    <div class="opts"><label class="f">Bentuk video<select data-draft="rasio">${['9:16', '16:9', '1:1'].map(v => `<option ${d.rasio === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="row"><button class="btn primary big" data-act="makeNovel">Susun adegan</button>${S.seri && S.seri.bagian < S.seri.total ? `<button class="btn" data-act="nextEp">Buat bagian ${S.seri.bagian + 1} dari ${S.seri.total}</button>` : ''}</div>
  </div>
  </section></div>`;
}

function dirSelect(path, val, list, labels, blank) {
  return `<select data-path="${path}" aria-label="${esc(path)}">${blank ? `<option value="" ${!val ? 'selected' : ''}>${blank}</option>` : ''}${list.map(k => `<option value="${k}" ${k === val ? 'selected' : ''}>${esc(labels?.[k] ?? k)}</option>`).join('')}</select>`;
}
function viewStory(p) {
  if (!p.plan) return `<div class="work solo"><section class="sheet">
    <h1>Cerita</h1>
    <p class="lead">Satu prompt berisi cerita, karakter, scene, dialog, dan arahan adegan stickman. Jawaban AI cukup ditempel kembali di bawah. Punya naskah sendiri? Ubah ide di bawah menjadi naskah berformat "Nama: kalimat".</p>
    ${S.cfg.hasAI ? `<div class="block"><h2>Otomatis dengan AI</h2><p>Tidak perlu salin tempel.</p><button class="btn primary" data-act="autoPlan">Buat cerita otomatis</button></div>` : ''}
    <div class="block"><h2>${S.cfg.hasAI ? 'Atau lewat' : '1. Salin prompt ke'} Claude, ChatGPT, atau Gemini</h2>${promptBlock('p1', planPrompt(p.idea, p.opts))}</div>
    <div class="block"><h2>${S.cfg.hasAI ? '' : '2. '}Tempel jawaban AI di sini</h2>
      <label class="visually-hidden" for="paste">Jawaban AI</label>
      <textarea id="paste" rows="8" data-paste="paste" placeholder="Tempel seluruh jawaban AI, dari tanda { sampai }">${esc(S.paste)}</textarea>
      <div class="row" style="margin-top:10px"><button class="btn primary" data-act="parsePlan">Proses jawaban</button>${S.err ? `<button class="btn" data-act="copyFix">Salin perintah perbaikan</button>` : ''}</div>
      ${S.err ? `<p class="err" role="alert">${esc(S.err)}</p>` : ''}
    </div>
    <details class="block"><summary>Ubah ide atau tempel naskah sendiri</summary>
      <textarea data-path="idea" data-rerender rows="6" aria-label="Ide">${esc(p.idea)}</textarea>
      <div class="row" style="margin-top:8px"><button class="btn" data-act="plan_from_script">Pakai teks ini sebagai naskah</button></div>
      <p class="hint">Format naskah: satu baris per ucapan, contoh "Budi: Halo!". Baris tanpa nama dianggap narasi.</p>
    </details>
  </section></div>`;
  const pl = p.plan, sel = Math.min(S.sel, pl.scene.length - 1);
  return `<div class="work"><section class="sheet">
    <h1>Cerita</h1>
    <p class="lead">Periksa dan sesuaikan. Pilih scene untuk melihatnya di panggung. Yang dikosongkan (otomatis) ditentukan dari isi kalimat.</p>
    <label class="f" style="margin-top:12px">Judul<input data-path="plan.judul" value="${esc(pl.judul)}"></label>
    <div class="block"><h2>Karakter dan suara</h2><div class="chars">${pl.karakter.map((c, i) => `<div class="char"><h3>${esc(c.nama)}</h3>${c.tampilan ? `<span class="hint">${esc(c.tampilan)}</span>` : ''}<label class="f">Gaya bicara<input data-path="plan.karakter.${i}.suara" value="${esc(c.suara)}"></label><label class="f">Suara<select data-path="plan.karakter.${i}.voice">${VOICES.concat(c.voice && !VOICES.includes(c.voice) ? [c.voice] : []).map(v => `<option ${v === c.voice ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>`).join('')}</div></div>
    <div class="block"><h2>Scene (${pl.scene.length}, total sekitar ${totalDuration(pl)} detik)</h2>
      ${pl.scene.map((s, i) => `<div class="scene ${i === sel ? 'sel' : ''}" data-act="selScene" data-i="${i}"><div class="meta"><h3>Scene ${s.no}: ${esc(s.judul)}</h3><label class="hint">durasi <input class="dur" type="number" min="2" max="60" data-num data-path="plan.scene.${i}.durasi" value="${s.durasi}"> detik</label></div>
        <div class="dir">
          <label class="f">Latar${dirSelect(`plan.scene.${i}.latar`, s.latar, Object.keys(LATAR), LATAR)}</label>
          <label class="f">Waktu${dirSelect(`plan.scene.${i}.waktu`, s.waktu, WAKTU)}</label>
          <label class="f">Cuaca${dirSelect(`plan.scene.${i}.cuaca`, s.cuaca, CUACA)}</label>
          <label class="f">Teks kecil di atas<input data-path="plan.scene.${i}.label" value="${esc(s.label || '')}" placeholder="OKTOBER 2026 · DUA BULAN LALU"></label>
          <label class="f">Kalender<input data-path="plan.scene.${i}.kalender" value="${esc(s.kalender || '')}" placeholder="DES 28"></label>
        </div>
        ${s.layar ? `<div class="dir"><span class="hint">Layar HP (${esc(s.layar.jenis)}):</span>${['judul', 'sub', 'tag', 'kecil'].map(f => `<label class="f">${f}<input data-path="plan.scene.${i}.layar.${f}" value="${esc(s.layar[f] || '')}"></label>`).join('')}${(s.layar.baris || []).map((b, j) => `<label class="f">baris ${j + 1}<input data-path="plan.scene.${i}.layar.baris.${j}" value="${esc(b)}"></label>`).join('')}</div>` : ''}
        ${s.pilihan ? `<div class="dir"><span class="hint">Kartu pilihan di akhir:</span><label class="f">Pertanyaan<input data-path="plan.scene.${i}.pilihan.judul" value="${esc(s.pilihan.judul)}"></label>${s.pilihan.opsi.map((o, j) => `<label class="f">${o.k}<input data-path="plan.scene.${i}.pilihan.opsi.${j}.t" value="${esc(o.t)}"></label><label class="f">${o.k} (keterangan)<input data-path="plan.scene.${i}.pilihan.opsi.${j}.s" value="${esc(o.s)}"></label>`).join('')}<label class="f">Tombol<input data-path="plan.scene.${i}.pilihan.cta" value="${esc(s.pilihan.cta)}"></label></div>` : ''}
        <div class="row" style="gap:6px;margin-bottom:4px"><span class="hint">Benda:</span>${(s.benda || []).map((b, j) => `<button class="btn small quiet" data-act="delBenda" data-i="${i}" data-j="${j}" title="Hapus">${esc(b.jenis.replace('_', ' '))} ✕</button>`).join('')}${(s.benda || []).length < 3 ? `<select class="addb" data-addbenda="${i}" aria-label="Tambah benda" style="width:auto"><option value="">+ benda</option>${BENDA.filter(k => !['bulan', 'matahari'].includes(k)).map(k => `<option value="${k}">${k.replace('_', ' ')}</option>`).join('')}</select>` : ''}</div>
        ${s.dialog.map((x, j) => `<div class="say"><span>${esc(x.karakter)}</span><div><input data-path="plan.scene.${i}.dialog.${j}.teks" value="${esc(x.teks)}" aria-label="Ucapan ${esc(x.karakter)} scene ${s.no}">
          ${x.karakter === NARRATOR ? '' : `<div class="mini">${dirSelect(`plan.scene.${i}.dialog.${j}.aksi`, x.aksi, AKSI, null, 'gerak: otomatis')}${dirSelect(`plan.scene.${i}.dialog.${j}.ekspresi`, x.ekspresi, EKSPRESI, null, 'wajah: otomatis')}</div>`}</div></div>`).join('')}
      </div>`).join('')}
    </div>
    <div class="row block" style="background:none;border:none;box-shadow:none;padding:0"><button class="btn primary big" data-act="go" data-step="2">Lanjut ke Suara</button><button class="btn quiet" data-act="resetPlan">Buat ulang cerita</button><button class="btn quiet danger" data-act="delProject">Hapus proyek</button></div>
  </section>${stagePanel(p, 'Pilih scene di kiri untuk melihatnya di sini. Mulut bergerak di pratinjau ini hanya contoh; di video mengikuti suara asli.')}</div>`;
}

// Panel kanan: hanya video dari Claude. Belum ada video = tidak ada panel.
function stagePanel(p) {
  const v = p.video?.asli || p.video;
  return v ? `<aside class="col-stage" aria-label="Video dari Claude"><div class="stage"><video controls playsinline preload="metadata" src="${fileUrl(v)}" style="display:block;width:100%;max-height:70vh;border-radius:12px;background:#000"></video><p class="stage-note">Video dari Claude</p></div></aside>` : '';
}

function viewVoice(p) {
  const lines = allLines(p.plan), groups = {};
  for (const l of lines) (groups[l.speaker] ??= []).push(l);
  return `<div class="work solo"><section class="sheet">
    <h1>Suara</h1>
    <p class="lead">Buat suara per karakter dan satu file untuk seluruh percakapan, lalu unggah hasilnya. Cukup salah satu juga bisa. Dengan suara per kalimat, waktu video pas sampai ke kalimatnya. Dengan file audio utuh, aplikasi mendeteksi jeda bicara lalu mencocokkan tiap kalimat dengan naskah.</p>
    ${S.cfg.hasGemini ? `<div class="block"><h2>Otomatis dengan Gemini</h2><p>Membuat suara setiap kalimat sesuai karakter, lalu menggabungkannya jadi satu file.</p><button class="btn primary" data-act="ttsAll">Buat semua suara otomatis</button>${meter('m3')}</div>` : ''}
    <div class="block"><h2>${S.cfg.hasGemini ? 'Atau buat sendiri: seluruh' : '1. Seluruh'} percakapan (satu file)</h2>
      <p class="hint">Kotak ini hanya berisi percakapan, tinggal tempel di kotak teks AI Studio.</p>
      <details><summary>Catatan gaya suara (untuk kolom instruksi gaya, bukan kotak teks)</summary><pre style="white-space:pre-wrap">${esc(voiceNotes(p))}</pre></details>
      ${promptBlock('p3', voicePrompt(p), {speech: true, hint: 'Google AI Studio (suara) adalah yang menghasilkan audio. Suara multi-pembicara di sana terbatas 2 orang, jadi untuk 3 karakter atau lebih buat per kalimat di bawah.'})}
      <div class="row"><label class="btn">Unggah audio utuh<input type="file" accept="audio/*" hidden data-audall></label>${p.audio.all ? `<span class="ok">Terunggah</span>` : '<span class="hint">Belum ada</span>'}</div>
      ${p.audio.all ? `<audio controls preload="none" style="width:100%;margin-top:8px" src="${fileUrl(p.audio.all)}"></audio>` : ''}
    </div>
    <div class="block"><h2>${S.cfg.hasGemini ? '' : '2. '}Per karakter dan per kalimat (<span id="audN">${audCount(p)}</span> dari ${lines.length})</h2>
      <p class="hint">Tiap kalimat punya prompt sendiri. Salin, buat suaranya, lalu unggah di sebelahnya.</p>
      ${Object.entries(groups).map(([name, ls]) => `<div class="who"><h3>${esc(name)} <span class="pill off">suara ${esc(voiceOf(p.plan, name))}</span></h3>${ls.map(l => { const r = p.audio.lines[l.key]; return `<div class="line"><div class="txt"><small>Scene ${l.scene + 1}</small><br>${esc(l.text)}</div><div class="row"><button class="btn small quiet" data-act="copyLine" data-key="${l.key}">Salin prompt</button><label class="btn small">${r ? 'Ganti' : 'Unggah'}<input type="file" accept="audio/*" hidden data-aud="${l.key}"></label></div>${r ? `<audio controls preload="none" src="${fileUrl(r)}"></audio>` : ''}</div>`; }).join('')}</div>`).join('')}
    </div>
    <div class="row block"><button class="btn" data-act="go" data-step="1">Kembali</button><button class="btn primary" data-act="go" data-step="3">Lanjut ke Video</button></div>
  </section></div>`;
}

function viewVideo(p) {
  const m = allLines(p.plan).length, mode = audCount(p) === m ? 'suara per kalimat' : p.audio.all ? 'audio utuh' : audCount(p) ? 'sebagian suara' : 'belum ada suara';
  const tgReady = S.cfg.hasTelegram && S.cfg.owners > 0;
  return `<div class="work"><section class="sheet">
    <h1>Video</h1>
    <p class="lead">Putar pratinjau di panggung untuk memeriksa gerakan, suara, dan teks. Kalau sudah pas, buat videonya.</p>
    <div class="block"><h2>Gaya tampilan</h2><div class="dir"><label class="f">Gaya${dirSelect('plan.tampil', p.plan.tampil || 'ilustrasi', ['ilustrasi', 'stickman'], {ilustrasi: 'Ilustrasi (tokoh berwajah, latar lengkap, layar HP)', stickman: 'Stickman sederhana'})}</label><label class="f">Nama seri di pojok kiri atas<input data-path="plan.merek" value="${esc(p.plan.merek || '')}" placeholder="misalnya FOR YOU, ALWAYS"></label></div></div>
    <div class="status-sum"><span>Suara: <b>${mode}</b></span><span>Durasi: <b>${totalDuration(p.plan)} detik (disesuaikan dengan audio)</b></span><span>Bentuk: <b>${p.opts.rasio}</b></span></div>
    <div class="block"><h2>1. Buat video di Claude</h2>
      <p>Salin prompt ini, tempel di Claude, dan lampirkan file audionya.</p>
      ${p.audio.hash && p.audio.hash !== hash(voicePrompt(p)) ? '<p class="err">Teks naskah berubah setelah audio dibuat. Buat ulang audionya supaya suara dan subtitle sama.</p>' : ''}
      <textarea id="pv" class="prompt" rows="12" aria-label="Prompt video">${esc(claudeVideoPrompt(p, timesFor(p)))}</textarea>
      <div class="row"><button class="btn primary" data-act="copy" data-target="pv">Salin prompt video</button>${p.audio.all ? `<a class="btn" href="${fileUrl(p.audio.all)}" download="narasi-${p.id}.${p.audio.all.f.split('.').pop()}">Unduh audio</a>` : '<span class="hint">Unggah audio utuh di langkah Suara.</span>'}</div>
    </div>
    <div class="block"><h2>2. Masukkan video dari Claude</h2>
      <label class="btn primary">Unggah video<input type="file" accept="video/mp4,video/webm,video/quicktime" hidden data-video></label>
      ${p.video ? `<video controls src="${fileUrl(p.video)}"></video>
      <div class="row"><button class="btn" data-act="checkVideo">Cek kecocokan</button>${tgReady ? '<button class="btn primary" data-act="sendTg">Kirim ke Telegram</button>' : '<span class="hint">Hubungkan Telegram di Pengaturan.</span>'}</div>` : ''}
    </div>
    ${p.video ? '<div class="block"><h2>3. Edit video</h2><p>Tambah musik, efek suara, dan watermark. Geser di timeline untuk mengepaskan.</p><div id="ed"></div></div>' : ''}
    <details class="block"><summary>Opsional: rekam otomatis di aplikasi</summary>
    <div class="block"><h2>Sutradarai dengan Claude (opsional)</h2>
      <textarea id="pd" class="prompt" readonly rows="5" aria-label="Prompt sutradara">${esc(directorPrompt(p))}</textarea>
      <div class="row"><button class="btn" data-act="copy" data-target="pd">Salin prompt sutradara</button></div>
      <textarea rows="4" data-paste="pasteDir" aria-label="Jawaban Claude" placeholder="Tempel jawaban JSON Claude di sini">${esc(S.pasteDir)}</textarea>
      <div class="row"><button class="btn primary" data-act="applyDir">Terapkan arahan</button></div>
    </div>
    <div class="block"><h2>Buat video</h2>
      <p>Video direkam langsung di browser dan disesuaikan dengan audio. <b>Biarkan tab ini terbuka</b> sampai selesai.</p>
      <div class="row"><button class="btn primary big" data-act="render" ${S.busy ? 'disabled' : ''}>Buat video</button>${tgReady ? `<button class="btn big" data-act="renderSend" ${S.busy ? 'disabled' : ''}>Buat video dan kirim ke Telegram</button>` : ''}</div>${meter('m4')}
    </div>
    ${p.video ? `<div class="block"><h2>Hasil</h2><video controls src="${fileUrl(p.video)}"></video><p class="hint">${p.video.size ? (p.video.size / 1048576).toFixed(1) + ' MB' : ''}${p.video.seconds ? ', ' + p.video.seconds + ' detik' : ''}. <a href="${fileUrl(p.video)}" download="${esc(p.plan.judul)}.${p.video.f.split('.').pop()}">Unduh video</a></p></div>` : ''}
    <div class="block"><h2>Maskot Nara (branding)</h2>
      <p>Kepala Nara tampil di pojok layar dan bibirnya bergerak saat narator bicara. Ia muncul utuh di penutup untuk melambai. Video langsung dimulai dengan teks judul.</p>
      <label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" data-brand-on ${p.brand.on ? 'checked' : ''}> Pakai Nara di video</label>
      <label class="f">Nama channel<input data-path="brand.name" value="${esc(p.brand.name)}" maxlength="40"></label>
    </div>
    <div class="block"><h2>Efek suara</h2>
      <p>Dibuat otomatis di aplikasi dan disarankan per scene dari isi ceritanya. Ubah, tambah, atau hapus sesuka kamu.</p>
      <label class="row" style="gap:8px;margin:8px 0"><input type="checkbox" data-sfx-on ${p.sfx.on ? 'checked' : ''}> Pakai efek suara di video</label>
      <label class="f">Volume efek: <span id="sfxv">${p.sfx.vol}%</span><input type="range" min="0" max="100" data-num data-label="sfxv" data-path="sfx.vol" value="${p.sfx.vol}"></label>
      ${p.plan.scene.map((s, i) => `<div class="sfxrow"><b>Scene ${s.no}</b> <span class="hint">${esc(s.judul)}</span>
        ${(s.sfx || []).map((x, j) => `<div class="row" style="gap:6px;margin:6px 0">
          <select style="width:auto" data-path="plan.scene.${i}.sfx.${j}.jenis" data-rerender>${Object.entries(SFX_KINDS).map(([k, v]) => `<option value="${k}" ${k === x.jenis ? 'selected' : ''}>${v.label}</option>`).join('')}</select>
          <label class="hint">mulai detik <input type="number" min="0" max="59" step="0.1" data-num data-path="plan.scene.${i}.sfx.${j}.mulai" value="${x.mulai}" style="width:74px;display:inline-block"></label>
          <button class="btn small quiet" data-act="sfxPlay" data-kind="${x.jenis}">Dengar</button>
          <button class="btn small quiet danger" data-act="sfxDel" data-i="${i}" data-j="${j}">Hapus</button></div>`).join('')}
        ${(s.sfx || []).length < 4 ? `<button class="btn small quiet" data-act="sfxAdd" data-i="${i}">Tambah efek</button>` : ''}
      </div>`).join('')}
    </div>
    <div class="block"><h2>Musik latar (opsional)</h2>
      <p>Unggah musik sendiri (MP3, WAV, M4A). Musik berulang, mengecil saat ada suara, dan memudar di akhir.</p>
      <div class="row"><label class="btn">${p.music ? 'Ganti musik' : 'Unggah musik'}<input type="file" accept="audio/*" hidden data-music></label>
        ${p.music ? `<span class="ok">${esc(p.music.name)}</span><button class="btn small quiet danger" data-act="delMusic">Hapus</button>` : '<span class="hint">Tanpa musik</span>'}
        <button class="btn small quiet" data-act="copyMusic">Salin prompt musik</button></div>
      ${p.music ? `<audio controls preload="none" style="width:100%;margin-top:8px" src="${fileUrl(p.music)}"></audio>
      <label class="f" style="margin-top:10px">Volume musik: <span id="volv">${p.music.vol}%</span><input type="range" min="0" max="100" data-num data-vol data-path="music.vol" value="${p.music.vol}"></label>` : ''}
    </div>
    </details>
    <div class="row block" style="background:none;border:none;box-shadow:none;padding:0"><button class="btn" data-act="go" data-step="2">Kembali</button><button class="btn primary" data-act="go" data-step="4">Lanjut ke Telegram</button></div>
  </section>${stagePanel(p, S.previewing ? 'Pratinjau memutar naskah, suara, dan efek persis seperti hasil akhir.' : 'Tekan Putar pratinjau untuk mencocokkan gerak, suara, dan teks sebelum membuat video.', `<div class="row" style="margin-top:10px"><button class="btn primary" data-act="previewPlay" ${audioReady(p) ? '' : 'disabled'}>${S.previewing ? 'Berhenti' : 'Putar pratinjau'}</button>${audioReady(p) ? '' : '<span class="stage-note" style="margin:0">Butuh suara dulu (langkah 2).</span>'}</div>${meter('mprev')}`)}</div>`;
}

function viewTelegram(p) {
  const c = S.cfg, ready = c.hasTelegram && c.owners > 0;
  return `<div class="work solo"><section class="sheet">
    <h1>Telegram</h1>
    <p class="lead">Video yang sudah jadi disimpan di chat Telegram-mu sebagai penyimpanan cloud. Bisa diambil lagi kapan saja.</p>
    <div class="block"><h2>Judul dan deskripsi</h2>
      ${promptBlock('p5', publishPrompt(p))}
      <label class="visually-hidden" for="pastePub">Jawaban AI</label>
      <textarea id="pastePub" rows="4" data-paste="pastePub" placeholder="Tempel jawaban AI (JUDUL, DESKRIPSI, HASHTAG)">${esc(S.pastePub)}</textarea>
      <div class="row" style="margin:8px 0 14px"><button class="btn" data-act="parsePub">Isi kolom dari jawaban</button></div>
      <label class="f">Judul<input data-path="publish.judul" value="${esc(p.publish.judul || p.plan.judul)}"></label>
      <label class="f" style="margin-top:10px">Deskripsi<textarea rows="3" data-path="publish.deskripsi">${esc(p.publish.deskripsi)}</textarea></label>
      <label class="f" style="margin-top:10px">Hashtag<input data-path="publish.hashtag" value="${esc(p.publish.hashtag)}"></label>
    </div>
    <div class="block"><h2>Simpan video ke Telegram</h2>
      ${!p.video ? `<p class="err">Belum ada video. Buat atau unggah dulu di langkah Video.</p>` : ''}
      ${!ready ? `<p>Telegram belum terhubung. Buka Pengaturan, tempel token bot, lalu kirim kode ke bot.</p><button class="btn" data-act="openSettings">Buka Pengaturan</button>` : ''}
      ${ready ? `<button class="btn primary" data-act="sendTg" ${!p.video || S.busy ? 'disabled' : ''}>${p.telegram ? 'Kirim ulang ke Telegram' : 'Simpan ke Telegram'}</button>` : ''}
      ${p.telegram ? `<p class="ok" style="margin-top:12px">Tersimpan di Telegram pada ${new Date(p.telegram.at).toLocaleString('id')} (${(p.telegram.size / 1048576).toFixed(1)} MB).</p><p class="hint">Ambil lagi kapan saja dengan mengirim <b>/video ${S.list.find(x => x.id === p.id)?.no ?? ''}</b> ke @${esc(c.bot || 'bot')}.</p>` : ''}
      <p class="hint">Batas Telegram untuk bot adalah 50 MB per file.</p>
    </div>
    <div class="row block"><button class="btn" data-act="go" data-step="3">Kembali</button><button class="btn quiet" data-act="newproject">Buat video lain</button></div>
  </section></div>`;
}

function render() {
  const sel = $('#projectSelect');
  sel.innerHTML = `<option value="">${S.list.length ? 'Pilih proyek…' : 'Belum ada proyek'}</option>` + S.list.map(x => `<option value="${x.id}" ${S.p?.id === x.id ? 'selected' : ''}>#${x.no} ${esc(x.title)}</option>`).join('');
  $('#strip').innerHTML = S.p ? STEPS.map((nm, i) => { const info = stripInfo(S.p, i), locked = i > 0 && !S.p.plan; return `<button class="frame ${S.step === i + 1 ? 'active' : ''} ${info.done ? 'done' : ''}" data-act="go" data-step="${i + 1}" ${locked ? 'disabled' : ''} ${S.step === i + 1 ? 'aria-current="step"' : ''}><span class="no">${i + 1}</span><span class="nm">${nm}</span><span class="st">${esc(info.text)}</span></button>`; }).join('') : '';
  $('.shell').style.gridTemplateColumns = S.p ? '' : '1fr';
  stageStop();
  $('#app').innerHTML = !S.p ? viewHome() : [viewStory, viewVoice, viewVideo, viewTelegram][S.p.plan ? S.step - 1 : 0](S.p);
  stageStart();
  if (S.p?.video && $('#ed')) mountEditor($('#ed'), {p: S.p, fileUrl, save, flush, putFile, toast, times: timesFor(S.p), render, busy: () => S.busy, setBusy: v => { S.busy = v; }});
}

// ---------- panggung: pratinjau adegan yang bergerak ----------
let stageRaf = 0;
function stageStop() { cancelAnimationFrame(stageRaf); stageRaf = 0; }
function stageStart() {
  const cv = $('#stagePrev'); if (!cv || S.previewing || !S.p?.plan) return;
  const p = S.p, [W, H] = SIZES[readSpec(p.idea, p.opts).rasio]; cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), t0 = performance.now(); let cache = null, frame = 0;
  const tick = () => {
    if (!document.body.contains(cv) || S.previewing) return stageStop();
    const i = Math.min(S.sel, p.plan.scene.length - 1), sc = p.plan.scene[i];
    if (!cache || cache.i !== i || frame++ % 20 === 0) {
      const key = JSON.stringify(sc);
      if (!cache || cache.key !== key || cache.i !== i) {
        let o = 0; const subs = sc.dialog.map((d, j) => { const dur = Math.max(1.4, d.teks.split(/\s+/).length * .38), x = {i: j, start: o, end: o + dur, who: d.karakter, text: d.teks}; o += dur + .35; return x; });
        const len = Math.max(o, 3); cache = {i, key, subs, len, sim: simScene(p.plan, sc, subs, len + 1)};
      }
    }
    const t = (performance.now() - t0) / 1000, local = t % cache.len, sub = cache.subs.find(s => local >= s.start && local < s.end), speaker = sub && sub.who !== NARRATOR ? sub.who : '';
    if (p.plan.tampil !== 'stickman') {
      const last = cache.subs.filter(s0 => local >= s0.start).pop(), cap = last ? {who: last.who === NARRATOR ? '' : last.who, words: last.text.split(/\s+/).map((w, k, a) => ({w, a: k * (last.end - last.start) / a.length, b: (k + 1) * (last.end - last.start) / a.length})), rel: local - last.start, k: 1} : null;
      drawIlus(g, {W, H, scene: sc, sim: cache.sim, local, clock: t, plan: p.plan, speaker, mouth: () => sub ? Math.min(1, Math.max(0, .55 + .45 * Math.sin(t * 15)) * (.6 + .4 * Math.sin(t * 3.7))) : 0, cap, brand: p.plan.merek || S.p.brand?.name || ''});
      stageRaf = requestAnimationFrame(tick); return;
    }
    drawScene(g, {W, H, scene: sc, sim: cache.sim, local, clock: t, speaker, mouth: () => sub ? Math.min(1, Math.max(0, .55 + .45 * Math.sin(t * 15)) * (.6 + .4 * Math.sin(t * 3.7))) : 0});
    if (sub) { const fs = Math.round(W * .05); g.font = `700 ${fs}px "Segoe UI",sans-serif`; g.textAlign = 'center'; const words = sub.text.split(/\s+/), rows = ['']; for (const w of words) { const n = (rows[rows.length - 1] + ' ' + w).trim(); if (g.measureText(n).width > W * .8 && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = n; } const bh = rows.length * fs * 1.25 + fs * .7, yc = H * .86 - bh / 2, bw = Math.max(...rows.map(r => g.measureText(r).width)) + fs * 1.2; g.fillStyle = 'rgba(10,18,40,.62)'; g.beginPath(); g.roundRect ? g.roundRect(W / 2 - bw / 2, yc - bh / 2, bw, bh, fs * .5) : g.rect(W / 2 - bw / 2, yc - bh / 2, bw, bh); g.fill(); g.fillStyle = '#fff'; rows.forEach((r, j) => g.fillText(r, W / 2, yc - bh / 2 + fs * .35 + (j + .82) * fs * 1.25)); }
    stageRaf = requestAnimationFrame(tick);
  };
  stageRaf = requestAnimationFrame(tick);
}

// ---------- pengaturan ----------
function tgState() {
  const c = S.cfg;
  if (!c.hasTelegram) return '<span class="pill off">belum diisi</span>';
  if (c.error) return `<span class="err">${esc(c.error)}</span>`;
  if (!c.bot) return '<span class="pill off">menghubungkan…</span>';
  return `<span class="pill on">terhubung @${esc(c.bot)}</span> ${c.owners ? `<span class="pill on">chat terpasang</span>` : '<span class="pill off">belum dipasangkan</span>'}`;
}
function renderSettings() {
  const c = S.cfg;
  $('#settings').innerHTML = `<div class="in">
    <h2>Pengaturan</h2>
    <div><h3>ChatGPT / OpenAI (ide dan cerita)</h3>
      <p class="hint">API berbayar, terpisah dari langganan ChatGPT. <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener">Ambil API key</a>. Beberapa key dipisah koma. Tersimpan: ${c.nOpenAI || 0}.</p>
      <div class="row"><input id="qkey" type="password" class="grow" placeholder="sk-…, sk-…" autocomplete="off" aria-label="API key OpenAI"><button class="btn primary" data-act="saveOpenAI">Tambah</button>${c.hasOpenAI ? '<button class="btn" data-act="clearOpenAI">Hapus semua</button>' : ''}</div>
    </div>
    <div><h3>Groq (ide dan cerita)</h3>
      <p class="hint">Ada paket gratis. <a href="https://console.groq.com/keys" target="_blank" rel="noopener">Ambil API key</a>. Beberapa key dipisah koma. Tersimpan: ${c.nGroq || 0}.</p>
      <div class="row"><input id="rkey" type="password" class="grow" placeholder="gsk_…, gsk_…" autocomplete="off" aria-label="API key Groq"><button class="btn primary" data-act="saveGroq">Tambah</button>${c.nGroq ? '<button class="btn" data-act="clearGroq">Hapus semua</button>' : ''}</div>
    </div>
    <div><h3>Gemini (ide, cerita, dan suara otomatis)</h3>
      <p class="hint">Gratis. <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Ambil API key di Google AI Studio</a>, lalu tempel di sini. Beberapa key dipisah koma, tersimpan: ${c.nGemini || 0}. Tanpa ini aplikasi tetap jalan lewat prompt. ${c.hasGemini ? '<span class="pill on">terisi</span>' : '<span class="pill off">kosong</span>'}</p>
      <div class="row"><input id="gkey" type="password" class="grow" placeholder="${c.hasGemini ? 'Sudah terisi. Kosongkan bila tidak diganti' : 'AIza…'}" autocomplete="off" aria-label="API key Gemini"><button class="btn" data-act="saveGemini">Simpan</button></div>
    </div>
    <div><h3>Telegram (penyimpanan video dan menerima ide lewat chat)</h3>
      <p class="hint">1. Di Telegram, chat <b>@BotFather</b>, kirim <b>/newbot</b>, lalu salin token yang diberikan. 2. Tempel di sini. <span id="tgState">${tgState()}</span></p>
      <div class="row"><input id="tgtoken" type="password" class="grow" placeholder="${c.hasTelegram ? 'Sudah terisi. Kosongkan bila tidak diganti' : '123456789:AAH…'}" autocomplete="off" aria-label="Token bot Telegram"><button class="btn" data-act="saveTelegram">Simpan</button></div>
      ${c.hasTelegram ? `<p class="hint" style="margin-top:12px">3. Kirim pesan ini ke botmu agar chat-mu terpasang:</p><span class="code" id="codeBox">/start ${esc(c.pairCode)}</span> <button class="btn small" data-act="copyCode">Salin</button>
      <p class="hint" style="margin-top:8px"><button class="btn small quiet" data-act="resetOwners">Putuskan chat dan buat kode baru</button> <button class="btn small quiet danger" data-act="clearTelegram">Hapus token</button></p>` : ''}
    </div>
    <div class="row end"><button class="btn primary" data-act="closeSettings">Selesai</button></div></div>`;
}
let settingsPoll;
function openSettings() {
  renderSettings(); const d = $('#settings'); if (!d.open) d.showModal();
  clearInterval(settingsPoll);
  settingsPoll = setInterval(async () => { if (!d.open) return clearInterval(settingsPoll); const before = JSON.stringify([S.cfg.bot, S.cfg.error, S.cfg.owners]); await refreshCfg().catch(() => {}); if (JSON.stringify([S.cfg.bot, S.cfg.error, S.cfg.owners]) !== before) renderSettings(); }, 1500);
}

// ---------- aksi ----------
async function openProject(id) {
  await flush();
  if (!id) { S.p = null; render(); return; }
  S.p = normalise(await api('GET', '/projects/' + id)); S.step = S.p.plan ? Math.min(4, Math.max(1, S.p.step || 1)) : 1; S.err = ''; S.paste = ''; S.pastePub = ''; render();
}
async function createFromDraft(auto) {
  const d = S.draft; if (!d.idea.trim()) throw new Error('Tulis ide atau naskahnya dulu.');
  const script = looksLikeScript(d.idea), useAuto = auto && (S.cfg.hasAI || script);
  if (useAuto && !script) toast('AI sedang menyusun cerita… biasanya 20 sampai 60 detik.', false, 0);
  S.busy = true;
  try {
    const p = await api('POST', '/projects', {idea: d.idea, opts: {durasi: d.durasi, rasio: d.rasio, bahasa: d.bahasa, gaya: d.gaya}, auto: useAuto});
    S.p = normalise(p); S.sel = 0; S.step = p.plan ? 1 : 1; S.draft.idea = ''; await refreshList(); render(); toast(p.plan ? 'Cerita siap.' : 'Proyek dibuat.');
  } finally { S.busy = false; }
}
async function copyText(text) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
async function setAudio(key, file) {
  if (!AUD.includes(extOf(file))) throw new Error('Gunakan file audio WAV, MP3, M4A, OGG, AAC, atau FLAC.');
  toast('Mengunggah audio…', false, 0);
  const r = await putFile(`aud-${key}.${extOf(file)}`, file), ref = {f: r.f, v: r.v};
  if (key === 'all') { S.p.audio.all = ref; S.p.audio.hash = hash(voicePrompt(S.p)); } else S.p.audio.lines[key] = ref;
  await flush(); render(); toast('Audio tersimpan.');
}
async function ttsAll() {
  const p = S.p, lines = allLines(p.plan), todo = lines.filter(l => !p.audio.lines[l.key]); S.busy = true;
  try {
    let n = 0;
    for (const l of todo) {
      setMeter('m3', n / (todo.length + 1), `Membuat suara ${n + 1} dari ${todo.length}…`);
      const ref = await api('POST', `/projects/${p.id}/tts`, {key: l.key, text: l.text, voice: voiceOf(p.plan, l.speaker), style: styleOf(p.plan, l.speaker)});
      p.audio.lines[l.key] = ref; n++;
    }
    setMeter('m3', .95, 'Menggabungkan semua suara…');
    p.audio.all = await api('POST', `/projects/${p.id}/merge`); p.audio.hash = hash(voicePrompt(p));
    await flush(); render(); toast('Semua suara siap.');
  } finally { S.busy = false; }
}
const rvArgs = p => ({audUrl: key => fileUrl(key === 'all' ? p.audio.all : p.audio.lines[key]), sfx: p.sfx, music: p.music ? {url: fileUrl(p.music), vol: p.music.vol / 100} : null, brand: p.brand.on ? {name: p.brand.name} : null});
async function doRender() {
  const p = S.p; S.busy = true; document.querySelector('[data-act=render]')?.setAttribute('disabled', '');
  let catatan = '';
  try {
    // Claude menyutradarai otomatis sekali, kalau API key Claude terisi
    if (S.cfg.hasClaude && !p.plan.scene.some(s => s.dialog.some(d => d.tokoh))) {
      toast('Claude sedang mengatur adegan…', false, 0);
      try { applyDirection(p.plan, (await api('POST', '/direct', {plan: p.plan})).text); save(); }
      catch (e) { catatan = ` Arahan Claude gagal (${e.message}), dipakai gerakan otomatis.`; }
    }
    const {blob, ext, seconds} = await renderVideo(p, {...rvArgs(p), onProgress: (f, t) => setMeter('m4', f, t)});
    setMeter('m4', 1, 'Menyimpan video…');
    const r = await putFile(`final.${ext}`, blob); p.video = {f: r.f, v: r.v, size: r.size, seconds};
    await flush(); S.busy = false; render(); toast('Video jadi.' + catatan, !!catatan, 9000);
  } finally { S.busy = false; }
}
async function sendTelegram() {
  S.busy = true; toast('Mengirim ke Telegram…', false, 0);
  try { await flush(); S.p.telegram = (await api('POST', `/projects/${S.p.id}/telegram`)).telegram; await refreshList(); toast('Tersimpan di Telegram.'); } finally { S.busy = false; }
}
async function previewPlay() {
  if (S.previewing) { if (S.ctl) S.ctl.stop = true; return; }
  const p = S.p; S.previewing = true; S.ctl = {stop: false}; stageStop(); render();
  try { await renderVideo(p, {...rvArgs(p), preview: true, canvas: $('#stagePrev'), ctl: S.ctl, onProgress: (f, t) => setMeter('mprev', f, '')}); }
  catch (e) { toast(e.message, true, 9000); }
  finally { S.previewing = false; S.ctl = null; if (S.p?.id === p.id && S.step === 3) render(); }
}
// satu klik: suara (bila bisa otomatis) -> video -> Telegram (bila terhubung)
async function pipeline() {
  const p = S.p, tgOk = S.cfg.hasTelegram && S.cfg.owners > 0, needAudio = !audioReady(p);
  if (needAudio && !S.cfg.hasGemini) { S.step = 2; render(); toast('Tinggal suaranya. Unggah audio hasil Google AI Studio di sini, atau isi API key Gemini agar suara dibuat otomatis.', false, 9000); return; }
  const names = [needAudio ? 'Membuat suara' : null, 'Merakit video stickman', tgOk ? 'Mengirim ke Telegram' : null].filter(Boolean);
  runOpen(names); S.step = 3;
  try {
    let k = 0;
    if (needAudio) { runNow(k++); await ttsAll(); }
    runNow(k++); await doRender();
    if (tgOk) { runNow(k++); await sendTelegram(); }
    runDone(); setTimeout(() => { $('#run').close(); S.runOn = false; S.step = tgOk ? 4 : 3; render(); }, 600);
  } catch (e) { $('#run').close(); S.runOn = false; render(); toast(e.message, true, 12000); }
}
function runOpen(names) {
  S.runOn = true; const d = $('#run');
  d.innerHTML = `<div class="in"><h2>Membuat videomu</h2><ol class="steps" id="runsteps">${names.map(n => `<li>${n}</li>`).join('')}</ol><div class="meter"><i id="runbar"></i></div><p class="hint" id="runtxt"></p><p class="hint">Biarkan tab ini tetap terbuka sampai selesai.</p></div>`;
  d.addEventListener('cancel', e => e.preventDefault(), {once: true}); if (!d.open) d.showModal();
}
function runNow(k) { document.querySelectorAll('#runsteps li').forEach((li, i) => { li.className = i < k ? 'ok' : i === k ? 'now' : ''; }); const b = $('#runbar'); if (b) b.style.width = '0%'; }
function runDone() { document.querySelectorAll('#runsteps li').forEach(li => { li.className = 'ok'; }); const b = $('#runbar'); if (b) b.style.width = '100%'; const t = $('#runtxt'); if (t) t.textContent = 'Selesai.'; }

const ACTIONS = {
  go: async el => { await flush(); S.step = +el.dataset.step; S.p.step = S.step; save(); render(); $('#app').focus(); window.scrollTo(0, 0); },
  newproject: async () => { await flush(); S.p = null; render(); },
  nextEp: async () => {
    const q = S.seri; if (!q || S.busy || q.bagian >= q.total) return;
    if (!confirm(`Buat bagian ${q.bagian + 1}? Teks cerita sekarang akan diganti.`)) return;
    S.busy = true; toast('AI menulis bagian berikutnya…', false, 0);
    try {
      S.draft.idea = (await api('POST', '/absurd', {ide: q.ide, kat: S.kat || 'umum', pemicu: 'tebak', bagian: q.bagian + 1, total: q.total, sebelumnya: S.draft.idea, sumber: q.sumber})).text;
      q.bagian++; render(); toast(`Bagian ${q.bagian} siap.`);
    } catch (e) { toast(e.message, true); } finally { S.busy = false; }
  },
  pilihKat: el => { S.kat = el.dataset.k; S.ide = null; render(); },
  cariIde: async () => {
    if (S.busy) return;
    const url = (S.kata || '').trim(), mu = url.match(/https?:\/\/[^\s<>"'“”]+/i), link = !!mu, catatan = link ? url.replace(mu[0], ' ').replace(/\s+/g, ' ').trim() : '';
    S.busy = true; toast(link ? 'Membaca link dan merangkum isinya…' : 'Mencari di internet dan membuat ide…', false, 0);
    try {
      const r = await api('POST', link ? '/link' : '/ide', link ? {url: mu[0], catatan, kat: S.kat || 'umum'} : {kata: url, kat: S.kat || 'umum'});
      S.ide = r.opsi; S.ideBahan = r.jmlBahan; S.ideDari = r.dari; S.pilih = null;
      S.linkInfo = link ? {judul: r.judul, url: r.url, penjelasan: r.penjelasan, sensitif: r.sensitif} : null;
      render(); toast(link ? 'Link terbaca. Pilih ide atau langsung tulis cerita.' : 'Pilih salah satu ide.');
    } catch (e) { toast(e.message, true, 9000); } finally { S.busy = false; }
  },
  storyLink: async () => {
    const L = S.linkInfo; if (!L || S.busy || (S.draft.idea.trim() && !confirm('Ganti teks cerita yang ada?'))) return;
    S.busy = true; toast('AI sedang menulis cerita dari link…', false, 0);
    try {
      const sumber = `${L.judul} (${L.url})`;
      S.draft.idea = (await api('POST', '/absurd', {ide: `${L.judul}. ${L.penjelasan}`, kat: S.kat || 'umum', pemicu: 'none', sumber, bahan: L.penjelasan})).text;
      S.pilih = {judul: L.judul, sumber}; S.seri = null; render(); toast('Cerita siap. Baca dulu, lalu klik Susun adegan.');
    } catch (e) { toast(e.message, true); } finally { S.busy = false; }
  },
  pickIde: async el => {
    const o = S.ide?.[el.dataset.i];
    if (!o || S.busy || (S.draft.idea.trim() && !confirm('Ganti teks cerita yang ada?'))) return;
    S.busy = true; toast('AI sedang menulis cerita…', false, 0);
    try {
      S.pilih = o; S.draft.judul = o.judul;
      S.draft.idea = (await api('POST', '/absurd', {ide: `${o.judul}. ${o.ringkas}`, kat: S.kat || 'umum', pemicu: o.pemicu, bagian: 1, total: o.total, sumber: o.sumber, bahan: S.linkInfo?.penjelasan})).text;
      S.seri = o.pemicu === 'tebak' ? {ide: `${o.judul}. ${o.ringkas}`, bagian: 1, total: o.total, sumber: o.sumber} : null;
      render(); toast('Cerita siap. Baca dulu, lalu klik Susun adegan.');
    } catch (e) { toast(e.message, true); } finally { S.busy = false; }
  },
  ideAI: async () => {
    if (S.busy) return;
    if (S.draft.idea.trim() && !confirm('Ganti teks yang ada dengan cerita baru?')) return;
    S.busy = true; toast('AI sedang menulis cerita…', false, 0);
    try { S.draft.idea = (await api('POST', '/absurd', {ide: S.draft.judul || '', kat: S.kat || 'umum', pemicu: 'none'})).text; render(); toast('Cerita siap. Baca dulu, lalu klik Susun adegan.'); }
    catch (e) { toast(e.message, true); } finally { S.busy = false; }
  },
  saveOpenAI: async () => { const v = $('#qkey').value.trim(); if (!v) return toast('Tempel API key OpenAI dulu.', true); S.cfg = await api('POST', '/config', {openaiKey: v}); renderSettings(); render(); toast(`${S.cfg.nOpenAI} key ChatGPT tersimpan.`); },
  saveGroq: async () => { const v = $('#rkey').value.trim(); if (!v) return toast('Tempel API key Groq dulu.', true); S.cfg = await api('POST', '/config', {groqKey: v}); renderSettings(); render(); toast(`${S.cfg.nGroq} key Groq tersimpan.`); },
  clearGroq: async () => { S.cfg = await api('POST', '/config', {clearGroq: true}); renderSettings(); render(); },
  clearOpenAI: async () => { S.cfg = await api('POST', '/config', {clearOpenAI: true}); renderSettings(); render(); },
  checkVideo: async () => {
    const meta = (tag, ref) => new Promise((ok, no) => { const m = document.createElement(tag); m.preload = 'metadata'; m.onloadedmetadata = () => ok(m); m.onerror = () => no(new Error('File tidak bisa dibaca.')); m.src = fileUrl(ref); });
    if (!S.p.audio.all) return toast('Belum ada audio utuh untuk dibandingkan.', true);
    const [v, au] = await Promise.all([meta('video', S.p.video), meta('audio', S.p.audio.all)]);
    const dur = Number.isFinite(v.duration) ? v.duration : S.p.video.seconds, lebih = dur - au.duration, r = S.p.opts.rasio, w = v.videoWidth, h = v.videoHeight;
    const bentuk = r === '9:16' ? h > w : r === '16:9' ? w > h : w === h;
    const ok = lebih > -1 && lebih < 4 && bentuk;
    toast(`${ok ? 'Cocok.' : 'Belum cocok.'} Video ${dur.toFixed(1)} dtk, audio ${au.duration.toFixed(1)} dtk, ukuran ${w}x${h}. Isi adegan dan teks tetap perlu ditonton.`, !ok, 10000);
  },
  applyDir: async () => {
    try { applyDirection(S.p.plan, S.pasteDir || ''); } catch (e) { return toast(e.message, true); }
    S.pasteDir = ''; save(); await flush(); render(); toast('Arahan diterapkan. Cek lewat pratinjau.');
  },
  renameProject: async () => {
    if (!S.p) return toast('Pilih proyek dulu.', true);
    const t = prompt('Nama baru proyek', S.p.plan?.judul || S.p.title)?.trim();
    if (!t) return;
    S.p.title = t; if (S.p.plan) S.p.plan.judul = t;
    save(); await flush(); await refreshList(); render();
  },
  deleteProject: async () => {
    if (!S.p || S.busy) return toast('Pilih proyek dulu.', true);
    if (!confirm(`Hapus "${S.p.title}" beserta audio dan videonya? Tidak bisa dibatalkan.`)) return;
    await flush(); await api('DELETE', '/projects/' + S.p.id); S.p = null; await refreshList(); render(); toast('Proyek dihapus.');
  },
  openSettings,
  closeSettings: () => { $('#settings').close(); clearInterval(settingsPoll); },
  makeAll: async () => { await createFromDraft(true); if (!S.p.plan) { toast('Belum ada API key: salin prompt ke Claude, ChatGPT, atau Gemini, lalu tempel jawabannya.', false, 9000); return; } S.sel = 0; await pipeline(); },
  startManual: () => createFromDraft(false),
  findIdea: async () => {
    const judul = (S.draft.judul || '').trim();
    if (S.busy) return;
    if (!judul) return toast('Isi judulnya dulu.', true);
    if (!S.cfg.hasAI) {
      const ok = await copyText(manualPrompt(judul));
      return toast(ok ? 'Belum ada API key. Prompt tersalin: tempel di Claude, pilih topik di sana, lalu tempel ceritanya ke sini.' : 'Gagal menyalin. Isi API key di Pengaturan.', !ok, 9000);
    }
    S.busy = true; toast('Mencari novel di internet…', false, 0);
    try { S.topics = (await api('POST', '/story', {judul})).topik; render(); toast(S.topics.length ? 'Pilih salah satu topik.' : 'Belum ketemu. Tambahkan nama penulis di belakang judul, lalu cari lagi.', !S.topics.length, 9000); } finally { S.busy = false; }
  },
  pickTopic: async el => {
    const t = S.topics?.[+el.dataset.i];
    if (S.busy || !t) return;
    if (S.draft.idea.trim() && !confirm('Ganti teks yang ada dengan cerita baru?')) return;
    S.busy = true; toast('AI sedang menulis cerita…', false, 0);
    try { S.draft.idea = (await api('POST', '/story', {judul: S.draft.judul, topik: `${t.nama}. ${t.ringkas}`})).text; render(); toast('Cerita siap. Baca dulu, lalu klik Susun adegan.'); } finally { S.busy = false; }
  },
  makeNovel: async () => {
    const plan = novelToPlan(S.draft.idea);
    await createFromDraft(false);
    Object.assign(S.p, {plan, title: plan.judul, step: 1}); save(); await flush(); await refreshList(); render(); toast('Adegan siap. Lanjut ke Suara, lalu Video.');
  },
  selScene: el => { if (el.dataset.chip) { S.sel = +el.dataset.i; document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', +c.dataset.i === S.sel)); document.querySelectorAll('.scene').forEach(c => c.classList.toggle('sel', +c.dataset.i === S.sel)); return; } S.sel = +el.dataset.i; document.querySelectorAll('.scene').forEach(c => c.classList.toggle('sel', +c.dataset.i === S.sel)); document.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', +c.dataset.i === S.sel)); },
  delBenda: el => { S.p.plan.scene[+el.dataset.i].benda.splice(+el.dataset.j, 1); save(); render(); },
  plan_from_script: () => { const plan = scriptToPlan(S.p.idea, S.p.opts); S.p.plan = plan; S.p.title = plan.judul; save(); refreshList().then(render); S.sel = 0; render(); toast('Naskah dipakai. Latar dan gerakan disusun otomatis.'); },
  previewPlay,
  renderSend: async () => { await doRender(); await sendTelegram(); S.step = 4; render(); },
  copy: async el => toast(await copyText($('#' + el.dataset.target).value) ? 'Prompt tersalin.' : 'Gagal menyalin. Blok isi kotak lalu tekan Ctrl+C.', false),
  ai: async el => { const t = $('#' + el.dataset.target); const ok = copyText(t.value); window.open(el.dataset.url, '_blank', 'noopener'); toast(await ok ? 'Prompt tersalin. Di situs yang terbuka, tekan Ctrl+V lalu Enter.' : 'Situs dibuka, tetapi prompt belum tersalin. Salin manual dari kotak prompt.', !(await ok), 7000); },
  copyFix: async () => toast(await copyText(FIX_PROMPT) ? 'Perintah perbaikan tersalin. Tempel di chat AI yang sama.' : 'Gagal menyalin.'),
  copyLine: async el => { const l = allLines(S.p.plan).find(x => x.key === el.dataset.key); toast(await copyText(linePrompt(S.p.plan, l)) ? 'Prompt suara tersalin.' : 'Gagal menyalin.'); },
  delMusic: async () => { await api('DELETE', `/projects/${S.p.id}/file?name=${encodeURIComponent(S.p.music.f)}`); S.p.music = null; await flush(); render(); toast('Musik dihapus.'); },
  sfxAdd: el => { const s = S.p.plan.scene[+el.dataset.i]; (s.sfx ??= []).push({jenis: 'whoosh', mulai: 0}); save(); render(); },
  sfxDel: el => { S.p.plan.scene[+el.dataset.i].sfx.splice(+el.dataset.j, 1); save(); render(); },
  sfxPlay: async el => { const ac = new AudioContext(); await ac.resume(); const g = ac.createGain(); g.gain.value = (S.p.sfx.vol / 100) * 0.75; g.connect(ac.destination); playSfx(ac, g, el.dataset.kind, ac.currentTime + 0.05, 3, 1); setTimeout(() => ac.close().catch(() => {}), 5000); },
  copyMusic: async () => toast(await copyText(musicPrompt(S.p)) ? 'Prompt musik tersalin. Tempel di Suno atau Google MusicFX.' : 'Gagal menyalin.'),
  copyCode: async () => toast(await copyText($('#codeBox').textContent) ? 'Tersalin. Tempel di chat dengan botmu.' : 'Gagal menyalin.'),
  parsePlan: () => {
    try {
      const plan = parsePlan(S.paste); S.p.plan = plan; S.p.title = plan.judul; S.err = '';
      S.p.publish = {...S.p.publish, ...Object.fromEntries(Object.entries(plan.publikasi).filter(([, v]) => v))};
      save(); refreshList().then(render); render(); toast('Jawaban terbaca. Cek ceritanya, lalu lanjut.');
    } catch (e) { S.err = e.message; render(); }
  },
  autoPlan: async () => {
    S.busy = true; toast('AI sedang menyusun cerita… biasanya 20 sampai 60 detik.', false, 0);
    try { await flush(); S.p = normalise(await api('POST', `/projects/${S.p.id}/plan`)); await refreshList(); render(); toast('Cerita siap.'); } finally { S.busy = false; }
  },
  resetPlan: async () => { if (!confirm('Buat ulang cerita? Naskah saat ini akan hilang, suara yang sudah diunggah tetap ada.')) return; S.p.plan = null; S.err = ''; S.step = 1; save(); render(); },
  delProject: async () => {
    if (!confirm('Hapus proyek ini beserta semua suara dan videonya dari komputer?')) return;
    await api('DELETE', '/projects/' + S.p.id); S.p = null; await refreshList(); render(); toast('Proyek dihapus.');
  },
  ttsAll,
  render: doRender,
  parsePub: () => { const r = parsePublish(S.pastePub); if (!r.judul && !r.deskripsi) return toast('Belum terbaca. Jawaban harus memuat JUDUL:, DESKRIPSI:, dan HASHTAG:.', true); Object.assign(S.p.publish, Object.fromEntries(Object.entries(r).filter(([, v]) => v))); save(); render(); toast('Kolom terisi.'); },
  sendTg: async () => { await sendTelegram(); render(); },
  saveClaude: async () => { const v = $('#ckey').value.trim(); if (v) { S.cfg = await api('POST', '/config', {anthropicKey: v}); renderSettings(); render(); toast('API key Claude tersimpan.'); } else toast('Tempel API key dulu.', true); },
  clearClaude: async () => { S.cfg = await api('POST', '/config', {clearClaude: true}); renderSettings(); render(); },
  saveGemini: async () => { const v = $('#gkey').value.trim(); if (v) { S.cfg = await api('POST', '/config', {geminiKey: v}); renderSettings(); render(); toast('API key Gemini tersimpan.'); } else toast('Tempel API key dulu.', true); },
  saveTelegram: async () => { const v = $('#tgtoken').value.trim(); if (!v) return toast('Tempel token bot dulu.', true); S.cfg = await api('POST', '/config', {telegramToken: v}); renderSettings(); render(); toast('Token tersimpan. Menghubungkan…'); },
  resetOwners: async () => { S.cfg = await api('POST', '/config', {resetOwners: true}); renderSettings(); render(); },
  clearTelegram: async () => { if (!confirm('Hapus token Telegram?')) return; S.cfg = await api('POST', '/config', {clearTelegram: true}); renderSettings(); render(); },
};

document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  if (S.busy && !['openSettings', 'closeSettings', 'copy', 'ai', 'copyCode', 'go', 'selScene', 'previewPlay', 'sfxPlay'].includes(el.dataset.act)) return toast('Masih ada proses berjalan, tunggu sebentar.', true);
  try { await ACTIONS[el.dataset.act]?.(el, e); } catch (err) { toast(err.message, true, 9000); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.draft) { S.draft[t.dataset.draft] = t.value; if (t.dataset.draft === 'idea') { const h = $('#modeHint'); if (h) h.textContent = looksLikeScript(t.value) ? 'Terbaca sebagai naskah lengkap. Aplikasi memakainya apa adanya, lalu menambahkan latar, gerakan, dan ekspresi.' : 'Terbaca sebagai ide. Cerita dan naskahnya disusun otomatis.'; } }
  else if (t.dataset.paste) S[t.dataset.paste] = t.value;
  else if (t.dataset.path && S.p) { setPath(S.p, t.dataset.path, num(t)); if (t.dataset.path === 'plan.judul') S.p.title = t.value; if (t.dataset.vol) $('#volv').textContent = t.value + '%'; if (t.dataset.label) $('#' + t.dataset.label).textContent = t.value + '%'; save(); }
});
document.addEventListener('change', async e => {
  const t = e.target;
  try {
    if (t.id === 'projectSelect') return openProject(t.value);
    if ('brandOn' in t.dataset && S.p) { S.p.brand.on = t.checked; save(); }
    if ('sfxOn' in t.dataset && S.p) { S.p.sfx.on = t.checked; save(); }
    if (t.dataset.addbenda && S.p && t.value) { const sc = S.p.plan.scene[+t.dataset.addbenda]; (sc.benda ??= []).push({jenis: t.value, x: sc.benda.length ? .8 : .2}); save(); render(); return; }
    if (t.dataset.draft) S.draft[t.dataset.draft] = t.value;
    if (t.dataset.path && S.p) { setPath(S.p, t.dataset.path, num(t)); save(); if (t.hasAttribute('data-rerender')) render(); }
    if (t.type === 'file' && t.files.length && 'videoide' in t.dataset) {
      const f = t.files[0]; t.value = '';
      if (S.busy) return;
      if (f.size > 200 * 1024 * 1024) throw new Error('Video lebih dari 200 MB. Potong atau perkecil dulu.');
      S.busy = true; toast(`Membaca video "${f.name}"… video besar bisa 1 sampai 3 menit.`, false, 0);
      try {
        const catatan = (S.kata || '').replace(/https?:\/\/\S+/g, ' ').trim();
        const r = await fetch(`/api/video?kat=${encodeURIComponent(S.kat || 'umum')}&nama=${encodeURIComponent(f.name)}&catatan=${encodeURIComponent(catatan)}`, {method: 'POST', headers: {'x-ft': '1'}, body: f});
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(r.status === 404 && d.error === 'Tidak ditemukan' ? LAMA : d.error || `Gagal (${r.status})`);
        S.ide = d.opsi; S.ideBahan = 0; S.ideDari = []; S.pilih = null;
        S.linkInfo = {judul: d.judul, url: d.url, penjelasan: d.penjelasan, sensitif: d.sensitif};
        render(); toast('Video terbaca. Pilih ide atau langsung tulis cerita.');
      } catch (e) { toast(e.message, true, 12000); } finally { S.busy = false; }
      return;
    }
    if (t.type === 'file' && t.files.length) {
      const files = t.files;
      if ('audall' in t.dataset) await setAudio('all', files[0]);
      else if (t.dataset.aud) await setAudio(t.dataset.aud, files[0]);
      else if ('music' in t.dataset) {
        const f = files[0]; if (!AUD.includes(extOf(f))) throw new Error('Musik harus MP3, WAV, M4A, OGG, AAC, atau FLAC.');
        toast('Mengunggah musik…', false, 0); const r = await putFile(`music.${extOf(f)}`, f); S.p.music = {f: r.f, v: r.v, name: f.name, vol: S.p.music?.vol ?? 18}; await flush(); render(); toast('Musik tersimpan.');
      }
      else if ('video' in t.dataset) {
        const f = files[0]; if (!VID.includes(extOf(f))) throw new Error('Gunakan video MP4, WEBM, atau MOV.');
        toast('Mengunggah video…', false, 0); const r = await putFile(`final.${extOf(f)}`, f); S.p.video = {f: r.f, v: r.v, size: r.size}; await flush(); render(); toast('Video tersimpan.');
      }
      t.value = '';
    }
  } catch (err) { toast(err.message, true, 9000); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && !S.busy && !S.previewing) Promise.all([refreshList(), refreshCfg()]).then(() => { if (!document.activeElement?.closest?.('#app')) render(); }).catch(() => {}); });

(async () => {
  try {
    await Promise.all([refreshCfg(), refreshList()]);
    if (S.list.length) await openProject(S.list[0].id); else render();
  } catch (e) { $('#app').innerHTML = `<section class="sheet"><h1>Server belum aktif</h1><p>Jalankan <b>jalankan.bat</b> lalu muat ulang halaman ini.</p></section>`; }
})();
