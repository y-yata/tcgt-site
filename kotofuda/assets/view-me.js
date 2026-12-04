// 「じぶん」の画面（docs/kotofuda-plan.md §14）。あちこちにある「自分のこと」を1か所に集める。
// 入口は上の丸いボタン。数・レア度・ランク・控え・設定・アカウント。サーバーは増やさない（ランクは今の kotofuda-ranking を読むだけ）。
(function () {
  const { $, el, download, register } = window.UI;
  const Store = window.Store, Transfer = window.Transfer;
  const NAME_KEY = 'kotofuda.online.name';   // 対戦の画面の「相手に見せる名前」と同じ
  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR'];
  const RARE_COLOR = { N: '#b9b3a6', R: '#6f9bd6', SR: '#a46ad1', SSR: '#3db4ff', UR: '#f0a800' };
  const OLD_DAYS = 30;     // 控えがこれより古いと注意を出す
  const NUDGE_CARDS = 10;  // これより少ないうちは、控えの点を出さない
  const DAY = 86400000;

  const pref = key => { try { return localStorage.getItem(key) || ''; } catch (e) { return ''; } };
  const keep = (key, v) => { try { localStorage.setItem(key, v); } catch (e) { /* 保存できなくても遊べる */ } };
  const myName = () => pref(NAME_KEY);
  let account = { known: false, inside: false, email: '' };

  /* ── 控え ── */
  const daysSince = t => Math.floor((Date.now() - t) / DAY);
  /** 控えを促すか: カードがある程度あって、控えたことがないか古い */
  const backupStale = () => Store.cards().length >= NUDGE_CARDS && (!Store.backedUp() || daysSince(Store.backedUp()) >= OLD_DAYS);
  function renderBackup() {
    const t = Store.backedUp();
    const d = t && new Date(t);
    $('me-backup-last').textContent = t ? _t('最後に控えた日: {date}（{ago}）', { date: d.toLocaleDateString(I18N.lang, { month: 'long', day: 'numeric' }), ago: daysSince(t) ? _t('{n}日前', { n: daysSince(t) }) : _t('今日') }) : _t('まだ控えていません。');
    $('me-backup-warn').hidden = !backupStale();
    $('me-backup-warn').textContent = t ? _t('最後に控えてから {n} 日たっています。そのあと増えたカードは、控えに入っていません。', { n: daysSince(t) }) : _t('まだ一度も控えていません。ブラウザのデータが消えると、カードもなくなります。');
  }
  const say = text => { $('transfer-status').textContent = text; };
  $('code-make').onclick = () => {
    if (!Store.cards().length) { say(_t('まだカードがありません。')); return; }
    $('code-out').value = Transfer.encode(Store.cards(), Store.decks(), Store.gold(), Store.missionState());
    $('code-out').hidden = false; $('code-tools').hidden = false;
    say(_t('カード{a}枚とデッキ{b}個のコードです。コピーするか、ファイルに保存して控えてください。', { a: Store.cards().length, b: Store.decks().length }));
  };
  // コピーか保存をしたら「控えた」と覚える（作っただけでは覚えない）
  $('code-copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('code-out').value); Store.markBackedUp(); say(_t('コピーしました。メモなどに貼って残してください。')); }
    catch (e) { $('code-out').select(); say(_t('コピーできませんでした。文字を選んでコピーしてください。')); }
  };
  $('code-save').onclick = () => { download(new Blob([$('code-out').value], { type: 'text/plain' }), 'kotofuda-cards.txt'); Store.markBackedUp(); say(_t('ファイルに保存しました。')); };

  function apply(result) {
    const { added, decks } = Store.merge(result.cards, result.decks, result.looks, result.gold, result.mission, result.favs || []);
    say(_t('読み込みました: 新しいカード{a}枚・デッキ{b}個', { a: added, b: decks }) + (result.skipped ? _t('（読めなかったもの {n}件）', { n: result.skipped }) : '') + _t('。もう持っているカードはそのままです。'));
  }
  $('code-load').onclick = () => {
    try { apply(Transfer.decode($('code-in').value)); $('code-in').value = ''; }
    catch (e) { say(e.message); }
  };
  $('file-load').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 80 * 1024 * 1024) { say(_t('ファイルが大きすぎます。')); return; }
    say(_t('読み込んでいます…'));
    try {
      apply(/\.zip$/i.test(file.name) ? await Transfer.readZip(await file.arrayBuffer()) : Transfer.decode(await file.text()));
    } catch (err) { say(err.message || _t('読み込めませんでした。')); }
  };

  /* ── 数とレア度 ── */
  function renderCounts() {
    const cards = Store.cards();
    $('me-cards').textContent = String(cards.length);
    $('me-words').textContent = String(cards.filter(c => c.src === 'word').length);
    $('me-decks').textContent = String(Store.decks().length);
    $('me-gold').textContent = String(Store.gold());
    const count = Object.fromEntries(RARITIES.map(r => [r, 0]));
    for (const c of cards) count[Store.cardOf(c.name).rarity]++;
    $('me-rare-box').hidden = !cards.length;
    $('me-rarebar').replaceChildren(...RARITIES.filter(r => count[r]).map(r => { const i = el('i'); i.style.flex = String(count[r]); i.style.background = RARE_COLOR[r]; return i; }));
    $('me-rarelegend').replaceChildren(...RARITIES.map(r => { const m = el('em'); m.style.background = RARE_COLOR[r]; return el('span', {}, m, `${r} ${count[r]}`); }));
  }

  /* ── 上の飾り: お気に入りのカード（新しく付けた順）。足りない分は、見た目のレア度が高い順で埋めて5枚 ── */
  // まだカードが無い人には、見本の言葉のカードを薄く出す
  const SAMPLE = ['さくら', 'ほしぞら', 'いなずま', 'こおり', 'たいよう'];
  const FAN = 5;
  let fanKey = '';
  function renderFan() {
    const owned = Store.cards();
    const rank = c => RARITIES.indexOf(window.UI.lookRarity(Store.cardOf(c.name)));
    // 同じレア度なら、キャラを先に（呪文は光や炎の背景だけなので、飾りとしては弱い）
    const chara = c => (Store.cardOf(c.name).isSpell ? 0 : 1);
    const favs = Store.favorites().slice(0, FAN);
    const rest = owned.filter(c => !c.fav).sort((a, b) => rank(b) - rank(a) || chara(b) - chara(a) || b.at - a.at);
    const picks = owned.length
      ? favs.concat(rest).slice(0, FAN).map(c => Store.cardOf(c.name))
      : SAMPLE.map(w => Store.cardOf(w));
    $('me-fanhint').hidden = !owned.length || favs.length > 0;
    const key = (owned.length ? '' : 'sample:') + picks.map(c => c.name + Store.lookOf(c.name)).join('|');
    $('me-banner').classList.toggle('sample', !owned.length);
    if (key === fanKey) return;
    fanKey = key;
    // 真ん中にいちばん良いカード、その両側に次のカード（左から 4番目・2番目・1番目・3番目・5番目）
    const order = [3, 1, 0, 2, 4].filter(i => i < picks.length);
    const slots = order.map((i, pos) => {
      const card = picks[i];
      const canvas = el('canvas', { width: 210, height: 293 });
      const off = pos - (order.length - 1) / 2;
      // 位置（.fancard）と、ゆらぎ（.bob）と、光の筋（.shine）を別の層にする（transform がぶつからないように）
      const box = el('div', { className: 'fancard', dataset: { r: window.UI.lookRarity(card) } },
        el('div', { className: 'bob' }, canvas, el('i', { className: 'shine' }), el('i', { className: 'glare' })));
      box.style.setProperty('--off', String(off));
      box.style.zIndex = String(10 - Math.abs(Math.round(off * 2)));
      return { box, painted: window.UI.paintThumb(canvas, card) };
    });
    // 絵が描けてから出す（枠だけが先に見えないように）
    const key0 = fanKey;
    Promise.all(slots.map(x => x.painted)).catch(() => {}).then(() => {
      if (fanKey !== key0) return;
      $('me-fan').replaceChildren(...slots.map(x => x.box));
    });
  }

  /* ── 扇の動き: カーソル（指）に合わせて、近いカードが持ち上がり、光がカーソルを追い、扇が傾く。
        下へ送ると奥へ下がる（試し） ── */
  let motion = null;
  function startMotion() {
    if (motion || window.UI.reducedMotion()) return;
    const banner = $('me-banner');
    let tx = 0, ty = 0, gx = 0, gy = 0, px = -1e4, py = -1e4, frame = 0;
    const lifts = new WeakMap();   // カードごとの今の持ち上がり（0〜1）
    const tick = () => {
      frame = 0;
      let moving = false;
      // 目標へ少しずつ寄せる（急に跳ねないように）
      tx += (gx - tx) * 0.12; ty += (gy - ty) * 0.12;
      if (Math.abs(gx - tx) > 0.002 || Math.abs(gy - ty) > 0.002) moving = true;
      banner.style.setProperty('--tx', tx.toFixed(3));
      banner.style.setProperty('--ty', ty.toFixed(3));
      banner.style.setProperty('--sy', Math.min(1, window.scrollY / 240).toFixed(3));
      const area = banner.getBoundingClientRect();
      const inside = px > area.left - 20 && px < area.right + 20 && py > area.top - 20 && py < area.bottom + 30;
      for (const card of $('me-fan').children) {
        const r = card.getBoundingClientRect();
        const d = (px - (r.left + r.width / 2)) / (r.width * 0.75);
        const goal = inside ? Math.exp(-d * d) : 0;
        let now = lifts.get(card) || 0;
        now += (goal - now) * 0.18;
        if (Math.abs(goal - now) > 0.003) moving = true;
        lifts.set(card, now);
        card.style.setProperty('--lift', now.toFixed(3));
        card.style.setProperty('--mx', `${Math.round(((px - r.left) / r.width) * 100)}%`);
        card.style.setProperty('--my', `${Math.round(((py - r.top) / r.height) * 100)}%`);
        card.classList.toggle('up', now > 0.5);
      }
      if (moving) frame = requestAnimationFrame(tick);
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const onMove = e => {
      px = e.clientX; py = e.clientY;
      gx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth) * 2 - 1));
      gy = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight) * 2 - 1));
      kick();
    };
    const onLeave = () => { gx = 0; gy = 0; px = py = -1e4; kick(); };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('scroll', kick, { passive: true });
    motion = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('scroll', kick);
      if (frame) cancelAnimationFrame(frame);
    };
    kick();
  }
  function stopMotion() { if (motion) { motion(); motion = null; } }

  /* ── 名前・ログイン ── */
  function renderWho() {
    const name = myName();
    const face = name ? [...name][0] : '？';
    $('me-face').textContent = face; $('me-chip-face').textContent = face;
    $('me-name').textContent = name || (account.inside ? _t('ななし') : _t('ゲスト'));
    const sync = window.Sync ? window.Sync.status() : 'off';
    $('me-who').textContent = !account.inside ? _t('ログインなし・カードはこの端末に保存')
      : { ok: _t('ログイン中・カードはアカウントに保存'), busy: _t('ログイン中・カードを合わせています…'), error: _t('ログイン中・カードを送れませんでした（あとでまた試します）') }[sync] || _t('ログイン中');
    $('me-account').hidden = !account.inside;
    $('me-login-line').textContent = account.inside ? _t('ログイン中: {x}', { x: account.email || _t('Google か Apple') }) : '';
    $('me-rank-in').hidden = !account.inside; $('me-rank-out').hidden = account.inside;
    if (document.activeElement !== $('me-name-in')) $('me-name-in').value = name;
  }
  async function loadAccount() {
    if (!window.Online.known()) { account = { known: true, inside: false, email: '' }; renderWho(); return; }
    const a = await window.Online.account();
    account = { known: true, inside: a.ok && !a.anonymous, email: (a.ok && a.email) || '' };
    renderWho();
  }
  async function loadRank() {
    $('me-rank').replaceChildren(el('span', { className: 'small', textContent: _t('読み込んでいます…') }));
    const p = await window.Online.ranking();
    if (!p.ok) { $('me-rank').replaceChildren(el('span', { className: 'small', textContent: _t('ランキングを読み込めませんでした。') })); return; }
    $('me-rank').classList.toggle('has', !!p.me);
    $('me-rank').replaceChildren(...(p.me
      ? window.BattleView.rankCard(p.me, p.total)
      : [el('span', { textContent: account.inside ? _t('ランクマッチで1戦すると、順位がつきます（レートは 1500 から）。') : _t('いま {n}人が載っています。ログインして1戦すると、あなたの順位とレートが出ます。', { n: p.total }) })]));
  }
  $('me-name-in').onchange = () => {
    const n = $('me-name-in').value.normalize('NFKC').trim().slice(0, 12);
    keep(NAME_KEY, n); $('me-name-in').value = n;
    if ($('online-name')) $('online-name').value = n;   // 対戦の画面の欄もそろえる
    renderWho();
    $('me-msg').textContent = _t('名前を変えました。次の対戦から使います。');
  };
  $('me-login').onclick = () => window.BattleView.openRank(true);
  $('me-rank-open').onclick = () => window.BattleView.openRank(false);
  $('me-rank-go').onclick = () => window.BattleView.openRank(false);
  $('me-stats').onclick = () => window.BattleView.stats();
  $('me-logout').onclick = async () => {
    await window.Online.logout();
    $('me-msg').textContent = _t('ログアウトしました。');
    await window.BattleView.refreshAccount();
    await loadAccount(); loadRank();
  };
  if (window.Sync) window.Sync.watch(() => { if (account.known) renderWho(); });
  $('me-forget').onclick = async () => {
    if (!confirm(_t('ランクマッチのレート・戦績、相手に見せる名前、アカウントに預けたカードとデッキを、サーバーから消します。元に戻せません（この端末のカードとデッキは残ります）。よろしいですか？'))) return;
    $('me-forget').disabled = true;
    const r = await window.Online.forget();
    $('me-forget').disabled = false;
    $('me-msg').textContent = r.ok ? _t('サーバーのデータを消しました。') : I18N.tpl(r.message);
    if (r.ok) { if (window.Sync) await window.Sync.stop(); window.BattleView.refreshAccount(); loadRank(); }
  };

  /* ── アプリの紹介（いちばん下） ── */
  $('me-promo').append(window.UI.tcgtCard(_t('カードとデッキは、「カード」「デッキ」の画面から ZIP にしてアプリへ。紙のカードゲームの対戦も記録して、勝率や相性をまとめて見られます。'), { compact: true }));

  /* ── 設定 ── */
  $('me-auto').onchange = () => window.Scenes.setAuto($('me-auto').checked);
  $('me-skip').onchange = () => window.Opening.setSkipped($('me-skip').checked);

  /* ── 上の入口 ── */
  function chip() {
    $('me-chip-dot').hidden = !backupStale();
    const name = myName();
    $('me-chip-face').textContent = name ? [...name][0] : '？';
  }

  function render() {
    renderFan(); renderCounts(); renderBackup(); renderWho();
    $('me-auto').checked = window.Scenes.auto();
    $('me-skip').checked = window.Opening.skipped();
  }
  Store.subscribe(() => { chip(); if (window.UI.current() === 'me') { renderFan(); renderCounts(); renderBackup(); } });
  chip();
  let stopWaiting = () => {};   // いま相手を探している人の数を聞くのを止める
  register('me', {
    show() {
      $('me-msg').textContent = ''; say('');
      render();
      loadAccount().then(loadRank);
      startMotion();
      stopWaiting = window.Online.watchWaiting();
    },
    leave() { stopMotion(); stopWaiting(); stopWaiting = () => {}; },
  });
})();
