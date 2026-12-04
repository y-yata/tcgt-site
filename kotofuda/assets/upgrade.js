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
      panel.append(el('p', { className: 'upgrade-head' }, el('b', { textContent: '絵の格上げ' }), el('span', { textContent: `金箔 ${s.gold}` })));
      if (!s.max) { panel.append(el('p', { className: 'small', textContent: 'UR の絵は、これより上がありません。' })); return; }
      if (s.top) {
        const choices = el('div', { className: 'switch' }, ...Array.from({ length: s.top + 1 }, (_, i) => {
          const b = button(i ? `${LOOKS[own + i]}の絵` : 'もとの絵', () => { preview = false; Store.setLook(card.name, i); refresh(); });
          b.setAttribute('aria-pressed', String(!preview && s.use === i));
          return b;
        }));
        panel.append(choices);
      }
      if (s.cost !== null) {
        const next = LOOKS[own + s.top + 1];
        const look = button(preview ? '見本を閉じる' : `${next} の絵の見本を見る`, () => { preview = !preview; draw(); paint(); });
        const buy = button(`金箔${s.cost}で ${next} の絵にする`, () => { preview = false; if (Store.upgrade(card.name)) refresh(); }, 'primary');
        buy.disabled = s.gold < s.cost;
        panel.append(el('div', { className: 'actions' }, buy, look),
          el('p', { className: 'small center', textContent: s.gold < s.cost ? `あと ${s.cost - s.gold} 枚。CPU との対戦や、おまかせの10連で集まります。` : '見た目だけが変わります。レア度と強さは変わりません。' }));
      }
    }
    function refresh() { draw(); paint(); onChange(); }

    // お気に入り（持っているカードだけ）。「じぶん」の上の飾りに出る
    const fav = Store.has(card.name) ? button('', () => {
      Store.setFav(card.name, !Store.isFav(card.name)); paintFav(); onChange();
    }, 'favbtn') : null;
    function paintFav() {
      const on = Store.isFav(card.name);
      fav.textContent = on ? '★ お気に入り' : '☆ お気に入りにする';
      fav.setAttribute('aria-pressed', String(on));
    }
    if (fav) paintFav();

    paint();
    return draw().then(() => modal(stage,
      el('div', { className: 'actions' }, ...(fav ? [fav] : []), ...shareButtons(card, t => { status.textContent = t; })), status, panel, ...extra));
  }

  window.UI.cardDetail = cardDetail;
})();
