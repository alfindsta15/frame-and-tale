// Dipakai bersama oleh browser dan server: prompt untuk AI + pembaca hasilnya.
export const NARRATOR = 'Narator';
export const NARRATOR_VOICE = 'Charon';
export const VOICES = ['Kore', 'Puck', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Sulafat', 'Gacrux', 'Achird', 'Zephyr', 'Algenib', 'Umbriel'];
export const SITES = {
  chatgpt: {name: 'ChatGPT', url: 'https://chatgpt.com/'},
  claude: {name: 'Claude', url: 'https://claude.ai/new'},
  gemini: {name: 'Gemini', url: 'https://gemini.google.com/app'},
};
export const LINKS = {speech: 'https://aistudio.google.com/generate-speech', capcut: 'https://www.capcut.com/'};
export const SIZES = {'9:16': [720, 1280], '16:9': [1280, 720], '1:1': [1024, 1024]};
export const DEFAULT_OPTS = {durasi: 60, rasio: '9:16', bahasa: 'Indonesia', gaya: ''};
export const STYLE_DEFAULT = '2D motion graphic: ilustrasi vektor datar (flat design), bentuk geometris sederhana, warna solid yang kontras dengan gradasi lembut, garis bersih';
export const STYLE_EN = '2D flat vector motion graphic illustration, simple geometric shapes, bold solid colors, soft gradients, clean lines';
export const NO_REAL = 'No photorealism, no 3D render, no realistic human faces, no photos';
/** Gaya yang dipakai: pilihan pengguna bila diisi, kalau tidak 2D motion graphic. */
export const styleBase = p => (p?.opts?.gaya || '').trim() || STYLE_DEFAULT;
/** Prompt satu scene, selalu membawa gaya 2D supaya hasil konsisten. */
export const scenePrompt = (p, s) => `${(p?.opts?.gaya || '').trim() || STYLE_EN}. ${s.prompt_gambar || s.aksi}. ${NO_REAL}. No text, no watermark.`;

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const pick = (v, list) => { const x = String(v ?? '').toLowerCase().trim().replace(/[\s-]+/g, '_'); return list.includes(x) ? x : ''; };
const str = v => (typeof v === 'string' ? v.trim() : v == null ? '' : Array.isArray(v) ? v.join(', ') : String(v)).trim();

const LAYAR_JENIS = ['galeri', 'story', 'chat'];
const layarOf = l => {
  const j = pick(l?.jenis, LAYAR_JENIS); if (!j) return null;
  return {jenis: j, judul: str(l.judul).slice(0, 80), sub: str(l.sub).slice(0, 80), tag: str(l.tag).slice(0, 24), nama: str(l.nama).slice(0, 24), pemilik: str(l.pemilik).slice(0, 24), kecil: str(l.kecil).slice(0, 80), baris: (Array.isArray(l.baris) ? l.baris : []).map(str).filter(Boolean).slice(0, 6)};
};
const pilihanOf = p => {
  const o = (Array.isArray(p?.opsi) ? p.opsi : []).map((x, i) => ({k: 'ABCD'[i], t: str(x?.t ?? x?.teks ?? x).slice(0, 80), s: str(x?.s).slice(0, 80)})).filter(x => x.t).slice(0, 4);
  return o.length < 2 ? null : {judul: str(p.judul).slice(0, 100), opsi: o, cta: str(p.cta).slice(0, 40), catatan: str(p.catatan).slice(0, 120)};
};

/** Durasi, jumlah scene, dan rasio: diambil dari kalimat ide bila disebut, kalau tidak dari pilihan. */
export function readSpec(idea = '', opts = {}) {
  const dur = idea.match(/(\d+)\s*-?\s*(detik|seconds?|sec\b|menit|minutes?)/i);
  const sc = idea.match(/(\d+)\s*(?:scenes?|adegan)/i);
  const ratio = idea.match(/\b(16:9|9:16|1:1)\b/);
  const durasi = clamp(dur ? Number(dur[1]) * (/^m/i.test(dur[2]) ? 60 : 1) : Number(opts.durasi) || 60, 10, 900);
  return {
    durasi,
    scene: clamp(sc ? Number(sc[1]) : Math.round(durasi / (durasi >= 300 ? 20 : 8)), 3, 60),
    rasio: ratio ? ratio[1] : SIZES[opts.rasio] ? opts.rasio : '9:16',
    bahasa: str(opts.bahasa) || 'Indonesia',
    gaya: str(opts.gaya),
  };
}

import {LATAR, WAKTU, CUACA, AKSI, EKSPRESI, BENDA} from './stick.js';
export const SFX_KINDS = {
  langkah: {label: 'Langkah kaki', dur: 2.4}, ketukan: {label: 'Ketukan pintu', dur: 1.4}, pintu: {label: 'Pintu berderit', dur: 1.6},
  petir: {label: 'Petir', dur: 3}, peluit: {label: 'Peluit kereta', dur: 2.2}, lonceng: {label: 'Lonceng', dur: 3},
  whoosh: {label: 'Whoosh', dur: 0.9}, burung: {label: 'Kicau burung', dur: 2.6}, jam: {label: 'Detak jam', dur: 3},
  angin: {label: 'Angin (latar)', dur: 0, amb: true}, hujan: {label: 'Hujan (latar)', dur: 0, amb: true},
  kereta: {label: 'Kereta berjalan (latar)', dur: 0, amb: true}, api: {label: 'Api unggun (latar)', dur: 0, amb: true},
};
const SFX_ALIAS = {langkah_kaki: 'langkah', footsteps: 'langkah', step: 'langkah', knock: 'ketukan', ketuk: 'ketukan', door: 'pintu', thunder: 'petir', guntur: 'petir',
  whistle: 'peluit', bell: 'lonceng', swish: 'whoosh', bird: 'burung', birds: 'burung', clock: 'jam', tick: 'jam', detak_jam: 'jam', wind: 'angin', rain: 'hujan', train: 'kereta', fire: 'api'};
export function sfxKind(k) {
  const x = String(k || '').toLowerCase().trim().replace(/[\s-]+/g, '_');
  const y = SFX_ALIAS[x] || x;
  return SFX_KINDS[y] ? y : SFX_KINDS[x.split('_')[0]] ? x.split('_')[0] : '';
}

const SCHEMA = `{"judul":"","merek":"nama seri","karakter":[{"nama":"","peran":"","tampilan":"perempuan/laki-laki, rambut, jaket, kacamata","suara":"nada, tempo"}],"scene":[{"durasi":8,"label":"PART 1 · 28 DESEMBER","kalender":"DES 28","latar":"kamar","waktu":"malam","cuaca":"cerah","benda":[{"jenis":"hp","x":0.5}],"pemeran":[{"nama":""}],"sfx":[{"jenis":"langkah","mulai":1.5}],"dialog":[{"karakter":"Nama","teks":"","aksi":"diam","ekspresi":"sedih"}]},{"durasi":6,"label":"GALERI HP","layar":{"jenis":"galeri","judul":"Album · 2026","sub":"48 foto","tag":"Hanya dia","baris":["JAN · Kafe Pertama","APR · Sore Hujan"],"kecil":"teks kecil"},"dialog":[]},{"durasi":6,"layar":{"jenis":"story","tag":"28 DES 2026","judul":"Terima kasih, 2026.","sub":"3 hari lagi menuju 2027","nama":"Rangga","baris":["balasan 1"]},"dialog":[]},{"durasi":6,"layar":{"jenis":"chat","judul":"Rangga","baris":["Rangga: pesan","Andini: balasan"]},"dialog":[]},{"durasi":8,"latar":"kamar","pemeran":[{"nama":""}],"pilihan":{"judul":"Kalau kamu jadi X, kamu pilih apa?","opsi":[{"t":"pilihan A","s":"akibat singkat"},{"t":"pilihan B","s":""},{"t":"pilihan C","s":""}],"cta":"Bersambung ke Part 2 →","catatan":"Tulis A, B, atau C di komentar"},"dialog":[]}],"publikasi":{"judul":"","deskripsi":"","hashtag":["#"]}}`;

/** Prompt dibuat ringkas: instruksi padat, skema satu baris, dan jawaban diminta tanpa spasi agar hemat token. */
export function planPrompt(idea, opts = {}) {
  const s = readSpec(idea, opts);
  return `Penulis naskah + sutradara video ilustrasi 2D ${s.rasio} bergaya cerita bersambung di media sosial (tokoh setengah badan berpipi merah, latar hangat, layar HP). Bahasa ${s.bahasa}. Buat paket produksi dari ide ini.

IDE: ${String(idea).trim()}
DURASI: ~${s.durasi} dtk, ${s.scene} scene.${s.gaya ? ' GAYA: ' + s.gaya : ''}

ATURAN
- Cerita emosional dan dekat dengan keseharian: pembuka menarik, konflik jelas, akhir menggantung. Maks 3 karakter tetap selain "${NARRATOR}"; tiap karakter satu ciri (jenis kelamin, rambut, jaket).
- Tiap ucapan maks 20 kata, bahasa percakapan santai. Boleh "${NARRATOR}" untuk narasi. Total "durasi" ≈ ${s.durasi}.${s.durasi >= 300 ? ' Video panjang: bagi jadi babak.' : ''}
- Tiap scene wajib punya "label" pendek (waktu atau tempat, mis. "OKTOBER 2026 · DUA BULAN LALU"). "kalender" hanya jika perlu ("DES 28" atau "28 DES · 18:15").
- Selingi scene tokoh dengan scene layar HP bila cerita menyebut galeri, story, atau chat: "layar" jenis galeri (baris = keterangan foto), story (tag tanggal, judul teks besar, baris = balasan), chat (baris "Nama: pesan"). Scene layar tanpa "latar" dan "pemeran"; ucapannya boleh tetap dibacakan.
- Scene TERAKHIR: "pilihan" (judul pertanyaan ke penonton, 3 opsi dengan "t" dan "s" singkat, "cta", "catatan"). Tanpa dialog baru.
- Isi "aksi" dan "ekspresi" tiap ucapan hanya jika bukan diam/biasa; sesuai isi kalimat. "benda" maks 3/scene, pakai "hp" bila tokoh memegang HP. "sfx" 0-3/scene, hanya jika terjadi di cerita.
- Nilai HARUS persis dari daftar:
latar: ${Object.keys(LATAR).join(',')}
waktu: ${WAKTU.join(',')}
cuaca: ${CUACA.join(',')}
benda: ${BENDA.join(',')}
aksi: ${AKSI.join(',')}
ekspresi: ${EKSPRESI.join(',')}
sfx: ${Object.keys(SFX_KINDS).join(',')}
- Balas HANYA JSON valid satu baris, tanpa spasi/indentasi berlebih, tanpa penjelasan atau blok kode.

SKEMA
${SCHEMA}`;
}

export const FIX_PROMPT = 'Jawabanmu belum berupa JSON valid. Kirim ulang HANYA JSON-nya saja, lengkap dari awal sampai akhir, tanpa penjelasan dan tanpa blok kode.';

/** Baca jawaban AI (boleh dibungkus ``` atau ada teks di depan) dan rapikan jadi rencana produksi. */
export function parsePlan(raw) {
  const text = String(raw || '');
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('Jawaban belum berisi JSON. Salin seluruh jawaban AI, dari tanda { sampai }.');
  let d;
  try { d = JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('JSON-nya terpotong atau rusak. Minta AI mengirim ulang (tombol "Salin perintah perbaikan").'); }
  const scenes = (Array.isArray(d.scene) ? d.scene : Array.isArray(d.scenes) ? d.scenes : []).map((s, i) => ({
    no: i + 1,
    judul: str(s?.judul) || `Scene ${i + 1}`,
    durasi: clamp(Number(s?.durasi) || 8, 2, 60),
    lokasi: str(s?.lokasi),
    aksi: str(s?.aksi),
    prompt_gambar: str(s?.prompt_gambar),
    gerak: str(s?.gerak),
    latar: pick(s?.latar, Object.keys(LATAR)), waktu: pick(s?.waktu, WAKTU), cuaca: pick(s?.cuaca, CUACA),
    benda: (Array.isArray(s?.benda) ? s.benda : []).map(b => ({jenis: pick(b?.jenis ?? b, BENDA), x: clamp(Number(b?.x), 0.05, 0.95) || 0.5})).filter(b => b.jenis).slice(0, 3),
    pemeran: (Array.isArray(s?.pemeran) ? s.pemeran : []).map(p => ({nama: str(p?.nama), x: Number.isFinite(Number(p?.x)) && p?.x !== '' && p?.x != null ? clamp(Number(p.x), 0.08, 0.92) : null, aksi: pick(p?.aksi, AKSI), ekspresi: pick(p?.ekspresi, EKSPRESI)})).filter(p => p.nama).slice(0, 4),
    label: str(s?.label).slice(0, 48), kalender: str(s?.kalender).slice(0, 16), layar: layarOf(s?.layar), pilihan: pilihanOf(s?.pilihan),
    sfx: (Array.isArray(s?.sfx) ? s.sfx : []).map(x => ({jenis: sfxKind(x?.jenis ?? x?.kind ?? x), mulai: clamp(Number(x?.mulai ?? x?.start) || 0, 0, 59)})).filter(x => x.jenis).slice(0, 4),
    dialog: (Array.isArray(s?.dialog) ? s.dialog : []).map(x => ({karakter: str(x?.karakter) || NARRATOR, teks: str(x?.teks), aksi: pick(x?.aksi, AKSI), ekspresi: pick(x?.ekspresi, EKSPRESI), ...(x?.tokoh ? {tokoh: str(x.tokoh)} : {})})).filter(x => x.teks),
  }));
  for (const sc of scenes) for (const x of sc.sfx) x.mulai = Math.min(x.mulai, Math.max(0, sc.durasi - 0.3));
  if (!scenes.length) throw new Error('Jawaban tidak berisi scene. Pastikan formatnya sesuai prompt.');
  const chars = (Array.isArray(d.karakter) ? d.karakter : []).map(c => ({nama: str(c?.nama), peran: str(c?.peran), tampilan: str(c?.tampilan), suara: str(c?.suara)})).filter(c => c.nama);
  const names = new Set(chars.map(c => c.nama.toLowerCase()));
  for (const s of scenes) for (const x of s.dialog) {
    if (x.karakter.toLowerCase() === NARRATOR.toLowerCase()) x.karakter = NARRATOR;
    else {
      const known = chars.find(c => c.nama.toLowerCase() === x.karakter.toLowerCase());
      if (known) x.karakter = known.nama;
      else if (!names.has(x.karakter.toLowerCase())) { names.add(x.karakter.toLowerCase()); chars.push({nama: x.karakter, peran: '', tampilan: '', suara: ''}); }
    }
  }
  if (scenes.some(s => s.dialog.some(x => x.karakter === NARRATOR)) && !chars.some(c => c.nama === NARRATOR)) chars.unshift({nama: NARRATOR, peran: 'Pencerita', tampilan: '', suara: 'tenang, hangat, tempo sedang'});
  let v = 0;
  for (const c of chars) c.voice = c.nama === NARRATOR ? NARRATOR_VOICE : VOICES[v++ % VOICES.length];
  const pub = d.publikasi || {};
  scenes.forEach((sc, i) => direct(sc, chars, i));
  return {
    judul: str(d.judul) || 'Video tanpa judul', ringkasan: str(d.ringkasan), genre: str(d.genre), gaya_visual: str(d.gaya_visual),
    tampil: d.tampil === 'stickman' ? 'stickman' : 'ilustrasi', merek: str(d.merek).slice(0, 40),
    karakter: chars, scene: scenes,
    publikasi: {judul: str(pub.judul), deskripsi: str(pub.deskripsi), hashtag: str(Array.isArray(pub.hashtag) ? pub.hashtag.join(' ') : pub.hashtag)},
  };
}

/** Semua kalimat berurutan, dengan kunci "scene-urutan" (mulai dari 0). */
export function allLines(plan) {
  const out = [];
  (plan?.scene || []).forEach((s, i) => s.dialog.forEach((x, j) => out.push({key: `${i}-${j}`, scene: i, idx: j, speaker: x.karakter, text: x.teks})));
  return out;
}
export const voiceOf = (plan, name) => plan.karakter.find(c => c.nama === name)?.voice || (name === NARRATOR ? NARRATOR_VOICE : VOICES[0]);
const gayaLain = (plan, name) => plan.karakter.find(c => c.nama === name)?.suara || '';
export const styleOf = (plan, name) => name === NARRATOR ? 'Pria muda Jawa Timur, logat Surabaya sangat medok, ceria dan lucu' : gayaLain(plan, name);
export const totalDuration = plan => plan.scene.reduce((a, s) => a + s.durasi, 0);

export function imagesPrompt(p) {
  const {plan} = p, r = readSpec(p.idea, p.opts).rasio;
  const who = plan.karakter.filter(c => c.tampilan).map(c => `- ${c.nama}: ${c.tampilan}`).join('\n');
  return `Buatkan ${plan.scene.length} gambar ilustrasi untuk video berjudul "${plan.judul}". Buat satu per satu, urut dari Scene 1 sampai Scene ${plan.scene.length}.

GAYA WAJIB (sama untuk semua gambar)
${styleBase(p)}.
${plan.gaya_visual ? `Palet dan suasana: ${plan.gaya_visual}.` : ''}
Seperti grafik gerak (motion graphic) 2D: datar, bersih, berwarna tegas. JANGAN foto, JANGAN realistis, JANGAN render 3D, JANGAN manusia nyata.
${who ? `\nKARAKTER (figur 2D, bentuk dan warna identik di semua gambar)\n${who}\n` : ''}
SCENE
${plan.scene.map(s => `Scene ${s.no}: ${s.prompt_gambar || s.aksi}`).join('\n\n')}

ATURAN
- Rasio gambar ${r}, tanpa teks, tanpa watermark, tanpa bingkai.
- Sisakan ruang kosong di bagian bawah untuk subtitle.
- Jika kamu tidak bisa membuat semuanya sekaligus, buat Scene 1 dulu lalu tunggu aku mengetik "lanjut".`;
}

// Hanya percakapan: semua yang ditempel ke kotak teks TTS akan dibacakan
export const voicePrompt = p => { const l = allLines(p.plan), solo = l.every(x => x.speaker === NARRATOR); return l.map(x => solo ? x.text : `${x.speaker}: ${x.text}`).join('\n'); };
export const voiceNotes = p => allLines(p.plan).every(l => l.speaker === NARRATOR)
  ? 'Pilih mode satu pembicara, suara Charon (pria). Instruksi gaya: Pemuda Jawa Timur 19 tahun berbicara bahasa Indonesia dengan logat Jawa Timuran (Surabayaan) yang medok dan kental, ceria, ekspresif, komedi. Beri jeda sekitar setengah detik setelah tiap kalimat.'
  : p.plan.karakter.filter(c => allLines(p.plan).some(l => l.speaker === c.nama)).map(c => `${c.nama}: ${c.suara || 'jelas dan natural'} (suara ${c.voice})`).join('\n');
export const linePrompt = (plan, l) => l.text;
export const directorPrompt = p => `Kamu sutradara animasi stickman untuk adaptasi novel dengan suara narator saja. Animasi harus mengikuti alur cerita kalimat demi kalimat. Jangan ubah teks, jumlah scene, atau kalimat.
Tokoh utama selalu bernama "Si Lidi". Buat daftar tokoh (nama dan ciri, mis. "perempuan, rambut panjang" atau "kakek, topi"). Tiap scene maksimal 4 pemeran yang hadir di adegan. Tiap kalimat: "tokoh" yang beraksi.
latar: ${Object.keys(LATAR).join('|')}
waktu: ${WAKTU.join('|')}
cuaca: ${CUACA.join('|')}
benda (maks 2): ${BENDA.join('|')}
aksi: ${AKSI.join('|')}
ekspresi: ${EKSPRESI.join('|')}
Balas HANYA JSON:
{"tokoh":[{"nama":"Sari","tampilan":"perempuan, rambut panjang"}],"scene":[{"no":1,"latar":"taman","waktu":"sore","cuaca":"cerah","benda":["pohon"],"pemeran":["Sari"],"kalimat":[{"tokoh":"Sari","aksi":"jalan","ekspresi":"sedih"}]}]}

CERITA "${p.plan.judul}"
${p.plan.scene.map((s, i) => `Scene ${i + 1}\n${s.dialog.map(d => `- ${d.teks}`).join('\n')}`).join('\n')}`;

// Teks novel -> scene per paragraf (maks 3 kalimat), semua dibacakan narator
export function novelToPlan(text) {
  const scene = [];
  let judul = '';
  for (const par of String(text).split(/\n+/).map(x => x.trim()).filter(Boolean)) {
    if (/^(bab|chapter|bagian)\b.{0,60}$/i.test(par)) continue;
    if (!judul && !scene.length && par.length < 60 && !/[.!?,"”]$/.test(par)) { judul = par; continue; }
    const kal = (par.match(/[^.!?…]+(?:[.!?…]+["”'’)]*|$)/g) || [par]).map(x => x.trim()).filter(x => /[\p{L}\p{N}]/u.test(x))
      .reduce((o, x) => { if (o.length && /^\p{Ll}/u.test(x)) o[o.length - 1] += ' ' + x; else o.push(x); return o; }, []);
    for (let i = 0; i < kal.length; i += 3) {
      const dialog = kal.slice(i, i + 3).map(teks => ({karakter: NARRATOR, teks, aksi: (AKSI_KW.find(([, re]) => re.test(teks.toLowerCase())) || [])[0] || ''}));
      scene.push({judul: `Adegan ${scene.length + 1}`, lokasi: '', aksi: '', durasi: clamp(Math.round(dialog.reduce((a, d) => a + d.teks.split(/\s+/).length * .42 + .35, 0)), 3, 40), dialog});
    }
  }
  if (!scene.length) throw new Error('Tempel teks ceritanya dulu.');
  return parsePlan(JSON.stringify({judul: judul || 'Cerita novel', karakter: [], scene}));
}

export function applyDirection(plan, raw) {
  let data;
  try { data = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1)); } catch { throw new Error('Jawaban Claude bukan JSON yang valid.'); }
  if (!Array.isArray(data.scene)) throw new Error('JSON tidak berisi daftar "scene".');
  const pick = (list, v, old) => list.includes(v) ? v : old;
  for (const t of data.tokoh || []) if (t?.nama && !plan.karakter.some(c => c.nama === t.nama)) plan.karakter.push({nama: String(t.nama), tampilan: String(t.tampilan || ''), peran: '', suara: '', voice: 'Kore'});
  data.scene.forEach((n, k) => {
    const s = plan.scene[(n?.no || k + 1) - 1];
    if (!s) return;
    s.latar = pick(Object.keys(LATAR), n.latar, s.latar);
    s.waktu = pick(WAKTU, n.waktu, s.waktu);
    s.cuaca = pick(CUACA, n.cuaca, s.cuaca);
    if (Array.isArray(n.benda)) s.benda = n.benda.filter(b => BENDA.includes(b)).slice(0, 2).map((jenis, j) => ({jenis, x: j ? .9 : .1}));
    const ada = nama => plan.karakter.some(c => c.nama === nama);
    if (Array.isArray(n.pemeran)) s.pemeran = n.pemeran.filter(ada).slice(0, 4).map(nama => ({nama, x: null, aksi: 'diam', ekspresi: 'biasa'}));
    s.dialog.forEach((d, j) => {
      const m = n.kalimat?.[j] || n.dialog?.[j] || {};
      if (ada(m.tokoh)) d.tokoh = m.tokoh;
      d.aksi = pick(AKSI, m.aksi, d.aksi);
      d.ekspresi = pick(EKSPRESI, m.ekspresi, d.ekspresi);
    });
  });
}

export function editPrompt(p) {
  const {plan} = p, r = readSpec(p.idea, p.opts).rasio;
  return `Aku punya ${plan.scene.length} gambar dan file suara untuk video "${plan.judul}" (rasio ${r}, total sekitar ${totalDuration(plan)} detik). Buatkan panduan edit langkah demi langkah di CapCut (versi gratis), supaya aku tinggal mengikuti.

URUTAN KLIP
${plan.scene.map(s => `Scene ${s.no} (${s.durasi} detik): ${s.judul}\n  Subtitle: ${s.dialog.map(x => x.teks).join(' / ')}`).join('\n')}

YANG HARUS ADA DI PANDUAN
1. Cara menyusun gambar dan suara di timeline, lengkap dengan durasi tiap klip.
2. Efek zoom atau geser yang cocok untuk tiap scene.
3. Transisi antar scene.
4. Cara membuat subtitle otomatis dari suara.
5. Saran musik latar bebas lisensi dan volumenya.
6. Pengaturan ekspor: rasio ${r}, 1080p, ukuran file di bawah 50 MB.`;
}

export function publishPrompt(p) {
  const {plan} = p;
  return `Buat materi publikasi untuk video "${plan.judul}". Ringkasan: ${plan.ringkasan || plan.scene.map(s => s.aksi).join(' ')}

Jawab dengan format persis ini (tanpa tambahan lain):
JUDUL: (maks 70 karakter, menarik, tanpa clickbait berlebihan)
DESKRIPSI: (2-3 kalimat)
HASHTAG: (6 hashtag dipisah spasi)`;
}
export function parsePublish(raw) {
  const get = k => (String(raw).match(new RegExp(`${k}\\s*:\\s*([\\s\\S]*?)(?=\\n\\s*(?:JUDUL|DESKRIPSI|HASHTAG)\\s*:|$)`, 'i')) || [])[1]?.trim() || '';
  return {judul: get('JUDUL'), deskripsi: get('DESKRIPSI'), hashtag: get('HASHTAG')};
}
export const caption = p => [p.publish?.judul || p.plan?.judul || p.title, p.publish?.deskripsi, p.publish?.hashtag].filter(Boolean).join('\n\n').slice(0, 1000);

export function musicPrompt(p) {
  const {plan} = p;
  return `Instrumental background music for a 2D motion graphic video titled "${plan.judul}". Mood: ${plan.genre || 'cinematic'}, matching this story: ${plan.ringkasan || plan.scene.map(s => s.aksi).join(' ')}. No vocals, gentle build, seamless loop, medium-low tempo, length about ${totalDuration(plan) + 10} seconds. Suitable to sit quietly under a narrator's voice.`;
}


/** Prompt animasi gambar -> klip video pendek, satu per scene. */
export function animatePrompt(p, i) {
  const s = p.plan.scene[i], base = styleBase(p);
  const talk = s.dialog.filter(x => x.karakter !== NARRATOR).map(x => x.karakter);
  const mouth = talk.length ? `Characters who speak (${[...new Set(talk)].join(', ')}) move their mouths naturally as if talking.` : 'Characters do not speak; only subtle breathing and blinking.';
  return `Animate the attached illustration into a ${Math.min(10, Math.max(4, Math.round(s.durasi)))}-second video clip.
Keep the exact same flat 2D motion-graphic art style (${base}). Do not change the characters, colors or layout. No 3D, no realism, no camera cut.
Motion: ${s.gerak || s.aksi || 'gentle character movement'}.
${mouth} Arms and hands move with natural gestures; hair and clothes sway slightly; the camera stays almost still.
No text, no subtitles, no music, no sound.`;
}


// ---------- sutradara otomatis: melengkapi apa yang tidak diisi AI, dari isi naskah ----------
const has = (t, re) => re.test(t.toLowerCase());
const LATAR_KW = [
  ['stasiun', /stasiun|kereta|peron|rel\b|station|train/], ['sekolah', /sekolah|kelas|guru|murid|school/], ['kantor', /kantor|rapat|bos\b|office/], ['pantai', /pantai|laut|ombak|beach|sea\b/],
  ['hutan', /hutan|gunung|pohon besar|forest|mountain/], ['dapur', /dapur|masak|kitchen/], ['toko', /toko|warung|pasar|roti|kafe|cafe|shop/], ['kamar', /kamar|tidur|rumah|ruang tamu|bedroom|home\b|room/],
  ['kota', /kota|gedung|city/], ['jalan', /jalan|trotoar|street|road/], ['taman', /taman|kebun|lapangan|park|garden/]];
const AKSI_KW = [
  ['lari', /\b(lari|berlari|kabur|cepat-cepat|buru-buru|run|hurry)\b/], ['lambai', /\b(halo|hai|hi|hello|selamat (pagi|siang|sore|malam|datang)|sampai jumpa|dadah|bye)\b/], ['tunjuk', /\b(lihat|itu|di sana|sana|tuh|tunjuk|look|there)\b/],
  ['tertawa', /\b(haha|hehe|lucu|tertawa|ngakak|lol)\b/], ['marah', /\b(marah|kesal|benci|sebal|bohong|angry|damn)\b/], ['sedih', /\b(sedih|menangis|maaf|kehilangan|sendirian|rindu|sad|sorry|cry)\b/],
  ['kaget', /\b(astaga|apa\?!|tidak mungkin|mustahil|ternyata|tiba-tiba|wow|kaget|hah)\b/], ['berpikir', /\b(mungkin|kenapa|mengapa|bagaimana|apakah|pikir|ide|hmm|ingat|why|how|maybe)\b/],
  ['jalan', /\b(pergi|berjalan|jalan|menuju|datang|pulang|tiba|masuk|keluar|walk|go)\b/], ['duduk', /\b(duduk|istirahat|menunggu|sit|wait)\b/], ['lompat', /\b(hore|yey|berhasil|menang|juara|yeay|hooray)\b/], ['angguk', /\b(ya|iya|setuju|baik|oke|ok|betul|benar|yes)\b/]];
const EXPR_KW = [
  ['takut', /\b(takut|seram|hantu|gelap|bahaya|tolong|scared|afraid)\b/], ['marah', /\b(marah|kesal|benci|sebal|bohong)\b/], ['sedih', /\b(sedih|menangis|maaf|kehilangan|sendirian|rindu|sad|sorry)\b/],
  ['kaget', /\b(astaga|ternyata|tiba-tiba|wow|kaget|mustahil|tidak mungkin)\b/], ['bingung', /\b(bingung|kenapa|mengapa|bagaimana|apakah|hmm|\?)/], ['senang', /\b(senang|bahagia|hore|yey|haha|hehe|terima kasih|berhasil|menang|suka|happy|love)\b|!/]];
const BENDA_KW = [['surat', /surat|letter/], ['hati', /cinta|sayang|hati\b|love/], ['kereta', /kereta|train/], ['mobil', /mobil|car\b/], ['kue', /kue|ulang tahun|cake/], ['hadiah', /hadiah|kado|gift/], ['bola', /bola|ball/], ['bunga', /bunga|flower/], ['telepon', /telepon|ponsel|hp\b|phone/], ['buku', /buku|book/], ['jam', /jam\b|waktu|clock/], ['pintu', /pintu|door/], ['lampu', /lampu|lentera|lamp/], ['meja', /meja|table|desk/], ['bangku', /bangku|bench/]];
const SFX_KW = [['hujan', /hujan|rain/], ['petir', /petir|guntur|thunder/], ['ketukan', /ketuk|knock/], ['pintu', /pintu|door/], ['peluit', /peluit|kereta|whistle/], ['lonceng', /lonceng|bel\b|bell/], ['burung', /burung|pagi|bird/], ['jam', /detik|jam\b|clock/], ['angin', /angin|wind/], ['api', /api unggun|bakar|fire/]];

export function direct(sc, chars = [], i = 0) {
  const all = `${sc.judul} ${sc.lokasi} ${sc.aksi} ${sc.dialog.map(d => d.teks).join(' ')}`.toLowerCase(), loc = `${sc.lokasi} ${sc.judul} ${sc.aksi}`.toLowerCase();
  if (!sc.latar) sc.latar = (LATAR_KW.find(([, re]) => re.test(loc)) || LATAR_KW.find(([, re]) => re.test(all)) || [, , ])[0] || ['taman', 'jalan', 'kamar', 'kota'][i % 4];
  if (!sc.waktu) sc.waktu = /malam|gelap|bulan|night|tengah malam/.test(all) ? 'malam' : /sore|senja|matahari terbenam|sunset/.test(all) ? 'sore' : 'siang';
  if (!sc.cuaca) sc.cuaca = /hujan|rain/.test(all) ? 'hujan' : /salju|snow/.test(all) ? 'salju' : /mendung|berawan|cloud/.test(all) ? 'berawan' : 'cerah';
  if (!sc.benda.length) { const b = BENDA_KW.filter(([k, re]) => re.test(all) && !(k === 'kereta' && sc.latar === 'stasiun' && false)).slice(0, 2); sc.benda = b.map(([k], j) => ({jenis: k, x: ['surat', 'hati'].includes(k) ? .5 : j ? .9 : .1})); }
  if (['kamar', 'dapur', 'sekolah', 'kantor', 'toko'].includes(sc.latar)) sc.benda = sc.benda.filter(b => !['kereta', 'mobil', 'pohon'].includes(b.jenis));
  const speakers = [...new Set(sc.dialog.filter(d => d.karakter !== NARRATOR).map(d => d.karakter))];
  for (const d of sc.dialog) {
    const t = d.teks.toLowerCase(), isN = d.karakter === NARRATOR;
    if (!d.ekspresi) d.ekspresi = (EXPR_KW.find(([, re]) => re.test(t)) || [])[0] || 'biasa';
    if (!d.aksi && !isN) d.aksi = (AKSI_KW.find(([, re]) => re.test(t)) || [])[0] || (/[!]/.test(t) ? 'lambai' : /\?/.test(t) ? 'berpikir' : 'diam');
    if (!d.aksi && isN) d.aksi = '';
    if (d.aksi === 'diam' && d.ekspresi === 'senang') d.aksi = 'angguk';
  }
  // narasi tanpa karakter: tokoh utama ikut beraksi sesuai isi narasi
  if (!speakers.length) {
    const main = chars.find(c => c.nama !== NARRATOR)?.nama || 'Si Lidi', t = all;
    const aksi = (AKSI_KW.find(([, re]) => re.test(t)) || [])[0] || 'jalan', ek = (EXPR_KW.find(([, re]) => re.test(t)) || [])[0] || 'biasa';
    if (!sc.pemeran.length) sc.pemeran = [{nama: main, x: null, aksi, ekspresi: ek}];
    for (const d of sc.dialog) { d.aksi = d.aksi || ''; }
  }
  if (!sc.sfx.length) {
    const found = SFX_KW.filter(([, re]) => re.test(all)).map(([k]) => k).slice(0, 2);
    const walks = sc.dialog.some(d => ['jalan', 'lari'].includes(d.aksi)) || sc.pemeran.some(p => ['jalan', 'lari'].includes(p.aksi));
    if (walks && !found.includes('langkah')) found.unshift('langkah');
    sc.sfx = found.slice(0, 3).map((k, j) => ({jenis: k, mulai: j * 1.2 + .3}));
  }
  return sc;
}

// ---------- naskah sendiri (Nama: kalimat) langsung jadi rencana tanpa AI ----------
const SPEAKER_RE = /^\s*([A-Za-zÀ-ÿ][A-Za-zÀ-ÿ .'-]{0,28}?)\s*[:：]\s*(.+)$/;
export function looksLikeScript(text) {
  const lines = String(text || '').split(/\r?\n/).filter(l => l.trim());
  return lines.length >= 3 && lines.filter(l => SPEAKER_RE.test(l)).length >= Math.max(2, Math.ceil(lines.length * .5));
}
export function scriptToPlan(text, opts = {}) {
  const raw = String(text).split(/\r?\n/).map(l => l.trim()), scenes = [];
  let title = '', cur = null, loc = '';
  const open = (judul = '') => { cur = {judul, lokasi: loc, dialog: []}; scenes.push(cur); };
  for (const l of raw) {
    if (!l) { if (cur && cur.dialog.length >= 3) cur = null; continue; }
    const t = l.match(/^(judul|title)\s*[:：]\s*(.+)$/i); if (t) { title = t[2]; continue; }
    const sc = l.match(/^(?:\[|\(|#+\s*)?\s*(?:scene|adegan)\s*\d*\s*[:.\-–]?\s*(.*?)\s*(?:\]|\))?$/i);
    if (sc && !SPEAKER_RE.test(l.replace(/^(?:scene|adegan)/i, 'x'))) { loc = sc[1] || loc; open(sc[1] || ''); continue; }
    const m = l.match(SPEAKER_RE);
    let who = NARRATOR, line = l;
    if (m && !/^(narasi|narator|narrator|voice ?over|vo)$/i.test(m[1].trim())) { who = m[1].trim(); line = m[2].trim(); } else if (m) { line = m[2].trim(); }
    line = line.replace(/^\((.*?)\)\s*/, '').trim(); if (!line) continue;
    if (!cur || cur.dialog.length >= 5) open(cur?.judul || '');
    cur.dialog.push({karakter: who, teks: line});
  }
  const sceneList = scenes.filter(s => s.dialog.length);
  const target = readSpec('', opts).durasi;
  const plan = parsePlan(JSON.stringify({
    judul: title || String(text).split(/\r?\n/).find(l => l.trim() && !SPEAKER_RE.test(l))?.slice(0, 60) || 'Video dari naskah', ringkasan: '', genre: '', gaya_visual: '',
    karakter: [], scene: sceneList.map((s, i) => ({judul: s.judul || `Scene ${i + 1}`, lokasi: s.lokasi || '', durasi: clamp(Math.round(s.dialog.reduce((a, d) => a + d.teks.split(/\s+/).length * .42 + .35, 0)), 3, 40), aksi: '', dialog: s.dialog})),
    publikasi: {judul: title, deskripsi: '', hashtag: []},
  }));
  void target;
  return plan;
}

const CARI = judul => `Cari di internet novel berjudul "${judul}". Pakai hanya fakta dari hasil pencarian, jangan mengarang. Jika novelnya tidak ketemu, katakan tidak ketemu.`;
const ATURAN = 'Tulis narasi ringkas 180-250 kata dalam bahasa Indonesia dengan kata-katamu sendiri, sesuai alur novel aslinya, tanpa menyalin kalimat dari buku dan tanpa membocorkan akhir cerita. Sebut nama penulisnya. Kalimat pendek, banyak aksi yang bisa digambar.';
export const topicPrompt = judul => `${CARI(judul)} Tawarkan 4 topik video berbeda tentang novel itu (misalnya sinopsis, tokoh utama, konflik, pesan cerita). Balas HANYA JSON: {"topik":[{"nama":"nama topik","ringkas":"satu kalimat, sertakan nama penulis"}]} atau {"topik":[]} jika tidak ketemu.`;
export const storyPrompt = (judul, topik) => `${CARI(judul)} Topik video: ${topik}. ${ATURAN} Balas HANYA teks narasinya tanpa markdown: baris pertama judul, lalu paragraf-paragraf.`;
export const manualPrompt = judul => `${CARI(judul)} Tawarkan dulu 4 topik bernomor dan tunggu pilihanku. Setelah aku memilih: ${ATURAN} Balas hanya narasinya, baris pertama judul.`;

export const KATEGORI = {
  umum: {label: 'Cerita semua umur', ide: 'cerita pendek yang hangat, lucu, atau mengharukan, aman untuk semua umur', gaya: 'hangat dan mengalir, pesan baik terselip di dalam cerita', aturan: 'Cerita REALISTIS: kejadian yang bisa terjadi di dunia nyata. DILARANG hal mustahil, benda atau hewan yang hidup dan berbicara, sihir, atau kekonyolan absurd. Humor lahir dari situasi dan watak tokoh.', anak: false, nyata: true},
  edukasi: {label: 'Edukasi anak', ide: 'cerita edukasi untuk anak-anak yang mengajarkan satu hal sederhana (sains, kebiasaan baik, matematika, lingkungan, atau budaya)', gaya: 'sederhana untuk anak 5-10 tahun, ceria, satu pelajaran jelas', aturan: 'Isinya benar dan akurat, satu pelajaran jelas yang dialami langsung oleh tokoh. DILARANG absurd, mustahil, atau menakutkan. Kata mudah dipahami anak.', anak: true},
  dongeng: {label: 'Dongeng dan cerita anak', ide: 'dongeng atau cerita petualangan anak yang ramah', gaya: 'seperti pendongeng yang hangat, ada petualangan dan pelajaran moral', aturan: 'Fantasi ramah anak boleh (hewan berbicara, tempat ajaib) dengan alur petualangan yang runtut dan pelajaran moral. DILARANG humor konyol ala absurd dan hal menakutkan.', anak: true, nyata: true},
  horor: {label: 'Horor (13+)', ide: 'cerita horor ringan bernuansa misteri', gaya: 'berbisik, perlahan, penuh suasana mencekam', aturan: 'Seramnya dibangun lewat suasana, suara, bayangan, dan rasa penasaran. DILARANG gore, darah, kekerasan grafis, atau anak kecil menjadi korban. Cocok untuk 13 tahun ke atas, bukan untuk anak-anak.', anak: false, nyata: true},
  absurd: {label: 'Absurd lucu', ide: 'cerita absurd dan konyol dengan kejadian mustahil yang tetap konsisten di dalam ceritanya', gaya: 'datar tapi konyol, kejutan di tiap kalimat', aturan: 'Absurd dan mustahil BOLEH, tetapi punya logika sendiri yang konsisten dan ada kejutan di akhir.', anak: false},
  komedi: {label: 'Komedi sehari-hari', ide: 'komedi situasi kehidupan sehari-hari anak muda Jawa Timur yang relatable', gaya: 'santai dan jenaka, penuh celetukan khas Jawa Timuran', aturan: 'Situasi nyata yang relatable dan realistis. DILARANG absurd, mustahil, atau benda hidup. Lucu karena salah paham, gengsi, dan tingkah tokoh.', anak: false},
  fakta: {label: 'Fakta unik dan sains', ide: 'fakta unik atau sains ringan yang dikemas jadi cerita pendek', gaya: 'penasaran dan antusias, fakta disampaikan jelas', aturan: 'Semua fakta harus benar dan bisa diverifikasi. Tokoh menemukan fakta itu lewat kejadian nyata. DILARANG absurd atau karangan yang menyesatkan.', anak: false},
  inspirasi: {label: 'Inspirasi dan pelajaran hidup', ide: 'cerita inspiratif tentang usaha, persahabatan, atau kebaikan', gaya: 'tulus dan menyentuh, diselingi humor ringan', aturan: 'Realistis dan menyentuh, ada perjuangan nyata dan perubahan tokoh. DILARANG absurd atau mustahil.', anak: false}
};
export const PEMICU = {
  subscribe: 'Kalimat TERAKHIR: ajakan singkat, ramah, dan ceria agar penonton menekan like dan subscribe.',
  tebak: (b, t) => `Ini cerita BERSAMBUNG, bagian ${b} dari ${t}. Judul diakhiri "(Bagian ${b})". Hentikan cerita di titik paling menegangkan atau menggantung. Kalimat TERAKHIR: ajak penonton menebak apa yang terjadi selanjutnya dan menulis tebakannya di kolom komentar, jawabannya ada di bagian berikutnya.`,
  tebakAkhir: (b, t) => `Ini bagian ${b} dari ${t}, penutup serial. Judul diakhiri "(Bagian ${b})". Selesaikan semua yang menggantung dengan ending yang memuaskan. Kalimat TERAKHIR: tanyakan apakah tebakan penonton benar, di kolom komentar.`,
  pilih: 'Kalimat TERAKHIR: satu pertanyaan pilihan A atau B terkait cerita yang mengajak penonton menjawab di kolom komentar.',
  tanya: 'Kalimat TERAKHIR: satu pertanyaan ringan tentang pengalaman penonton terkait cerita, yang mengajak mereka menjawab di kolom komentar.',
  none: 'Tanpa pemicu interaksi. Ending mengalir alami.'
};
export const pemicuText = (kat, pemicu, b = 1, t = 1) => {
  if (KATEGORI[kat]?.anak) return PEMICU.subscribe;
  if (pemicu === 'tebak') return b >= t ? PEMICU.tebakAkhir(b, t) : PEMICU.tebak(b, t);
  return PEMICU[pemicu] && typeof PEMICU[pemicu] === 'string' ? PEMICU[pemicu] : PEMICU.none;
};
export const NYATA = sumber => `DASAR CERITA NYATA: "${sumber}". Ceritakan ulang inti dan urutan peristiwanya sesuai aslinya, jangan mengubah fakta pokok dan akhir. Boleh mengarang sedikit saja (suasana, detail kecil, percakapan singkat) dan Jatmiko hadir sebagai saksi atau pengunjung yang menyaksikan kisahnya. Untuk legenda atau mitos pakai kata seperti "konon" atau "katanya", jangan dinyatakan sebagai fakta pasti.\n`;
const INSPIRASI = sumber => `TERINSPIRASI DARI: "${sumber}". Ambil tema atau situasinya saja, lalu kembangkan bebas menjadi cerita karangan sendiri. Jangan menyebut nama orang nyata.\n`;
export const ceritaPrompt = (ide, kat = 'umum', o = {}) => `Tulis ${KATEGORI[kat]?.ide || KATEGORI.umum.ide} untuk dibacakan satu narator pria. Ide: ${ide || 'bebas, kejutkan saya'}.
ATURAN JENIS KONTEN: ${(KATEGORI[kat] || KATEGORI.umum).aturan}
${o.sumber ? (KATEGORI[kat]?.nyata ? NYATA(o.sumber) : INSPIRASI(o.sumber)) : ''}${o.bahan ? `RINGKASAN ISI SUMBER (jadikan dasar fakta, tulis dengan kata-katamu sendiri):\n${String(o.bahan).slice(0, 1800)}\n` : ''}Tokoh utamanya WAJIB Jatmiko, pemuda Jawa Timur yang suka ngonten, main game, dan jalan-jalan. Boleh ditemani maksimal 2 teman: Raka, Dika, Sinta, Rara, Bayu, Fajar, Nanda, Dewi.
Gaya narasi: ${(KATEGORI[kat] || KATEGORI.umum).gaya}. Bahasa Indonesia santai berlogat Jawa Timuran (sisipkan kata seperti rek, lho, wis, iki secukupnya, tanpa umpatan) dan mudah dipahami. ${kat === 'horor' ? 'Aman untuk remaja 13+: tanpa gore, kekerasan grafis, politik, SARA, atau konten dewasa.' : 'Aman untuk segala umur: tanpa kekerasan, hal seram, politik, SARA, atau konten dewasa.'}
Buat spesial: kalimat pertama langsung menarik perhatian (kejadian, pertanyaan, atau kejanggalan), alur punya titik balik yang mengejutkan, dan ending yang berkesan.
${o.sebelumnya ? `Lanjutkan langsung dari cerita sebelumnya tanpa mengulang, tokoh dan suasana tetap sama:
"""${String(o.sebelumnya).slice(0, 1800)}"""
` : ''}Panjang 130-170 kata. Kalimat pendek, tiap kalimat satu kejadian yang bisa digambar. Tanpa dialog bernama dan tanpa komentar darimu. Baris pertama judul, lalu cerita dalam paragraf.
PEMICU INTERAKSI: ${pemicuText(kat, o.pemicu, o.bagian, o.total)}
Selain pemicu di atas, jangan ada salam perpisahan, ucapan terima kasih, ajakan subscribe atau like, dan jangan merangkum moral di akhir.
PENTING: jangan memperkenalkan atau mendeskripsikan Jatmiko sama sekali, di awal maupun di bagian lain. Jangan sebut umur, asal daerah, pakaian, peci, kaos, sarung, atau penampilannya, dan jangan mulai dengan adegan berdiri di depan cermin. Contoh yang DILARANG: "Jatmiko, pemuda sembilan belas tahun asal Jawa Timur, berdiri tegap di depan cermin. Ia memakai peci hitam tinggi, kaos hitam, dan sarung batik." Kalimat pertama langsung masuk ke kejadian atau masalah, dan Jatmiko cukup disebut namanya.`;
export const absurdPrompt = ide => ceritaPrompt(ide, 'absurd');
const UKURAN = {'9:16': '1080x1920', '16:9': '1920x1080', '1:1': '1080x1080'};
export const claudeVideoPrompt = (p, times) => !times?.length ? 'Detik kalimat belum siap. Unggah audio utuh di langkah Suara, lalu tunggu sebentar.' : `Kamu sutradara sekaligus animator. Buat video MP4 jadi dari audio narator yang saya lampirkan dan naskah di bawah. Render dengan kode, gabungkan audionya (ffmpeg), lalu serahkan MP4.

LANGKAH
1. Pahami cerita, lalu tulis storyboard singkat per kalimat: apa yang terlihat, gerak tokoh, gerak kamera, dan lelucon visualnya.
2. Render, gabungkan audio, periksa 1 frame per kalimat, perbaiki yang tidak sesuai.

KARAKTER (wajib konsisten, buat sendiri dari deskripsi ini, tanpa gambar referensi)
- Semua tokoh adalah avatar balok 3D bergaya game blok: kepala kotak membulat, badan persegi, lengan dan kaki balok, tangan balok, bahan plastik halus mengilap, wajah sederhana di muka kepala (mata titik, alis, garis mulut) yang berganti ekspresi. Desain asli, tanpa logo atau karakter milik game mana pun. Bukan stickman, bukan anime.
- JATMIKO, tokoh utama, pemuda 19 tahun dari Jawa Timur: kulit sawo matang, rambut balok hitam, peci hitam tinggi, kaos hitam bertulisan "F&T" putih dengan garis merah di bawahnya, sarung batik cokelat gelap bermotif belah ketupat, sandal jepit cokelat.
- Teman (hanya jika ada di cerita), bersarung batik dan bertulisan "F&T": Raka (peci, kaos hitam), Dika (peci, kaos merah), Sinta (hijab hitam, baju ungu muda), Rara (hijab hitam, baju krem), Bayu (peci, kacamata bulat, kaos hitam), Fajar (tanpa peci, kaos hijau), Nanda (peci, kaos biru), Dewi (hijab hitam, baju ungu).
- Tokoh lain, hewan, dan benda hidup memakai bentuk balok yang sama. Buat satu fungsi karakter dan pakai ulang di semua adegan supaya wujudnya tidak berubah.

GAYA VISUAL (mengikuti video referensi game blok 3D)
- ${UKURAN[p.opts.rasio] || UKURAN['9:16']}, 30 fps, H.264 + AAC, di bawah 45 MB.
- Render 3D sungguhan dengan renderer yang tersedia di sandbox (Blender, three.js headless, atau rasterizer 3D buatan sendiri): perspektif, pencahayaan lembut, bayangan, bahan halus, kedalaman ruang. Latar dan benda juga berbentuk balok dan low-poly, misalnya lapangan, rumah, pohon, bintang di langit malam atau langit cerah, lampu hangat di jendela.
- Kamera sinematik yang sering berganti, kira-kira tiap 1,5 sampai 3 detik: wide pembuka, close-up wajah, sudut rendah, mengikuti tokoh, dolly masuk, dan sorot benda penting. Latar belakang agak buram untuk close-up. Transisi cepat, bukan fade panjang.
- Warna dan cahaya mengikuti genre cerita (horor: gelap, kabut, lampu redup, tanpa darah atau wujud menyeramkan yang eksplisit).
- Gambarkan isi tiap kalimat secara harfiah. Tambahkan animasi pendukung yang masih berhubungan (benda bereaksi, kerumunan, partikel, goyangan kamera, ekspresi wajah). Jangan ada adegan diam lebih dari 1 detik.
- KARTU JUDUL di 0,1 detik pertama (frame 0 sampai 0,1 detik; adegan cerita langsung mulai setelahnya, audio tidak digeser). Ini juga dipakai sebagai thumbnail, jadi buat sangat menarik dan keren: judul cerita besar dan tebal (maksimal 6 kata, 2-3 baris) dengan font berani, kontras tinggi, warna cerah, garis tepi dan bayangan, tetap terbaca saat diperkecil. Di belakangnya adegan paling seru atau lucu dari cerita dengan Jatmiko berekspresi kuat, close-up, pencahayaan dramatis. Judul berada di tengah 80% layar supaya aman dipotong. Tanpa subtitle dan watermark di kartu ini. Simpan juga frame ini sebagai file PNG terpisah (thumbnail.png) dengan ukuran yang sama.
- TANPA penutup: tidak ada kartu closing, outro, atau teks "terima kasih". Video berakhir 1 detik setelah kalimat terakhir selesai diucapkan.
- Subtitle gaya referensi: SATU KATA saja per tampilan, huruf kecil (sekitar 3% tinggi video), putih dengan garis tepi gelap tipis, tanpa kotak, di tengah layar agak ke bawah (sekitar 58% dari atas), berganti tepat saat kata itu diucapkan. Tidak menutupi wajah tokoh.
- Teks subtitle HARUS sama persis dengan kalimat yang diucapkan di audio, kata per kata. Jangan menambah, mengurangi, atau memperbaiki kata.

SINKRON
- Audio mulai di detik 0, tidak dipotong atau diubah kecepatannya. Narator tidak tampil. Jangan tambah musik, efek suara, atau watermark; itu ditambahkan aplikasi saya.
- Subtitle dan adegan mengikuti DETIK di bawah; waktu tiap kata dibagi rata dalam rentang kalimatnya sesuai panjang kata. Cocokkan dengan jeda audio; jika meleset lebih dari 0,3 detik, ikuti audio dan sebutkan koreksinya.

NASKAH "${p.plan.judul}" (detik mulai - selesai)
${allLines(p.plan).map((l, i) => `${i + 1}. [${times[i]?.map(t => t.toFixed(2)).join(' - ')}] ${l.text}`).join('\n')}`;
