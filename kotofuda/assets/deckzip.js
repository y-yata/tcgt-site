// 組んだデッキから、TCG-T で取り込めるデッキの ZIP をブラウザの中で作る（docs/deck-zip.md の形式）。
(function () {
  const { seedOf } = window.CardCore;

  /** 型番は名前と版から決める。別のデッキを同じゲームに足しても、違うカードが同じ型番にならない */
  const codeOf = c => `KF-${seedOf(c.name).toString(16).padStart(8, '0')}-${c.ver.replace('.', '')}`.toUpperCase();

  const subjects = c => [c.sub.item, c.sub2].filter(Boolean);
  const uniq = list => [...new Set(list)];

  const attributes = c => ({
    kind: c.isSpell ? '呪文' : 'キャラ', cost: c.cost, ...(c.isSpell ? {} : { power: c.power }), color: c.el.item.label,
    // 呪文には特徴が無い（空の項目は入れない）
    ...(c.isSpell ? {} : { category: uniq(subjects(c).map(s => s.cat)), trait: uniq(subjects(c).map(s => s.label)) }),
    rarity: c.rarity, effect: [c.alt, c.text].filter(Boolean).join(' ') || '効果なし', ver: 'v' + c.ver,
  });

  async function jpeg(canvas) {
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob(b => (b ? resolve(b) : reject(new Error('画像を作れませんでした'))), 'image/jpeg', .85));
    return new Uint8Array(await blob.arrayBuffer());
  }

  /** ZIP を作る道具。text は JSON を、cards はカードの絵と一覧を入れる */
  function writer(total, onProgress) {
    const { encodeUtf8, ZipStreamBuilder } = window.ZipWriter;
    const parts = [];
    const zip = new ZipStreamBuilder(bytes => parts.push(bytes));
    const canvas = document.createElement('canvas');
    const list = [];
    let done = 0;
    const add = async (code, name, attrs, draw) => {
      await draw(canvas);
      zip.addEntry(`images/${code}.jpg`, await jpeg(canvas));
      list.push({ code, name, attributes: attrs, images: [`images/${code}.jpg`] });
      onProgress(++done, total);
    };
    const text = (path, value) => zip.addEntry(path, encodeUtf8(JSON.stringify(value, null, 1)));
    return {
      text,
      async cards(cards) { for (const c of cards) await add(codeOf(c), c.name, attributes(c), cv => window.CardRender.drawCard(cv, c)); },
      resource: () => add(window.CARD_BOARD.resCode, 'リソース', { kind: 'リソース' }, cv => window.CardRender.drawResource(cv)),
      finish() { text('cards/cards.json', list); zip.finish(); return new Blob(parts, { type: 'application/zip' }); },
    };
  }

  /** デッキの ZIP（盤面・デッキ・使うカード）。entries: [{ card, count }] */
  async function build(deckName, entries, onProgress = () => {}) {
    const cards = entries.map(e => e.card);
    const B = window.CARD_BOARD;
    const zip = writer(cards.length + 1, onProgress);
    await zip.cards(cards);
    await zip.resource();
    const rank = { UR: 4, SSR: 3, SR: 2, R: 1, N: 0 };
    const cover = [...cards].sort((a, b) => rank[b.rarity] - rank[a.rarity])[0];
    const deckJson = structuredClone(B.deckJson);
    deckJson.deck.name = deckName;
    deckJson.deck.cover = codeOf(cover);
    deckJson.deck.piles = [
      { id: 'mainDeck', name: 'メインデッキ', cards: entries.map(e => ({ code: codeOf(e.card), count: e.count })) },
      ...deckJson.deck.piles.filter(p => p.id !== 'mainDeck'),
    ];
    zip.text('game.json', B.gameJson);
    zip.text('deck.json', deckJson);
    return zip.finish();
  }

  /** カード一覧の ZIP（デッキと盤面は入れない・docs/card-zip.md の形式） */
  async function buildCards(cards, onProgress = () => {}) {
    const zip = writer(cards.length, onProgress);
    await zip.cards(cards);
    zip.text('game.json', window.CARD_BOARD.gameJson);
    return zip.finish();
  }

  window.DeckZip = { build, buildCards, codeOf };
})();
