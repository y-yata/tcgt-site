// ミッション: 一度だけの目標（制覇・収集）と、今日のお題。達成したら「受け取る」で金箔をもらう。
// 達成の記録は store.js が持ち、ここは「何が目標か」と「達成したか」を決める。画面には依存しない。
(function () {
  const REWARD = { theme: 15, firstDeck: 20, beat: 20, allHard: 100, cards50: 30, cards200: 80 };
  const COLORS = ['火', '氷', '雷', '光'];
  // カードの題材の名前（core.js の SUBJECTS の label）
  const SUBJECTS = ['猫', '犬', 'うさぎ', '鳥', '魚', '虫', '貝', 'ハムスター', 'くま', 'パンダ', 'きつね', 'ペンギン', '馬', 'ライオン', 'ぞう', 'うし', 'ぶた', 'ひつじ', 'さる',
    '竜', 'スライム', 'ゴーレム', 'おばけ', '小悪魔', '人食い植物', '鬼', 'がいこつ', '不死鳥', 'ユニコーン', '人魚', '吸血鬼',
    '騎士', '魔法使い', '旅人', '料理人', '学生', '会社員', '忍者', '侍', '海賊', 'お姫様', '医者', '探偵',
    'ロボット', '機械人形', 'おにぎり', 'ケーキ', '自転車', '目覚まし時計', '車', '電車', 'すし', 'ラーメン', '本', 'ぬいぐるみ'];

  /** その日のお題。日付だけで決まる（だれの端末でも同じ日は同じ） */
  function themeOf(date) {
    const [y, m, d] = date.split('-').map(Number);
    const day = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
    const kind = day % 3;
    const subject = SUBJECTS[(day * 7) % SUBJECTS.length];
    const color = COLORS[Math.floor(day / 3) % COLORS.length];
    const L = v => window.I18N ? I18N.slot(v) : v;
    if (kind === 0) return { subject, text: _t('「{x}」が出る言葉を見つけよう', { x: L(subject) }) };
    if (kind === 1) return { subject, color, text: _t('{c}の「{x}」が出る言葉を見つけよう', { c: L(color), x: L(subject) }) };
    return { spell: true, color, text: _t('{c}の呪文になる言葉を見つけよう', { c: L(color) }) };
  }
  function matches(theme, card) {
    if (theme.color && card.el.item.label !== theme.color) return false;
    if (theme.spell) return card.isSpell;
    return !card.isSpell && [card.sub.item.label, card.sub2 && card.sub2.label].includes(theme.subject);
  }

  /** いまのミッションの一覧。{ id, daily, title, note, reward, now, max, done, claimed }（now / max が達成の度合い） */
  function list() {
    const Store = window.Store, m = Store.missionState();
    const out = [];
    const theme = themeOf(m.daily.date);
    out.push({ id: 'theme', daily: true, title: theme.text, reward: REWARD.theme, now: m.daily.done ? 1 : 0, max: 1, claimed: m.daily.claimed,
      note: m.daily.done ? _t('「{name}」で達成しました', { name: m.daily.done }) : _t('「作る」か「10連 → 名前を入れる」で、初めての言葉を入れて見つけます') });
    const once = (id, title, now, max, note = '') => out.push({ id, title, reward: REWARD[id.split(':')[0]], now: Math.min(now, max), max, claimed: m.claimed.includes(id), note });
    // デッキは、決まりに合う20枚で達成。それまでは、いちばん進んでいるデッキの枚数
    const decked = Store.decks().some(d => !Store.deckProblems(d).length);
    once('firstDeck', _t('はじめてデッキを組む'), decked ? Store.DECK_SIZE : Math.min(Store.DECK_SIZE - 1, Math.max(0, ...Store.decks().map(Store.deckCount))), Store.DECK_SIZE);
    for (const d of window.CpuDecks) once('beat:' + d.id, _t('「{name}」に勝つ（ふつう以上）', { name: _t(d.name) }), m.beat.includes(d.id + ':normal') || m.beat.includes(d.id + ':hard') ? 1 : 0, 1);
    once('allHard', _t('コンセプトデッキ全部に「つよい」で勝つ'), window.CpuDecks.filter(d => m.beat.includes(d.id + ':hard')).length, window.CpuDecks.length);
    const n = Store.cards().length;
    once('cards50', _t('カードを{n}枚集める', { n: 50 }), n, 50);
    once('cards200', _t('カードを{n}枚集める', { n: 200 }), n, 200);
    // 受け取ったものは、あとから条件を外れても達成のまま
    return out.map(x => ({ ...x, now: x.claimed ? x.max : x.now, done: x.claimed || x.now >= x.max }));
  }
  const waiting = () => list().filter(x => x.done && !x.claimed);
  function claim(id) {
    const item = waiting().find(x => x.id === id);
    if (!item) return 0;
    window.Store.markClaimed(id);
    return window.Store.earnGold(item.reward);
  }

  window.Missions = { themeOf, matches, list, waiting, claim };
})();
