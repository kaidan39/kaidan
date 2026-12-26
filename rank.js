// ランキングの共通の部品。どのゲームも <script src="../rank.js"></script> で読みこむだけで使える。
// ゲームがブラウザの中に残した記録（localStorage）を読み、前より良くなっていたら送る。
// 新しいゲームを足すとき：rank.json に1行、下の READ に「記録の読み方」を1つ足す。
window.Rank = (() => {
  const BASE = new URL('.', (document.currentScript && document.currentScript.src) || location.href).href, HERE = /\/rank\/(index\.html)?$/.test(location.pathname);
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
    'doko-save': () => ({ 'doko-stars': [...String(obj('doko-save').stars || '')].reduce((s, c) => s + (Number(c) || 0), 0) }),
    'kart-save': () => { const r = obj('kart-save').rec || {}, o = {}; for (const i in r) if (r[i] && r[i].t) o['kart-' + i] = Math.round(r[i].t * 100) / 100; return o; },
    'mure-save': () => { const m = obj('mure-save').most || {}, o = {}; for (const i in m) o['mure-' + i] = m[i]; return o; }
  };
  const read = keys => { const o = {}; for (const k of keys || Object.keys(READ)) { let r = {}; try { r = READ[k](); } catch (e) {} for (const b in r) if (typeof r[b] === 'number' && isFinite(r[b]) && r[b] !== 0) o[b] = r[b]; } return o; };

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

  // ゲーム中：記録が保存されたら、少し待ってから調べて送る
  let dirty = new Set(), timer = 0, busy = false, slow = 0, asked = false, first = null;
  async function check() {
    timer = 0; if (busy) { later(3000); return; } const keys = [...dirty]; dirty.clear(); if (!keys.length) return; busy = true;
    try {
      const c = await load(); if (!c.api) return; const now = read(keys), up = await changed(now), say = c.boards.filter(b => b.say && up[b.id] !== undefined); if (!Object.keys(up).length) return;
      if (!name()) { if (say.length && !asked && get('rank-off') !== '1' && first && better(say[0], now[say[0].id], first[say[0].id])) { asked = true; toast('この記録を、ランキングに出せます', '名前を決める', say[0].id, true); } return; }
      if (!say.length && Date.now() - slow < 60000) { for (const k of keys) dirty.add(k); later(60000 - (Date.now() - slow) + 500); return; }   // 累計などは、1分に1回まで
      slow = Date.now(); const r = await call({ a: 'put', id: id(), name: name(), r: up }); if (r.error === 'busy') { for (const k of keys) dirty.add(k); later(6000); return; } if (r.error) return; done(up);
      const b = say[0], p = b && r.rank[b.id]; if (p && p <= 100) toast((b.game === '空の階段' || b.game === '色わけボール' || b.game === 'ころころ大宇宙' ? '' : b.name + '：') + 'ランキング ' + p + '位！', '見る', b.id);
    } catch (e) { for (const k of keys) dirty.add(k); } finally { busy = false; }
  }
  // 名前をまだ決めていない人に、今までの記録も出せることを知らせる（ブラウザを開いている間に、ゲームごとに1回だけ）
  async function invite() {
    if (name() || get('rank-off') === '1') return; const g = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean).pop() + '-', key = 'rank-ask-' + g;
    try { const c = await load(), b = c.api && c.boards.find(q => q.id.startsWith(g) && first[q.id] !== undefined); if (!b || sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); toast('今までの記録を、ランキングに出せます', '名前を決める', b.id, true); } catch (e) {}
  }
  const later = ms => { if (!timer) timer = setTimeout(check, ms); };
  if (!HERE) {
    first = read(); const old = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { old.call(this, k, v); if (this === localStorage && READ[k]) { dirty.add(k); later(1200); } };
    for (const k in READ) dirty.add(k); if (name()) later(4000); else { dirty.clear(); setTimeout(invite, 1500); }
  }
  // 画面の上に、短いお知らせを出す（遊ぶじゃまにならないように、数秒で消える）
  function toast(msg, act, board, off) {
    const d = document.createElement('div'); d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top));transform:translateX(-50%);z-index:99;display:flex;align-items:center;gap:4px;width:max-content;max-width:calc(100vw - 20px);padding:4px 4px 4px 14px;border-radius:14px;background:#1d2630;color:#fff;font:700 14px/1.35 "M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Meiryo",sans-serif;box-shadow:0 3px 14px rgba(0,0,0,.4)';
    const s = document.createElement('span'); s.textContent = msg; const a = document.createElement('a'); a.href = BASE + 'rank/#' + board; a.textContent = act; a.style.cssText = 'flex:none;display:grid;place-items:center;min-height:44px;padding:0 12px;border-radius:11px;background:#ffd23c;color:#1d2630;font-weight:800;text-decoration:none'; d.append(s, a);
    if (off) { const x = document.createElement('button'); x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', '今後出さない'); x.style.cssText = 'flex:none;width:40px;height:44px;border:0;background:none;color:#fff;font-size:20px;cursor:pointer'; x.onclick = () => { put('rank-off', '1'); d.remove(); }; d.append(x); }
    for (const n of ['pointerdown', 'click', 'touchstart']) d.addEventListener(n, e => e.stopPropagation()); document.body.append(d); setTimeout(() => d.remove(), off ? 9000 : 6000);
  }
  return { get, put, read, text, load, call, name, id, changed, done };
})();
