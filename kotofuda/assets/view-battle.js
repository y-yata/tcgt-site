// 「対戦」タブ: CPU との対戦と、オンラインの友達対戦。この画面は状態を見せて操作を渡すだけ。
// - CPU との対戦: ルールと効果は gen/engine.js がこの端末で処理する。途中の対戦は、この端末の中に保存する。
// - オンライン（game.online がある）: 処理はサーバー。届くのは「自分に見えてよい範囲の盤面」で、操作は assets/online.js から送る。
//   相手はいつも席 1（CPU の席）として届くので、盤面の描き方は CPU 戦と同じものを使う。
(function () {
  const { $, el, button, thumb, paintThumb, describe, modal, cardView, register, wait } = window.UI;
  const Store = window.Store, E = window.KotofudaEngine;
  const SAVE = 'kotofuda.battle.v1';
  const ME = 0, CPU = 1;
  const LEVEL_KEY = 'kotofuda.battle.level', FOE_KEY = 'kotofuda.battle.foe', MODE_KEY = 'kotofuda.battle.mode';
  const LEVELS = {
    easy: { label: _t('やさしい'), desc: _t('ときどき甘い手を打ちます。まずはここから。') },
    normal: { label: _t('ふつう'), desc: _t('狙い返されないかを考えて打ちます。') },
    hard: { label: _t('つよい'), desc: _t('あなたの次の番まで試してから打ちます。勝てる場面も見逃しません。') },
  };
  const pref = (key, fallback) => { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } };
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* 保存できなくても遊べる */ } };
  const concept = id => window.CpuDecks.find(d => 'cpu:' + d.id === id);
  let level = LEVELS[pref(LEVEL_KEY, '')] ? pref(LEVEL_KEY, '') : 'normal';
  const profile = () => ({ level: game.level || 'normal', style: E.STYLES[game.style] || E.STYLES.balance });

  const data = new Map();
  const lookup = name => { if (!data.has(name)) data.set(name, window.cardData(Store.cardOf(name), E)); return data.get(name); };

  let game = null;        // { v, state, myName }
  let mode = null;        // 選び中: { type: 'attack', id } | { type: 'pitch', card }
  let picked = [];        // 聞かれている中で、選んでいるもの
  let timer = 0;
  let wantDeck = '';
  let cpuSteps = 0, cpuTurn = 0;
  let sending = false;    // オンライン: 操作を送って、返事を待っている
  /** 相手の呼び名 */
  const foeLabel = () => (game && game.online ? _t('相手') : 'CPU');

  const save = () => { if (game && (game.tutorial || game.online)) return; try { if (game) localStorage.setItem(SAVE, JSON.stringify(game)); else localStorage.removeItem(SAVE); } catch (e) { /* 保存できなくても遊べる */ } };
  function load() {
    try {
      const g = JSON.parse(localStorage.getItem(SAVE) || 'null');
      if (g && g.v === window.CardCore.CARD_VERSION.id && g.state && g.state.v === 1) return g;
    } catch (e) { /* こわれた保存は使わない */ }
    return null;
  }

  /* ── 始める前 ── */
  const expand = deck => Object.entries(deck.list).flatMap(([name, n]) => Array(n).fill(name));
  /** ランダムな言葉で作る、決まりに合ったデッキ */
  function randomDeck() {
    const out = [], goal = { 1: 8, 2: 7, 3: 5 }, count = { 1: 0, 2: 0, 3: 0 };
    let ur = false;
    for (let guard = 0; out.length < 20 && guard < 600; guard++) {
      const name = window.Words.name();
      const c = Store.cardOf(name);
      if (out.includes(name) || count[c.cost] >= goal[c.cost] || (c.rarity === 'UR' && ur)) continue;
      const n = Math.min(c.rarity === 'UR' ? 1 : 2, goal[c.cost] - count[c.cost], 20 - out.length);
      for (let i = 0; i < n; i++) out.push(name);
      count[c.cost] += n; ur = ur || c.rarity === 'UR';
    }
    return out;
  }

  function renderSetup() {
    const decks = Store.decks().filter(d => !Store.deckProblems(d).length);
    const options = [...decks.map(d => el('option', { value: d.id, textContent: d.name })), el('option', { value: 'random', textContent: _t('おためしデッキ（ランダム）') })];
    $('battle-mine').replaceChildren(...options.map(o => o.cloneNode(true)));
    $('battle-foe').replaceChildren(...window.CpuDecks.map(d => el('option', { value: 'cpu:' + d.id, textContent: _t(d.name) })),
      el('option', { value: 'random', textContent: _t('ランダムなデッキ') }), ...decks.map(d => el('option', { value: d.id, textContent: _t('自分の「{name}」', { name: d.name }) })));
    const lastFoe = pref(FOE_KEY, '');
    $('battle-foe').value = [...$('battle-foe').options].some(o => o.value === lastFoe) ? lastFoe : 'cpu:' + window.CpuDecks[0].id;
    renderFoe();
    $('battle-mine').value = decks.some(d => d.id === wantDeck) ? wantDeck : decks[0] ? decks[0].id : 'random';
    $('battle-nodeck').hidden = decks.length > 0;
    // まだ練習していない人には、淡い色の地で目に入るようにする（朱の主役は「対戦を始める」1つだけ）
    $('battle-tutorial').className = 'wide' + (pref(TUTORIAL_KEY, '') ? '' : ' nudge');
    const saved = load();
    $('battle-resume').hidden = !saved || saved.state.winner !== null;
    $('online-resume').hidden = !window.Online.remembered();
    renderMode();
  }

  /** 対戦の相手の種類（CPU・友達・ランク）。選んだ種類の欄だけを出す */
  function renderMode() {
    const now = ['cpu', 'friend', 'rank'].includes(pref(MODE_KEY, '')) ? pref(MODE_KEY, '') : 'cpu';
    for (const b of $('battle-mode').children) b.setAttribute('aria-pressed', String(b.dataset.mode === now));
    for (const p of document.querySelectorAll('#battle-setup .modepanel')) p.hidden = !p.dataset.panel.split(' ').includes(now);
    if (now === 'rank') loadBoard();
    $('battle-back').hidden = $('battle-resume').hidden && $('online-resume').hidden;
  }

  function renderFoe() {
    const d = concept($('battle-foe').value);
    $('foe-desc').textContent = d ? _t(d.desc) : '';
    for (const b of $('battle-level').children) b.setAttribute('aria-pressed', String(b.dataset.level === level));
    $('level-desc').textContent = LEVELS[level].desc;
  }

  const pickDeck = id => { const d = id !== 'random' && Store.deck(id); return d ? expand(d) : randomDeck(); };
  function start(mineId, foeId) {
    const cpu = concept(foeId);
    keep(FOE_KEY, foeId);
    const seed = (Math.random() * 0x7fffffff) | 0;
    const own = Store.deck(foeId);
    game = {
      v: window.CardCore.CARD_VERSION.id, level, style: cpu ? cpu.style : 'balance',
      foeName: cpu ? _t(cpu.name) : own ? own.name : _t('ランダム'),
      noGold: !!own,
      deckId: cpu ? cpu.id : '',
      state: E.createGame({ decks: [pickDeck(mineId), cpu ? cpu.list.slice() : pickDeck(foeId)], seed }, lookup),
    };
    mode = null; picked = [];
    save(); showBoard();
  }

  function showBoard() {
    window.Scenes.clear();
    // オンラインで、相手が入るのを待っているあいだは、盤面がまだ無い
    const waiting = !!(game && game.online && !game.state && game.online.status);
    $('battle-setup').hidden = !!game;
    $('battle-board').hidden = !game || waiting;
    $('online-wait').hidden = !waiting;
    prevLife = {};
    document.body.classList.toggle('in-battle', !!game && !waiting);
    window.Scenes.name(foeLabel());
    $('foe-who').textContent = foeLabel();
    if (waiting) renderWait();
    else if (game && game.state) render(); else if (!game) renderSetup();
  }

  /* ── オンライン（友達と対戦・ランクマッチ） ── */
  const CPU_OFFER_SECONDS = 30;           // これだけ待っても相手が見つからなければ、CPU との対戦を勧める
  /** 待ちの画面: 友達対戦は合言葉、ランクマッチは探している時間 */
  function renderWait() {
    const o = game.online, rank = o.status === 'searching';
    $('online-wait-title').textContent = rank ? _t('相手を探しています') : _t('相手を待っています');
    $('online-wait-lead').textContent = rank ? _t('近い強さの相手を探しています（あなたのレート {a}）。', { a: o.rating ?? 1500 }) : _t('この合言葉を、相手に伝えてください。');
    $('online-code-show').textContent = rank ? _t('{a}秒', { a: o.waited || 0 }) : o.code || '';
    $('online-wait-note').textContent = rank ? _t('見つかると、すぐ対戦が始まります。待つほど、強さの離れた相手とも組みます。') : _t('相手が「友達」の欄に合言葉を入れて「入る」を押すと、対戦が始まります。部屋は30分で閉じます。');
    const offer = rank && (o.waited || 0) >= CPU_OFFER_SECONDS;
    $('online-cpu-offer').hidden = !offer;
  }
  const onlineMsg = text => { $('online-msg').textContent = text; };
  function onlineBusy(on) { for (const id of ['online-create', 'online-join', 'online-resume', 'online-rank', 'online-stats', 'online-ranking']) $(id).disabled = on; }
  /** アカウントの表示（ログインしているか）。ask: サーバーに聞く（前にオンラインを使った端末か、何か押したあとだけ） */
  let signedIn = false;
  async function showAccount(ask) {
    if (!ask && !window.Online.known()) { signedIn = false; $('online-account').textContent = _t('ランクマッチには、ログインが要ります。'); $('online-login').hidden = false; return; }
    const a = await window.Online.account();
    const inside = a.ok && !a.anonymous;
    signedIn = inside;
    $('online-account').textContent = inside ? _t('ログイン中: {a}', { a: a.email || 'Google' }) : _t('ランクマッチには、ログインが要ります。');
    $('online-login').hidden = inside;
    $('online-rank').className = inside ? 'primary wide' : 'wide';   // 朱の主役は、次に押すもの1つ（ログイン前はログイン）
    if (inside) { $('online-google').replaceChildren(); $('online-apple').replaceChildren(); }
    if (!document.querySelector('#battle-setup [data-panel="rank"]').hidden) loadBoard(true);   // ログインの状態が分かったら、自分の順位を読み直す
  }
  /** 「ログインする」: Google と Apple のボタンを出す（それぞれのスクリプトを読み込むのは、ここが初めて） */
  async function startLogin() {
    if (game) return;
    onlineMsg(_t('ログインの準備をしています…')); $('online-login').disabled = true;
    const after = async done => {
      onlineMsg(done.ok ? _t('ログインしました。') : done.message);
      if (done.ok) { $('online-resume').hidden = true; await showAccount(true); }
    };
    const [g, a] = await Promise.all([window.Online.googleButton($('online-google'), after), window.Online.appleButton($('online-apple'), after)]);
    $('online-login').disabled = false;
    const any = g.ok || a.ok;
    onlineMsg(any ? _t('下のボタンから、Google か Apple のアカウントでログインしてください。') + (g.ok && a.ok ? '' : `（${(g.ok ? a : g).message}）`) : g.message);
    if (any) $('online-login').hidden = true;
  }
  /** 部屋を作る・入る・戻る。どれも、通ればサーバーからの知らせ（onOnline）で画面が切り替わる */
  async function enterOnline(what) {
    onlineMsg(_t('サーバーとつないでいます…')); onlineBusy(true);
    game = { v: window.CardCore.CARD_VERSION.id, online: { status: '', code: '' }, state: null, foeName: '', noGold: true, deckId: '' };
    mode = null; picked = []; sending = false;
    const r = await what();
    onlineBusy(false);
    if (!r.ok) { game = null; onlineMsg(r.message); showBoard(); showAccount(true); return; }
    onlineMsg('');
  }
  function onOnline(u) {
    if (!game || !game.online) return;
    if (u.deadlineOnly) { game.online.deadline = u.deadline; return; }
    if (u.nameOnly) { game.foeName = u.foeName; if (game.state) $('foe-name').textContent = game.foeName; return; }
    if (u.status === 'searching') { Object.assign(game.online, { status: 'searching', waited: u.waited, rating: u.rating }); showBoard(); return; }
    game.online.status = u.status; game.online.code = u.code; game.online.deadline = u.deadline || 0; game.online.mode = u.mode || game.online.mode;
    if (u.status === 'aborted') { leaveOnline(true); onlineMsg(_t('部屋が閉じました。もう一度試してください。')); return; }
    if (u.status === 'done' && game.online.mode === 'rank' && !game.online.rated) showRated();
    const first = !game.state, before = game.state ? game.state.logCount : 0;
    if (u.state) game.state = u.state;
    mode = null; picked = [];
    if (first) { showBoard(); return; }
    const added = game.state.logCount - before;
    window.Scenes.play(window.Scenes.build(added > 0 ? game.state.log.slice(-Math.min(added, game.state.log.length)) : [], CPU), CPU, () => { if (game) render(); });
    render();
  }
  /** ランクの対戦が終わったら、レートの動きを取りに行って、結果の所に出す */
  async function showRated() {
    const o = game.online;
    o.rated = { pending: true };
    const p = await window.Online.profile();
    if (!game || game.online !== o) return;
    const last = p.ok && p.recent[0];
    o.rated = last ? { before: last.before, after: last.after } : { none: true };
    board.at = 0;   // 対戦の前の画面に戻ったら、順位を読み直す
    render();
  }
  const ratedText = () => { const r = game.online && game.online.rated; return r && r.after !== undefined ? _t('レート {a} → {b}（{c}{d}）', { a: r.before, b: r.after, c: r.after >= r.before ? '+' : '', d: r.after - r.before }) : ''; };
  // 対戦の準備の欄のいちばん下に、アプリをそっと出す
  $('battle-promo').append(window.UI.tcgtCard(_t('ここで組んだデッキをアプリで一人回ししたり、紙のカードゲームの対戦を記録して、勝率や相性表で振り返ったりできます。'), { compact: true }));
  /* ── ランクマッチの見せ方（順位の列・自分の順位・戦績の窓） ── */
  const css = (node, vars) => { for (const [k, v] of Object.entries(vars)) node.style.setProperty(k, v); return node; };
  /** 順位の1行: 順位・名前・対戦数・レート。1〜3位は数字の色だけで分ける */
  function rankLine(r) {
    return el('li', { className: 'rrow' + (r.me ? ' mine' : '') + (r.rank <= 3 ? ` m${r.rank}` : '') },
      el('span', { className: 'rno', textContent: String(r.rank) }),
      el('span', { className: 'rname' }, r.name, r.me ? el('small', { textContent: _t('あなた') }) : null),
      el('span', { className: 'rgames', textContent: _t('{a}戦', { a: r.games }) }),
      el('span', { className: 'rrate', textContent: String(r.rating) }));
  }
  /** 順位の列。自分が列の外にいたら、区切りのあとに自分の行を足す */
  function rankList(top, me) {
    const rows = top.map(r => rankLine(r));
    if (me && !top.some(r => r.me)) rows.push(el('li', { className: 'rgap', ariaHidden: 'true' }), rankLine({ ...me, name: _t('自分'), me: true }));
    return el('ol', { className: 'rlist' }, ...rows);
  }
  /** 自分の順位の箱: 順位（上位何％）・レート・対戦数 */
  function rankCard(me, total) {
    const pct = Math.max(1, Math.ceil(me.rank / Math.max(1, total) * 100));
    const stat = (label, v) => el('div', { className: 'rmstat' }, el('span', { textContent: label }), el('b', { textContent: v }));
    return [el('div', { className: 'rmline' },
      el('div', { className: 'rmhero' }, el('b', { textContent: String(me.rank) }), el('span', { textContent: _t('位') }),
        el('small', { textContent: _t('{a}人中 · 上位{b}%', { a: total, b: pct }) })),
      stat(_t('レート'), String(me.rating)), stat(_t('対戦'), String(me.games)))];
  }
  /** 戦績の窓: 勝率の輪・レート・順位・レートの動き（最近10戦）・最近の対戦 */
  async function showStats() {
    onlineMsg(_t('戦績を読み込んでいます…')); onlineBusy(true);
    const [p, rk] = await Promise.all([window.Online.profile(), window.Online.ranking()]);
    onlineBusy(false); onlineMsg(p.ok ? '' : p.message);
    if (!p.ok) return;
    const games = p.wins + p.losses + p.draws;
    const rate = games ? Math.round(p.wins / games * 100) : 0;
    const deg = n => `${(games ? n / games * 360 : 0).toFixed(1)}deg`;
    const ring = css(el('div', { className: 'string' + (games ? '' : ' none') },
      el('div', { className: 'stringin' }, el('b', {}, games ? `${rate}` : '—', games ? el('small', { textContent: '%' }) : null), el('span', { textContent: _t('勝率') }))),
      { '--w': deg(p.wins), '--d': deg(p.wins + p.draws) });
    const recent = p.recent || [];
    const delta = recent.reduce((n, r) => n + (r.after - r.before), 0);
    let streak = 0; for (const r of recent) { if (r.result !== recent[0].result || r.result === 'draw') break; streak++; }
    const me = rk && rk.ok && rk.me;
    const head = el('div', { className: 'sthead' }, ring,
      el('div', { className: 'stmain' },
        el('span', { className: 'stlabel', textContent: _t('レート') }),
        el('div', { className: 'strate' }, el('b', { textContent: String(p.rating) }),
          recent.length ? el('span', { className: 'stdelta' + (delta > 0 ? ' up' : delta < 0 ? ' down' : ''), textContent: `${delta > 0 ? '+' : delta < 0 ? '−' : '±'}${Math.abs(delta)}`, title: _t('最近{a}戦の増減', { a: recent.length }) }) : null),
        el('div', { className: 'stwl' },
          el('span', { className: 'w', textContent: _t('{a}勝', { a: p.wins }) }), el('span', { className: 'l', textContent: _t('{a}敗', { a: p.losses }) }),
          p.draws ? el('span', { className: 'd', textContent: _t('{a}分', { a: p.draws }) }) : null),
        el('div', { className: 'stmeta' },
          me ? el('span', { textContent: _t('{a}位 / {b}人', { a: me.rank, b: rk.total }) }) : null,
          streak >= 2 ? el('span', { className: recent[0].result === 'win' ? 'hot' : '', textContent: recent[0].result === 'win' ? _t('{n}連勝中', { n: streak }) : _t('{n}連敗中', { n: streak }) }) : null)));
    const MARK = { win: _t('勝'), loss: _t('負'), draw: _t('分') };
    const rows = recent.map(r => {
      const d = r.after - r.before;
      return el('li', { className: r.result },
        el('span', { className: 'res', textContent: MARK[r.result] || '' }),
        el('span', { className: 'foe', textContent: r.foe_name }),
        el('span', { className: 'rate', textContent: String(r.after) }),
        el('span', { className: 'diff' + (d > 0 ? ' up' : d < 0 ? ' down' : ''), textContent: d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0' }));
    });
    modal(el('div', { className: 'statcard' },
        el('div', { className: 'dshead' }, el('span', { textContent: _t('ランクマッチの戦績') }), el('span', { className: 'stgames', textContent: _t('{a}戦', { a: games }) })),
        head,
        recent.length >= 2 ? trendChart(recent) : null,
        rows.length ? el('div', { className: 'stsec' }, el('h4', { textContent: _t('最近の対戦') }), el('ul', { className: 'recentlog' }, ...rows))
          : el('p', { className: 'small stempty', textContent: _t('まだランクマッチで遊んでいません。1戦すると、ここに勝率とレートの動きが出ます。') })));
  }
  /** レートの動き（古い → 新しい）。点の色は勝ち負け */
  function trendChart(recent) {
    const seq = recent.slice().reverse();
    const pts = [seq[0].before, ...seq.map(r => r.after)];
    const W = 320, H = 92, PL = 38, PX = 8, PT = 10, PB = 10;
    let lo = Math.min(...pts), hi = Math.max(...pts);
    if (hi - lo < 20) { const m = (hi + lo) / 2; lo = m - 10; hi = m + 10; }
    const x = i => PL + i * (W - PL - PX) / (pts.length - 1);
    const y = v => PT + (hi - v) * (H - PT - PB) / (hi - lo);
    const line = pts.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    const dots = seq.map((r, i) => `<circle class="${r.result}${i === seq.length - 1 ? ' last' : ''}" cx="${x(i + 1).toFixed(1)}" cy="${y(r.after).toFixed(1)}" r="${i === seq.length - 1 ? 4 : 2.4}"/>`).join('');
    const box = el('div', { className: 'stsec sttrend' }, el('h4', {}, _t('レートの動き'), el('small', { textContent: _t('最近{a}戦', { a: seq.length }) })));
    box.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${_t('レート {a} から {b}', { a: pts[0], b: pts[pts.length - 1] })}">
      <line class="grid" x1="${PL}" x2="${W - PX}" y1="${PT}" y2="${PT}"/><line class="grid" x1="${PL}" x2="${W - PX}" y1="${H - PB}" y2="${H - PB}"/>
      <text class="lab" x="0" y="${PT + 3.5}">${Math.round(hi)}</text><text class="lab" x="0" y="${H - PB + 3.5}">${Math.round(lo)}</text>
      <polyline class="ln" points="${line}"/>${dots}</svg>`);
    return box;
  }
  let board = { at: 0, busy: false };
  /**
   * ランクの欄に、いつも出しておくもの: 自分の順位とレート（上）と、トップ10（下）。
   * 欄を開くたびに読み直す（ただし 30 秒以内なら前の結果を使う。対戦のあと・ログインのあとは force で読み直す）
   */
  async function loadBoard(force = false) {
    if (board.busy || (!force && Date.now() - board.at < 30000)) return;
    board.busy = true;
    const p = await window.Online.ranking();
    board = { at: p.ok ? Date.now() : 0, busy: false };
    if (!p.ok) { $('rank-top').replaceChildren(el('p', { className: 'small', textContent: _t('ランキングを読み込めませんでした。') })); return; }
    const top = p.top.slice(0, 10);
    $('rank-top').replaceChildren(top.length ? rankList(top, p.me)
      : el('p', { className: 'small rempty', textContent: _t('まだ、だれも載っていません。最初の1人になれます。') }));
    $('rank-me').classList.toggle('has', !!p.me);
    $('rank-me').replaceChildren(...(p.me ? rankCard(p.me, p.total)
      : [el('span', { textContent: signedIn ? _t('ランクマッチで1戦すると、順位がつきます（レートは 1500 から）。') : _t('ログインして1戦すると、ここにあなたの順位とレートが出ます。') })]));
  }
  /** ランキングの窓: 上位 50 人と、自分の順位 */
  async function showRanking() {
    onlineMsg(_t('ランキングを読み込んでいます…')); onlineBusy(true);
    const p = await window.Online.ranking();
    onlineBusy(false); onlineMsg(p.ok ? '' : p.message);
    if (!p.ok) return;
    modal(el('div', { className: 'statcard' },
      el('div', { className: 'dshead' }, el('span', { textContent: _t('ランキング') }), el('span', { className: 'stgames', textContent: _t('{a}人', { a: p.total }) })),
      p.me ? el('p', { className: 'small rsub', textContent: _t('あなたは {a}位（レート {b}）', { a: p.me.rank, b: p.me.rating }) }) : el('p', { className: 'small rsub', textContent: _t('ランクマッチで1戦すると、ここに載ります。') }),
      p.top.length ? el('div', { className: 'rscroll' }, rankList(p.top, p.me)) : el('p', { className: 'small rempty', textContent: _t('まだ、だれも載っていません。') })));
  }
  /** 相手の通報。理由を選んで送る（1つの対戦につき1回） */
  function reportFoe() {
    let close = () => {};
    const sendReport = async reason => {
      close();
      const r = await window.Online.report(reason);
      modal(el('p', { textContent: !r.ok ? r.message : r.already ? _t('この対戦の相手は、もう通報してあります。') : _t('通報を受け付けました。ありがとうございます。') }));
    };
    close = modal(el('h3', { textContent: _t('相手を通報する') }),
      el('p', { className: 'small', textContent: _t('人を傷つける言葉や名前、わざと進めない、などがあったときに知らせてください。通報したことは相手に伝わりません。') }),
      button(_t('カードの名前が不快'), () => sendReport('words'), 'wide'),
      button(_t('相手の名前が不快'), () => sendReport('name'), 'wide'),
      button(_t('わざと進めない・時間切れをくり返す'), () => sendReport('stall'), 'wide'),
      button(_t('そのほか'), () => sendReport('other'), 'wide'));
  }
  const NAME_KEY = 'kotofuda.online.name';
  /** オンラインで相手に見せる名前。入れなければ「ななし」 */
  const myName = () => { const n = $('online-name').value.normalize('NFKC').trim(); keep(NAME_KEY, n); return n; };
  function leaveOnline(forget) {
    window.Online.leave({ forget });
    game = null; sending = false;
    showBoard();
  }
  window.Online.listen(onOnline);

  // 持ち時間。残りを出し、0 になったらサーバーに知らせる（期限切れかどうかは、サーバーが自分の時計で決める）
  let lastTick = 0;
  setInterval(() => {
    const node = $('turn-timer'), o = game && game.online;
    const on = !!(o && game.state && game.state.winner === null && o.deadline);
    node.hidden = !on;
    if (!on) return;
    const left = Math.ceil((o.deadline - Date.now()) / 1000);
    node.textContent = _t('残り {a}秒', { a: Math.max(0, left) });
    node.classList.toggle('low', left <= 10);
    if (left <= -2 && Date.now() - lastTick > 5000) { lastTick = Date.now(); window.Online.tick(); }
  }, 500);


  /* ── 進める ── */
  /* ── 練習の対戦 ── */
  const TUTORIAL_KEY = 'kotofuda.battle.tutorialDone';
  const tutorialStep = () => (game && game.tutorial ? window.Tutorial.STEPS[game.tutorial.i] : null);
  function startTutorial() {
    game = {
      v: window.CardCore.CARD_VERSION.id, level: 'easy', style: 'balance', foeName: _t('練習の相手'), deckId: '',
      tutorial: { i: 0, miss: false }, reward: { amount: 0 }, state: window.Tutorial.create(E, lookup),
    };
    mode = null; picked = [];
    showBoard();
  }
  /** 案内の文と、次に押す場所の光 */
  function renderCoach() {
    const box = $('coach');
    for (const node of $('battle-board').querySelectorAll('.coach')) node.classList.remove('coach');
    const t = game.tutorial;
    box.hidden = !t;
    $('battle-board').classList.toggle('practice', !!t);
    if (!t) return;
    const step = tutorialStep(), s = game.state;
    if (s.winner !== null) { box.textContent = window.Tutorial.DONE; keep(TUTORIAL_KEY, '1'); return; }
    if (!step || step.by !== ME) { box.textContent = _t('相手の番です。何をしたか、確かめながら進みましょう。'); return; }
    box.textContent = (t.miss ? _t('いまは、この案内の操作を試してみましょう。\n') : '') + step.say;
    const point = step.point(s, mode, picked);
    const marks = [
      ...(point.hand || []).map(id => $('my-hand').querySelector(`[data-id="${id}"]`)),
      ...(point.unit || []).map(id => $('battle-board').querySelector(`.field-row [data-id="${id}"]`)),
      ...(point.button ? [...$('prompt-buttons').children].filter(b => b.textContent.includes(point.button)) : []),
    ];
    marks.forEach(node => node && node.classList.add('coach'));
  }

  function send(action) {
    if (!game || window.Scenes.busy()) return;
    const step = tutorialStep();
    if (step && step.by === ME && action.type !== 'concede' && !window.Tutorial.accepts(step, game.state, action)) {
      game.tutorial.miss = true; mode = null; picked = [];
      render();
      return;
    }
    if (game.online) {
      // サーバーに送る。新しい盤面は onOnline に届く。返事が来るまでは、次の操作を受けない
      if (sending) return;
      sending = true; render();
      window.Online.act(action.type === 'concede' ? { type: 'concede' } : action).then(r => {
        sending = false;
        if (!game) return;
        mode = null; picked = [];
        render();
        if (!r.ok) hint(I18N.tpl(r.message));
      });
      return;
    }
    const before = game.state.logCount;
    try { E.act(game.state, action, lookup); }
    catch (e) {
      if (!(e instanceof E.IllegalAction) && e.name !== 'IllegalAction') console.error(e);
      hint(I18N.tpl(e.message) || _t('その操作はできません'));
      return;
    }
    if (game.tutorial) { game.tutorial.i++; game.tutorial.miss = false; }
    mode = null; picked = [];
    reward(action);
    save();
    const added = game.state.logCount - before;
    window.Scenes.play(window.Scenes.build(added > 0 ? game.state.log.slice(-added) : [], CPU), CPU, () => { if (game) render(); });
    render();
  }

  /** 対戦が終わったら、金箔を1回だけ渡す。投了と、CPU が自分のデッキのときは出さない */
  function reward(action) {
    if (game.state.winner === null || game.reward) return;
    if (game.online) { game.reward = { amount: 0 }; return; }
    if (game.noGold || action.type === 'concede') { game.reward = { amount: 0 }; return; }
    const before = window.Missions.waiting().length;
    if (game.state.winner === ME && game.deckId) Store.noteWin(game.deckId, game.level);
    game.reward = Store.awardBattle(game.state.winner === ME ? 'win' : 'lose', game.level);
    game.reward.mission = window.Missions.waiting().length > before;
  }
  function rewardText() {
    const r = game.reward;
    if (!r || game.online) return '';
    if (!r.amount) return game.noGold ? _t('（CPU が自分のデッキのときは、金箔は出ません）') : '';
    return I18N.gap + _t('金箔 +{n}', { n: r.amount }) + (r.first ? _t('（今日の初勝利を含む）') : '') + (r.mission ? I18N.gap + _t('ミッション達成！上の「ミッション」で受け取れます') : '');
  }

  const cpuMustAct = s => s.winner === null && (s.pending ? s.pending.p === CPU : s.active === CPU);
  function scheduleCpu() {
    clearTimeout(timer);
    if (!game || game.online || !cpuMustAct(game.state) || window.UI.current() !== 'battle' || window.Scenes.busy()) return;
    timer = setTimeout(async () => {
      if (!game || !cpuMustAct(game.state) || window.Scenes.busy()) return;
      if (document.querySelector('dialog[open]')) { scheduleCpu(); return; }   // カードを見ているあいだは待つ
      await wait(0);
      const s = game.state;
      if (cpuTurn !== s.turn) { cpuTurn = s.turn; cpuSteps = 0; }
      let action = null;
      const script = tutorialStep();
      if (script) { if (script.by === CPU) send(JSON.parse(JSON.stringify(script.make(s)))); return; }
      try { action = ++cpuSteps > 40 && !s.pending ? { type: 'end' } : E.chooseAction(s, CPU, lookup, profile()); }
      catch (e) { console.error(e); action = s.pending ? { type: 'choose', ids: s.pending.ids.slice(0, s.pending.min) } : { type: 'end' }; }
      if (action) send(action);
    }, game.state.pending ? 450 : 700);
  }

  /* ── 見せる ── */
  function badge(text, cls = '') { return el('span', { className: 'badge ' + cls, textContent: text }); }

  function peekCard(name, actions = []) {
    cardView(Store.cardOf(name)).then(view => {
      let close = () => {};
      const guide = game && game.tutorial ? ' coach' : '';
      const list = actions.map(a => button(a.label, () => { close(); a.run(); }, (a.primary ? 'primary wide' : 'wide') + guide));
      close = modal(view, ...list);
    });
  }

  // 捨て札（墓地）の一覧。押すと、そのカードの詳しい表示が開く
  function showTrash(seat) {
    const pl = game.state.players[seat], who = seat === ME ? _t('あなた') : foeLabel();
    const grid = pl.trash.length
      ? el('div', { className: 'trashgrid' }, ...[...pl.trash].reverse().map(c => miniCard(c.name, { className: 'choice', onclick: () => peekCard(c.name) })))
      : el('p', { className: 'small', textContent: _t('捨て札はまだありません。') });
    modal(el('h3', { textContent: _t('{a}の捨て札（{b}枚・新しい順）', { a: who, b: pl.trash.length }) }), grid);
  }

  function miniCard(name, props = {}) {
    const canvas = el('canvas', { width: 210, height: 293 });
    paintThumb(canvas, Store.cardOf(name));
    const b = el('button', { type: 'button', ...props }, canvas);
    b.setAttribute('aria-label', props.label || describe(Store.cardOf(name)));
    return b;
  }

  function unitNode(u, p) {
    const s = game.state, q = s.pending;
    const power = E.powerOf(s, u, lookup), base = lookup(u.name).power;
    const node = miniCard(u.name, { className: 'unit' + (u.tapped ? ' tapped' : ''), label: _t('{a}の {b} パワー{c}{d}', { a: p === ME ? _t('自分') : _t('相手'), b: u.name, c: power, d: u.tapped ? _t(' 横向き') : '' }) });
    node.dataset.id = String(u.id);
    node.append(badge(String(power), 'power' + (power > base ? ' up' : power < base ? ' down' : '')));
    // 虫眼鏡: 選ぶ操作の最中でも、いつでもこのカードの詳細を開ける
    const lens = el('span', { className: 'lens', role: 'button', tabIndex: 0, textContent: '🔍' });
    lens.setAttribute('aria-label', _t('{a} の詳細を見る', { a: u.name }));
    const openLens = e => { e.stopPropagation(); e.preventDefault(); peekCard(u.name); };
    lens.onclick = openLens;
    lens.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') openLens(e); };
    node.append(lens);
    const marks = [];
    if (u.frozenUntil >= s.turn) marks.push(_t('攻撃×'));
    if (u.silencedUntil >= s.turn) marks.push(_t('効果×'));
    if (u.guardUntil >= s.turn) marks.push(_t('守り'));
    if (u.shieldUntil >= s.turn) marks.push(_t('無効化'));
    if (marks.length) node.append(badge(marks.join(' '), 'marks'));

    // 聞かれている中から選ぶ
    if (q && q.p === ME && q.ids.includes(u.id)) {
      node.classList.add('can');
      if (picked.includes(u.id)) node.classList.add('picked');
      node.onclick = () => toggle(u.id);
    } else if (mode && mode.type === 'attack' && p === CPU && attackList(mode.id).includes(u.id)) {
      node.classList.add('can');
      node.append(badge(_t('狙える'), 'target'));
      node.onclick = () => send({ type: 'attack', id: mode.id, target: u.id });
    } else if (mode && mode.type === 'pitch' && p === ME) {
      node.classList.add('can');
      node.onclick = () => send({ type: 'pitch', card: mode.card, unit: u.id });
    } else {
      // 攻撃する相手を選んでいるあいだに、狙えない相手を押したとき
      if (mode && mode.type === 'attack' && p === CPU) {
        node.classList.add('locked');
        node.append(badge(_t('狙えない'), 'locked'));
        node.onclick = () => hint(_t('「{a}」は縦向きなので攻撃できません（攻撃したキャラとブロックしたキャラが、横向きになります）。', { a: u.name }));
        return node;
      }
      const ready = p === ME && myMain() && attackList(u.id).length > 0;
      if (ready) node.classList.add('ready');
      if (mode && mode.type === 'attack' && mode.id === u.id) node.classList.add('picked');
      node.onclick = () => peekCard(u.name, ready ? [{ label: _t('攻撃する'), primary: true, run: () => { mode = { type: 'attack', id: u.id }; render(); } }] : []);
    }
    return node;
  }

  const myMain = () => { const s = game.state; return s.winner === null && s.active === ME && !s.pending && !s.tasks.length; };
  const attackList = id => { const u = game.state.players[ME].field.find(x => x.id === id); return u ? E.attackTargets(game.state, u, lookup) : []; };

  function handNode(c) {
    const s = game.state;
    const plays = myMain() ? E.playable(s, lookup).filter(x => x.id === c.id) : [];
    const node = miniCard(c.name, { className: 'handcard' + (plays.length ? ' ready' : '') });
    node.dataset.id = String(c.id);
    node.append(badge(String(lookup(c.name).cost), 'cost'));
    if (mode && mode.type === 'pitch' && mode.card === c.id) node.classList.add('picked');
    const actions = [];
    for (const x of plays) actions.push({ label: x.alt ? _t('代わりの払い方で出す') : lookup(c.name).isSpell ? _t('使う') : _t('場に出す'), primary: !x.alt, run: () => send({ type: 'play', id: c.id, alt: x.alt }) });
    if (s.winner === null && s.active === ME && E.canPitch(s)) actions.push({ label: _t('捨てて、味方のパワー+2'), run: () => { mode = { type: 'pitch', card: c.id }; render(); } });
    node.onclick = () => peekCard(c.name, actions);
    return node;
  }

  function toggle(id) {
    const q = game.state.pending;
    if (!q) return;
    if (picked.includes(id)) picked = picked.filter(x => x !== id);
    else if (q.max === 1) picked = [id];
    else if (picked.length < q.max) picked.push(id);
    render();
  }

  /* ── いま何を求められているかの案内（見出し・関係するカード・説明・ボタン） ── */
  const POWER = u => E.powerOf(game.state, u, lookup);
  let hintTimer = 0;
  /** 押せないものを押したときなどの、ひとこと（数秒で消える） */
  function hint(text) {
    clearTimeout(hintTimer);
    $('prompt-hint').textContent = text;
    hintTimer = setTimeout(() => { $('prompt-hint').textContent = ''; }, 4000);
  }
  /** tone: 'you'（あなたが選ぶ）／'wait'（待つ）／'end'（終わり） */
  function head(tone, badgeText, title) {
    $('prompt-box').dataset.tone = tone;
    $('prompt-head').replaceChildren(el('span', { className: 'p-badge', textContent: badgeText }), el('b', { className: 'p-title', textContent: title }));
  }
  const ctx = (...nodes) => $('prompt-ctx').replaceChildren(...nodes);
  const ctxCard = (name, label) => el('div', { className: 'ctx-card' }, miniCard(name, { className: 'ctx-mini', label, onclick: () => peekCard(name) }), el('small', { textContent: label }), el('small', { className: 'ctx-more', textContent: _t('タップで詳しく') }));
  const arrow = text => el('span', { className: 'ctx-arrow', textContent: text });
  const target = text => el('span', { className: 'ctx-target', textContent: text });
  /** 「カード名: 説明」の形の文を、名前と説明に分ける */
  const splitText = t => { const i = t.indexOf(': '); return i > 0 && i < 24 ? [t.slice(0, i), t.slice(i + 2)] : ['', t]; };
  const PAY = { 'pay:discard': _t('手札を1枚捨てます'), 'pay:resource': _t('リソースを1つ使います'), 'pay:life': _t('ライフを1減らします'), 'pay:ally': _t('ほかの味方を1枚、捨て札に置きます') };
  /** 戦いの見込み（いまのパワーだけで見た結果） */
  const outcome = (pa, pd) => (pa > pd ? _t('勝てます（相手だけ倒れる）') : pa === pd ? _t('相打ちです（両方倒れる）') : _t('負けます（こちらだけ倒れる）'));

  function renderPrompt() {
    const s = game.state, q = s.pending, me = s.players[ME], foe = s.players[CPU];
    const text = $('prompt-text'), buttons = $('prompt-buttons'), choices = $('prompt-choices');
    buttons.replaceChildren(); choices.replaceChildren(); ctx();
    const add = (label, run, primary, disabled) => { const b = button(label, run, primary ? 'primary' : ''); b.disabled = !!disabled; buttons.append(b); };
    const cancelMode = label => add(label, () => { mode = null; render(); });

    if (s.winner !== null) {
      head('end', _t('おわり'), s.winner === ME ? _t('あなたの勝ちです！') : s.winner === CPU ? _t('{a}の勝ちです', { a: foeLabel() }) : _t('引き分けです'));
      text.textContent = game.online ? ratedText() : rewardText().trim();
      if (game.online) { add(_t('閉じる'), () => leaveOnline(true), true); add(_t('相手を通報する'), reportFoe); }
      else if (game.tutorial) add(_t('練習を終える'), () => { game = null; showBoard(); }, true);
      else add(_t('もう一度'), () => { game = null; save(); showBoard(); }, true);
      return;
    }

    if (sending) { head('wait', _t('待ち'), _t('送っています…')); text.textContent = ''; return; }

    if (q && q.p === ME) {
      if (q.kind === 'yesno') {
        const [name, what] = splitText(q.text);
        head('you', _t('あなたの選択'), name ? _t('「{a}」の効果を使いますか？', { a: name }) : _t('使いますか？'));
        if (name) ctx(ctxCard(name, _t('効果のカード')));
        const cost = PAY[q.why] ? `（${PAY[q.why]}${q.why === 'pay:resource' ? _t('。いま{a}つ', { a: me.res }) : ''}）` : '';
        text.textContent = window.CardText.line(what) + cost;
        add(_t('使う'), () => send({ type: 'choose', ids: [1] }), true);
        add(_t('使わない'), () => send({ type: 'choose', ids: [] }));
      } else if (q.kind === 'block') {
        const task = s.tasks[0];
        const atk = task && task.t === 'attack' ? E.findUnit(s, task.attacker) : null;
        const pa = atk ? POWER(atk.unit) : 0;
        const damage = atk && E.staticsOf(s, atk.unit, lookup).some(x => x.k === 'doubleAttack') ? 2 : 1;
        const pick = picked.length === 1 ? me.field.find(u => u.id === picked[0]) : null;
        head('you', _t('あなたの選択'), _t('ブロックしますか？'));
        if (atk) ctx(ctxCard(atk.unit.name, _t('{a}の攻撃 パワー{b}', { a: foeLabel(), b: pa })), arrow('→'), target(_t('あなたのライフ（{a}）', { a: me.life })));
        text.textContent = pick
          ? _t('{a}（パワー{b}）でブロックすると、{c}。ライフは減りません。', { a: pick.name, b: POWER(pick), c: outcome(POWER(pick), pa) })
          : _t('光っている自分のキャラを1枚押すと、そのキャラが代わりに戦います（ブロックしたキャラは横向きになります）。しないと、ライフが{a}減ります。', { a: damage });
        add(pick ? _t('{a} でブロックする', { a: pick.name }) : _t('ブロックするキャラを選ぶ'), () => send({ type: 'choose', ids: picked }), true, picked.length !== 1);
        add(_t('ブロックしない（ライフ -{a}）', { a: damage }), () => send({ type: 'choose', ids: [] }));
      } else if (q.kind === 'combat') {
        const task = s.tasks[0];
        const a = me.field.find(u => u.id === task.attacker), d = foe.field.find(u => u.id === task.target);
        if (mode && mode.type === 'pitch') {
          head('you', _t('あなたの選択'), _t('パワーを+2するキャラを選ぶ'));
          ctx(ctxCard(me.hand.find(c => c.id === mode.card)?.name || '', _t('捨てる手札')), arrow('→'), target(_t('光っている自分のキャラ')));
          text.textContent = _t('手札を1枚捨てて、選んだキャラのパワーをこのターンだけ+2します。');
          cancelMode(_t('やめる'));
        } else {
          head('you', _t('あなたの選択'), _t('戦う前に、強くしますか？'));
          if (a && d) ctx(ctxCard(a.name, _t('パワー{a}', { a: POWER(a) })), arrow('⚔'), ctxCard(d.name, _t('パワー{a}', { a: POWER(d) })));
          text.textContent = a && d
            ? _t('このまま戦うと、{a}。手札のカードを押して「捨てて、味方のパワー+2」を選ぶと、強くできます。', { a: outcome(POWER(a), POWER(d)) })
            : I18N.tpl(q.text);
          add(_t('このまま戦う'), () => send({ type: 'choose', ids: [] }), true);
        }
      } else {
        const [name, what] = splitText(q.text);
        const count = q.max > 1 ? _t('{a}枚', { a: q.min === q.max ? q.max : q.min + '〜' + q.max }) : '';
        head('you', _t('あなたの選択'), I18N.tpl(what));
        if (name) ctx(ctxCard(name, _t('効果のカード')));
        const onBoard = q.kind === 'target';
        text.textContent = (onBoard ? _t('光っている盤面のキャラを押して選びます。') : q.why === 'peek' ? _t('見たら「確認した」を押します。') : _t('下の光っているカードを押して選びます。'))
          + (count ? _t('（{a}選ぶ。選んだら「決定」）', { a: count }) : '');
        if (!onBoard) {
          const pool = new Map([...(q.shown || []), ...me.hand, ...me.trash].map(c => [c.id, c]));
          const list = q.why === 'peek' || q.shown ? (q.shown || []) : q.ids.map(id => pool.get(id)).filter(Boolean);
          choices.replaceChildren(...list.map(c => {
            const can = q.ids.includes(c.id);
            const node = miniCard(c.name, { className: 'choice' + (can ? ' can' : ' dim') + (picked.includes(c.id) ? ' picked' : '') });
            node.onclick = () => (can ? toggle(c.id) : peekCard(c.name));
            return el('div', {}, node, button(_t('くわしく'), () => peekCard(c.name), 'tiny'));
          }));
        }
        add(q.why === 'peek' ? _t('確認した') : picked.length ? _t('決定（{a}枚）', { a: picked.length }) : _t('決定'), () => send({ type: 'choose', ids: picked }), true, picked.length < q.min);
      }
      return;
    }

    if (cpuMustAct(s)) {
      // だれの番か・直前の動きは、盤面の中央（番の表示と記録）に任せる
      head('wait', _t('待ち'), q ? _t('{a}が選んでいます…', { a: foeLabel() }) : game.online ? _t('相手の番です…') : _t('CPU が考えています…'));
      text.textContent = '';
      return;
    }

    if (mode && mode.type === 'attack') {
      const a = me.field.find(u => u.id === mode.id);
      const list = attackList(mode.id), units = list.filter(x => x !== 'life').map(id => E.findUnit(s, id).unit);
      head('you', _t('あなたの選択'), _t('攻撃する相手を選ぶ'));
      ctx(ctxCard(a.name, _t('攻撃: パワー{a}', { a: POWER(a) })), arrow('→'), target(units.length ? _t('光っている相手') : _t('相手のライフ')));
      const names = units.map(u => _t('{a}（パワー{b}）', { a: u.name, b: POWER(u) })).join('・');
      const taunt = units.length && !list.includes('life');
      text.textContent = taunt ? _t('「{a}」から先に攻撃しなければなりません。光っているキャラを押します。', { a: units.map(u => u.name).join('」「') })
        : units.length ? _t('狙えるのは、光っている横向きの相手キャラ（{a}）か、相手のライフです。縦向きのキャラは狙えません。', { a: names })
        : foe.field.length ? _t('いま相手のキャラは全員縦向きなので、キャラは狙えません。狙えるのは相手のライフだけです。')
        : _t('相手の場にキャラがいません。狙えるのは相手のライフだけです。');
      if (list.includes('life')) add(_t('相手のライフを攻撃（いま{a}）', { a: foe.life }), () => send({ type: 'attack', id: mode.id, target: 'life' }), true);
      cancelMode(_t('やめる（選び直す）'));
    } else if (mode && mode.type === 'pitch') {
      head('you', _t('あなたの選択'), _t('パワーを+2するキャラを選ぶ'));
      ctx(ctxCard(me.hand.find(c => c.id === mode.card)?.name || '', _t('捨てる手札')), arrow('→'), target(_t('光っている自分のキャラ')));
      text.textContent = _t('手札を1枚捨てて、選んだキャラのパワーをこのターンだけ+2します。');
      cancelMode(_t('やめる'));
    } else {
      const plays = E.playable(s, lookup).length, attackers = me.field.filter(u => E.attackTargets(s, u, lookup).length).length;
      // ターン数・番・リソース・手札と場の数は盤面に出ているので、ここでは「いまできること」だけを言う
      head('you', _t('できること'), plays && attackers ? _t('手札を出す・キャラで攻撃する') : plays ? _t('手札を出す') : attackers ? _t('キャラで攻撃する') : _t('いまできることはありません'));
      const todo = [plays ? _t('出す・使う: 光っている手札（{a}枚）を押す', { a: plays }) : '', attackers ? _t('攻撃する: 光っている場のキャラ（{a}体）を押す', { a: attackers }) : ''].filter(Boolean);
      text.textContent = todo.length ? todo.join('　／　') + _t('。終わるときは「ターンを終える」。') : _t('「ターンを終える」を押します。');
      add(_t('ターンを終える'), () => send({ type: 'end' }), !todo.length);
    }
  }

  // リソースは宝石で見せる。残っているものは光り、使ったものは空（ふち）だけになる。使った瞬間はひと脈打つ
  const prevRes = {};
  function gems(seat, pl, mine) {
    const max = Math.max(pl.resMax ?? pl.res, pl.res), prev = prevRes[seat] ?? pl.res;
    prevRes[seat] = pl.res;
    const out = [];
    if (!mine && pl.res <= 0) return out;
    if (!mine) out.push(el('small', { className: 'gem-label', textContent: _t('余り') }));
    if (max === 0) out.push(el('small', { className: 'gem-label', textContent: _t('リソースなし') }));
    for (let i = 0; i < max; i++) {
      const on = i < pl.res;
      out.push(el('i', { className: 'gem' + (on ? '' : ' spent') + (!on && i < prev ? ' just' : '') }));
    }
    return out;
  }

  // ライフはハートで見せる。残りは赤、減った分は空（ふち）だけ。減った・増えた瞬間はひと脈打つ
  const LIFE_START = 5;
  let prevLife = {};
  function lifePips(seat, pl) {
    const life = Math.max(0, pl.life), prev = prevLife[seat] ?? life;
    // 場面の窓が出ているあいだは覚え直さない（窓が閉じてから、変化の動きが見えるように）
    if (!window.Scenes.busy()) prevLife[seat] = life;
    const max = Math.max(LIFE_START, life, prev);
    return {
      life, changed: life < prev ? 'down' : life > prev ? 'up' : '',
      nodes: Array.from({ length: max }, (_, i) => el('i', { className: 'pip' + (i < life ? '' : ' lost') + (i >= life && i < prev ? ' just' : i < life && i >= prev ? ' gain' : '') })),
    };
  }

  // 相手の手札は、裏向きのカードを扇の形に並べ、枚数を札で添える
  const FAN_MAX = 10;
  function foeHand(count) {
    const n = Math.min(count, FAN_MAX), step = n > 1 ? Math.min(7, 36 / (n - 1)) : 0;
    const cards = Array.from({ length: n }, (_, i) => {
      const t = i - (n - 1) / 2, c = el('span', { className: 'cardback' });
      c.style.transform = `translateY(${(Math.abs(t) * Math.abs(t) * 0.5).toFixed(1)}px) rotate(${(t * step).toFixed(1)}deg)`;
      return c;
    });
    return [el('span', { className: 'fan' + (n > 7 ? ' tight' : '') }, ...cards), el('span', { className: 'handnum' + (count ? '' : ' none') }, _t('手札 '), el('b', { textContent: String(count) }), _t('枚'))];
  }

  // 攻撃・ブロック・戦いの向きを、盤面の上に矢印で描く（赤＝攻撃、青＝ブロック、点線＝これから選べる先）
  function drawArrows() {
    const svg = $('arrows'), board = $('battle-board');
    if (!svg || !game || board.hidden) return;
    const s = game.state, bb = board.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${bb.width} ${bb.height}`);
    const unitEl = id => board.querySelector(`.field-row [data-id="${id}"]`);
    const rectOf = node => { const r = node.getBoundingClientRect(); return { x: r.left - bb.left, y: r.top - bb.top, w: r.width, h: r.height }; };
    const lines = [];
    const add = (from, to, cls, label) => {
      if (!from || !to) return;
      const a = rectOf(from), b = rectOf(to), down = (b.y + b.h / 2) > (a.y + a.h / 2);
      const x1 = a.x + a.w / 2, y1 = down ? a.y + a.h : a.y, x2 = b.x + b.w / 2, y2 = down ? b.y : b.y + b.h;
      const my = (y1 + y2) / 2, bend = (x2 - x1) * 0.25;
      lines.push({ d: `M${x1},${y1} C${x1 + bend},${my} ${x2 - bend},${my} ${x2},${y2}`, cls, label, lx: (x1 + x2) / 2, ly: my });
    };
    const task = s.tasks && s.tasks[0] && s.tasks[0].t === 'attack' ? s.tasks[0] : null;
    if (mode && mode.type === 'attack') {
      const from = unitEl(mode.id);
      for (const t of attackList(mode.id)) add(from, t === 'life' ? $('foe-lifebox') : unitEl(t), 'aim', t === 'life' ? _t('ライフ') : '');
    } else if (task) {
      const atkNode = unitEl(task.attacker);
      const mineAtk = !!(atkNode && $('my-field').contains(atkNode));
      const lifeBar = $(mineAtk ? 'foe-lifebox' : 'my-lifebox');
      const pickedNode = s.pending && s.pending.kind === 'block' && picked.length === 1 ? unitEl(picked[0]) : null;
      if (task.target === 'life') add(atkNode, lifeBar, pickedNode ? 'atk dim' : 'atk', pickedNode ? '' : _t('攻撃'));
      else add(atkNode, unitEl(task.target), task.blocked ? 'blk' : 'atk', task.blocked ? _t('🛡 ブロック') : _t('攻撃'));
      if (pickedNode) add(atkNode, pickedNode, 'blk', _t('🛡 ブロック'));
    }
    const ns = 'http://www.w3.org/2000/svg';
    const defs = `<defs>${['atk', 'blk', 'aim'].map(c => `<marker id="ah-${c}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ah ${c}"/></marker>`).join('')}</defs>`;
    svg.innerHTML = defs;
    for (const l of lines) {
      const base = l.cls.split(' ')[0];
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', l.d); path.setAttribute('class', 'arrow ' + l.cls); path.setAttribute('marker-end', `url(#ah-${base})`);
      svg.appendChild(path);
      if (l.label) {
        const t = document.createElementNS(ns, 'text');
        t.setAttribute('x', l.lx); t.setAttribute('y', l.ly); t.setAttribute('class', 'arrow-label ' + base); t.textContent = l.label;
        svg.appendChild(t);
      }
    }
  }
  window.addEventListener('resize', () => requestAnimationFrame(drawArrows));

  function render() {
    if (!game) return;
    const s = game.state, me = s.players[ME], foe = s.players[CPU];
    // ターン数と、だれの番かは、ここ1か所にだけ出す
    $('turn-label').replaceChildren(el('span', { className: 'turn-n', textContent: _t('{a}ターン目', { a: s.turn }) }), el('b', { className: 'turn-who', textContent: s.winner !== null ? _t('対戦終了') : s.active === ME ? _t('あなたの番') : _t('{a}の番', { a: foeLabel() }) }));
    $('turn-label').className = 'turn ' + (s.winner !== null ? 't-end' : s.active === ME ? 't-me' : 't-foe');
    // 盤面の見せ方を、いまの場面に合わせる（攻撃の相手を選ぶあいだは、手札を暗くして、狙えるものだけを強く光らせる）
    const pending = s.pending && s.pending.p === ME ? s.pending.kind : '';
    $('battle-board').dataset.mode = mode ? mode.type : pending;
    for (const [seat, pl, prefix] of [[CPU, foe, 'foe'], [ME, me, 'my']]) {
      const lp = lifePips(seat, pl);
      $(prefix + '-pips').replaceChildren(...lp.nodes);
      $(prefix + '-life').textContent = String(lp.life);
      $(prefix + '-lifebox').className = 'life' + (lp.changed ? ' ' + lp.changed : '') + (lp.life <= 2 ? ' low' : '');
      $(prefix + '-lifebox').setAttribute('aria-label', _t('{a}のライフ {b}', { a: seat === ME ? _t('あなた') : foeLabel(), b: lp.life }));
      $(prefix + '-info').replaceChildren(el('span', { className: 'stat', textContent: _t('山札 {a}', { a: pl.deck.length }) }), button(_t('捨て札 {a}', { a: pl.trash.length }), () => showTrash(seat), 'trashbtn stat'));
      // 自分の番はリソース、相手の番の間は「余り」（「リソースを1つ使ってよい」の効果に使える）
      $(prefix + '-res').replaceChildren(...gems(seat, pl, s.active === seat));
      const slots = Array.from({ length: 5 }, (_, i) => (pl.field[i] ? unitNode(pl.field[i], seat) : el('span', { className: 'emptyslot' })));
      $(prefix + '-field').replaceChildren(...slots);
    }
    $('foe-name').textContent = game.online ? (game.foeName || '') : `${game.foeName || ''}・${LEVELS[game.level || 'normal'].label}`;
    $('my-hand').replaceChildren(...me.hand.map(handNode));
    $('foe-hand').replaceChildren(...foeHand(foe.hand.length));
    $('foe-hand').setAttribute('aria-label', _t('{a}の手札 {b}枚', { a: foeLabel(), b: foe.hand.length }));
    // 「◯ターン目」の行は上の番の表示と重なるので、ここには出さない（「記録」には残る）
    const last = s.log.filter(l => !(l.head && l.head.kind === 'turn')).slice(-2);
    $('battle-log').replaceChildren(...last.map(l => el('li', { textContent: (l.p === null ? '' : l.p === ME ? _t('あなた: ') : foeLabel() + ': ') + I18N.tpl(l.text) })));
    renderPrompt();
    requestAnimationFrame(drawArrows);
    renderCoach();
    scheduleCpu();
  }

  $('battle-foe').onchange = renderFoe;
  for (const b of $('battle-level').children) b.onclick = () => { level = b.dataset.level; keep(LEVEL_KEY, level); renderFoe(); };
  for (const b of $('battle-mode').children) b.onclick = () => { keep(MODE_KEY, b.dataset.mode); $('online-msg').textContent = ''; renderMode(); };
  $('battle-start').onclick = () => start($('battle-mine').value, $('battle-foe').value);
  $('battle-resume').onclick = () => { game = load(); mode = null; picked = []; showBoard(); };
  $('log-all').onclick = () => modal(el('ol', { className: 'logfull' }, ...game.state.log.map(l => el('li', { textContent: (l.p === null ? '' : l.p === ME ? _t('あなた: ') : foeLabel() + ': ') + I18N.tpl(l.text) }))));
  $('battle-tutorial').onclick = startTutorial;
  $('online-create').onclick = () => enterOnline(() => window.Online.create(pickDeck($('battle-mine').value), myName()));
  $('online-join').onclick = () => {
    const code = $('online-code').value.normalize('NFKC').replace(/\D/g, '');
    if (code.length !== 6) { onlineMsg(_t('合言葉は、数字6桁です。')); return; }
    enterOnline(() => window.Online.join(code, pickDeck($('battle-mine').value), myName()));
  };
  $('online-resume').onclick = () => enterOnline(() => window.Online.resume());
  $('online-name').value = pref(NAME_KEY, '');
  $('online-rank').onclick = () => enterOnline(() => window.Online.rank(pickDeck($('battle-mine').value), myName()));
  $('online-stats').onclick = showStats;
  $('online-ranking').onclick = showRanking;
  $('online-login').onclick = startLogin;
  showAccount(false);
  const stopWaiting = () => { if (window.Online.searching()) window.Online.rankLeave(); else window.Online.cancel(); leaveOnline(true); };
  $('online-cancel').onclick = stopWaiting;
  // 相手が見つからないとき: CPU と対戦する（上で選んである CPU のデッキと強さ。レートは変わらない）
  $('online-cpu').onclick = () => { stopWaiting(); start($('battle-mine').value, $('battle-foe').value); };
  $('battle-quit').onclick = () => {
    // 練習は保存しないので、やめたら終わり（中断した本物の対戦は残る）
    if (game && game.tutorial) { clearTimeout(timer); game = null; showBoard(); return; }
    if (game && game.online) {
      if (game.state.winner !== null) { leaveOnline(true); return; }
      let shut = () => {};
      shut = modal(el('p', { textContent: _t('対戦をどうしますか？（画面を閉じても、対戦は続きます。「オンラインの対戦に戻る」で戻れます）') }),
        button(_t('画面を閉じる'), () => { shut(); leaveOnline(false); }, 'wide'),
        button(_t('投了する'), () => { shut(); send({ type: 'concede' }); }, 'wide danger'),
        button(_t('相手を通報する'), () => { shut(); reportFoe(); }, 'wide'));
      return;
    }
    if (!game || game.state.winner !== null) { game = null; save(); showBoard(); return; }
    let close = () => {};
    close = modal(el('p', { textContent: _t('対戦をどうしますか？') }),
      button(_t('中断して、あとで続ける'), () => { close(); clearTimeout(timer); game = null; showBoard(); }, 'wide'),
      button(_t('投了する'), () => { close(); send({ type: 'concede', p: ME }); }, 'wide danger'));
  };

  let stopCount = () => {};   // いま相手を探している人の数を聞くのを止める
  window.Battle = true;
  window.BattleView = {
    show(deckId) {
      if (deckId) wantDeck = deckId;
      showBoard();
      stopCount(); stopCount = window.Online.watchWaiting();   // ランクの欄と、相手を探している画面に人数を出す
    },
    leave() { clearTimeout(timer); window.Scenes.clear(); document.body.classList.remove('in-battle'); stopCount(); stopCount = () => {}; },
    /* 「じぶん」の画面から使う */
    stats: showStats,
    /** 自分の順位の箱（「じぶん」の画面でも同じ見た目に） */
    rankCard,
    /** ログイン・ログアウト・記録を消したあとに、ランクの欄を読み直す */
    refreshAccount: () => { board.at = 0; return showAccount(true); },
    /** 対戦の画面のランクの欄を開く（login なら、ログインのボタンも出す） */
    openRank(login) {
      keep(MODE_KEY, 'rank');
      if (location.hash !== '#battle') location.hash = 'battle'; else showBoard();
      if (login) setTimeout(() => { if (!signedIn) startLogin(); }, 0);
    },
  };
})();
