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
      const theme = !themeBefore && window.Store.missionState().daily.done ? I18N.gap + _t('今日のお題を達成！上の「ミッション」で受け取れます。') : '';
      const holder = await cardView(card);
      if (mine !== turn) return;
      holder.classList.add('pop');
      holder.append(window.UI.el('i', { className: 'tiltglare' }));   // カーソルを追う光（試し）
      const status = text => { $('create-status').textContent = text; };
      $('create-card').replaceChildren(holder);
      const dress = window.UI.button(_t('絵の格上げ'), () => window.UI.cardDetail(card, {
        onChange: async () => { const next = await cardView(card); if (mine === turn) $('create-card').replaceChildren(next); },
      }));
      $('create-actions').replaceChildren(...shareButtons(card, status), ...(window.Store.upgradeState(card.name)?.max ? [dress] : []));
      $('create-result').hidden = false;
      status(note || (isNew ? (window.Store.has(card.name) ? _t('新しいカードを手に入れました。') + (got ? _t('金箔 +{n}', { n: got }) : '') + theme : _t('カードの一覧がいっぱいです。')) : _t('このカードはもう持っています。')));
      $('create-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } finally { $('create-go').disabled = false; }
  }

  // 作ったカードと、まだ何もないときの見本の枠は、カーソルに合わせて傾ける（試し）
  window.UI.tilt($('create-card'));
  window.UI.tilt(document.querySelector('#create-empty .ghostcard'));
  /** 作ったカードを片づけて、最初の画面（見本の枠と「ためしに押してみる」）に戻る */
  function reset() {
    turn++;   // 作っている途中なら、その結果は出さない
    $('create-result').hidden = true;
    $('create-card').replaceChildren();
    $('create-actions').replaceChildren();
    $('create-status').textContent = '';
    $('name').value = '';
    window.scrollTo({ top: 0, behavior: window.UI.reducedMotion() ? 'auto' : 'smooth' });
    $('name').focus({ preventScroll: true });
  }
  $('create-back').onclick = reset;
  // いま「作る」を開いているときに、上の「作る」のタブを押しても最初の画面に戻る
  document.querySelector('.tabs a[data-tab="create"]').addEventListener('click', () => {
    if (window.UI.current() === 'create' && !$('create-result').hidden) reset();
  });
  $('create-form').onsubmit = e => { e.preventDefault(); $('name').blur(); show($('name').value); };
  // ためしの言葉: 押すと、その言葉で1枚作る
  for (const b of $('create-tries').children) b.onclick = () => { $('name').value = b.textContent; show(b.textContent); };

  register('create', {
    show(arg) {
      if (!arg.startsWith('n=')) return;
      const p = new URLSearchParams(arg), n = (p.get('n') || '').slice(0, 20), v = p.get('v');
      if (!n) return;
      $('name').value = n;
      show(n, v && v !== CARD_VERSION.id && !(CARD_VERSION.same || []).includes(v) ? _t('このリンクは v{v} のカードです。いまの決まり（v{now}）で作っているので、中身が違うことがあります。', { v, now: CARD_VERSION.id }) : '');
    },
  });
})();
