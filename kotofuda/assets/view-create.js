// 「作る」タブ: 好きな言葉からカードを1枚作る（回数の制限なし）。作ったカードは一覧に入る
(function () {
  const { $, cardView, shareButtons, register } = window.UI;
  const { CARD_VERSION } = window.CardCore;
  let turn = 0;

  async function show(raw, note = '') {
    if (!raw.trim()) { $('name').focus(); return; }
    const mine = ++turn;
    $('create-go').disabled = true;
    try {
      const card = window.Store.cardOf(raw.trim().normalize('NFKC'));
      const isNew = !window.Store.has(card.name);
      if (isNew) await window.Opening.open([card]);
      const before = window.Store.gold();
      const themeBefore = !!window.Store.missionState().daily.done;
      window.Store.obtain([card.name], 'word');
      const got = window.Store.gold() - before;
      const theme = !themeBefore && window.Store.missionState().daily.done ? '　今日のお題を達成！上の「ミッション」で受け取れます。' : '';
      const holder = await cardView(card);
      if (mine !== turn) return;
      holder.classList.add('pop');
      const status = text => { $('create-status').textContent = text; };
      $('create-card').replaceChildren(holder);
      const dress = window.UI.button('絵の格上げ', () => window.UI.cardDetail(card, {
        onChange: async () => { const next = await cardView(card); if (mine === turn) $('create-card').replaceChildren(next); },
      }));
      $('create-actions').replaceChildren(...shareButtons(card, status), ...(window.Store.upgradeState(card.name)?.max ? [dress] : []));
      $('create-result').hidden = false;
      status(note || (isNew ? (window.Store.has(card.name) ? '新しいカードを手に入れました。' + (got ? `金箔 +${got}` : '') + theme : 'カードの一覧がいっぱいです。') : 'このカードはもう持っています。'));
      $('create-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally { $('create-go').disabled = false; }
  }

  $('create-form').onsubmit = e => { e.preventDefault(); $('name').blur(); show($('name').value); };
  // ためしの言葉: 押すと、その言葉で1枚作る
  for (const b of $('create-tries').children) b.onclick = () => { $('name').value = b.textContent; show(b.textContent); };

  register('create', {
    show(arg) {
      if (!arg.startsWith('n=')) return;
      const p = new URLSearchParams(arg), n = (p.get('n') || '').slice(0, 20), v = p.get('v');
      if (!n) return;
      $('name').value = n;
      show(n, v && v !== CARD_VERSION.id ? `このリンクは v${v} のカードです。いまの決まり（v${CARD_VERSION.id}）で作っているので、中身が違うことがあります。` : '');
    },
  });
})();
