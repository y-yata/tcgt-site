// 背景のカードの壁（試し・2026-12-04）。「作る」「10連」の後ろで、カードの列がゆっくり流れる。
// カーソル（指）に合わせて少しずれて、奥行きを出す。文字が読めるように薄く出す。
// 持っているカードが多ければそれを、少なければ見本の言葉のカードを使う。
(function () {
  const { $, el } = window.UI;
  const Store = window.Store;
  const SAMPLE = ['ねこ', 'かみなり', 'たんぽぽ', 'りゅう', 'まんげつ', 'ひまわり', 'くじら', 'ほうおう',
    'きつね', 'さくら', 'とけい', 'おおかみ', 'にじ', 'ほたる', 'あらし', 'ゆき', 'たいよう', 'うみ'];
  const COLS = 5, PER_COL = 4;
  let built = false;

  function pick() {
    const owned = Store.cards().map(c => c.name);
    const names = owned.length >= COLS * PER_COL ? owned.slice().sort(() => Math.random() - 0.5) : SAMPLE.concat(owned);
    return names.slice(0, COLS * PER_COL).map(n => Store.cardOf(n));
  }

  async function build() {
    if (built) return;
    built = true;
    const deck = $('bgdeck');
    const cards = pick();
    const jobs = [];
    const cols = [];
    for (let c = 0; c < COLS; c++) {
      const mine = cards.slice(c * PER_COL, c * PER_COL + PER_COL);
      // 同じ並びを2回つなげて、半分流れたら始めに戻す（切れ目なく流れ続ける）
      const items = mine.concat(mine).map(card => {
        const canvas = el('canvas', { width: 210, height: 293 });
        jobs.push(window.UI.paintThumb(canvas, card));
        return el('div', { className: 'bgcard', dataset: { r: window.UI.lookRarity(card) } }, canvas);
      });
      cols.push(el('div', { className: 'bgcol', style: `--c:${c}` }, el('div', { className: 'bgtrack' }, ...items)));
    }
    deck.replaceChildren(el('div', { className: 'bgwall' }, ...cols));
    await Promise.all(jobs).catch(() => {});
    deck.classList.add('ready');
  }

  // カーソルに合わせて、壁を少しずらす
  let frame = 0, tx = 0, ty = 0, gx = 0, gy = 0;
  const tick = () => {
    frame = 0;
    tx += (gx - tx) * 0.06; ty += (gy - ty) * 0.06;
    $('bgdeck').style.setProperty('--px', tx.toFixed(3));
    $('bgdeck').style.setProperty('--py', ty.toFixed(3));
    if (Math.abs(gx - tx) > 0.002 || Math.abs(gy - ty) > 0.002) frame = requestAnimationFrame(tick);
  };
  if (!window.UI.reducedMotion()) {
    window.addEventListener('pointermove', e => {
      gx = (e.clientX / window.innerWidth) * 2 - 1; gy = (e.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(tick);
    }, { passive: true });
  }

  // 絵を描くのは重いので、ページが落ち着いてから作る
  const later = window.requestIdleCallback || (f => setTimeout(f, 600));
  later(() => build());
})();
