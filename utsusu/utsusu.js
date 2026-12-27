// 「記録をうつす」：ゲームの記録を1つの文字の列にして、ほかのアプリ（ブラウザ）で開いた同じページへ写す。
// 写すときは、両方の良いほうを残す（今ある記録は減らさない）。ゲームを足したら、下の RULE に1行足す。
window.Utsusu = (() => {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, isO = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => typeof v === 'number' && isFinite(v);
  const max = (a, b) => num(a) && num(b) ? Math.max(a, b) : num(a) ? a : b, bad = k => k === '__proto__' || k === 'constructor' || k === 'prototype';
  // a＝今ある記録、b＝うつす記録。数は大きいほう、一覧は合わせたもの、★の列は面ごとに多いほう。音などの設定は今のまま
  function mix(a, b) {
    if (a === undefined || a === null) return b; if (b === undefined || b === null) return a; if (num(a) && num(b)) return Math.max(a, b); if (Array.isArray(a) && Array.isArray(b)) return [...new Set([...a, ...b])];
    if (isO(a) && isO(b)) { const o = { ...a }; for (const k in b) if (!bad(k)) o[k] = mix(a[k], b[k]); return o; } if (typeof a === 'string' && typeof b === 'string' && /^[0-9]*$/.test(a + b)) return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.max(+a[i] || 0, +b[i] || 0)).join(''); return a;
  }
  const keep = (o, a, ...ks) => { for (const k of ks) if (a[k] !== undefined) o[k] = a[k]; return o; };        // 今のほうを残す項目（えらんでいるキャラなど）
  const each = (a, b, f) => { const o = { ...a }; for (const k in b || {}) if (!bad(k)) o[k] = a && a[k] !== undefined ? f(a[k], b[k]) : b[k]; return o; };
  const RULE = {
    'sora-kaidan-best': 0, 'sora-kaidan-skin-on': 0, 'iro-wake-best': 0, 'zakuzaku-count': 0, 'shinkai-kinds': 0, 'hana-stage': 0, 'doko-stage': 0, 'kart-win': 0, 'mure-stage': 0, 'yoru-night': 0, 'tama-stage': 0, 'okaikei-best': 0, 'nanpure-done': 0, 'houseki-done': 0, 'rope-done': 0,                              // 0＝数（大きいほう）
    'sora-kaidan-total': mix, 'sora-kaidan-skins': mix, 'zakuzaku-save': mix, 'shinkai-save': mix, 'doko-save': mix,
    'korokoro-save': (a, b) => { const o = mix(a, b), s = r => r ? (r.world || 0) * 28 + Math.log10(r.R || 1e-9) : -1e9; o.run = s(a.run) >= s(b.run) ? a.run || null : b.run; return o; },
    'hana-save': (a, b) => keep(mix(a, b), a, 'miss'),
    'kart-save': (a, b) => keep({ ...mix(a, b), cup: each(a.cup || {}, b.cup, Math.min), rec: each(a.rec || {}, b.rec, (x, y) => x && x.t > 0 && !(y && y.t < x.t) ? x : y) }, a, 'char', 'lv', 'feel', 'pad'),
    'mure-save': (a, b) => keep(mix(a, b), a, 'char', 'stage', 'hard'),
    'yoru-save': (a, b) => { const o = mix(a, b); if (typeof a.memo === 'string' || typeof b.memo === 'string') o.memo = memo(a.memo || '', b.memo || ''); return o; },
    'rope-save': (a, b) => {                                                                                 // 宝石箱と同じ決まり
      const q = (b.no || 0) > (a.no || 0) || (b.no === a.no && b.over && !a.over) ? b : a, x = String(a.stars || ''), y = String(b.stars || '');
      return { ...q, set: a.set, stars: Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] || 0, y[i] || 0)).join('') };
    },
    'houseki-save': (a, b) => {                                                                              // 進んでいるほうの続きから。星は、絵ごとに多いほう
      const q = (b.no || 0) > (a.no || 0) || (b.no === a.no && b.over && !a.over) ? b : a, x = String(a.stars || ''), y = String(b.stars || '');
      return { ...q, set: a.set, stars: Array.from({ length: Math.max(x.length, y.length) }, (_, i) => Math.max(x[i] || 0, y[i] || 0)).join('') };
    },
    'tama-save': (a, b) => (b.no || 0) > (a.no || 0) || (b.no === a.no && b.over && !a.over) ? { ...b, set: a.set } : a,
    'okaikei-save': (a, b) => { const x = a.rec || {}, y = b.rec || {}; return { ...a, rec: { ...x, best: max(x.best, y.best) || 0, pays: max(x.pays, y.pays) || 0, top: max(x.top, y.top) || 0, prac: x.prac || y.prac || null } }; },
    'nanpure-save': (a, b) => {                                                                              // 難しさごとに、進んでいるほうを残す
      const x = a.rec || {}, y = b.rec || {}, l = [0, 1, 2, 3], at = (r, k, i) => (r[k] || [])[i], more = i => (at(y, 'n', i) || 1) > (at(x, 'n', i) || 1);
      return { ...a, rec: { ...x, n: l.map(i => Math.max(at(x, 'n', i) || 1, at(y, 'n', i) || 1)), done: l.map(i => Math.max(at(x, 'done', i) || 0, at(y, 'done', i) || 0)), fast: l.map(i => { const p = at(x, 'fast', i) || 0, q = at(y, 'fast', i) || 0; return p && q ? Math.min(p, q) : p || q; }), cur: l.map(i => at(more(i) ? y : x, 'cur', i) || (at(x, 'n', i) === at(y, 'n', i) ? at(y, 'cur', i) : null) || null) } };
    },
    'rank-titles': mix,
    'rank-stat': (a, b) => { const o = mix(a, b); for (const g in a) if (isO(a[g])) keep(o[g], a[g], 'day', 'd', 'r', 'h', 'm'); return o; },
    'rank-week': (a, b) => { if (a.w !== b.w) return (a.w || 0) > (b.w || 0) ? a : b; const v = each(a.v || {}, b.v, Math.max), seen = [...new Set([...(a.seen || []), ...(b.seen || [])])], k = [(a.v || {}).kart, (b.v || {}).kart].filter(num); if (k.length) v.kart = Math.min(...k); if (seen.length) v.doko = seen.length; return { w: a.w, v, seen, sent: {} }; },
    'rank-pick': (a, b) => ({ ...b, ...a }), 'rank-kings': mix, 'korokoro-best': (a, b) => a
  };
  const memo = (a, b) => [...new Set(a + b)].filter(c => /[1-7]/.test(c)).join('');                          // 見つけた日誌の番号
  const read = k => { const v = get(k); if (v === null) return undefined; if (RULE[k] === 0) return Number(v) || 0; if (k === 'korokoro-best') return v; try { return JSON.parse(v); } catch (e) { return undefined; } };

  // 途中で切れたり、書きかわったりしていないかを見分ける数
  const sum = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
  function pack() {
    const d = {}; for (const k in RULE) { const v = read(k); if (v === undefined) continue; d[k] = v; } if (d['kart-save'] && d['kart-save'].rec) { const rec = {}; for (const i in d['kart-save'].rec) rec[i] = { ...d['kart-save'].rec[i], g: [] }; d['kart-save'] = { ...d['kart-save'], rec }; }   // g＝一緒に走る「すけた車」の動き。とても長いので写さない
    if (get('rank-name')) { d.name = get('rank-name'); d.id = get('rank-id'); } const b = new TextEncoder().encode(JSON.stringify(d)); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); s = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'KIROKU1.' + sum(s) + '.' + s + '.END';
  }
  // 貼りつけた文字を読む。だめなときは { error }：'none'＝記録の文字ではない、'cut'＝途中で切れている
  function open(t) {
    t = String(t || '').replace(/\s+/g, ''); if (!/KIROKU1\./.test(t)) return { error: 'none' }; const m = t.match(/KIROKU1\.([0-9a-z]+)\.([A-Za-z0-9_-]+)\.END/); if (!m || sum(m[2]) !== m[1]) return { error: 'cut' };
    try {
      const s = atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), d = JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))), o = {}; if (!isO(d)) return { error: 'cut' };
      for (const k in RULE) if (d[k] !== undefined) { if (RULE[k] === 0 ? !num(d[k]) : k === 'korokoro-best' ? typeof d[k] !== 'string' : k === 'rank-kings' ? !Array.isArray(d[k]) : !isO(d[k])) return { error: 'cut' }; o[k] = d[k]; }
      if (typeof d.name === 'string' && /^[0-9a-f]{24}$/.test(d.id || '')) { o.name = d.name.slice(0, 20); o.id = d.id; } return { data: o };
    } catch (e) { return { error: 'cut' }; }
  }
  const TOTAL = { kari: () => Number(get('zakuzaku-count')) || 0, umi: () => Object.values((read('shinkai-save') || {}).got || {}).reduce((s, v) => s + (Number(v) || 0), 0), hana: () => Number(get('hana-stage')) || 0, tama: () => Number(get('tama-stage')) || 0, nanpu: () => Number(get('nanpure-done')) || 0, houseki: () => Number(get('houseki-done')) || 0, rope: () => Number(get('rope-done')) || 0 };
  // 写す。とちゅうで失敗したら、全部もとにもどす
  function write(d) {
    const was = {}, set = (k, v) => { if (!(k in was)) was[k] = get(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); };
    try {
      set('rank-moved', String(Date.now()));                     // ほかで開いたままのゲームが、古い記録で上書きしないための印
      for (const k in RULE) { if (d[k] === undefined) continue; const a = read(k), v = a === undefined ? d[k] : k === 'sora-kaidan-skin-on' ? a || d[k] : RULE[k] === 0 ? max(a, d[k]) : RULE[k](a, d[k]); set(k, typeof v === 'object' ? JSON.stringify(v) : String(v)); }
      if (read('korokoro-save') && num(read('korokoro-save').best) && window.Rank) set('korokoro-best', Rank.text({ fmt: 'size' }, read('korokoro-save').best));
      { const n = ((read('nanpure-save') || {}).rec || {}).done; if (Array.isArray(n)) set('nanpure-done', String(n.reduce((s, v) => s + v, 0))); }
      const st = read('rank-stat') || {}; st.base = {}; for (const g in TOTAL) st.base[g] = TOTAL[g](); set('rank-stat', JSON.stringify(st));                       // 写して増えた分を、今週遊んだ分に数えないため
      const old = get('rank-id'); if (d.id && d.id !== old) { if (get('rank-name') && old) set('rank-old', JSON.stringify([...new Set([...(read2('rank-old') || []), old])])); set('rank-id', d.id); set('rank-name', d.name); }
      for (const k of ['rank-sent', 'rank-tsent', 'rank-ssent']) set(k, null); set('rank-told', '1'); return true;
    } catch (e) { for (const k in was) try { if (was[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, was[k]); } catch (x) {} return false; }
  }
  const read2 = k => { try { return JSON.parse(get(k)); } catch (e) { return null; } };
  // ゲームごとの、主な記録（写す前に見せる）
  function view(d) {
    const g = k => d ? d[k] : read(k), o = (k, q) => (g(k) || {})[q], c = v => Object.keys(v || {}).length, stars = [...String(o('doko-save', 'stars') || '')].reduce((s, v) => s + (+v || 0), 0), best = o('korokoro-save', 'best');
    return [['空の階段', g('sora-kaidan-best'), '段'], ['色わけボール', g('iro-wake-best'), '個'], ['ザクザク収穫', g('zakuzaku-count'), '個'], ['深海つり', g('shinkai-kinds'), '種類'], ['ころころ大宇宙', num(best) ? best : undefined, 'size'], ['はなさくパズル', g('hana-stage'), '面'], ['どこどこ大さがし', stars, '個'], ['どたばたカート', c(o('kart-save', 'rec')), 'コース'], ['わらわらサバイバル', c(o('mure-save', 'most')), '舞台'], ['ボールソート', g('tama-stage'), '面'], ['お会計名人', g('okaikei-best'), '点'], ['ナンプレ', g('nanpure-done'), '問'], ['きらきら宝石箱', g('houseki-done'), '枚'], ['ほどいてロープ', g('rope-done'), '面'], ['消灯後の校舎', g('yoru-night'), '夜']].map(([n, v, u]) => ({ game: n, v: v || (u === 'size' && v !== undefined ? v : 0), has: u === 'size' ? v !== undefined : v > 0, text: u === 'size' ? v === undefined ? 'なし' : Rank.text({ fmt: 'size' }, v) : v > 0 ? Number(v).toLocaleString('ja-JP') + u : 'なし' }));
  }
  // LINE の中で開いているか。LINE では、リンクに openExternalBrowser=1 を付けると、いつものブラウザ（Safari・Chrome）で開く（LINE の公式の書き方）
  const LINE = / Line\//i.test(navigator.userAgent), some = () => Object.keys(RULE).some(k => !/^rank-|best$/.test(k) && get(k) !== null) || !!get('sora-kaidan-best') || !!get('iro-wake-best');
  const link = base => base + 'utsusu/?openExternalBrowser=1#' + pack();                                                                            // 記録をのせたリンク（# の後ろは、インターネットには送られない）
  return { pack, open, write, read, view, LINE, some, link };
})();
