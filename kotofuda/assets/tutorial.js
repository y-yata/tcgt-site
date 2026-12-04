// 練習の対戦の台本。カードの順番と CPU の手を決めておき、案内どおりに操作して一通りを体験する。
// 画面には依存しない（tools/check-tutorial.js が、台本どおりに勝てることを確かめる）。
// カードの版や対戦のルールを変えたら、check-tutorial.js を通し直す（カードの名前から中身が決まるので、版が変わると別のカードになる。2026-12-02 の版 0.25 で名前を選び直した）。
(function (root) {
  const _t = (typeof window !== 'undefined' && window._t) || (s => s);   // 画面の言葉（tools から読むときは訳さない）
  const ME = 0, CPU = 1;
  // [はじめの手札, 山札の上から]。残りは山札の下に積む
  const MY = {
    hand: ['雷の猫', '竜師匠', '夜ふかしファイア', '光の鷹', '森の鷹'],
    deck: ['古の侍王', '小さな竜', '犬の子'],
  };
  const FOE = {
    hand: ['賢者博士', '氷の勇者', '旅人の子', '騎士王', '鳥大将'],
    deck: ['鳥の子', '光の幽霊', '子猫師匠'],
  };
  const FILLER = ['雷の竜', 'ガチの犬', '古の黒猫', '子猫の子', '小さな蝶', '必殺の蝶', '怖い猫王', '星降る竜', '柴犬名人', '海辺の蝶', '深夜の竜', '無敵の猫'];
  const FOE_LIFE = 2;

  function create(E, lookup) {
    const fill = side => side.hand.concat(side.deck, FILLER).slice(0, 20);
    const s = E.createGame({ decks: [fill(MY), fill(FOE)], seed: 1, first: ME }, lookup);
    [MY, FOE].forEach((side, p) => {
      const all = fill(side).map((name, i) => ({ id: p * 100 + i + 1, name }));
      s.players[p].hand = all.slice(0, side.hand.length);
      s.players[p].deck = all.slice(side.hand.length);
    });
    s.players[CPU].life = FOE_LIFE;
    return s;
  }

  const inHand = (s, p, name) => s.players[p].hand.find(c => c.name === name);
  const onField = (s, p, name) => s.players[p].field.find(u => u.name === name);
  const idOf = x => (x ? x.id : -1);

  /* 台本の部品。by はだれの手か、make は打つ手、ok はあなたの手が合っているか、point は光らせる場所 */
  const play = (by, name, say) => ({ by, say, make: s => ({ type: 'play', id: idOf(inHand(s, by, name)), alt: false }), point: s => ({ hand: [idOf(inHand(s, by, name))] }) });
  const attack = (by, name, target, say) => ({
    by, say,
    make: s => ({ type: 'attack', id: idOf(onField(s, by, name)), target: target === 'life' ? 'life' : idOf(onField(s, 1 - by, target)) }),
    point: (s, mode) => (mode && mode.type === 'attack'
      ? (target === 'life' ? { button: _t('相手のライフを攻撃') } : { unit: [idOf(onField(s, 1 - by, target))] })
      : { unit: [idOf(onField(s, by, name))] }),
  });
  const end = (by, say) => ({ by, say, make: () => ({ type: 'end' }), point: () => ({ button: _t('ターンを終える') }) });
  const pass = by => ({ by, make: () => ({ type: 'choose', ids: [] }) });

  const STEPS = [
    play(ME, '雷の猫', _t('練習の対戦です。相手のライフを0にすると勝ち（ふつうは5。練習なので相手は2）。\nカードの左上の数字がコストで、毎ターンもらえるリソース（●）で払います。先攻の最初のターンは2つです。\n光っている「雷の猫」を押して、「場に出す」を選びましょう。')),
    end(ME, _t('出したばかりのキャラは、そのターンは攻撃できません。「ターンを終える」を押します。')),
    play(CPU, '賢者博士'),
    play(CPU, '氷の勇者'),
    end(CPU),
    attack(ME, '雷の猫', 'life', _t('あなたの番です。カードを1枚引き、リソースは3つになりました。\n雷の猫はもう攻撃できます。雷の猫を押して「攻撃する」→「相手のライフを攻撃」。\n相手の縦向きのキャラは、攻撃の相手に選べません。')),
    pass(CPU),
    play(ME, '竜師匠', _t('相手はブロックせず、ライフが1になりました（ライフが減った側は1枚引きます）。\n攻撃した雷の猫は横向きです。次は守り役に「竜師匠」を出します。出したばかりでも、ブロックはできます。')),
    end(ME, _t('「ターンを終える」を押しましょう。')),
    play(CPU, '旅人の子'),
    attack(CPU, '氷の勇者', 'life'),
    {
      by: ME, say: _t('ライフを攻撃されました。縦向きのキャラは、1体でブロックできます。\n竜師匠（パワー5）を押して、「ブロックする」。パワーが大きいほうが勝ち、同じなら両方倒れます。'),
      make: s => ({ type: 'choose', ids: [idOf(onField(s, ME, '竜師匠'))] }),
      point: (s, mode, picked) => (picked.length ? { button: _t('ブロックする') } : { unit: [idOf(onField(s, ME, '竜師匠'))] }),
    },
    pass(CPU),
    attack(CPU, '賢者博士', 'life'),
    end(CPU),
    attack(ME, '雷の猫', '賢者博士', _t('ライフが1つ減って、あなたは1枚引きました。\n攻撃した賢者博士は横向きのままです。横向きのキャラは攻撃できます。\n雷の猫を押して「攻撃する」→ 賢者博士を押します。')),
    {
      // どの手札を捨ててもよい（このあと使う呪文は除く）
      by: ME, say: _t('パワーは5対5。このままでは両方倒れます。\n攻撃する側は、手札を1枚捨てるとパワーを+2できます。夜ふかしファイア以外の手札を押して「捨てて、味方のパワー+2」→ 雷の猫を押します。'),
      make: s => ({ type: 'pitch', card: s.players[ME].hand.find(c => c.name !== '夜ふかしファイア').id, unit: idOf(onField(s, ME, '雷の猫')) }),
      ok: (s, a) => a.type === 'pitch' && a.unit === idOf(onField(s, ME, '雷の猫')) && a.card !== idOf(inHand(s, ME, '夜ふかしファイア')),
      point: (s, mode) => (mode && mode.type === 'pitch' ? { unit: [idOf(onField(s, ME, '雷の猫'))] }
        : { hand: s.players[ME].hand.filter(c => c.name !== '夜ふかしファイア').map(c => c.id) }),
    },
    { by: ME, say: _t('雷の猫のパワーが7になりました。「このまま戦う」を押します。（上げたパワーは、このターンの終わりまでです）'), make: () => ({ type: 'choose', ids: [] }), point: () => ({ button: _t('このまま戦う') }) },
    play(ME, '夜ふかしファイア', _t('勝ちました！残った旅人の子は縦向きなので攻撃できませんが、ライフへの攻撃はブロックしてきます。\n呪文「夜ふかしファイア」で倒しましょう。呪文は、使うとその場で効果が起きます。')),
    attack(ME, '竜師匠', 'life', _t('これで相手を守るキャラはいません。竜師匠で、相手のライフを攻撃して勝ちましょう！')),
  ];

  /** あなたの手が、いまの台本に合っているか */
  function accepts(step, s, action) {
    if (step.ok) return step.ok(s, action);
    const want = step.make(s);
    if (want.type !== action.type) return false;
    if (want.type === 'play') return want.id === action.id && !action.alt;
    if (want.type === 'attack') return want.id === action.id && want.target === action.target;
    if (want.type === 'choose') return want.ids.join() === action.ids.join();
    return true;
  }

  const DONE = _t('練習はこれで終わりです。おめでとうございます！\nほかに、キャラの「登場時」「攻撃時」などの効果があり、自動で処理されます。くわしくは「遊び方」へ。');

  root.Tutorial = { create, STEPS, accepts, DONE };
})(typeof window !== 'undefined' ? window : globalThis);
