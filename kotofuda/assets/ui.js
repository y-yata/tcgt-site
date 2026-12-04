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
  const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });

  const describe = c => `${c.name} ${c.rarity} コスト${c.cost}${c.isSpell ? ' 呪文' : ' パワー' + c.power} ${c.text || '効果なし'}`;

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
    dialog.append(el('div', { className: 'modal-body' }, ...children, button('閉じる', close, 'wide close')));
    dialog.addEventListener('click', e => { if (e.target === dialog) close(); });
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    document.body.append(dialog);
    dialog.showModal();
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
    const text = `「${card.name}」のカードは ${card.rarity} でした`;
    const post = el('a', { className: 'button', target: '_blank', rel: 'noopener', textContent: 'X に投稿する',
      href: 'https://x.com/intent/post?text=' + encodeURIComponent(`${text}\n#${window.SITE.hashtag}`) + '&url=' + encodeURIComponent(shareUrl(card)) });
    const share = canShareFiles && button('画像つきで共有', async () => {
      try {
        const file = new File([await pngBlob(card)], fileName(card), { type: 'image/png' });
        await navigator.share({ files: [file], text: `${text} #${window.SITE.hashtag}\n${shareUrl(card)}` });
      } catch (e) { if (e.name !== 'AbortError') status('共有できませんでした。「画像を保存」を使ってください。'); }
    });
    // 非公開ページの URL は、投稿しても他の人が開けないので、投稿のボタンは出さない
    return [share, button('画像を保存', async () => download(await pngBlob(card), fileName(card))), !hosted && post].filter(Boolean);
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

  window.UI = { hosted, $, el, button, describe, lookRarity, fullCanvas, thumb, paintThumb, modal, cardView, shareButtons, download, reducedMotion, tilt, wait, register, start, current };
})();
