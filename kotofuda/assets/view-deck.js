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

  /* 下の一覧（持っているカード）で「＋」を押したカードは、その場に残す。
     デッキの欄へ移ると、続けて2枚目を入れるのに探し直しになるので（デッキを開き直す・絞り込むと、いつもの並びに戻る） */
  const stay = new Set();

  /** 枚数を変えて描き直す。押した行が画面の同じ位置に来るようにスクロールを合わせ、押したボタンにフォーカスを戻す */
  function step(d, card, count, delta, where) {
    const pick = () => [...$(where).children].find(li => li.dataset.name === card.name);
    const before = pick();
    const top = before ? before.getBoundingClientRect().top : null;
    if (where === 'pool-cards' && delta > 0) stay.add(card.name);
    Store.setCount(d.id, card.name, count + delta); clearZip(); renderEdit();
    const after = pick();
    if (!after) return;
    if (top !== null) window.scrollBy(0, after.getBoundingClientRect().top - top);
    const again = after.querySelector(delta > 0 ? '.plus' : '.minus');
    (again && !again.disabled ? again : after.querySelector('.stepper button:not(:disabled)'))?.focus({ preventScroll: true });
  }

  function row(d, card, count, where) {
    const block = Store.addBlock(d, card.name);
    const minus = button('−', () => step(d, card, count, -1, where), 'minus');
    const plus = button('+', () => step(d, card, count, +1, where), 'plus');
    minus.disabled = count <= 0; plus.disabled = !!block; plus.title = block;
    minus.setAttribute('aria-label', card.name + ' を1枚減らす'); plus.setAttribute('aria-label', card.name + ' を1枚入れる');
    const li = el('li', { className: count ? 'in' : '' }, thumb(card, () => openCard(card)),
      el('span', { className: 'nm', textContent: card.name }),
      el('span', { className: 'stepper' }, minus, el('b', { textContent: String(count) }), plus));
    li.dataset.name = card.name;
    return li;
  }

  function renderEdit() {
    const d = Store.deck(openId);
    if (!d) { location.hash = 'deck'; return; }
    const n = Store.deckCount(d), problems = Store.deckProblems(d);
    if (document.activeElement !== $('deck-name')) $('deck-name').value = d.name;
    $('deck-count').textContent = `${n} / ${Store.DECK_SIZE}枚`;
    $('deck-count').classList.toggle('full', !problems.length);
    $('deck-state').textContent = problems.length ? problems.join('／') : 'このデッキで遊べます。';
    renderStats(d);
    $('deck-cards').replaceChildren(...entries(d).map(e => row(d, e.card, e.count, 'deck-cards')));

    const f = $('pool-text').value.trim().normalize('NFKC');
    const pool = Store.cards().slice().sort((a, b) => b.at - a.at).map(x => Store.cardOf(x.name))
      .filter(c => (!d.list[c.name] || stay.has(c.name)) && (!f || c.name.includes(f)) && window.UI.chipMatch(chips, c))
      .sort((a, b) => RANK[b.rarity] - RANK[a.rarity]);
    $('pool-cards').replaceChildren(...pool.slice(0, shown).map(c => row(d, c, d.list[c.name] || 0, 'pool-cards')));
    $('pool-more').hidden = pool.length <= shown;
    $('pool-empty').hidden = pool.length > 0;

    $('make').disabled = problems.length > 0;
    $('deck-battle').hidden = !window.Battle;
    $('deck-battle').disabled = problems.length > 0;
    $('deck-battle').title = problems.length ? problems[0] : '';
  }

  /**
   * 内わけ。左に「キャラ・呪文」の輪（真ん中に枚数）、右にコストごとの柱（カード1枚を1マスとして積む。下から キャラ → 呪文）、
   * 下に平均コストとキャラの平均パワー。
   */
  let lastStats = '';
  function renderStats(d) {
    const list = entries(d);
    const total = Store.DECK_SIZE;
    const sum = f => list.reduce((a, e) => a + (f(e.card) ? e.count : 0), 0);
    const n = sum(() => true), chara = sum(c => !c.isSpell), spell = n - chara;
    const cols = [1, 2, 3].map(k => ({ k, chara: sum(c => c.cost === k && !c.isSpell), spell: sum(c => c.cost === k && c.isSpell) }));
    const avgCost = n ? list.reduce((a, e) => a + e.card.cost * e.count, 0) / n : 0;
    const avgPow = chara ? list.reduce((a, e) => a + (e.card.isSpell ? 0 : e.card.power * e.count), 0) / chara : 0;
    const key = JSON.stringify([n, cols]);
    const grew = key !== lastStats; lastStats = key;

    // 輪: キャラ（朱）→ 呪文（藍）→ 空き（地）
    const deg = x => (x / total) * 360;
    const ring = el('div', { className: 'dsring' + (n === total ? ' full' : '') });
    ring.style.setProperty('--a', deg(chara) + 'deg');
    ring.style.setProperty('--b', deg(chara + spell) + 'deg');
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', `${n} / ${total}枚（キャラ${chara}・呪文${spell}）`);
    ring.append(el('div', { className: 'dsringin' },
      el('b', { textContent: String(n) }), el('span', { textContent: `/ ${total}` })));

    // 柱の段数は、いちばん多いコストに合わせる（少なくても5段）。2列で積むので、20枚でも10段
    const rows = Math.max(5, ...cols.map(c => Math.ceil((c.chara + c.spell) / 2)));
    const col = c => {
      const m = c.chara + c.spell;
      const pips = el('div', { className: 'dspips' });
      pips.style.setProperty('--rows', rows);
      // 1枚ずつ。下から キャラ → 呪文。それぞれの中では UR を下に置き、金の枠を付ける（どのコストに UR があるか分かるように）
      const at = list.filter(e => e.card.cost === c.k)
        .sort((a, b) => (a.card.isSpell - b.card.isSpell) || ((b.card.rarity === 'UR') - (a.card.rarity === 'UR')));
      for (const e of at) for (let i = 0; i < e.count; i++) {
        const pip = el('i', { className: (e.card.isSpell ? 'ps' : 'pc') + (e.card.rarity === 'UR' ? ' ur' : '') });
        if (e.card.rarity === 'UR') pip.title = 'UR: ' + e.card.name;
        pips.append(pip);
      }
      const node = el('div', { className: 'dscol' + (m ? '' : ' none') },
        el('b', { className: 'dsn', textContent: String(m) }), pips,
        el('span', { className: 'dscost', textContent: String(c.k) }),
        el('small', { className: 'dssub' }, el('i', { className: 'pc' }), String(c.chara), el('i', { className: 'ps' }), String(c.spell)));
      node.setAttribute('role', 'img');
      node.setAttribute('aria-label', `コスト${c.k}: ${m}枚（キャラ${c.chara}・呪文${c.spell}）`);
      return node;
    };
    // UR は1種類まで（同じ UR なら2枚まで入れられる）。使い切ったら金色にする
    const urFact = l => {
      const kinds = l.filter(e => e.card.rarity === 'UR'), max = Store.MAX_UR_KINDS;
      const node = fact('UR', `${kinds.length}/${max}`, '種');
      node.classList.toggle('ur', kinds.length >= max);
      node.title = kinds.length ? `UR: ${kinds.map(e => e.card.name).join('・')}（1種類まで）` : 'UR は1種類まで入れられます';
      node.setAttribute('aria-label', `UR ${kinds.length}種類（${max}種類まで）`);
      return node;
    };
    const fact = (label, value, unit) => el('div', { className: 'dsfact' }, el('span', { textContent: label }), el('p', { className: 'dsval' }, el('b', { textContent: value }), unit ? el('small', { textContent: unit }) : null));

    $('deck-stats').replaceChildren(
      el('div', { className: 'dshead' }, el('span', { textContent: 'デッキの内わけ' }),
        el('span', { className: 'dslegend' }, el('i', { className: 'pc' }), 'キャラ ', el('b', { textContent: String(chara) }),
          el('i', { className: 'ps' }), '呪文 ', el('b', { textContent: String(spell) }),
          ...(list.some(e => e.card.rarity === 'UR') ? [el('i', { className: 'pc ur' }), 'UR'] : []))),
      el('div', { className: 'dsbody' }, ring, el('div', { className: 'dscurve' }, ...cols.map(col))),
      el('div', { className: 'dsfacts' },
        fact('平均コスト', n ? avgCost.toFixed(1) : '—'),
        fact('平均パワー', chara ? avgPow.toFixed(1) : '—'),
        fact('SR以上', String(sum(c => ['SR', 'SSR', 'UR'].includes(c.rarity))), '枚'),   // 残りの枚数は、輪と上の列に出ている
        urFact(list)));
    $('deck-stats').classList.toggle('grew', grew);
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
  const G = window.UI.CHIP_GROUPS;
  const chips = window.UI.chipFilter($('pool-chips'), [G.rarity, G.cost, G.color, G.kind], () => { shown = PAGE; stay.clear(); renderEdit(); }, $('pool-text').parentElement);
  $('pool-text').oninput = () => { shown = PAGE; stay.clear(); renderEdit(); };
  $('pool-more').onclick = () => { shown += PAGE; renderEdit(); };
  $('deck-battle').onclick = () => { location.hash = 'battle/' + openId; };
  // 完了: 中身はその場で保存しているので、一覧へ戻って「保存しました」と出す
  $('deck-done').onclick = () => {
    const d = Store.deck(openId);
    if (d) {
      const problems = Store.deckProblems(d);
      $('deck-saved').textContent = `「${d.name}」を保存しました。` + (problems.length ? `（まだ遊べません: ${problems[0]}）` : 'このデッキで遊べます。');
      $('deck-saved').hidden = false;
    }
    location.hash = 'deck';
  };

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
      if (id !== openId) { clearZip(); $('pool-text').value = ''; chips.clear(); shown = PAGE; }
      stay.clear();
      openId = id && Store.deck(id) ? id : '';
      sure = false; $('deck-delete').textContent = 'このデッキを削除';
      $('deck-index').hidden = !!openId; $('deck-edit').hidden = !openId;
      if (openId) $('deck-saved').hidden = true;
      if (openId) renderEdit(); else renderList();
    },
  });
})();
