// Bot Telegram: terima ide, buat proyek otomatis, kirim ulang video yang tersimpan di chat.
const BASE = () => process.env.TELEGRAM_BASE || 'https://api.telegram.org';
const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function tg(token, method, body) {
  const form = body instanceof FormData;
  const r = await fetch(`${BASE()}/bot${token}/${method}`, {
    method: 'POST', signal: AbortSignal.timeout(method === 'getUpdates' ? 40000 : 180000),
    ...(form ? {body} : {headers: {'content-type': 'application/json'}, body: JSON.stringify(body ?? {})}),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.ok) throw Object.assign(new Error(d.description || `Telegram menolak (${r.status})`), {status: r.status});
  return d.result;
}

const HELP = `Kirim ide cerita sebagai pesan biasa, dan aplikasi menyusun semuanya otomatis.

/projects  daftar proyek
/video 2   kirim ulang video proyek nomor 2
/help      bantuan ini`;

/** ctx: {cfg(), saveCfg(), status, appUrl, hasGemini(), projects:{list,create,get}, plan(p)} */
export function startBot(ctx) {
  let offset = 0, lastToken = '';
  const warned = new Map();
  (async () => {
    for (;;) {
      const token = ctx.cfg().telegramToken;
      if (!token) { ctx.status.bot = ''; ctx.status.error = ''; await sleep(500); continue; }
      if (token !== lastToken) { lastToken = token; ctx.status.bot = ''; ctx.status.error = ''; offset = 0; }
      try {
        if (!ctx.status.bot) ctx.status.bot = (await tg(token, 'getMe')).username;
        const updates = await tg(token, 'getUpdates', {offset, timeout: 25, allowed_updates: ['message']});
        ctx.status.error = '';
        for (const u of updates) { offset = u.update_id + 1; await onMessage(token, u.message).catch(e => console.log('Bot:', e.message)); }
      } catch (e) {
        ctx.status.error = /unauthorized/i.test(e.message) ? 'Token ditolak Telegram. Salin ulang token dari @BotFather.' : e.message;
        if (/unauthorized/i.test(e.message)) ctx.status.bot = '';
        await sleep(5000);
      }
    }
  })();

  async function onMessage(token, m) {
    if (!m?.chat || m.chat.type !== 'private') return;
    const chat = m.chat.id, text = (m.text || '').trim(), cfg = ctx.cfg();
    const say = t => tg(token, 'sendMessage', {chat_id: chat, text: String(t).slice(0, 4000), disable_web_page_preview: true});
    const owner = cfg.owners.includes(chat);
    const cmd = text.match(/^\/(\w+)(?:@\w+)?\s*([\s\S]*)$/);
    if (cmd?.[1] === 'start') {
      const code = cmd[2].trim();
      if (owner) return say('Sudah terhubung. Kirim ide ceritamu, atau /help.');
      if (code && code === cfg.pairCode) { cfg.owners.push(chat); ctx.saveCfg(); return say(`Terhubung ✅\n\n${HELP}`); }
      return say('Kirim kode dari aplikasi seperti ini:\n/start 123456\n\nKodenya ada di aplikasi, menu Pengaturan.');
    }
    if (!owner) {
      if (Date.now() - (warned.get(chat) || 0) < 30000) return;
      warned.set(chat, Date.now());
      return say('Belum terhubung. Kirim /start dan kode dari menu Pengaturan di aplikasi.');
    }
    if (!text) return say('Kirim ide cerita dalam bentuk teks.');
    if (cmd?.[1] === 'help') return say(HELP);
    if (cmd?.[1] === 'projects') {
      const list = await ctx.projects.list();
      return say(list.length ? list.slice().sort((a, b) => a.no - b.no).map(p => `${p.no}. ${p.title}${p.telegram ? ' 🎬 tersimpan' : p.hasPlan ? ' (cerita siap)' : ' (baru ide)'}`).join('\n') : 'Belum ada proyek. Kirim ide ceritamu.');
    }
    if (cmd?.[1] === 'video') {
      const list = await ctx.projects.list(), item = list.find(p => p.no === Number(cmd[2]));
      if (!item) return say('Nomor proyek tidak ditemukan. Cek /projects.');
      const p = await ctx.projects.get(item.id);
      if (!p.telegram?.file_id) return say('Proyek ini belum punya video tersimpan di Telegram.');
      await tg(token, p.telegram.kind === 'video' ? 'sendVideo' : 'sendDocument', {chat_id: chat, [p.telegram.kind === 'video' ? 'video' : 'document']: p.telegram.file_id, caption: p.title.slice(0, 1000)});
      return;
    }
    const idea = cmd?.[1] === 'idea' ? cmd[2].trim() : text;
    if (!idea) return say('Tulis idenya setelah /idea, atau kirim saja sebagai pesan biasa.');
    const p = await ctx.projects.create({idea});
    const no = (await ctx.projects.list()).find(x => x.id === p.id)?.no;
    if (!ctx.hasGemini() && !ctx.isScript?.(idea)) return say(`Ide tersimpan sebagai proyek ${no}.\nBuka ${ctx.appUrl} untuk membuat ceritanya dengan ChatGPT, Claude, atau Gemini. Atau isi API key Gemini di Pengaturan agar bisa otomatis.`);
    await say('Ide diterima, sedang menyusun cerita, tunggu sebentar…');
    try {
      const q = await ctx.plan(p);
      return say(`Selesai ✅\n"${q.plan.judul}"\n${q.plan.scene.length} scene, ${q.plan.karakter.length} karakter.\n\nLanjut di aplikasi: ${ctx.appUrl}\n(proyek ${no})`);
    } catch (e) {
      return say(`Gagal menyusun otomatis: ${e.message}\nProyek ${no} tetap tersimpan, lanjutkan di aplikasi.`);
    }
  }
}
