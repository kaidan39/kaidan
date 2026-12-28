// ランキングの共通の部品。どのゲームも <script src="../rank.js"></script> で読みこむだけで使える。
// ゲームがブラウザの中に残した記録（localStorage）を読み、前より良くなっていたら送る。
// 新しいゲームを足すとき：rank.json に1行、下の READ に「記録の読み方」を1つ足す。
// 今週のランキング：rank.json の weeks に1行足し、ゲームが終わったところで Rank.play('ゲーム', 記録) を呼ぶ。
window.Rank = (() => {
  const BASE = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href, HERE = /\/(rank|utsusu)\/(index\.html)?$/.test(location.pathname);
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const obj = k => { try { return JSON.parse(get(k)) || {}; } catch (e) { return {}; } }, num = k => Number(get(k)) || 0;

  // どの保存場所（キー）から、どの記録を読むか
  const READ = {
    'sora-kaidan-best': () => ({ 'sora-best': num('sora-kaidan-best') }),
    'sora-kaidan-total': () => { const t = obj('sora-kaidan-total'); return { 'sora-total': t.steps, 'sora-plays': t.plays }; },
    'iro-wake-best': () => ({ 'iro-best': num('iro-wake-best') }),
    'zakuzaku-count': () => ({ 'kari-total': num('zakuzaku-count') }),
    'shinkai-kinds': () => ({ 'umi-kinds': num('shinkai-kinds') }),
    'korokoro-save': () => { const b = obj('korokoro-save').best; return typeof b === 'number' ? { 'koro-best': Math.round(b * 1000) / 1000 } : {}; },
    'hana-stage': () => ({ 'hana-stage': num('hana-stage') }),
    'tama-stage': () => ({ 'tama-stage': num('tama-stage') }), 'okaikei-best': () => ({ 'kaikei-best': num('okaikei-best') }), 'nanpure-done': () => ({ 'nanpu-done': num('nanpure-done') }), 'houseki-done': () => ({ 'houseki-done': num('houseki-done') }), 'rope-done': () => ({ 'rope-done': num('rope-done') }),
    'doko-save': () => ({ 'doko-stars': [...String(obj('doko-save').stars || '')].reduce((s, c) => s + (Number(c) || 0), 0) }),
    'kart-save': () => { const r = obj('kart-save').rec || {}, o = {}; for (const i in r) if (r[i] && r[i].t) o['kart-' + i] = Math.round(r[i].t * 100) / 100; return o; },
    'mure-save': () => { const m = obj('mure-save').most || {}, o = {}; for (const i in m) o['mure-' + i] = m[i]; return o; }
  };
  const WATCH = new Set([...Object.keys(READ), 'shinkai-save', 'zakuzaku-save', 'hana-save', 'sora-kaidan-skin-on']);   // 保存されたら調べる場所（称号・今週の数・スキンのため）
  const read = keys => { const o = {}; for (const k of keys || Object.keys(READ)) { if (!READ[k]) continue; let r = {}; try { r = READ[k](); } catch (e) {} for (const b in r) if (typeof r[b] === 'number' && isFinite(r[b]) && r[b] !== 0) o[b] = r[b]; } return o; };

  // 記録の見せ方
  const jp = n => { const u = [[1e16, '京'], [1e12, '兆'], [1e8, '億'], [1e4, '万']]; for (const [v, t] of u) if (n >= v) return (n / v < 100 ? (n / v).toFixed(1).replace(/\.0$/, '') : Math.round(n / v).toLocaleString('ja-JP')) + t; return n < 10 ? n.toFixed(1) : Math.round(n).toLocaleString('ja-JP'); };
  function size(lg) { if (lg < 0) return jp(Math.pow(10, lg + 2)) + 'cm'; if (lg < 3) return jp(Math.pow(10, lg)) + 'm'; if (lg < 14.976) return jp(Math.pow(10, lg - 3)) + 'km'; return (lg < 35 ? jp(Math.pow(10, lg - 15.976)) : '10の' + Math.floor(lg - 15.976) + '乗') + '光年'; }
  const text = (b, v) => b.fmt === 'time' ? Math.floor(v / 60) + ':' + (v % 60).toFixed(2).padStart(5, '0') : b.fmt === 'size' ? size(v) : Number(v).toLocaleString('ja-JP') + b.unit;

  // 記録を置いてある場所とのやりとり
  let conf = null; const load = async () => conf || (conf = await (await fetch(BASE + 'rank.json', { cache: 'no-cache' })).json());
  async function call(data) {
    const c = await load(); if (!c.api) throw new Error('off'); const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
    try { const r = await fetch(c.api, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data), signal: stop.signal }); return await r.json(); } finally { clearTimeout(t); }
  }
  const name = () => get('rank-name') || ''; function id() { let i = get('rank-id'); if (!i) { i = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); put('rank-id', i); } return i; }   // id＝だれの記録かを見分けるための、でたらめな文字。名前などは入っていない
  const better = (b, v, old) => old === undefined || (b.low ? v < old : v > old);
  async function changed(all) { const c = await load(), sent = obj('rank-sent'), o = {}; for (const b of c.boards) if (all[b.id] !== undefined && better(b, all[b.id], sent[b.id])) o[b.id] = all[b.id]; return o; }
  function done(r) { const s = obj('rank-sent'); put('rank-sent', JSON.stringify(Object.assign(s, r))); }

  // ---- 今週のランキング（月曜の0時、日本時間で切りかわる） ----
  const START = 2972, weekNo = t => Math.floor(((t === undefined ? Date.now() : t) + 9 * 36e5 - 4 * 864e5) / (7 * 864e5)), day = () => Math.floor((Date.now() + 9 * 36e5) / 864e5);   // START＝始まる週（2026年12月21日の週。26日の土曜に始めた）
  const save = (k, o) => put(k, JSON.stringify(o)), monday = w => new Date((w * 7 + 4) * 864e5);                                                                // monday＝その週の月曜（getUTC〜で読む）
  // rank-week＝いちばん新しい週の数、rank-last＝その前の週の数（日曜のうちに始めて、月曜に終わった回のために残しておく）
  function week(w = weekNo()) { for (const k of ['rank-week', 'rank-last']) { const o = obj(k); if (o.w === w && o.v && o.sent) return o; } return { w, v: {}, sent: {}, seen: [] }; }
  function keepW(o) { const c = obj('rank-week'); if (c.w > o.w) save('rank-last', o); else { if (c.w < o.w) save('rank-last', c); save('rank-week', o); } }
  const openW = () => weekNo(Date.now() - 6 * 36e5);                                                                                                            // まだ記録を受けつけている、いちばん古い週（前の週は、月曜の朝6時まで）
  const pick = (n, w = weekNo()) => w < START ? -1 : w % n;                                                                                                       // 今週のコース・舞台が何番目か
  // だんだん増える数（刈った数・釣った数・進んだ面）は、前に見たときから増えた分を、今週の数に足す
  const SUM = { kari: () => num('zakuzaku-count'), umi: () => Object.values(obj('shinkai-save').got || {}).reduce((s, v) => s + (Number(v) || 0), 0), hana: () => num('hana-stage'), tama: () => num('tama-stage'), nanpu: () => num('nanpure-done'), houseki: () => num('houseki-done'), rope: () => num('rope-done') };
  function grow() {
    const st = obj('rank-stat'), b = st.base || (st.base = {}), wk = week(); let ch = false; for (const g in SUM) { const v = SUM[g](); if (b[g] === v) continue; if (b[g] !== undefined && v > b[g] && wk.w >= START) { wk.v[g] = (wk.v[g] || 0) + v - b[g]; keepW(wk); } b[g] = v; ch = true; } if (ch) save('rank-stat', st);
  }
  // ゲームが1回終わったときに、ゲームから呼ぶ。v＝その回の記録、x＝そのほかのこと（x.at＝始めた時刻。わたすと、始めた時刻の週の記録になる）
  function play(g, v, x = {}) {
    try {
      const st = obj('rank-stat'), q = st[g] || (st[g] = {}), up = (k, ok) => { q[k] = ok ? (q[k] || 0) + 1 : 0; q[k + 'm'] = Math.max(q[k + 'm'] || 0, q[k]); };
      q.n = (q.n || 0) + 1; if (q.day !== day()) { q.day = day(); q.d = 0; } q.d++; q.dm = Math.max(q.dm || 0, q.d);
      if (g === 'sora' && v === 100) q.just = 1; if (g === 'iro') { q.sum = (q.sum || 0) + v; up('r', v >= 50); if (v === 0) q.zero = 1; } if (g === 'koro' && v < -1) q.small = 1; if (g === 'kart' && v >= 300) q.slow = 1; if (g === 'mure' && !x.win && x.sec < 60) q.fast = 1;
      if (g === 'doko' && !x.free) { up('h', !x.hint); up('m', !x.miss); if (x.left >= .5) q.half = 1; } save('rank-stat', st);
      const wk = week(x.at ? Math.min(weekNo(), Math.max(weekNo(x.at), openW())) : weekNo()), o = wk.v[g]; if (wk.w >= START) {
        if (g === 'doko') { if (!wk.seen.includes(x.n)) { wk.seen.push(x.n); wk.v.doko = wk.seen.length; } } else if (g === 'kart') { if (x.time && x.n === pick(12, wk.w)) { v = Math.round(v * 100) / 100; if (o === undefined || v < o) wk.v.kart = v; } } else if (g === 'mure') { if (x.n === pick(10, wk.w) && v > (o || 0)) wk.v.mure = v; } else if (g === 'koro') { v = Math.round(v * 1000) / 1000; if (o === undefined || v > o) wk.v.koro = v; } else if (v > (o || 0)) wk.v[g] = v;
        keepW(wk);
      } dirty.add('play'); later(1200);
    } catch (e) {}
  }
  function flag(g, k) { const st = obj('rank-stat'); (st[g] = st[g] || {})[k] = 1; save('rank-stat', st); dirty.add('play'); later(1200); }       // ひみつの称号などの、1回きりの印

  // ---- 称号（titles.js は、使うときに読みこむ） ----
  let tl = null; const titles = () => window.Titles ? Promise.resolve(window.Titles) : tl || (tl = new Promise((ok, ng) => { const e = document.createElement('script'); e.src = BASE + 'titles.js'; e.onload = () => ok(window.Titles); e.onerror = () => { tl = null; e.remove(); ng(new Error('titles')); }; document.head.append(e); }));

  // 空の階段で着ているスキンの番号（0＝いつもの子）。順位表の名前の横に絵を出す
  const skin = () => { const n = num('sora-kaidan-skin-on'); return Number.isInteger(n) && n > 0 && n < 200 && obj('sora-kaidan-skins')[n] ? n : 0; };

  // ---- 記録・今週の記録・えらんだ称号・スキンを、まとめて送る ----
  async function pack(all) {
    const c = await load(), now = read(), o = { r: all ? now : await changed(now), w: weekNo(), k: {}, t: {} }; grow(); const wk = week();
    if (wk.w >= START) for (const g in wk.v) if (all || wk.v[g] !== wk.sent[g]) o.k[g] = wk.v[g];
    const pw = week(wk.w - 1), pk = {}; if (openW() < wk.w && pw.w >= START) { for (const g in pw.v) if (all || pw.v[g] !== pw.sent[g]) pk[g] = pw.v[g]; if (size0(pk)) o.p = { w: pw.w, k: pk }; }   // 前の週の、まだ送っていない分
    try { const T = await titles(), list = T.all().list, sent = obj('rank-tsent'); for (const g of (c.weeks || []).map(q => q.id)) { const t = T.shown(g, list); if (t && (all || sent[g] !== t.id)) o.t[g] = t.id; } } catch (e) {}
    if (skin() !== num('rank-ssent')) o.s = skin(); return o;
  }
  const size0 = o => Object.keys(o).length, some = o => size0(o.r) + size0(o.k) + size0(o.t) > 0 || !!o.p || o.s !== undefined;
  async function send(o, n) {
    const r = await call({ a: 'put', id: id(), name: n || name(), r: o.r, w: o.w, k: o.k, p: o.p, t: o.t, s: o.s }); if (!r.ok) return r; done(o.r); if (typeof r.skin === 'number') put('rank-ssent', String(r.skin));
    for (const i of Array.isArray(obj('rank-old')) ? obj('rank-old') : []) try { if ((await call({ a: 'bye', id: i })).ok) save('rank-old', obj('rank-old').filter(q => q !== i)); } catch (e) {}      // 「記録をうつす」で1人にまとめた人の、前の名前を消す
    if (o.p && r.last) { const pw = week(o.p.w); Object.assign(pw.sent, o.p.k); keepW(pw); }
    if (r.week) { const wk = week(); if (wk.w === o.w) { Object.assign(wk.sent, o.k); keepW(wk); } save('rank-tsent', Object.assign(obj('rank-tsent'), o.t)); if (Object.keys(r.week).length) { const st = obj('rank-stat'), w = st.wk || (st.wk = []); if (!w.includes(o.w)) { w.push(o.w); st.wk = w.slice(-60); save('rank-stat', st); } } } return r;
  }

  const cheer = f => { if (f.length) toast(f.length > 1 ? '称号を' + f.length + 'つもらいました' : '称号「' + f[0].name + '」をもらいました', '見る', f[0].g === 'all' ? '' : 't-' + f[0].g); };
  // 今までの記録でもらえている称号を、1回だけ知らせる（rank-told＝もう知らせた印）。お知らせを出したら true
  async function told() {
    try {
      const T = await titles(), a = T.all(); if (get('rank-told')) { cheer(a.fresh); return a.fresh.length > 0; } if (!name() && get('rank-off') === '1') return false;
      const own = a.list.filter(t => t.own), g = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop(), at = own.find(t => t.g === g) || own.find(t => t.g !== 'all'); put('rank-told', '1'); if (!at) return false;
      toast('今までの記録で、称号を' + own.length + 'つもらいました', '見る', 't-' + at.g); return true;
    } catch (e) { return false; }
  }

  // ゲーム中：記録が保存されたら、少し待ってから調べて送る
  let dirty = new Set(), timer = 0, busy = false, slow = 0, asked = false, first = null;
  async function check() {
    timer = 0; if (busy) { later(3000); return; } const keys = [...dirty]; dirty.clear(); if (!keys.length) return; busy = true;
    try {
      const c = await load(); if (!c.api) return; const now = read(keys), up = await changed(now), say = c.boards.filter(b => b.say && up[b.id] !== undefined); grow(); let fresh = []; try { fresh = (await titles()).all().fresh; } catch (e) {}
      const got = () => cheer(fresh);
      if (!name()) { if (say.length && !asked && get('rank-off') !== '1' && first && better(say[0], now[say[0].id], first[say[0].id])) { asked = true; toast('この記録を、ランキングに出せます', '名前を決める', say[0].id, true); } got(); fresh = []; return; }
      const o = await pack(), one = Object.keys(o.k).find(g => !SUM[g]), was = o.p && Object.keys(o.p.k).find(g => !SUM[g]); if (!some(o)) { got(); return; }
      if (!say.length && !one && !was && Date.now() - slow < 60000) { got(); for (const k of keys) dirty.add(k); later(60000 - (Date.now() - slow) + 500); return; }   // 累計などは、1分に1回まで
      let r; try { r = await send(o); } finally { if (!r || r.error) got(); } slow = Date.now(); if (r.error === 'busy') { for (const k of keys) dirty.add(k); later(6000); return; } if (r.error) return;
      const b = say[0], p = b && r.rank[b.id], wp = one && r.week && r.week[one], lp = was && r.last && r.last[was]; if (p && p <= 100) toast((b.game === '空の階段' || b.game === '色わけボール' || b.game === 'ころころ大宇宙' || b.game === 'お会計名人' ? '' : b.name + '：') + 'ランキング ' + p + '位！' + (wp ? '（今週 ' + wp + '位）' : ''), '見る', b.id); else if (wp && wp <= 100) toast('今週のランキング ' + wp + '位！', '見る', 'w-' + one); else if (lp && lp <= 100) toast('先週のランキング ' + lp + '位！', '見る', 'w-' + was); got();
    } catch (e) { for (const k of keys) dirty.add(k); } finally { busy = false; }
  }
  // 名前をまだ決めていない人に、今までの記録も出せることを知らせる（ブラウザを開いている間に、ゲームごとに1回だけ）
  async function invite() {
    if (name() || get('rank-off') === '1') return; const g = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop() + '-', key = 'rank-ask-' + g;
    try { const c = await load(), b = c.api && c.boards.find(q => q.id.startsWith(g) && first[q.id] !== undefined); if (!b || sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); toast('今までの記録を、ランキングに出せます', '名前を決める', b.id, true); } catch (e) {}
  }
  const later = ms => { if (!timer) timer = setTimeout(check, ms); };
  if (!HERE) {
    // 「記録をうつす」を使ったあと、前から開いたままのゲームが古い記録で上書きしないようにする（保存を止めて、読みこみ直す）
    const moved = get('rank-moved'), stale = () => get('rank-moved') !== moved, again = () => { if (stale()) location.reload(); }; addEventListener('pageshow', again); addEventListener('storage', again); document.addEventListener('visibilitychange', () => { if (!document.hidden) again(); });
    first = read(); const old = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === localStorage && !/^rank-/.test(k) && stale()) return; old.call(this, k, v); if (this === localStorage && WATCH.has(k)) { dirty.add(k); later(1200); } };
    grow(); for (const k in READ) dirty.add(k); if (name()) later(4000); else dirty.clear();
    setTimeout(async () => { if (!await told() && !name()) invite(); }, 1200);           // お知らせは、1回に1つだけ
  }
  // 画面の上に、短いお知らせを出す（遊ぶじゃまにならないように、数秒で消える）
  let lines = [], on = false;                                    // 2つ以上あるときは、順番に出す
  function toast(...a) { lines.push(a); if (!on) next(); }
  function next() { const a = lines.shift(); on = !!a; if (a) pop(...a); }
  function pop(msg, act, board, off) {
    const d = document.createElement('div'); d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99;display:flex;align-items:center;gap:4px;width:max-content;max-width:calc(100vw - 20px);padding:4px 4px 4px 14px;border-radius:14px;background:#1d2630;color:#fff;font:700 14px/1.35 "M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Meiryo",sans-serif;box-shadow:0 3px 14px rgba(0,0,0,.4)';
    const s = document.createElement('span'); s.textContent = msg; const a = document.createElement('a'); a.href = BASE + 'rank/#' + board; a.textContent = act; a.style.cssText = 'flex:none;display:grid;place-items:center;min-height:44px;padding:0 12px;border-radius:11px;background:#ffd23c;color:#1d2630;font-weight:800;text-decoration:none'; d.append(s, a);
    if (off) { const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', '今後出さない'); x.style.cssText = 'flex:none;width:40px;height:44px;border:0;background:none;color:#fff;font-size:20px;cursor:pointer'; x.onclick = () => { put('rank-off', '1'); d.remove(); }; d.append(x); }
    for (const n of ['pointerdown', 'click', 'touchstart']) d.addEventListener(n, e => e.stopPropagation()); document.body.append(d); setTimeout(() => { d.remove(); next(); }, off ? 9000 : 6000);
  }
  return { get, put, obj, save, read, text, load, call, name, id, play, flag, pick, pack, send, some, titles, skin, weekNo, monday, START };
})();
