// 「デッキ」タブ: 持っているカードから20枚のデッキを組む。TCG-T 用の ZIP も作れる
(function () {
  const { $, el, button, thumb, register } = window.UI;
  const Store = window.Store;
  const RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };
  const PAGE = 40;
  let openId = '';
  let shown = PAGE;
  let zipUrl = '';

  function clearZip() {
    if (zipUrl) URL.revokeObjectURL(zipUrl);
    zipUrl = ''; $('zipdone').hidden = true; $('zipstatus').textContent = '';
  }

  const entries = d => Object.entries(d.list).map(([name, count]) => ({ card: Store.cardOf(name), count }))
    .sort((a, b) => a.card.cost - b.card.cost || RANK[b.card.rarity] - RANK[a.card.rarity]);

  function renderList() {
    const decks = Store.decks();
    $('deck-list').replaceChildren(...decks.map(d => {
      const problems = Store.deckProblems(d);
      const cover = entries(d).sort((a, b) => RANK[b.card.rarity] - RANK[a.card.rarity])[0];
      const row = el('a', { className: 'deckrow', href: '#deck/' + d.id });
      if (cover) { const t = thumb(cover.card); t.tabIndex = -1; row.append(t); } else row.append(el('span', { className: 'thumb blank' }));
      row.append(el('span', {}, el('b', { textContent: d.name }),
        el('small', { textContent: problems.length ? problems[0] : '遊べます（20枚）', className: problems.length ? 'warn' : '' })));
      return el('li', {}, row);
    }));
    $('deck-empty').hidden = decks.length > 0;
  }

  const openCard = card => window.UI.cardDetail(card, { onChange: () => render() });

  function row(d, card, count) {
    const block = Store.addBlock(d, card.name);
    const minus = button('−', () => { Store.setCount(d.id, card.name, count - 1); clearZip(); renderEdit(); });
    const plus = button('+', () => { Store.setCount(d.id, card.name, count + 1); clearZip(); renderEdit(); });
    minus.disabled = count <= 0; plus.disabled = !!block; plus.title = block;
    minus.setAttribute('aria-label', card.name + ' を1枚減らす'); plus.setAttribute('aria-label', card.name + ' を1枚入れる');
    return el('li', { className: count ? 'in' : '' }, thumb(card, () => openCard(card)),
      el('span', { className: 'nm', textContent: card.name }),
      el('span', { className: 'stepper' }, minus, el('b', { textContent: String(count) }), plus));
  }

  function renderEdit() {
    const d = Store.deck(openId);
    if (!d) { location.hash = 'deck'; return; }
    const n = Store.deckCount(d), problems = Store.deckProblems(d);
    if (document.activeElement !== $('deck-name')) $('deck-name').value = d.name;
    $('deck-count').textContent = `${n} / ${Store.DECK_SIZE}枚`;
    $('deck-state').textContent = problems.length ? problems.join('／') : 'このデッキで遊べます。';
    const curve = [1, 2, 3].map(k => `コスト${k}: ${entries(d).reduce((a, e) => a + (e.card.cost === k ? e.count : 0), 0)}枚`);
    const spells = entries(d).reduce((a, e) => a + (e.card.isSpell ? e.count : 0), 0);
    $('deck-curve').textContent = `${curve.join('　')}　呪文: ${spells}枚`;
    $('deck-cards').replaceChildren(...entries(d).map(e => row(d, e.card, e.count)));

    const f = $('pool-text').value.trim().normalize('NFKC'), cost = $('pool-cost').value;
    const pool = Store.cards().slice().sort((a, b) => b.at - a.at).map(x => Store.cardOf(x.name))
      .filter(c => !d.list[c.name] && (!f || c.name.includes(f)) && (!cost || String(c.cost) === cost))
      .sort((a, b) => RANK[b.rarity] - RANK[a.rarity]);
    $('pool-cards').replaceChildren(...pool.slice(0, shown).map(c => row(d, c, 0)));
    $('pool-more').hidden = pool.length <= shown;
    $('pool-empty').hidden = pool.length > 0;

    $('make').disabled = problems.length > 0;
    $('deck-battle').hidden = problems.length > 0 || !window.Battle;
  }

  $('deck-new').onclick = () => { const d = Store.createDeck(); if (d) location.hash = 'deck/' + d.id; };
  $('deck-name').onchange = e => { Store.renameDeck(openId, e.target.value); clearZip(); renderEdit(); };
  $('deck-auto').onclick = () => { Store.autoFill(openId); clearZip(); renderEdit(); };
  $('deck-clear').onclick = () => {
    const d = Store.deck(openId);
    if (d) Object.keys(d.list).forEach(name => Store.setCount(openId, name, 0));
    clearZip(); renderEdit();
  };
  let sure = false;
  $('deck-delete').onclick = () => {
    if (!sure) { sure = true; $('deck-delete').textContent = 'もう一度押すと削除します'; return; }
    Store.removeDeck(openId); location.hash = 'deck';
  };
  $('pool-text').oninput = $('pool-cost').oninput = () => { shown = PAGE; renderEdit(); };
  $('pool-more').onclick = () => { shown += PAGE; renderEdit(); };
  $('deck-battle').onclick = () => { location.hash = 'battle/' + openId; };

  $('make').onclick = async () => {
    const d = Store.deck(openId);
    if (!d || Store.deckProblems(d).length) return;
    clearZip();
    $('make').disabled = true;
    try {
      const blob = await window.DeckZip.build(d.name, entries(d), (i, n) => { $('zipstatus').textContent = `作っています… ${i} / ${n}`; });
      zipUrl = URL.createObjectURL(blob);
      $('ziplink').href = zipUrl; $('ziplink').download = 'kotofuda-deck.zip';
      $('ziplink').onclick = window.UI.hosted ? e => { e.preventDefault(); window.UI.download(blob, 'kotofuda-deck.zip'); } : null;
      $('zipdone').hidden = false;
      $('zipstatus').textContent = `できました（${(blob.size / 1024 / 1024).toFixed(1)}MB）`;
    } catch (e) {
      console.error(e);
      $('zipstatus').textContent = 'ZIP を作れませんでした。ページを読み込み直して、もう一度試してください。';
    }
    $('make').disabled = false;
  };

  register('deck', {
    show(id) {
      if (id !== openId) { clearZip(); $('pool-text').value = ''; $('pool-cost').value = ''; shown = PAGE; }
      openId = id && Store.deck(id) ? id : '';
      sure = false; $('deck-delete').textContent = 'このデッキを削除';
      $('deck-index').hidden = !!openId; $('deck-edit').hidden = !openId;
      if (openId) renderEdit(); else renderList();
    },
  });
})();
