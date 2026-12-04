// 手に入れたカード・デッキ・10連の回数を、この端末の中（localStorage）に置く。
// 持つのは「言葉と版」だけ。カードの中身は毎回 core.js が作る。画面には依存しない。
(function () {
  const KEY = 'kotofuda.v1';
  const DECK_SIZE = 20, MAX_SAME = 2, MAX_UR_KINDS = 1, MAX_DECKS = 20, MAX_CARDS = 3000;
  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR'];
  const MAX_GOLD = 999999, MAX_PAID = 10000;
  const listeners = new Set();
  let persistent = true;

  const MAX_GONE = 3000;
  const blank = () => ({ v: 1, edited: 0, cards: [], decks: [], gone: {}, pulls: { date: '', used: 0, bonus: 0 }, gold: 0, winDay: '', paid: [], exported: {}, backedUp: 0,
    mission: { claimed: [], beat: [], daily: { date: '', done: '', claimed: false } } });
  function clean(raw) {
    const s = blank();
    if (!raw || typeof raw !== 'object') return s;
    const seen = new Set();
    for (const c of Array.isArray(raw.cards) ? raw.cards : []) {
      if (!c || typeof c.name !== 'string' || !c.name || seen.has(c.name)) continue;
      seen.add(c.name);
      const top = level(c.top, 4);
      s.cards.push({ name: c.name, ver: String(c.ver || ''), at: Number(c.at) || 0, src: ['word', 'pull', 'import'].includes(c.src) ? c.src : 'word',
        ...(top ? { top, use: level(c.use, top) } : {}), ...(Number(c.fav) > 0 ? { fav: Number(c.fav) } : {}) });   // fav: お気に入りにした時刻
    }
    for (const d of Array.isArray(raw.decks) ? raw.decks.slice(0, MAX_DECKS) : []) {
      if (!d || typeof d !== 'object') continue;
      const list = {};
      for (const [name, n] of Object.entries(d.list || {})) if (seen.has(name) && n >= 1) list[name] = Math.min(MAX_SAME, Math.floor(n));
      s.decks.push({ id: String(d.id || newId()), name: String(d.name || 'デッキ').slice(0, 30), list });
    }
    s.gold = level(raw.gold, MAX_GOLD);
    s.edited = Math.max(0, Number(raw.edited) || 0);   // 最後に中身を変えた時刻（サーバーの分と足し合わせるとき、どちらが新しいかを見る）
    // 手放したカードと、その時刻（ほかの端末と足し合わせるとき、手放したカードが戻ってこないように）
    s.gone = Object.fromEntries(Object.entries(raw.gone && typeof raw.gone === 'object' ? raw.gone : {})
      .filter(([name, t]) => !seen.has(name) && Number(t) > 0).sort((a, b) => b[1] - a[1]).slice(0, MAX_GONE).map(([n, t]) => [n, Number(t)]));
    s.winDay = String(raw.winDay || '');
    s.backedUp = Math.max(0, Number(raw.backedUp) || 0);   // 最後に控え（ことふだコード）を取り出した時刻
    for (const [name, look] of Object.entries(raw.exported || {})) if (seen.has(name)) s.exported[name] = Math.max(0, Math.min(4, Number(look) || 0));
    const m = raw.mission || {};
    s.mission = { claimed: words(m.claimed), beat: words(m.beat),
      daily: { date: String((m.daily || {}).date || ''), done: String((m.daily || {}).done || ''), claimed: !!(m.daily || {}).claimed } };
    s.paid = (Array.isArray(raw.paid) ? raw.paid : []).filter(x => typeof x === 'string').slice(-MAX_PAID);
    if (raw.pulls) s.pulls = { date: String(raw.pulls.date || ''), used: Number(raw.pulls.used) || 0, bonus: Number(raw.pulls.bonus) || 0 };
    return s;
  }
  const words = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))].slice(0, 200) : []);
  const level = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  const newId = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  let state = blank();
  function read() {
    try { state = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (e) { persistent = false; }
  }
  let quiet = false;   // サーバーの分を取り込んでいるあいだは、「変えた」と数えない
  function write() {
    if (!quiet) state.edited = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(state)); persistent = true; } catch (e) { persistent = false; }
    listeners.forEach(f => f());
  }
  read();

  const cache = new Map();
  /** 言葉からカードを作る（同じ言葉は作り直さない） */
  function cardOf(name) {
    if (!cache.has(name)) cache.set(name, window.CardCore.makeCard(name));
    return cache.get(name);
  }

  const has = name => state.cards.some(c => c.name === name);
  /** 手に入れる。新しく増えた言葉を返す */
  function obtain(names, src) {
    const added = [];
    let at = Date.now();
    for (const name of names) {
      if (has(name) || state.cards.length >= MAX_CARDS) continue;
      state.cards.push({ name, ver: cardOf(name).ver, at: at++, src });
      delete state.gone[name];
      added.push(name);
    }
    // 作ってもらう金箔は、言葉ごとに1回だけ（手放して作り直しても増えない）。読み込んだ言葉も、もらった扱いにする
    const fresh = added.filter(name => !state.paid.includes(name));
    if (fresh.length) {
      state.paid = state.paid.concat(fresh).slice(-MAX_PAID);
      if (src === 'word') {
        state.gold = level(state.gold + fresh.length * window.SITE.gold.create, MAX_GOLD);
        // 今日のお題は、自分で入れた初めての言葉で達成する
        const daily = missionState().daily;
        const theme = window.Missions.themeOf(daily.date);
        const hit = !daily.done && fresh.find(name => window.Missions.matches(theme, cardOf(name)));
        if (hit) daily.done = hit;
      }
    }
    if (added.length) write();
    return added;
  }
  function discard(name) {
    state.cards = state.cards.filter(c => c.name !== name);
    state.decks.forEach(d => delete d.list[name]);
    state.gone[name] = Date.now();
    write();
  }

  /* ── アプリへの書き出し（カード一覧の ZIP） ── */
  /** まだ書き出していないか、書き出した後で絵の見た目が変わったカード */
  const notExported = () => state.cards.filter(c => state.exported[c.name] !== (c.use || 0));
  function markExported(names) {
    for (const name of names) if (owned(name)) state.exported[name] = lookOf(name);
    write();
  }

  /* ── ミッションの記録（何が目標かは missions.js） ── */
  function missionState() {
    if (state.mission.daily.date !== today()) state.mission.daily = { date: today(), done: '', claimed: false };
    return state.mission;
  }
  function markClaimed(id) {
    const m = missionState();
    if (id === 'theme') m.daily.claimed = true; else if (!m.claimed.includes(id)) m.claimed.push(id);
    write();
  }
  /** CPU のコンセプトデッキに勝った */
  function noteWin(deckId, cpuLevel) {
    const key = `${deckId}:${cpuLevel}`;
    if (!state.mission.beat.includes(key)) { state.mission.beat.push(key); write(); }
  }

  /* ── 絵の格上げ。レア度と強さは変えず、見た目だけを上の段にする ── */
  const owned = name => state.cards.find(c => c.name === name);
  /** いまの見た目が、本当のレア度の何段上か */
  const lookOf = name => (owned(name) && owned(name).use) || 0;
  /** 格上げの状態。持っていないカードは null */
  function upgradeState(name) {
    const c = owned(name);
    if (!c) return null;
    const max = RARITIES.length - 1 - RARITIES.indexOf(cardOf(name).rarity);
    const top = Math.min(max, c.top || 0);
    // 使う数は、上げた先の絵で決める（もとが R や SR でも、UR の絵にするのは同じだけ重い）
    const target = RARITIES.length - 1 - max + top;   // 次に開く絵の番号 - 1
    return { max, top, use: Math.min(top, c.use || 0), cost: top < max ? window.SITE.gold.costs[target] : null, gold: state.gold };
  }
  /** 次の段を、金箔で開ける。開けた段の見た目になる */
  function upgrade(name) {
    const s = upgradeState(name);
    if (!s || s.cost === null || state.gold < s.cost) return false;
    state.gold -= s.cost;
    Object.assign(owned(name), { top: s.top + 1, use: s.top + 1 });
    write();
    return true;
  }
  /** 開けた段の中で、見た目を切り替える */
  function setLook(name, use) {
    const s = upgradeState(name);
    if (!s || !s.top) return;
    owned(name).use = level(use, s.top);
    write();
  }
  function earnGold(n) { state.gold = level(state.gold + n, MAX_GOLD); write(); return n; }
  /** 対戦の終わりにもらう金箔。result は 'win' / 'lose'。{ amount, first } を返す */
  function awardBattle(result, cpuLevel) {
    const cfg = window.SITE.gold;
    const first = result === 'win' && state.winDay !== today();
    if (first) state.winDay = today();
    const amount = result === 'win' ? (cfg.win[cpuLevel] || cfg.win.normal) + (first ? cfg.firstWin : 0) : cfg.lose;
    earnGold(amount);
    return { amount, first };
  }

  /* ── デッキ ── */
  const deckCount = d => Object.values(d.list).reduce((a, n) => a + n, 0);
  function deckProblems(d) {
    const problems = [];
    const n = deckCount(d);
    if (n !== DECK_SIZE) problems.push(_t('{a}枚にしてください（いま{b}枚）', { a: DECK_SIZE, b: n }));
    const ur = Object.keys(d.list).filter(name => cardOf(name).rarity === 'UR');
    if (ur.length > MAX_UR_KINDS) problems.push(_t('UR は1種類までです'));
    return problems;
  }
  /** そのカードをもう1枚入れられるか。入れられないときは理由 */
  function addBlock(d, name) {
    if ((d.list[name] || 0) >= MAX_SAME) return _t('同じ名前は2枚までです');
    if (deckCount(d) >= DECK_SIZE) return _t('デッキは20枚までです');
    if (cardOf(name).rarity === 'UR' && Object.keys(d.list).some(x => x !== name && cardOf(x).rarity === 'UR')) return _t('UR は1種類までです');
    return '';
  }
  function setCount(id, name, count) {
    const d = state.decks.find(x => x.id === id);
    if (!d) return;
    if (count > (d.list[name] || 0) && addBlock(d, name)) return;
    if (count <= 0) delete d.list[name]; else d.list[name] = Math.min(MAX_SAME, count);
    write();
  }
  function createDeck(name, list = {}) {
    if (state.decks.length >= MAX_DECKS) return null;
    const d = { id: newId(), name: name || _t('デッキ{n}', { n: state.decks.length + 1 }), list: { ...list } };
    state.decks.push(d);
    write();
    return d;
  }
  function renameDeck(id, name) { const d = state.decks.find(x => x.id === id); if (d && name.trim()) { d.name = name.trim().slice(0, 30); write(); } }
  function removeDeck(id) { state.decks = state.decks.filter(x => x.id !== id); write(); }

  /** 空きを、持っているカードからコストのつり合いを見て埋める（足りなければ埋めきれない） */
  function autoFill(id, rand = Math.random) {
    const d = state.decks.find(x => x.id === id);
    if (!d) return;
    const goal = { 1: 8, 2: 7, 3: 5 };
    const strength = c => ({ N: 0, R: 1, SR: 2, SSR: 3, UR: 4 })[c.rarity] + rand() * 1.5;
    const pool = state.cards.map(c => cardOf(c.name)).map(c => ({ c, s: strength(c) })).sort((a, b) => b.s - a.s).map(x => x.c);
    const costCount = k => Object.entries(d.list).reduce((a, [n, v]) => a + (cardOf(n).cost === k ? v : 0), 0);
    // 1回目はコストの目安まで。2回目は残りをコストに関係なく埋める
    for (const strict of [true, false]) {
      for (const c of pool) {
        while (!addBlock(d, c.name) && (!strict || costCount(c.cost) < goal[c.cost])) d.list[c.name] = (d.list[c.name] || 0) + 1;
      }
    }
    write();
  }

  /* ── 10連の回数（日付は端末の時刻） ── */
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  function pullState() {
    if (state.pulls.date !== today()) state.pulls = { date: today(), used: 0, bonus: 0 };
    const cfg = window.SITE.pull;
    return { used: state.pulls.used, left: Math.max(0, cfg.freePerDay + state.pulls.bonus - state.pulls.used), bonus: state.pulls.bonus, free: cfg.freePerDay };
  }
  function usePull() { if (pullState().left <= 0) return false; state.pulls.used++; write(); return true; }
  function addBonusPull() {
    const s = pullState();
    if (s.bonus >= window.SITE.pull.maxBonusPerDay) return false;
    state.pulls.bonus++; write(); return true;
  }
  function resetPulls() { state.pulls = { date: today(), used: 0, bonus: 0 }; write(); }

  /** 読み込んだ一覧を、いまの一覧に足す（消さない） */
  /** お気に入り。印を付けた時刻を持つ（「じぶん」の飾りは、新しく付けた順に出す） */
  const isFav = name => !!(owned(name) || {}).fav;
  function setFav(name, on) {
    const c = owned(name);
    if (!c) return false;
    if (on) c.fav = Date.now(); else delete c.fav;
    write();
    return true;
  }
  const favorites = () => state.cards.filter(c => c.fav).sort((a, b) => b.fav - a.fav);

  function merge(cards, decks, looks = {}, gold = 0, mission = {}, favs = []) {
    // 受け取りずみと勝った記録は合わせる（移した先で、同じ金箔をもう一度もらえないように）
    state.mission.claimed = words(state.mission.claimed.concat(words(mission.claimed)));
    state.mission.beat = words(state.mission.beat.concat(words(mission.beat)));
    const added = obtain(cards, 'import');
    // 絵の段と金箔は、多いほうを残す（足し合わせない）
    for (const [name, l] of Object.entries(looks)) {
      const c = owned(name);
      if (c && level(l.top, 4) > (c.top || 0)) Object.assign(c, { top: level(l.top, 4), use: level(l.use, l.top) });
    }
    state.gold = Math.max(state.gold, level(gold, MAX_GOLD));
    // お気に入りは足し合わせる（外すのは、移した先で手で）
    favs.forEach((name, i) => { const c = owned(name); if (c && !c.fav) c.fav = Date.now() - i; });
    write();
    let deckAdded = 0;
    for (const d of decks) {
      const list = {};
      for (const [name, n] of Object.entries(d.list)) if (has(name)) list[name] = n;
      const same = state.decks.some(x => x.name === d.name && JSON.stringify(Object.entries(x.list).sort()) === JSON.stringify(Object.entries(list).sort()));
      if (!same && Object.keys(list).length && createDeck(d.name, list)) deckAdded++;
    }
    return { added: added.length, decks: deckAdded };
  }

  window.addEventListener('storage', e => { if (e.key === KEY) { read(); listeners.forEach(f => f()); } });

  /* ── サーバーに預ける（ログインしている人。動かすのは sync.js） ── */
  // 端末だけのもの（ZIP に書き出した印・控えを取った日）は預けない
  const portable = () => { const { exported, backedUp, ...rest } = JSON.parse(JSON.stringify(state)); return rest; };
  /**
   * 2つの保存を足し合わせる。カードはどちらかにあれば残す（ただし、そのあとで手放したものは除く）。
   * デッキ・金箔・10連の回数は、あとで変えたほうを使う。ミッションと「作って金箔をもらった言葉」は両方を足す。
   */
  function combine(a, b) {
    a = clean(a); b = clean(b);
    const [newer, older] = a.edited >= b.edited ? [a, b] : [b, a];
    const gone = { ...older.gone };
    for (const [n, t] of Object.entries(newer.gone)) gone[n] = Math.max(gone[n] || 0, t);
    const byName = new Map();
    for (const c of older.cards) byName.set(c.name, c);
    for (const c of newer.cards) {
      const o = byName.get(c.name);
      byName.set(c.name, o ? { ...c, at: Math.min(c.at, o.at), ...(Math.max(c.top || 0, o.top || 0) ? { top: Math.max(c.top || 0, o.top || 0), use: c.use || 0 } : {}) } : c);
    }
    const cards = [...byName.values()].filter(c => !(gone[c.name] > c.at)).sort((x, y) => x.at - y.at);
    const has = new Set(cards.map(c => c.name));
    for (const n of Object.keys(gone)) if (has.has(n)) delete gone[n];
    const union = (x, y) => [...new Set([...x, ...y])];
    return clean({
      ...newer, cards, gone, edited: Math.max(a.edited, b.edited),
      paid: union(older.paid, newer.paid),
      mission: { ...newer.mission, claimed: union(older.mission.claimed, newer.mission.claimed), beat: union(older.mission.beat, newer.mission.beat) },
    });
  }
  /** 預けた分（または足し合わせた分）で、この端末の保存を置き換える */
  function adopt(data) {
    const keep = { exported: state.exported, backedUp: state.backedUp };
    state = clean({ ...data, ...keep });
    quiet = true;
    try { write(); } finally { quiet = false; }
  }

  window.Store = {
    DECK_SIZE, MAX_UR_KINDS, cardOf, has, obtain, discard, merge,
    cards: () => state.cards, decks: () => state.decks, deck: id => state.decks.find(d => d.id === id),
    deckCount, deckProblems, addBlock, setCount, createDeck, renameDeck, removeDeck, autoFill,
    pullState, usePull, addBonusPull, resetPulls,
    notExported, markExported,
    isFav, setFav, favorites,
    portable, combine, adopt, edited: () => state.edited,
    backedUp: () => state.backedUp, markBackedUp: () => { state.backedUp = Date.now(); write(); },
    missionState, markClaimed, noteWin,
    lookOf, upgradeState, upgrade, setLook, earnGold, awardBattle, gold: () => state.gold,
    persistent: () => persistent, subscribe: f => { listeners.add(f); return () => listeners.delete(f); },
  };
})();
