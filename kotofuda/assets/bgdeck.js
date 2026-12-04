// 背景のカードの壁。「作る」「10連」の後ろで、カードの列がゆっくり流れる。
// カーソル（指）に合わせて少しずれて、奥行きを出す。文字が読めるように薄く出す。
// 絵は前もって描いた見本のカード 20 枚（assets/bgwall/01〜20.webp・合わせて約 260KB）。
// その場で描くと、1枚ごとに元の大きな絵を読み込んで描くので重かった（約 5MB・数秒）。
// 描き直すときは、見本の言葉（下の NAMES）を CardRender.drawCard で 200×279 に描き、cwebp -q 72 で WebP にする。
(function () {
  const { $, el } = window.UI;
  // [言葉, レア度]（見本の言葉 → bgwall/NN.webp。レア度は光り方に使う）
  const NAMES = [['ねこ', 'SSR'], ['かみなり', 'SR'], ['たんぽぽ', 'N'], ['りゅう', 'N'], ['まんげつ', 'UR'], ['ひまわり', 'R'], ['くじら', 'N'],
    ['ほうおう', 'N'], ['きつね', 'N'], ['さくら', 'SR'], ['とけい', 'SR'], ['おおかみ', 'R'], ['にじ', 'SR'], ['ほたる', 'SR'], ['あらし', 'SR'],
    ['ゆき', 'R'], ['たいよう', 'R'], ['うみ', 'R'], ['ほし', 'SSR'], ['もみじ', 'R']];
  const COLS = 5, PER_COL = 4;
  let built = false;

  function build() {
    if (built) return;
    built = true;
    const order = NAMES.map((n, i) => i).sort(() => Math.random() - 0.5);
    const cols = [];
    for (let c = 0; c < COLS; c++) {
      const mine = order.slice(c * PER_COL, c * PER_COL + PER_COL);
      // 同じ並びを2回つなげて、半分流れたら始めに戻す（切れ目なく流れ続ける）
      const items = mine.concat(mine).map(i => {
        const img = el('img', { src: `assets/bgwall/${String(i + 1).padStart(2, '0')}.webp`, alt: '', width: 200, height: 279, decoding: 'async' });
        img.onload = () => img.classList.add('in');
        return el('div', { className: 'bgcard', dataset: { r: NAMES[i][1] } }, img);
      });
      cols.push(el('div', { className: 'bgcol', style: `--c:${c}` }, el('div', { className: 'bgtrack' }, ...items)));
    }
    $('bgdeck').replaceChildren(el('div', { className: 'bgwall' }, ...cols));
    $('bgdeck').classList.add('ready');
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

  build();
})();
