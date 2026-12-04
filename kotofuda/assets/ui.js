// 画面の共通の部品（要素づくり・カードの絵・拡大表示・タブの切り替え）
(function () {
  const $ = id => document.getElementById(id);

  function el(tag, props = {}, ...children) {
    const { dataset, ...rest } = props;
    const node = Object.assign(document.createElement(tag), rest);
    if (dataset) Object.assign(node.dataset, dataset);
    node.append(...children.filter(x => x !== null && x !== undefined && x !== false));
    return node;
  }
  /**
   * 表計算の絞り込みのような、押して ✓ を付け外しする選択肢の並び（いくつでも選べる。何も選ばなければ「すべて」）。
   * groups: [{ key, label, opts: [{ v, t, dot? }] }]。返り値: { has(key, v), active(), clear() }
   */
  function chipFilter(host, groups, onChange, toggleIn = null) {
    const on = Object.fromEntries(groups.map(g => [g.key, new Set()]));
    const clear = el('button', { type: 'button', className: 'chipclear', textContent: _t('外す'), hidden: true });
    // たたむボタン（toggleIn の中に置く）。ふだんは閉じて、選んでいる数だけ見せる
    const badge = el('b', { className: 'chipcount', hidden: true });
    const toggle = el('button', { type: 'button', className: 'chiptoggle' }, el('span', { textContent: _t('絞り込み') }), badge);
    host.id = host.id || 'chipf-' + Math.random().toString(36).slice(2, 7);
    toggle.setAttribute('aria-controls', host.id);
    const open = v => { host.hidden = !v; toggle.setAttribute('aria-expanded', String(v)); };
    toggle.onclick = () => open(host.hidden);
    if (toggleIn) { toggleIn.append(toggle); open(false); }
    const paint = () => {
      const n = Object.values(on).reduce((a, x) => a + x.size, 0);
      clear.hidden = !n;
      badge.hidden = !n; badge.textContent = String(n);
      toggle.classList.toggle('active', n > 0);
      host.classList.toggle('active', n > 0);
    };
    const rows = groups.map(g => {
      const chips = g.opts.map(o => {
        const b = el('button', { type: 'button', className: 'chip' },
          o.dot ? el('i', { className: 'chipdot', style: `background:${o.dot}` }) : null, el('span', { textContent: o.t }));
        b.setAttribute('aria-pressed', 'false');
        b.onclick = () => {
          const set = on[g.key];
          if (set.has(o.v)) set.delete(o.v); else set.add(o.v);
          b.setAttribute('aria-pressed', String(set.has(o.v)));
          paint(); onChange();
        };
        return b;
      });
      const row = el('div', { className: 'chiprow k-' + g.key, role: 'group' }, el('span', { className: 'chiplabel', textContent: g.label }), el('div', { className: 'chips' }, ...chips));
      row.setAttribute('aria-label', g.label);
      return row;
    });
    clear.onclick = () => {
      Object.values(on).forEach(x => x.clear());
      host.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false'));
      paint(); onChange();
    };
    host.replaceChildren(...rows, clear);
    return {
      has: (key, v) => !on[key].size || on[key].has(v),
      active: () => Object.values(on).some(x => x.size),
      clear() { Object.values(on).forEach(x => x.clear()); host.querySelectorAll('.chip').forEach(b => b.setAttribute('aria-pressed', 'false')); paint(); },
    };
  }
  /** カードの絞り込みでいつも使う選択肢 */
  const CHIP_GROUPS = {
    rarity: { key: 'rarity', label: _t('レア度'), opts: [
      { v: 'N', t: 'N', dot: '#b9bcc4' }, { v: 'R', t: 'R', dot: '#5b6372' }, { v: 'SR', t: 'SR', dot: '#d6a531' },
      { v: 'SSR', t: 'SSR', dot: 'linear-gradient(135deg,#ffe27a,#ff8bd0,#7ad7ff)' }, { v: 'UR', t: 'UR', dot: 'linear-gradient(135deg,#0c0a06,#ffe9a0 45%,#b8861b 60%,#0c0a06)' }] },
    cost: { key: 'cost', label: _t('コスト'), opts: [{ v: 1, t: '1' }, { v: 2, t: '2' }, { v: 3, t: '3' }] },
    color: { key: 'color', label: _t('色'), opts: [
      { v: '火', t: _t('火'), dot: '#d2553a' }, { v: '氷', t: _t('氷'), dot: '#3a8fd2' }, { v: '雷', t: _t('雷'), dot: '#c9a21a' }, { v: '光', t: _t('光'), dot: '#8a63d6' }] },
    kind: { key: 'kind', label: _t('種類'), opts: [{ v: 'chara', t: _t('キャラ') }, { v: 'spell', t: _t('呪文') }] },
  };
  /** 選択肢に合うカードか */
  const chipMatch = (f, c) => f.has('rarity', c.rarity) && f.has('cost', c.cost) && f.has('color', c.el.item.label) && f.has('kind', c.isSpell ? 'spell' : 'chara');
  /**
   * アプリ「TCG-T」の紹介（ZIP を書き出すところに、さりげなく置く）。
   * lead は見出しの下の一文。compact なら一行に詰める
   */
  const TCGT = { about: 'https://aiyabane.com/tcg-t/', ios: 'https://apps.apple.com/jp/app/id6814529505', android: 'https://play.google.com/store/apps/details?id=com.tcgt.app&hl=ja' };
  function tcgtCard(lead, { compact = false } = {}) {
    const ext = (href, text, cls = '') => el('a', { href, textContent: text, target: '_blank', rel: 'noopener', className: cls });
    const icon = el('img', { className: 'tcgticon', src: 'assets/tcgt-icon.webp', alt: '', width: 44, height: 44, loading: 'lazy' });
    // できること（配信中の版にあるものだけ）。押すと、その機能のガイドへ
    const G = 'https://aiyabane.com/tcg-t/guide/';
    const feats = [[_t('一人回し'), G + 'solo/'], [_t('対戦の記録'), G + 'records/'], [_t('勝率のダッシュボード'), G + 'records/#dashboard'], [_t('相性表'), G + 'records/#matrix']];
    return el('aside', { className: 'tcgtcard' + (compact ? ' compact' : '') }, icon,
      el('div', { className: 'tcgtbody' },
        el('p', { className: 'tcgthead' }, el('b', { textContent: 'TCG-T' }), el('span', { textContent: _t('カードゲームのアプリ（iPhone・Android）') })),
        el('p', { className: 'tcgtlead', textContent: lead }),
        el('ul', { className: 'tcgtfeats' }, ...feats.map(([t, href]) => el('li', {}, ext(href, t)))),
        el('p', { className: 'tcgtlinks' }, ext(TCGT.ios, 'App Store'), ext(TCGT.android, 'Google Play'), ext(TCGT.about, _t('くわしく'), 'more'))));
  }
  const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });

  const describe = c => _t('{name} {r} コスト{n}', { name: c.name, r: c.rarity, n: c.cost }) + ' ' + (c.isSpell ? _t('呪文') : _t('パワー') + c.power) + ' ' + (c.text ? (window.CardText ? CardText.joined(c.text) : c.text) : _t('効果なし'));

  /* ── カードの絵。大きい絵は毎回描き、一覧の小さい絵は描いたものを使い回す ── */
  async function fullCanvas(card) {
    const canvas = el('canvas');
    await window.CardRender.drawCard(canvas, card);
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', describe(card));
    return canvas;
  }
  const THUMB_W = 210, THUMB_H = 293, THUMB_LIMIT = 400;
  const thumbs = new Map();   // key → Promise<canvas>
  let queue = Promise.resolve();
  function thumbSource(key, draw) {
    if (!thumbs.has(key)) {
      // 一度に描くと画面が固まるので、1枚ずつ順に描く
      const job = queue.then(async () => {
        const big = el('canvas'); await draw(big);
        const small = el('canvas', { width: THUMB_W, height: THUMB_H });
        small.getContext('2d').drawImage(big, 0, 0, THUMB_W, THUMB_H);
        return small;
      });
      queue = job.then(() => new Promise(r => setTimeout(r, 0)), () => {});
      thumbs.set(key, job);
      if (thumbs.size > THUMB_LIMIT) thumbs.delete(thumbs.keys().next().value);
    }
    return thumbs.get(key);
  }
  async function paintThumb(canvas, card) {
    const plus = window.Store.lookOf(card.name);
    const src = await thumbSource(`${card.ver}/${plus}/${card.name}`, c => window.CardRender.drawCard(c, { ...card, plus }));
    canvas.width = THUMB_W; canvas.height = THUMB_H;
    canvas.getContext('2d').drawImage(src, 0, 0);
  }
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(list => {
    for (const e of list) if (e.isIntersecting) { observer.unobserve(e.target); e.target._paint(); }
  }, { rootMargin: '300px' }) : null;
  /** 見えるところに来たら描く小さいカード。押すと onclick */
  function thumb(card, onclick) {
    const canvas = el('canvas', { width: THUMB_W, height: THUMB_H });
    canvas._paint = () => paintThumb(canvas, card);
    const b = el('button', { type: 'button', className: 'thumb', dataset: { r: lookRarity(card) } }, canvas);
    b.setAttribute('aria-label', describe(card));
    if (onclick) b.onclick = onclick;
    if (observer) observer.observe(canvas); else canvas._paint();
    return b;
  }

  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR'];
  /** 絵の格上げをしたあとの、見た目のレア度（光り方に使う） */
  const lookRarity = card => RARITIES[Math.min(4, RARITIES.indexOf(card.rarity) + (card.plus ?? window.Store.lookOf(card.name)))];

  /* ── 拡大表示 ── */
  function modal(...children) {
    const dialog = el('dialog', { className: 'modal' });
    const close = () => { dialog.close(); dialog.remove(); };
    dialog.append(el('div', { className: 'modal-body' }, ...children, button(_t('閉じる'), close, 'wide close')));
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    document.body.append(dialog);
    dialog.tabIndex = -1;
    dialog.showModal();
    dialog.focus();   // 最初のリンクに枠が付かないよう、窓そのものに焦点を置く（Tab で中へ進める）
    return close;
  }
  async function cardView(card) {
    const holder = el('div', { className: 'cardwrap', dataset: { r: lookRarity(card) } });
    holder.append(await fullCanvas(card));
    return holder;
  }

  // 共有の URL は # の後ろに言葉を置く（# の後ろはサーバーに送られない）
  const shareUrl = c => `${location.origin}${location.pathname}#n=${encodeURIComponent(c.name)}&v=${c.ver}`;
  const fileName = c => (c.name.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20) || 'card') + '.png';
  const pngBlob = async c => { const canvas = await fullCanvas(c); return new Promise(resolve => canvas.toBlob(resolve, 'image/png')); };
  // claude.ai の非公開ページ（tools/artifact.py で作る確認用）では、ページからの保存・共有が使えない。保存だけ、用意された仕組みを使う
  const hosted = !!window.claude;
  async function download(blob, name) {
    if (hosted) {
      try { const downloads = await window.claude.use('downloads'); if (downloads) await downloads.save({ filename: name, data: blob }); }
      catch (e) { console.warn('保存しなかった', e && e.code); }
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = el('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  const canShareFiles = (() => {
    if (hosted) return false;
    try { return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); }
    catch (e) { return false; }
  })();

  /** 画像の保存・共有・X への投稿のボタン */
  function shareButtons(card, status) {
    const text = _t('「{name}」は {r} のカードになりました。あなたの名前は、何のカード？', { name: card.name, r: card.rarity });
    const tag = I18N.lang === 'ja' ? window.SITE.hashtag : window.SITE.hashtagIntl;   // 日本語は #ことふだ、ほかは #Kotofuda
    const post = el('a', { className: 'button', target: '_blank', rel: 'noopener', textContent: _t('X に投稿する'),
      href: 'https://x.com/intent/post?text=' + encodeURIComponent(`${text}\n#${tag}`) + '&url=' + encodeURIComponent(shareUrl(card)) });
    const share = canShareFiles && button(_t('画像つきで共有'), async () => {
      try {
        const file = new File([await pngBlob(card)], fileName(card), { type: 'image/png' });
        await navigator.share({ files: [file], text: `${text} #${tag}\n${shareUrl(card)}` });
      } catch (e) { if (e.name !== 'AbortError') status(_t('共有できませんでした。「画像を保存」を使ってください。')); }
    });
    // 非公開ページの URL は、投稿しても他の人が開けないので、投稿のボタンは出さない
    return [share, button(_t('画像を保存'), async () => download(await pngBlob(card), fileName(card))), !hosted && post].filter(Boolean);
  }

  const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /**
   * カーソル（指）に合わせて立体的に傾ける（試し・2026-12-04）。
   * target に --rx・--ry（-1〜1）と --gx・--gy（光の位置 %）を書く。見た目は CSS の .tilt が決める。
   * 動きを減らす設定の人には何もしない。戻り値は外す関数。
   */
  function tilt(target) {
    if (reducedMotion() || !target) return () => {};
    target.classList.add('tilt');
    let rx = 0, ry = 0, wx = 0, wy = 0, gx = 50, gy = 30, frame = 0;
    const tick = () => {
      frame = 0;
      rx += (wx - rx) * 0.14; ry += (wy - ry) * 0.14;
      target.style.setProperty('--rx', rx.toFixed(3));
      target.style.setProperty('--ry', ry.toFixed(3));
      target.style.setProperty('--gx', gx.toFixed(1) + '%');
      target.style.setProperty('--gy', gy.toFixed(1) + '%');
      if (Math.abs(wx - rx) > 0.002 || Math.abs(wy - ry) > 0.002) frame = requestAnimationFrame(tick);
    };
    const kick = () => { if (!frame) frame = requestAnimationFrame(tick); };
    const move = e => {
      const r = target.getBoundingClientRect();
      if (!r.width) return;
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      wx = Math.max(-1, Math.min(1, x * 2 - 1)); wy = Math.max(-1, Math.min(1, y * 2 - 1));
      gx = x * 100; gy = y * 100;
      target.classList.add('tilting');
      kick();
    };
    const leave = () => { wx = 0; wy = 0; target.classList.remove('tilting'); kick(); };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerdown', move);
    target.addEventListener('pointerleave', leave);
    target.addEventListener('pointercancel', leave);
    return () => {
      target.removeEventListener('pointermove', move); target.removeEventListener('pointerdown', move);
      target.removeEventListener('pointerleave', leave); target.removeEventListener('pointercancel', leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ── タブ。URL の # の後ろで切り替える ── */
  const views = {};
  let currentName = '';
  function register(name, view) { views[name] = view; }
  function route() {
    const hash = location.hash.slice(1);
    // 共有リンク（#n=名前）は、読んだらすぐ URL から消す。ページの URL を読む外のスクリプト（広告など）に、入れた言葉を渡さないため
    if (hash.startsWith('n=')) history.replaceState(null, '', location.pathname + location.search);
    const [name, arg] = hash.startsWith('n=') ? ['create', hash] : hash.split('/');
    const next = views[name] ? name : 'create';
    if (currentName && currentName !== next && views[currentName].leave) views[currentName].leave();
    currentName = next;
    document.body.dataset.view = next;   // 画面ごとの見た目（背景のカードなど）を CSS で切り替える
    for (const section of document.querySelectorAll('[data-view]')) section.hidden = section.dataset.view !== next;
    for (const a of document.querySelectorAll('.tabs a')) {
      if (a.dataset.tab === next) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    }
    views[next].show(arg || '');
    window.scrollTo(0, 0);
  }
  function start() { window.addEventListener('hashchange', route); route(); }
  const current = () => currentName;

  window.UI = { hosted, $, el, button, tcgtCard, TCGT, chipFilter, CHIP_GROUPS, chipMatch, describe, lookRarity, fullCanvas, thumb, paintThumb, modal, cardView, shareButtons, download, reducedMotion, tilt, wait, register, start, current };
})();
