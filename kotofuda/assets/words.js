// 10連で使う「ランダムな言葉」を作る。できた言葉からカードが決まるので、ここを直してもカードの中身は変わらない
// （版は上げなくてよい）。実在の作品名・人名が出ないように、足すときは普通の言葉だけにする。
(function () {
  const split = s => s.trim().split(/\s+/);
  const HEAD = split(`眠れる 最強の かわいい 泣き虫の 深夜の 炎の 氷の 雷の 光の さすらいの 伝説の 月夜の 森の 海辺の 星降る
    はらぺこの のんびり屋の 怒りの 微笑む 旅する 見習いの 不思議な 小さな 孤高の 気まぐれな 本気の 寝起きの 雨の日の 夕暮れの 朝焼けの
    古の 真紅の 蒼き 黄金の 白銀の 闇夜の ふわふわ もちもち きらきら ぷるぷる ガチの リアル 怖い 涙の 思い出の 無敵の 必殺の 日曜の 放課後の 残業中の`);
  const WHO = split(`猫 子猫 黒猫 犬 柴犬 うさぎ 鳥 鷹 金魚 まぐろ カブトムシ 蝶 ホタテ 真珠貝 竜 飛竜 スライム ゴーレム おばけ 幽霊 小悪魔 サボテン
    騎士 勇者 侍 魔法使い 魔女 賢者 旅人 冒険家 料理人 シェフ 学生 受験生 会社員 部長 ロボ 機械人形 おにぎり ケーキ プリン 自転車 目覚まし時計`);
  const TAIL = ['王', '番長', '隊長', '博士', '見習い', '名人', 'の子', '二世', '大将', '師匠'];
  const SCENE = split(`流れ星 彗星 海 荒波 山 谷 森 嵐 台風 星空 銀河 月 満月 惑星 炎 光 夢 月曜日 締切 残業 連休 明日`);
  const ACT = ['の祈り', 'の術', 'の歌', '斬り', 'の一撃', 'の波動', 'の必殺技', 'アタック', 'の呪文', 'の嵐'];

  function random() {
    if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  function name(r = random) {
    const kind = r();
    if (kind < .2) return (r() < .4 ? pick(r, HEAD) : '') + pick(r, SCENE) + pick(r, ACT);
    const head = r() < .85 ? pick(r, HEAD) : '';
    const tail = r() < .18 || !head ? pick(r, TAIL) : '';
    return head + pick(r, WHO) + tail;
  }
  /** 持っていない言葉を n 個 */
  function names(n, owned = () => false, r = random) {
    const out = new Set();
    for (let i = 0; i < n * 50 && out.size < n; i++) { const x = name(r); if (x.length <= 20 && !owned(x)) out.add(x); }
    return [...out];
  }
  window.Words = { name, names };
})();
