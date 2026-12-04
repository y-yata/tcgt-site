// 「カード」タブ: 手に入れたカードの一覧と、受け渡し（ことふだコード・アプリの ZIP）
(function () {
  const { $, el, button, thumb, cardDetail, download, register } = window.UI;
  const Store = window.Store, Transfer = window.Transfer;
  const RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };
  const PAGE = 60;
  let shown = PAGE;

  const G = window.UI.CHIP_GROUPS;
  const chips = window.UI.chipFilter($('f-chips'), [G.rarity, G.cost, G.color, G.kind,
    { key: 'fav', label: _t('印'), opts: [{ v: 'fav', t: _t('★ お気に入り') }] }], () => { shown = PAGE; render(); }, $('f-text').parentElement);
  const filters = () => ({ text: $('f-text').value.trim().normalize('NFKC'), sort: $('f-sort').value });

  function list() {
    const f = filters();
    const items = Store.cards().map(x => ({ at: x.at, fav: x.fav || 0, card: Store.cardOf(x.name) })).filter(({ card: c, fav }) =>
      (!f.text || c.name.includes(f.text)) && window.UI.chipMatch(chips, c) && chips.has('fav', fav ? 'fav' : ''));
    const by = {
      new: (a, b) => b.at - a.at,
      rarity: (a, b) => RANK[b.card.rarity] - RANK[a.card.rarity] || b.at - a.at,
      cost: (a, b) => a.card.cost - b.card.cost || RANK[b.card.rarity] - RANK[a.card.rarity],
      name: (a, b) => a.card.name.localeCompare(b.card.name, 'ja'),
    }[f.sort];
    return items.sort(by);
  }

  function openCard(card) {
    let sure = false;
    const del = button(_t('一覧から手放す'), () => {
      if (!sure) { sure = true; del.textContent = _t('もう一度押すと手放します（デッキからも外れます）'); return; }
      Store.discard(card.name); del.closest('dialog').querySelector('.modal-body > button.close').click(); render();
    }, 'danger');
    cardDetail(card, { extra: [del], onChange: render });
  }

  function render() {
    const total = Store.cards().length;
    const counts = {};
    for (const x of Store.cards()) { const r = Store.cardOf(x.name).rarity; counts[r] = (counts[r] || 0) + 1; }
    $('cards-count').textContent = total ? _t('{n}枚（{list}）', { n: total, list: ['UR', 'SSR', 'SR', 'R', 'N'].map(r => `${r} ${counts[r] || 0}`).join(_t('・')) }) : '';
    $('cards-empty').hidden = total > 0;
    $('cards-tools').hidden = !total;
    $('gold-count').textContent = String(Store.gold());
    $('gold-add').hidden = !['localhost', '127.0.0.1'].includes(location.hostname);
    $('storage-warn').hidden = Store.persistent();
    const items = list();
    $('cards-grid').replaceChildren(...items.slice(0, shown).map(({ card, fav }) =>
      el('li', { className: fav ? 'isfav' : '' }, thumb(card, () => openCard(card)),
        el('span', { className: 'nm', textContent: card.name }),
        ...(fav ? [el('span', { className: 'favmark', textContent: '★', title: _t('お気に入り') })] : []))));
    $('cards-more').hidden = items.length <= shown;
    $('cards-none').hidden = !total || items.length > 0;
    $('app-export').hidden = !total;
    if ($('app-export').open) exportState();
  }

  $('export-done').after(window.UI.tcgtCard(_t('カードを登録しておけば、デッキを組んで一人回しできます。'), { compact: true }));
  for (const id of ['f-text', 'f-sort']) $(id).oninput = () => { shown = PAGE; render(); };
  $('cards-more').onclick = () => { shown += PAGE; render(); };

  /* ── TCG-T へ書き出す（カード一覧の ZIP） ── */
  const PER_ZIP = 300;   // 一度に作る枚数。多いと、スマホのブラウザで作れなくなる（1枚およそ 0.12MB）
  let exportUrl = '', exportBlob = null, exportNames = [], making = false;
  function exportList() {
    const range = $('export-range').value;
    if (range === 'shown') return list().map(x => x.card);
    return (range === 'new' ? Store.notExported() : Store.cards()).map(x => Store.cardOf(x.name));
  }
  function clearExport() {
    if (exportUrl) URL.revokeObjectURL(exportUrl);
    exportUrl = ''; exportBlob = null; exportNames = [];
    $('export-done').hidden = true;
  }
  function exportState() {
    if (making) return;
    const n = exportList().length, parts = Math.ceil(n / PER_ZIP);
    $('export-part-box').hidden = parts <= 1;
    const before = $('export-part').value;
    $('export-part').replaceChildren(...Array.from({ length: parts }, (_, i) =>
      el('option', { value: String(i), textContent: _t('{a} / {b}（{c}〜{d}枚目）', { a: i + 1, b: parts, c: i * PER_ZIP + 1, d: Math.min(n, (i + 1) * PER_ZIP) }) })));
    if (before && Number(before) < parts) $('export-part').value = before;
    $('export-make').disabled = !n;
    $('export-make').textContent = n ? _t('{n}枚の ZIP を作る', { n: Math.min(n, PER_ZIP) }) : _t('書き出すカードがありません');
    $('export-status').textContent = parts > 1 ? _t('全部で{n}枚。{m}枚ずつに分けて作ります。', { n, m: PER_ZIP }) : '';
  }
  $('export-range').onchange = $('export-part').onchange = () => {
    clearExport(); const part = $('export-part').value; exportState(); if (part) $('export-part').value = part;
  };
  $('export-make').onclick = async () => {
    const part = Number($('export-part').value) || 0;
    const cards = exportList().slice(part * PER_ZIP, (part + 1) * PER_ZIP);
    if (making || !cards.length) return;
    making = true; clearExport(); $('export-make').disabled = true;
    try {
      exportBlob = await window.DeckZip.buildCards(cards, (i, n) => { $('export-status').textContent = _t('作っています… {a} / {b}', { a: i, b: n }); });
      exportNames = cards.map(c => c.name);
      exportUrl = URL.createObjectURL(exportBlob);
      const day = new Date(), stamp = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, '0')}${String(day.getDate()).padStart(2, '0')}`;
      $('export-link').href = exportUrl; $('export-link').download = `kotofuda-cards-${stamp}${part ? '-' + (part + 1) : ''}.zip`;
      $('export-done').hidden = false;
      $('export-status').textContent = _t('{n}枚の ZIP ができました（{mb}MB）', { n: cards.length, mb: (exportBlob.size / 1024 / 1024).toFixed(1) });
    } catch (e) {
      console.error(e);
      $('export-status').textContent = _t('ZIP を作れませんでした。ページを読み込み直して、もう一度試してください。');
    }
    making = false; $('export-make').disabled = false;
  };
  // 保存を押したら「書き出した」と覚える（作っただけでは覚えない）
  $('export-link').onclick = e => {
    if (window.UI.hosted) { e.preventDefault(); window.UI.download(exportBlob, $('export-link').download); }
    Store.markExported(exportNames);
    $('export-status').textContent = _t('この分は「書き出した」と記録しました。');
  };
  $('app-export').ontoggle = () => { if ($('app-export').open) { clearExport(); exportState(); } };

  $('gold-add').onclick = () => { Store.earnGold(100); render(); };

  register('cards', { show: render });
})();
