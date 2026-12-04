// カードの拡大表示と、絵の格上げ。格上げは見た目だけで、レア度と強さは変わらない。
(function () {
  const { el, button, modal, cardView, shareButtons } = window.UI;
  const Store = window.Store;
  const LOOKS = ['N', 'R', 'SR', 'SSR', 'UR'];

  /** カードを大きく見せる。extra は下に足す部品、onChange は見た目が変わったとき */
  function cardDetail(card, { extra = [], onChange = () => {} } = {}) {
    const stage = el('div', {});
    const panel = el('div', { className: 'upgrade' });
    const status = el('p', { className: 'small center', role: 'status' });
    let preview = false;

    async function draw() {
      const s = Store.upgradeState(card.name);
      const plus = preview && s ? s.top + 1 : Store.lookOf(card.name);
      stage.replaceChildren(await cardView({ ...card, plus }));
    }
    function paint() {
      panel.replaceChildren();
      const s = Store.upgradeState(card.name);
      if (!s) return;
      const own = LOOKS.indexOf(card.rarity);
      panel.append(el('p', { className: 'upgrade-head' }, el('b', { textContent: _t('絵の格上げ') }), el('span', { textContent: _t('金箔 {n}', { n: s.gold }) })));
      if (!s.max) { panel.append(el('p', { className: 'small', textContent: _t('UR の絵は、これより上がありません。') })); return; }
      if (s.top) {
        const choices = el('div', { className: 'switch' }, ...Array.from({ length: s.top + 1 }, (_, i) => {
          const b = button(i ? _t('{r}の絵', { r: LOOKS[own + i] }) : _t('もとの絵'), () => { preview = false; Store.setLook(card.name, i); refresh(); });
          b.setAttribute('aria-pressed', String(!preview && s.use === i));
          return b;
        }));
        panel.append(choices);
      }
      if (s.cost !== null) {
        const next = LOOKS[own + s.top + 1];
        const look = button(preview ? _t('見本を閉じる') : _t('{r} の絵の見本を見る', { r: next }), () => { preview = !preview; draw(); paint(); });
        const buy = button(_t('金箔{n}で {r} の絵にする', { n: s.cost, r: next }), () => { preview = false; if (Store.upgrade(card.name)) refresh(); }, 'primary');
        buy.disabled = s.gold < s.cost;
        panel.append(el('div', { className: 'actions' }, buy, look),
          el('p', { className: 'small center', textContent: s.gold < s.cost ? _t('あと {n} 枚。CPU との対戦や、おまかせの10連で集まります。', { n: s.cost - s.gold }) : _t('見た目だけが変わります。レア度と強さは変わりません。') }));
      }
    }
    function refresh() { draw(); paint(); onChange(); }

    // お気に入り（持っているカードだけ）。「じぶん」の上の飾りに出る
    const fav = Store.has(card.name) ? button('', () => {
      Store.setFav(card.name, !Store.isFav(card.name)); paintFav(); onChange();
    }, 'favbtn') : null;
    function paintFav() {
      const on = Store.isFav(card.name);
      fav.textContent = on ? _t('★ お気に入り') : _t('☆ お気に入りにする');
      fav.setAttribute('aria-pressed', String(on));
    }
    if (fav) paintFav();

    paint();
    return draw().then(() => modal(stage,
      el('div', { className: 'actions' }, ...(fav ? [fav] : []), ...shareButtons(card, t => { status.textContent = t; })), status, panel, ...extra));
  }

  window.UI.cardDetail = cardDetail;
})();
