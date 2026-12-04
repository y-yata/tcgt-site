// 「10連」タブ: ランダムな言葉で10枚。1日の回数に上限がある。
// 回数は端末の中で数えるだけ（ランクマッチの登録ができたら、サーバーで数える）。
(function () {
  const { $, el, thumb, register } = window.UI;
  const Store = window.Store;
  let last = [];
  let busy = false;
  let mode = 'random';
  const NAME_MAX = 20;

  // 動画の広告で回数を増やす入口。広告の許可が出るまでは使わない（docs/kotofuda-plan.md §5.3）
  const reward = window.KotofudaReward || { available: () => false, show: async () => false };

  const openCard = card => window.UI.cardDetail(card, { onChange: showResult });

  /* ── 名前の入力欄（1つの欄に1つ）。最初は1つで、「＋」で10個まで増やす ── */
  const MAX_FIELDS = window.SITE.pull.size;
  const fields = () => [...$('names-list').querySelectorAll('input')];
  /** 欄の番号と、読み上げの名前・×ボタンの有無をそろえる */
  function numberFields() {
    const rows = [...$('names-list').children];
    rows.forEach((li, i) => {
      li.querySelector('span').textContent = String(i + 1);
      li.querySelector('input').setAttribute('aria-label', _t('{n}つ目の名前や言葉', { n: i + 1 }));
      const remove = li.querySelector('button');
      remove.setAttribute('aria-label', _t('{n}つ目の欄を消す', { n: i + 1 }));
      remove.hidden = rows.length === 1;
    });
    $('names-add').hidden = rows.length >= MAX_FIELDS;
  }
  function addField(focus) {
    if (fields().length >= MAX_FIELDS) return;
    const input = el('input', { type: 'text', maxLength: NAME_MAX, autocomplete: 'off', enterKeyHint: 'next', placeholder: _t('名前や言葉') });
    const remove = el('button', { type: 'button', textContent: '×', className: 'remove' });
    const li = el('li', {}, el('span', {}), input, remove);
    input.oninput = () => namesState();
    // 「次へ」（Enter）で次の欄へ。最後の欄なら、欄を足す。日本語の変換を決める Enter では動かさない
    input.onkeydown = e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      const next = fields()[fields().indexOf(input) + 1];
      if (next) next.focus();
      else if (input.value.trim() && fields().length < MAX_FIELDS) addField(true);
      else input.blur();
    };
    remove.onclick = () => { li.remove(); numberFields(); namesState(); };
    $('names-list').append(li);
    numberFields(); namesState();
    if (focus) input.focus();
  }
  function resetFields() { $('names-list').replaceChildren(); addField(false); }

  const affix = id => $(id).value.normalize('NFKC').trim();
  /** 名前の欄に入っているもの（空の欄は飛ばす） */
  const entered = () => fields().map(f => f.value.normalize('NFKC').trim()).filter(Boolean);
  /** カードにする言葉を、欄の順に。共通の言葉を前後に付ける（同じ言葉は1つにまとめる） */
  function typed() {
    const head = affix('names-prefix'), tail = affix('names-suffix');
    return [...new Set(entered().map(n => (head + n + tail).trim()))];
  }
  function namesState() {
    const list = typed(), filled = entered().length, affixed = !!(affix('names-prefix') || affix('names-suffix'));
    // 言葉は20文字まで（「作る」の欄や、共有のリンクと同じ長さ）
    const long = list.find(n => n.length > NAME_MAX);
    const note = long ? _t('「{name}…」は長すぎます（付ける言葉も入れて{n}文字まで）', { name: long.slice(0, 14), n: NAME_MAX })
      : [affixed && list.length ? _t('例: 「{name}」', { name: list[0] }) : '', filled > list.length ? _t('同じ言葉は1枚にまとめます') : ''].filter(Boolean).join(I18N.gap);
    $('names-note').textContent = note;
    $('names-note').classList.toggle('warn', !!long);
    $('names-go').disabled = busy || !!long || !list.length;
    $('names-go').textContent = list.length ? _t('{n}枚まとめて作る', { n: list.length }) : _t('まとめて作る');
    $('names-clear').hidden = !filled && !affixed;
  }

  function setMode(next) {
    if (busy || mode === next) return;
    mode = next; last = []; showResult(); render();
  }

  function render() {
    const names = mode === 'names';
    $('mode-random').setAttribute('aria-pressed', String(!names));
    $('mode-names').setAttribute('aria-pressed', String(names));
    $('names-box').hidden = !names;
    $('random-lead').hidden = $('rates-line').hidden = names;
    for (const node of document.querySelectorAll('.packbox > :not(.check)')) node.classList.toggle('mode-off', names);
    if (!busy) namesState();
    const s = Store.pullState();
    $('pull-left').textContent = _t('今日の残り {n} 回', { n: s.left });
    $('pull').disabled = busy || s.left <= 0;
    $('pull').textContent = s.left > 0 ? _t('10連を引く') : _t('今日の分は引き終わりました');
    const canReward = s.left <= 0 && reward.available() && s.bonus < window.SITE.pull.maxBonusPerDay;
    $('reward').hidden = !canReward;
 $('pull-note').textContent = s.left > 0 ? _t('1回引くと、金箔が{n}枚もらえます。', { n: window.SITE.gold.pull }) : _t('日付が変わると、また引けます。好きな言葉で作るのは、いつでも何回でもできます。');
    // 手元で確かめるときだけの、回数を戻すボタン
    $('pull-reset').hidden = !['localhost', '127.0.0.1'].includes(location.hostname);
    $('skip-opening').checked = window.Opening.skipped();
  }

  function showResult() {
    $('pull-result').hidden = !last.length;
    // 1枚ずつ少し遅れて配られるように出す（--i が順番。試し）
    $('pull-grid').replaceChildren(...last.map((x, i) => el('li', { className: 'deal', style: `--i:${i}` }, thumb(x.card, () => openCard(x.card)),
      el('span', { className: 'nm', textContent: x.card.name }), x.isNew ? el('span', { className: 'new', textContent: 'NEW' }) : null)));
  }

  $('pull').onclick = async () => {
    if (busy || !Store.usePull()) return;
    busy = true; last = []; showResult(); render();
    try {
      Store.earnGold(window.SITE.gold.pull);
      await reveal(window.Words.names(window.SITE.pull.size, Store.has), 'pull');
    } finally { busy = false; render(); }
  };
  /** カードを一覧に入れて、1枚ずつめくって見せる */
  async function reveal(names, src, options) {
    const cards = names.map(n => Store.cardOf(n));
    // 先に一覧へ入れる（開封の途中で閉じても、手に入れたカードは残る）
    const before = Store.gold();
    const themeBefore = !!Store.missionState().daily.done;
    const added = new Set(Store.obtain(cards.map(c => c.name), src));
    const theme = !themeBefore && Store.missionState().daily.done ? I18N.gap + _t('今日のお題を達成！') : '';
    if (src === 'word') $('names-note').textContent = Store.gold() > before ? _t('金箔 +{n}', { n: Store.gold() - before }) + theme : '';
    await window.Opening.open(cards, options);
    last = cards.map(card => ({ card, isNew: added.has(card.name) }));
    showResult();
    $('pull-result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('names-add').onclick = () => addField(true);
  $('names-clear').onclick = () => { $('names-prefix').value = $('names-suffix').value = ''; resetFields(); fields()[0].focus(); };
  $('names-prefix').oninput = $('names-suffix').oninput = namesState;
  $('names-go').onclick = async () => {
    const names = typed();
    if (busy || !names.length) return;
    document.activeElement?.blur();
    busy = true; last = []; showResult(); render();
    try { await reveal(names, 'word', { showNames: true }); }
    finally {
      busy = false;
      const note = $('names-note').textContent;
      render();
      if (note.startsWith(_t('金箔'))) $('names-note').textContent = note;
    }
  };
  $('mode-random').onclick = () => setMode('random');
  $('mode-names').onclick = () => setMode('names');
  $('reward').onclick = async () => { if (await reward.show()) Store.addBonusPull(); render(); };
  $('pull-reset').onclick = () => { Store.resetPulls(); render(); };
  $('skip-opening').onchange = e => window.Opening.setSkipped(e.target.checked);

  // パックはゆっくり漂い、カーソルに合わせて傾く（試し）
  const packWrap = document.querySelector('.packart');
  if (packWrap) { packWrap.classList.add('floaty'); window.UI.tilt(packWrap); }
  resetFields();
  register('pack', { show: render });
})();
