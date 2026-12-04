// サイトの名前など。変えるときはここを直し、node web/card-maker/tools/build.js を実行する
// （各ページの <title> と見出しも直す）。
window.SITE = {
  title: 'ことふだカードゲーム',
  gameName: 'ことふだカードゲーム',    // アプリに取り込んだときのゲーム名
  hashtag: 'ことふだ',               // 共有の文に付けるハッシュタグ（日本語の画面）
  hashtagIntl: 'Kotofuda',           // 日本語以外の画面のハッシュタグ（海外の人も読める字で）
  deckName: 'ことふだのデッキ',
  /** 金箔（絵の格上げに使う）。数は仮 */
  gold: {
    create: 1,                         // 言葉からカードを1枚作る（初めての言葉だけ）。まとめて作るときも1枚ごと
    pull: 10,                          // おまかせの10連1回（回数は pull.freePerDay まで）
    win: { easy: 10, normal: 20, hard: 30 },
    lose: 1,                           // 負け・引き分け。投了は 0
    firstWin: 10,                      // その日の最初の勝ちに足す
    costs: [25, 50, 100, 300],         // 次の段の絵（R・SR・SSR・UR の見た目）にするのに使う数。もとのレア度が何でも同じ
  },
  pull: {
    size: 10,                          // 1回で出る枚数
    freePerDay: 5,                     // 1日に無料で引ける回数（仮。配分は未決）
    maxBonusPerDay: 5,                 // 動画の広告で増やせる回数の上限（仮。広告の許可が出るまで使わない）
  },
  /** 帯の広告（AdSense・assets/ads.js）。空のあいだは出さない。審査が通ったら、AdSense の画面の値を入れる */
  ads: {
    client: '',                        // 発行者 ID（ca-pub-…）
    slot: '',                          // 広告ユニットの ID（数字）
  },
};
