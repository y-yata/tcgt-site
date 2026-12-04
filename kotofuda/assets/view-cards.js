// 「カード」タブ: 手に入れたカードの一覧と、受け渡し（ことふだコード・アプリの ZIP）
(function () {
  const { $, el, button, thumb, cardDetail, download, register } = window.UI;
  const Store = window.Store, Transfer = window.Transfer;
  const RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };
  const PAGE = 60;
  let shown = PAGE;

  const filters = () => ({
    text: $('f-text').value.trim().normalize('NFKC'), rarity: $('f-rarity').value, color: $('f-color').value,
    kind: $('f-kind').value, cost: $('f-cost').value, sort: $('f-sort').value,
  });

  function list() {
    const f = filters();
    const items = Store.cards().map(x => ({ at: x.at, card: Store.cardOf(x.name) })).filter(({ card: c }) =>
      (!f.text || c.name.includes(f.text)) && (!f.rarity || c.rarity === f.rarity) && (!f.color || c.el.item.label === f.color)
      && (!f.kind || (f.kind === 'spell') === c.isSpell) && (!f.cost || String(c.cost) === f.cost));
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
    const del = button('一覧から手放す', () => {
      if (!sure) { sure = true; del.textContent = 'もう一度押すと手放します（デッキからも外れます）'; return; }
      Store.discard(card.name); del.closest('dialog').querySelector('.modal-body > button.close').click(); render();
    }, 'danger');
    cardDetail(card, { extra: [del], onChange: render });
  }

  function render() {
    const total = Store.cards().length;
    const counts = {};
    for (const x of Store.cards()) { const r = Store.cardOf(x.name).rarity; counts[r] = (counts[r] || 0) + 1; }
    $('cards-count').textContent = total ? `${total}枚（${['UR', 'SSR', 'SR', 'R', 'N'].map(r => `${r} ${counts[r] || 0}`).join('・')}）` : '';
    $('cards-empty').hidden = total > 0;
    $('cards-tools').hidden = !total;
    $('gold-count').textContent = String(Store.gold());
    $('gold-add').hidden = !['localhost', '127.0.0.1'].includes(location.hostname);
    $('storage-warn').hidden = Store.persistent();
    const items = list();
    $('cards-grid').replaceChildren(...items.slice(0, shown).map(({ card }) =>
      el('li', {}, thumb(card, () => openCard(card)), el('span', { className: 'nm', textContent: card.name }))));
    $('cards-more').hidden = items.length <= shown;
    $('cards-none').hidden = !total || items.length > 0;
    $('app-export').hidden = !total;
    if ($('app-export').open) exportState();
  }

  for (const id of ['f-text', 'f-rarity', 'f-color', 'f-kind', 'f-cost', 'f-sort']) $(id).oninput = () => { shown = PAGE; render(); };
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
      el('option', { value: String(i), textContent: `${i + 1} / ${parts}（${i * PER_ZIP + 1}〜${Math.min(n, (i + 1) * PER_ZIP)}枚目）` })));
    if (before && Number(before) < parts) $('export-part').value = before;
    $('export-make').disabled = !n;
    $('export-make').textContent = n ? `${Math.min(n, PER_ZIP)}枚の ZIP を作る` : '書き出すカードがありません';
    $('export-status').textContent = parts > 1 ? `全部で${n}枚。${PER_ZIP}枚ずつに分けて作ります。` : '';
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
      exportBlob = await window.DeckZip.buildCards(cards, (i, n) => { $('export-status').textContent = `作っています… ${i} / ${n}`; });
      exportNames = cards.map(c => c.name);
      exportUrl = URL.createObjectURL(exportBlob);
      const day = new Date(), stamp = `${day.getFullYear()}${String(day.getMonth() + 1).padStart(2, '0')}${String(day.getDate()).padStart(2, '0')}`;
      $('export-link').href = exportUrl; $('export-link').download = `kotofuda-cards-${stamp}${part ? '-' + (part + 1) : ''}.zip`;
      $('export-done').hidden = false;
      $('export-status').textContent = `${cards.length}枚の ZIP ができました（${(exportBlob.size / 1024 / 1024).toFixed(1)}MB）`;
    } catch (e) {
      console.error(e);
      $('export-status').textContent = 'ZIP を作れませんでした。ページを読み込み直して、もう一度試してください。';
    }
    making = false; $('export-make').disabled = false;
  };
  // 保存を押したら「書き出した」と覚える（作っただけでは覚えない）
  $('export-link').onclick = e => {
    if (window.UI.hosted) { e.preventDefault(); window.UI.download(exportBlob, $('export-link').download); }
    Store.markExported(exportNames);
    $('export-status').textContent = 'この分は「書き出した」と記録しました。';
  };
  $('app-export').ontoggle = () => { if ($('app-export').open) { clearExport(); exportState(); } };

  /* ── 受け渡し ── */
  const say = text => { $('transfer-status').textContent = text; };
  const makeCode = () => Transfer.encode(Store.cards(), Store.decks(), Store.gold(), Store.missionState());
  $('code-make').onclick = async () => {
    if (!Store.cards().length) { say('まだカードがありません。'); return; }
    const code = makeCode();
    $('code-out').value = code; $('code-out').hidden = false; $('code-tools').hidden = false;
    say(`カード${Store.cards().length}枚とデッキ${Store.decks().length}個のコードです。`);
  };
  $('code-copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('code-out').value); say('コピーしました。'); }
    catch (e) { $('code-out').select(); say('コピーできませんでした。文字を選んでコピーしてください。'); }
  };
  $('code-save').onclick = () => download(new Blob([$('code-out').value], { type: 'text/plain' }), 'kotofuda-cards.txt');

  function apply(result) {
    const { added, decks } = Store.merge(result.cards, result.decks, result.looks, result.gold, result.mission);
    say(`読み込みました: 新しいカード${added}枚・デッキ${decks}個` + (result.skipped ? `（読めなかったもの ${result.skipped}件）` : '') + `。もう持っているカードはそのままです。`);
    render();
  }
  $('code-load').onclick = () => {
    try { apply(Transfer.decode($('code-in').value)); $('code-in').value = ''; }
    catch (e) { say(e.message); }
  };
  $('file-load').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 80 * 1024 * 1024) { say('ファイルが大きすぎます。'); return; }
    say('読み込んでいます…');
    try {
      apply(/\.zip$/i.test(file.name) ? await Transfer.readZip(await file.arrayBuffer()) : Transfer.decode(await file.text()));
    } catch (err) { say(err.message || '読み込めませんでした。'); }
  };

  $('gold-add').onclick = () => { Store.earnGold(100); render(); };

  register('cards', { show: render });
})();
