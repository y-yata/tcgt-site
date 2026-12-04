// 「デッキ」タブ: 持っているカードから20枚のデッキを組む。TCG-T 用の ZIP も作れる
(function () {
  const { $, el, button, thumb, register } = window.UI;
  const Store = window.Store;
  const RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };
  const PAGE = 40;
  let openId = '';
  let shown = PAGE;

  const entries = d => Object.entries(d.list).map(([name, count]) => ({ card: Store.cardOf(name), count }))
    .sort((a, b) => a.card.cost - b.card.cost || RANK[b.card.rarity] - RANK[a.card.rarity]);

  /** 一覧の小さな内わけ: コストごとの小さな柱（UR は金の印）と、キャラ・呪文の数 */
  function miniStats(d) {
    const list = entries(d);
    const at = k => list.filter(e => e.card.cost === k);
    const sum = (l, f) => l.reduce((a, e) => a + (f(e.card) ? e.count : 0), 0);
    const cols = [1, 2, 3].map(k => ({ k, chara: sum(at(k), c => !c.isSpell), spell: sum(at(k), c => c.isSpell), ur: at(k).some(e => e.card.rarity === 'UR') }));
    const top = Math.max(8, ...cols.map(c => c.chara + c.spell));
    const chara = sum(list, c => !c.isSpell), spell = sum(list, c => c.isSpell);
    const seg = (n, cls) => { if (!n) return null; const i = el('i', { className: cls }); i.style.height = (n / top) * 100 + '%'; return i; };
    const box = el('span', { className: 'ministats' },
      el('span', { className: 'minicurve' }, ...cols.map(c => el('span', { className: 'minicol' },
        el('span', { className: 'minibar' + (c.ur ? ' ur' : '') }, seg(c.spell, 'ps'), seg(c.chara, 'pc')),
        el('small', {}, `${c.k}:`, el('b', { textContent: String(c.chara + c.spell) }))))),
      el('span', { className: 'minikind' }, el('i', { className: 'pc' }), _t('キャラ'), el('b', { textContent: String(chara) }),
        el('i', { className: 'ps' }), _t('呪文'), el('b', { textContent: String(spell) })));
    box.setAttribute('aria-label', cols.map(c => _t('コスト{k} {n}枚', { k: c.k, n: c.chara + c.spell })).join(_t('・')) + _t('、キャラ{a}・呪文{b}', { a: chara, b: spell }));
    return box;
  }

  function renderList() {
    const decks = Store.decks();
    $('deck-list').replaceChildren(...decks.map(d => {
      const problems = Store.deckProblems(d);
      const cover = entries(d).sort((a, b) => RANK[b.card.rarity] - RANK[a.card.rarity])[0];
      const row = el('a', { className: 'deckrow', href: '#deck/' + d.id });
      if (cover) { const t = thumb(cover.card); t.tabIndex = -1; row.append(t); } else row.append(el('span', { className: 'thumb blank' }));
      const ready = !problems.length;
      const n = Store.deckCount(d);
      const name = el('span', { className: 'deckname' }, el('b', { textContent: d.name }));
      if (ready) name.insertAdjacentHTML('beforeend', '<svg class="deckok" viewBox="0 0 16 16" role="img" aria-label="' + _t('対戦に使えます') + '"><circle cx="8" cy="8" r="7"/><path d="M4.8 8.3l2.1 2.1 4.3-4.6"/></svg>');
      row.append(el('span', { className: 'deckinfo' }, name,
        el('small', { className: 'deckcount' + (ready ? '' : ' warn') },
          el('b', { textContent: String(n) }), ' / 20', ready ? null : el('span', { textContent: n < 20 ? _t('あと{n}枚', { n: 20 - n }) : n > 20 ? _t('{n}枚多い', { n: n - 20 }) : problems[0] })),
        miniStats(d)));
      const rename = button(_t('名前を変える'), () => renameDialog(d), 'deckact');
      const out = button(_t('TCG-T へ'), () => exportDeck(d), 'deckact');
      out.disabled = problems.length > 0;
      out.title = problems.length ? problems[0] : _t('アプリ「TCG-T」で一人回しできる ZIP にします');
      return el('li', { className: 'deckitem' }, row, el('div', { className: 'deckacts' }, rename, out));
    }));
    $('deck-empty').hidden = decks.length > 0;
    // 組んだデッキがあるときだけ、一覧の下にアプリをそっと出す
    const promo = $('deck-promo');
    promo.hidden = !decks.some(d => !Store.deckProblems(d).length);
    if (!promo.hidden && !promo.firstChild) promo.append(window.UI.tcgtCard(_t('組んだデッキを、スマホで回してみる。「TCG-T へ」で作った ZIP を取り込めば、盤面ごとそろいます。'), { compact: true }));
  }

  /** 名前を変える（一覧から） */
  function renameDialog(d) {
    const input = el('input', { value: d.name, maxLength: 30, className: 'wide' });
    input.setAttribute('aria-label', _t('デッキの名前'));
    let close = () => {};
    const save = () => { const v = input.value.trim(); if (v) Store.renameDeck(d.id, v); close(); renderList(); };
    input.onkeydown = e => { if (e.key === 'Enter') save(); };
    close = window.UI.modal(el('h2', { textContent: _t('デッキの名前') }), input, button(_t('変える'), save, 'primary wide'));
    input.focus(); input.select();
  }

  /** TCG-T へ書き出す（デッキの ZIP）。窓の中で作って、保存のボタンを出す */
  async function exportDeck(d) {
    if (Store.deckProblems(d).length) return;
    const status = el('p', { className: 'small', role: 'status', textContent: _t('作っています…') });
    const done = el('div', { hidden: true });
    let url = '';
    const close = window.UI.modal(el('h2', { textContent: _t('TCG-T に書き出す') }),
      el('p', { className: 'small', textContent: _t('「{name}」の20枚を、アプリ「TCG-T」で一人回しできる ZIP にします。', { name: d.name }) }), status, done,
      el('p', { className: 'small getapp' }, _t('TCG-T アプリは '),
        el('a', { href: window.UI.TCGT.ios, target: '_blank', rel: 'noopener', textContent: 'App Store' }), ' ・ ',
        el('a', { href: window.UI.TCGT.android, target: '_blank', rel: 'noopener', textContent: 'Google Play' }), _t(' から')));
    try {
      const blob = await window.DeckZip.build(d.name, entries(d), (i, n) => { status.textContent = _t('作っています… {a} / {b}', { a: i, b: n }); });
      url = URL.createObjectURL(blob);
      const link = el('a', { className: 'button primary wide', href: url, download: 'kotofuda-deck.zip', textContent: _t('ZIP を保存する') });
      if (window.UI.hosted) link.onclick = e => { e.preventDefault(); window.UI.download(blob, 'kotofuda-deck.zip'); };
      const how = el('p', { className: 'small' }, _t('TCG-T アプリの「デッキ」→「ZIPから取り込む」で、保存した ZIP を選びます。'), el('a', { href: 'howto/#app', textContent: _t('くわしい手順') }));
      done.replaceChildren(link, how, el('p', { className: 'small', textContent: _t('保存できないときは、X などのアプリの中の画面ではなく、Safari や Chrome でこのページを開いてください。') }));
      done.hidden = false;
      link.focus({ preventScroll: true });   // 窓を開いたときに、紹介のリンクに印が付かないように
      status.textContent = _t('できました（{mb}MB）', { mb: (blob.size / 1024 / 1024).toFixed(1) });
    } catch (e) {
      console.error(e);
      status.textContent = _t('ZIP を作れませんでした。ページを読み込み直して、もう一度試してください。');
    }
    // 窓を閉じたら、作った ZIP の置き場を手放す
    const dialog = status.closest('dialog');
    if (dialog) dialog.addEventListener('close', () => { if (url) URL.revokeObjectURL(url); }, { once: true });
    return close;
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
    Store.setCount(d.id, card.name, count + delta); renderEdit();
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
    minus.setAttribute('aria-label', _t('{name} を1枚減らす', { name: card.name })); plus.setAttribute('aria-label', _t('{name} を1枚入れる', { name: card.name }));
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
    $('deck-count').textContent = _t('{a} / {b}枚', { a: n, b: Store.DECK_SIZE });
    $('deck-count').classList.toggle('full', !problems.length);
    $('deck-state').textContent = problems.length ? problems.join(_t('／')) : _t('このデッキで遊べます。');
    renderStats(d);
    $('deck-cards').replaceChildren(...entries(d).map(e => row(d, e.card, e.count, 'deck-cards')));

    const f = $('pool-text').value.trim().normalize('NFKC');
    const pool = Store.cards().slice().sort((a, b) => b.at - a.at).map(x => Store.cardOf(x.name))
      .filter(c => (!d.list[c.name] || stay.has(c.name)) && (!f || c.name.includes(f)) && window.UI.chipMatch(chips, c))
      .sort((a, b) => RANK[b.rarity] - RANK[a.rarity]);
    $('pool-cards').replaceChildren(...pool.slice(0, shown).map(c => row(d, c, d.list[c.name] || 0, 'pool-cards')));
    $('pool-more').hidden = pool.length <= shown;
    $('pool-empty').hidden = pool.length > 0;

    $('deck-export').disabled = problems.length > 0;
    $('deck-export').title = problems.length ? problems[0] : _t('アプリ「TCG-T」で一人回しできる ZIP にします');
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
    ring.setAttribute('aria-label', _t('{a} / {b}枚（キャラ{c}・呪文{d}）', { a: n, b: total, c: chara, d: spell }));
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
      node.setAttribute('aria-label', _t('コスト{k}: {a}枚（キャラ{c}・呪文{d}）', { k: c.k, a: m, c: c.chara, d: c.spell }));
      return node;
    };
    // UR は1種類まで（同じ UR なら2枚まで入れられる）。使い切ったら金色にする
    const urFact = l => {
      const kinds = l.filter(e => e.card.rarity === 'UR'), max = Store.MAX_UR_KINDS;
      const node = fact('UR', `${kinds.length}/${max}`, _t('種'));
      node.classList.toggle('ur', kinds.length >= max);
      node.title = kinds.length ? _t('UR: {list}（1種類まで）', { list: kinds.map(e => e.card.name).join(_t('・')) }) : _t('UR は1種類まで入れられます');
      node.setAttribute('aria-label', _t('UR {a}種類（{b}種類まで）', { a: kinds.length, b: max }));
      return node;
    };
    const fact = (label, value, unit) => el('div', { className: 'dsfact' }, el('span', { textContent: label }), el('p', { className: 'dsval' }, el('b', { textContent: value }), unit ? el('small', { textContent: unit }) : null));

    $('deck-stats').replaceChildren(
      el('div', { className: 'dshead' }, el('span', { textContent: _t('デッキの内わけ') }),
        el('span', { className: 'dslegend' }, el('i', { className: 'pc' }), _t('キャラ') + ' ', el('b', { textContent: String(chara) }),
          el('i', { className: 'ps' }), _t('呪文') + ' ', el('b', { textContent: String(spell) }),
          ...(list.some(e => e.card.rarity === 'UR') ? [el('i', { className: 'pc ur' }), 'UR'] : []))),
      el('div', { className: 'dsbody' }, ring, el('div', { className: 'dscurve' }, ...cols.map(col))),
      el('div', { className: 'dsfacts' },
        fact(_t('平均コスト'), n ? avgCost.toFixed(1) : '—'),
        fact(_t('平均パワー'), chara ? avgPow.toFixed(1) : '—'),
        fact(_t('SR以上'), String(sum(c => ['SR', 'SSR', 'UR'].includes(c.rarity))), _t('枚')),   // 残りの枚数は、輪と上の列に出ている
        urFact(list)));
    $('deck-stats').classList.toggle('grew', grew);
  }

  $('deck-new').onclick = () => { const d = Store.createDeck(); if (d) location.hash = 'deck/' + d.id; };
  $('deck-name').onchange = e => { Store.renameDeck(openId, e.target.value); renderEdit(); };
  $('deck-auto').onclick = () => { Store.autoFill(openId); renderEdit(); };
  $('deck-clear').onclick = () => {
    const d = Store.deck(openId);
    if (d) Object.keys(d.list).forEach(name => Store.setCount(openId, name, 0));
    renderEdit();
  };
  let sure = false;
  $('deck-delete').onclick = () => {
    if (!sure) { sure = true; $('deck-delete').textContent = _t('もう一度押すと削除します'); return; }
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
      $('deck-saved').textContent = _t('「{name}」を保存しました。', { name: d.name }) + (problems.length ? _t('（まだ遊べません: {why}）', { why: problems[0] }) : _t('このデッキで遊べます。'));
      $('deck-saved').hidden = false;
    }
    location.hash = 'deck';
  };

  $('deck-export').onclick = () => { const d = Store.deck(openId); if (d) exportDeck(d); };


  register('deck', {
    show(id) {
      if (id !== openId) { $('pool-text').value = ''; chips.clear(); shown = PAGE; }
      stay.clear();
      openId = id && Store.deck(id) ? id : '';
      sure = false; $('deck-delete').textContent = _t('このデッキを削除');
      $('deck-index').hidden = !!openId; $('deck-edit').hidden = !openId;
      if (openId) $('deck-saved').hidden = true;
      if (openId) renderEdit(); else renderList();
    },
  });
})();
