// 称号の一覧と、もらえたかどうかの調べ方。rank.js と、ランキングのページが読みこむ。
// 1つの称号：[番号, 名前, 条件, 段（1銅 2銀 3金 4虹）, 今の数, 目標の数]　番号は、あとから変えない（順位表に出す称号を、この番号でおぼえているため）
window.Titles = (() => {
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, obj = k => { try { const o = JSON.parse(get(k)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }, num = k => Number(get(k)) || 0;
  const vals = o => Object.values(o || {}), sum = o => vals(o).reduce((s, v) => s + (Number(v) || 0), 0), any = (o, names) => names.some(n => (o || {})[n] > 0) ? 1 : 0;
  // 深海つりの、めずらしいものの名前
  const RARE = ['迷子のUFO', '小さな潜水艦', 'ただよう宇宙飛行士', '古代のロボット', 'クビナガリュウ', '海のモアイ', '黄金のスイカ', '赤いマフラーの旅人', '月のかけら', '人魚のかんむり', '小さなロケット', 'とけない雪だるま', 'まねきねこ', '恐竜のたまご', '魔法のランプ', 'おどるハニワ', '空飛ぶじゅうたん', '光る大きのこ', '沈んだ気球', '止まらない柱時計', '歌うピアノ', '小さな灯台', '深海列車', 'どこかへ続くとびら', '魔法のティーポット', '砂あらしのテレビ', '月夜の幽霊船', '永遠の砂時計', '星空の水晶玉', '稲妻の大剣'], LEGEND = ['黄金の龍', '海にもぐる不死鳥', '海神のやり', '沈んだ天空の城', '海の底の太陽', '人魚のたて琴'], MYTH = ['銀河クジラ', '島をせおう大ガメ', 'オーロラの大クラゲ'];
  function make() {
    const rd = num('rope-done'), rs = [...String(obj('rope-save').stars || '')].filter(v => v === '3').length;
    const jd = num('houseki-done'), js = [...String(obj('houseki-save').stars || '')].filter(v => v === '3').length;
    const tm = num('tama-stage'), ok = obj('okaikei-save').rec || {}, ob = num('okaikei-best'), nd = num('nanpure-done'), nh = Number(((obj('nanpure-save').rec || {}).done || [])[3]) || 0;
    const st = obj('rank-stat'), s = g => st[g] || {}, sora = obj('sora-kaidan-total'), sb = num('sora-kaidan-best'), ib = num('iro-wake-best'), i = s('iro'), kari = obj('zakuzaku-save'), kc = num('zakuzaku-count'), kk = vals(kari.got).filter(v => v > 0).length, kb2 = sum(kari.big), umi = obj('shinkai-save'), uk = num('shinkai-kinds'), koro = obj('korokoro-save'), kb = typeof koro.best === 'number' ? Math.pow(10, koro.best - 3) : 0, run = koro.run || {}, hana = obj('hana-save'), h3 = [...String(hana.stars || '')], hs = h3.reduce((a, c) => a + (Number(c) || 0), 0), hn = num('hana-stage'), doko = obj('doko-save'), ds = [...String(doko.stars || '')].reduce((a, c) => a + (Number(c) || 0), 0), dn = Math.max(0, (Number(doko.top) || 1) - 1), kart = obj('kart-save'), rec = vals(kart.rec).map(r => r && r.t).filter(t => t > 0), fast = rec.length ? Math.min(...rec) : 0, cup = kart.cup || {}, won = c => [0, 1, 2].some(l => cup[l + '-' + c] === 1) ? 1 : 0, mure = obj('mure-save'), clear = mure.clear || {}, ten = [...Array(10).keys()], mc = ten.filter(q => clear['0-' + q] || clear['1-' + q]).length, kings = [], seen = Array.isArray(st.wk) ? st.wk : [];
    let bloom = 0; while (bloom < 100 && Math.round(3 * (bloom + 1) + .45 * (bloom + 1) * (bloom + 1)) <= hs) bloom++;                // はなさくパズルの needStar と同じ計算
    try { for (const k of JSON.parse(get('rank-kings')) || []) kings.push(k); } catch (e) {}
    const streak = a => { const q = new Set(a); let m = 0; for (const w of q) { let n = 1; while (q.has(w + n)) n++; m = Math.max(m, n); } return m; }, kg = [...new Set(kings.map(k => k[1]))], games = [sb, ib, kc, uk, kb, hn, ds, rec.length, sum(mure.most)].filter(v => v > 0).length;
    return {
      sora: [['1回の記録', [1, '雲の上の人', '250段のぼる', 1, sb, 250], [2, '銀河の旅人', '1,000段のぼる', 2, sb, 1000], [3, '異世界の住人', '2,500段のぼる', 3, sb, 2500], [4, '空をひと回り', '6,000段のぼる', 4, sb, 6000]],
        ['遊んだ量', [5, '足腰じまん', '累計5,000段', 1, sora.steps, 5000], [6, '富士登頂', '累計18,880段（1段20cmで富士山の高さ）', 2, sora.steps, 18880], [7, '階段の主', '累計100,000段', 3, sora.steps, 100000], [8, '常連さん', '50回遊ぶ', 1, sora.plays, 50], [9, 'あきらめない人', '300回遊ぶ', 2, sora.plays, 300]],
        ['ひみつ', [10, 'きりのいい人', 'ちょうど100段で落ちる', 2, s('sora').just, 1]]],
      iro: [['1回の記録', [1, '仕分け見習い', '30個仕分ける', 1, ib, 30], [2, '仕分け名人', '100個仕分ける', 2, ib, 100], [3, '目にもとまらぬ手', '200個仕分ける', 3, ib, 200], [4, '仕分けの神', '400個仕分ける', 4, ib, 400]],
        ['遊んだ量', [5, 'ボール係', '累計1,000個', 1, i.sum, 1000], [6, 'ボール工場長', '累計10,000個', 3, i.sum, 10000], [7, 'もう1回の人', '1日に10回遊ぶ', 1, i.dm, 10], [8, '仕分けざんまい', '100回遊ぶ', 2, i.n, 100]],
        ['チャレンジ', [9, '安定の腕前', '3回続けて50個以上', 2, i.rm, 3]], ['ひみつ', [10, 'うっかり屋', '1個も仕分けずに終わる', 1, i.zero, 1]]],
      kari: [['刈った数', [1, '見習い農家', '累計1,000個', 1, kc, 1000], [2, '収穫名人', '累計30,000個', 2, kc, 30000], [3, '大地の主', '累計150,000個', 3, kc, 150000], [4, '伝説の農家', '累計1,000,000個', 4, kc, 1000000]],
        ['道具', [5, '種コレクター', '新しい種を全部そろえる', 2, kari.seed, 5], [6, '鎌じまん', '鎌を8回強くする', 3, kari.sickle, 8], [7, '土の達人', '肥料を8回良くする', 3, kari.soil, 8], [8, '農園王', '上の3つを全部達成する', 4, (kari.seed >= 5) + (kari.sickle >= 8) + (kari.soil >= 8), 3]],
        ['図鑑', [11, '作物ずき', '40種類', 2, kk, 40], [12, '収穫博士', '70種類', 3, kk, 70], [13, '実りのすべてを知る者', '93種類全部', 4, kk, 93]],
        ['畑', [14, '開拓者', '畑を5つ開く', 2, kari.open, 5], [15, 'ふしぎ農場の主', '畑を9つ開く', 3, kari.open, 9], [16, '夢の庭の住人', '最後の畑「夢の庭」を開く', 4, kari.open, 13]],
        ['巨大作物', [17, '大物ねらい', '巨大作物に初めて勝つ', 1, kb2, 1], [18, '巨大作物ハンター', '勝ったレベルが合わせて30', 3, kb2, 30], [19, '巨人たおし', '勝ったレベルが合わせて100', 4, kb2, 100]],
        ['鎌', [20, '黄金の鎌使い', 'エフェクト「黄金の光」を使う', 4, kari.eff === 9 ? 1 : 0, 1]],
        ['お金', [9, '小金持ち', '一度に10,000コイン持つ', 1, kari.coins, 10000]], ['ひみつ', [10, 'ためこみ屋', '使わずに100,000コインためる', 3, kari.coins, 100000], [21, '世界樹に選ばれし者', '「世界樹の芽」を刈る', 3, (kari.got || {})[36], 1]]],
      umi: [['図鑑', [1, '釣り好き', '50種類', 1, uk, 50], [2, '海の案内人', '100種類', 2, uk, 100], [3, '深海博士', '150種類', 3, uk, 150], [4, '図鑑の主', '200種類', 4, uk, 200], [11, '海の百科事典', '350種類', 4, uk, 350], [12, '海のすべてを知る者', '500種類全部', 4, uk, 500]],
        ['めずらしいもの', [5, '激レアハンター', '激レアを釣る', 2, any(umi.got, RARE), 1], [6, '伝説の目撃者', '伝説を釣る', 3, any(umi.got, LEGEND), 1], [7, '幻をつかんだ手', '幻を釣る', 4, any(umi.got, MYTH), 1]],
        ['遊んだ量', [8, '大漁旗', '累計1,000ひき', 2, sum(umi.got), 1000], [9, '海の底まで', '糸をいちばん長くする', 3, umi.line, 11]], ['ひみつ', [10, 'イワシの親友', 'イワシを100ひき釣る', 1, (umi.got || {})['イワシ'], 100]]],
      koro: [['3分の記録', [1, '町の転がし屋', '1kmになる', 1, kb, 1], [2, '大陸級', '1,000kmになる', 2, kb, 1000], [3, '惑星級', '10万kmになる', 3, kb, 100000]],
        ['図鑑', [4, 'もの好き', '30種類巻きこむ', 1, vals(koro.got).filter(v => v > 0).length, 30], [5, 'もの知り', '60種類巻きこむ', 2, vals(koro.got).filter(v => v > 0).length, 60], [6, '全部のせ', '94種類全部', 4, vals(koro.got).filter(v => v > 0).length, 94]],
        ['遊んだ量', [7, '巻きこみ屋', '累計1,000個', 1, sum(koro.got), 1000], [8, '巻きこみ王', '累計20,000個', 3, sum(koro.got), 20000]],
        ['のんびり', [9, '銀河をのむ者', '「銀河の世界」まで行く', 4, run.world > 0 || run.R >= 2.5e18 ? 1 : 0, 1]], ['ひみつ', [10, '小さいままで', '3分で10cmより小さいまま終わる', 1, s('koro').small, 1]]],
      hana: [['進んだ面', [1, '花の係', '30面クリア', 1, hn, 30], [2, '花の名人', '300面クリア', 2, hn, 300], [3, '花の博士', '1,000面クリア', 3, hn, 1000], [4, '満開の王', '3,000面全部', 4, hn, 3000]],
        ['集める', [5, '完ぺき主義', '★3を100面', 2, h3.filter(c => c === '3').length, 100], [6, '花図鑑の主', '花を100種類咲かせる', 4, bloom, 100]],
        ['技', [7, 'ロケット技師', 'ロケットを200回', 1, hana.cRocket, 200], [8, '爆弾職人', '爆弾を100回', 2, hana.cBomb, 100], [9, 'にじの使い手', 'にじの花を100回', 3, hana.cRainbow, 100]], ['ひみつ', [10, '七転び八起き', '同じ面で7回続けて失敗する', 1, hana.miss, 7]]],
      doko: [['★の数', [1, '★集め', '★を50個', 1, ds, 50], [2, '★の山', '★を150個', 2, ds, 150], [3, '完全制覇', '★を300個全部', 4, ds, 300]],
        ['進んだ面', [4, 'さがし屋', '20面クリア', 1, dn, 20], [5, '見つけ名人', '60面クリア', 2, dn, 60], [6, '千里眼', '100面全部クリア', 3, dn, 100]],
        ['チャレンジ', [7, '自分の目だけで', 'ヒントなしで10面続けてクリア', 2, s('doko').hm, 10], [8, 'まちがえない人', 'まちがいなしで10面続けてクリア', 3, s('doko').mm, 10], [9, '早わざ', '時間を半分以上残してクリア', 2, s('doko').half, 1]], ['ひみつ', [10, '早とちり', '1つの面で10回まちがえる', 1, s('doko').many, 1]]],
      tama: [['進んだ面', [1, '玉ならべ係', '20面クリア', 1, tm, 20], [2, '色そろえ名人', '100面クリア', 2, tm, 100], [3, 'ボールの賢者', '300面クリア', 3, tm, 300], [4, '無限の旅人', '1,000面クリア', 4, tm, 1000]]],
      kaikei: [['検定の点', [1, 'おつかい上手', '検定で8,000点', 1, ob, 8000], [2, '小銭使い', '検定で30,000点', 2, ob, 30000], [3, 'お会計名人', '検定で80,000点', 3, ob, 80000], [4, 'おつりの神様', '検定で180,000点', 4, ob, 180000]],
        ['遊んだ量', [5, '財布の軽い人', '最高の払い方を30回続ける', 2, ok.top, 30], [6, 'お店の常連さん', 'お会計を500回する', 2, ok.pays, 500]]],
      nanpu: [['完成させた数', [1, '数字ずき', '5問完成', 1, nd, 5], [2, 'ナンプレ名人', '50問完成', 2, nd, 50], [3, '数字の賢者', '300問完成', 3, nd, 300]],
        ['達人の問題', [4, '達人への道', '「達人」を1問完成', 2, nh, 1], [5, '本物の達人', '「達人」を30問完成', 4, nh, 30]]],
      houseki: [['完成させた数', [1, '宝石ひろい', '5枚完成', 1, jd, 5], [2, '宝石みがき職人', '30枚完成', 2, jd, 30], [3, '宝石の名工', '100枚完成', 3, jd, 100], [4, '八百万の宝石王', '725枚完成', 4, jd, 725]],
        ['星の数', [5, '三つ星の職人', '星3つを10枚', 2, js, 10], [6, '三つ星の巨匠', '星3つを50枚', 3, js, 50]]],
      rope: [['進んだ面', [1, 'ひもほどき係', '10面クリア', 1, rd, 10], [2, 'からまり退治', '50面クリア', 2, rd, 50], [3, 'ロープの達人', '150面クリア', 3, rd, 150], [4, 'ほどけぬものなし', '500面クリア', 4, rd, 500]],
        ['星の数', [5, 'むだのない手', '星3つを10面', 2, rs, 10], [6, '一筆の名人', '星3つを50面', 3, rs, 50]]],
      kart: [['タイム', [1, '町の走り屋', 'どこかで1:40より速く', 1, fast, 100, 1], [2, '風の名人', 'どこかで1:30より速く', 2, fast, 90, 1], [3, '音速の星', 'どこかで1:22より速く', 3, fast, 82, 1], [4, '全コース走破', '12コース全部でタイムを残す', 3, rec.length, 12]],
        ['カップ戦', [5, 'はじめての表彰台', 'カップで3位まで', 1, vals(cup).some(p => p <= 3) ? 1 : 0, 1], [6, 'わかばの王者', 'わかばカップで1位', 2, won(0), 1], [7, '三冠', '3つのカップで1位', 3, won(0) + won(1) + won(2), 3], [8, '最強レーサー', 'いちばん強い相手に三冠', 4, [0, 1, 2].filter(c => cup['2-' + c] === 1).length, 3]],
        ['仲間', [9, 'みんなで走ろう', 'キャラ10人をそろえる', 3, 6 + new Set(kart.own || []).size, 10]], ['ひみつ', [10, 'のんびりドライブ', '5分以上かけてゴールする', 1, s('kart').slow, 1]]],
      mure: [['舞台', [1, '生き残り', '1つの舞台をクリア', 1, mc, 1], [2, '旅する勇者', '5つの舞台をクリア', 2, mc, 5], [3, '全舞台制覇', '10の舞台を全部クリア', 3, mc, 10], [4, '無敵の人', '「むずかしい」で全部クリア', 4, ten.filter(q => clear['1-' + q]).length, 10]],
        ['たおした数', [5, '群れの天敵', '5分で1,800ひき', 2, Math.max(0, ...vals(mure.most)), 1800], [6, '一万の壁', '累計10,000ひき', 1, mure.kills, 10000], [7, '十万の嵐', '累計100,000ひき', 3, mure.kills, 100000]],
        ['集める', [8, '頼れる仲間', 'キャラ8人をそろえる', 2, 3 + new Set(mure.own || []).size, 8], [9, '敵博士', '敵の図鑑50種類全部', 3, vals(mure.foe).filter(v => v > 0).length, 50]], ['ひみつ', [10, 'あっという間', '1分たたずに負ける', 1, s('mure').fast, 1]]],
      all: [['全部のゲームで共通', [1, 'はじめの一歩', 'ランキングに名前を登録する', 1, get('rank-name') ? 1 : 0, 1], [2, '何でも屋', '9つのゲーム全部に記録を残す', 2, games, 9], [3, '三日坊主じゃない人', '3週続けて今週の順位に入る', 2, streak(seen), 3], [4, '二つの王冠', '2つのゲームで週の王者になる', 3, kg.length, 2], [5, '連覇', '同じゲームで2週続けて王者になる', 3, Math.max(0, ...kg.map(g => streak(kings.filter(k => k[1] === g).map(k => k[0])))), 2], [6, '王の中の王', '週の王者に合わせて10回なる', 4, kings.length, 10]]]
    };
  }
  // 全部の称号を調べる。一度もらった称号は、あとで数が減っても（お金を使うなど）なくならない
  function all() {
    const m = make(), had = obj('rank-titles'), first = get('rank-titles') === null, fresh = [], list = [];
    for (const g in m) for (const [group, ...ts] of m[g]) for (const [n, name, cond, lv, now, goal, low] of ts) {
      const id = g + '-' + n, v = Number(now) || 0; let own = !!had[id]; if (!own && (low ? v > 0 && v <= goal : v >= goal)) { own = true; had[id] = 1; fresh.push(id); } list.push({ id, g, group, name, cond, lv, now: v, goal, low, own, secret: group === 'ひみつ' });
    }
    if (fresh.length || first) try { localStorage.setItem('rank-titles', JSON.stringify(had)); } catch (e) {}
    return { list, fresh: first ? [] : list.filter(t => fresh.includes(t.id)) };
  }
  let names = null; const find = id => { if (!names) { names = {}; const m = make(); for (const g in m) for (const [, ...ts] of m[g]) for (const t of ts) names[g + '-' + t[0]] = { id: g + '-' + t[0], name: t[1], lv: t[3] }; } return names[id] || null; };
  // そのゲームの順位表に出す称号：自分でえらんだもの（ほかのゲームの称号でもよい）。えらんでいなければ、そのゲームのいちばん難しいもの。NONE＝称号を出さない
  const NONE = 'all-0';
  function shown(g, list) { const own = list.filter(t => t.own), pick = obj('rank-pick')[g]; return pick === NONE ? { id: NONE, none: true } : own.find(t => t.id === pick) || own.filter(t => t.g === g).sort((a, b) => a.lv - b.lv).pop() || null; }
  return { all, find, shown, NONE };
})();
