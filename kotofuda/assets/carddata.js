// core.js が作るカードを、対戦の処理（gen/engine.js）が使う形にする。ブラウザでも Node でも同じものを使う
(function (root) {
  function cardData(card, engine) {
    const subs = card.isSpell ? [] : [card.sub.item, card.sub2].filter(Boolean);
    return {
      name: card.name, cost: card.cost, power: card.isSpell ? 0 : card.power, isSpell: card.isSpell, color: card.el.item.label,
      traits: subs.flatMap(s => [s.cat, s.label]),
      abilities: engine.compile({ isSpell: card.isSpell, alt: card.alt, lines: card.lines }),
    };
  }
  root.cardData = cardData;
})(typeof window !== 'undefined' ? window : globalThis);
