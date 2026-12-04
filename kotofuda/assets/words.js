// 10連で使う「ランダムな言葉」を作る。できた言葉からカードが決まるので、ここを直してもカードの中身は変わらない
// （版は上げなくてよい）。実在の作品名・人名が出ないように、足すときは普通の言葉だけにする。
// 言語ごとに単語表と組み立て方を持つ（2026-12-04 に6言語を足した）。言語は画面の言語（I18N.lang）。
// ほかの言語の「だれ」「技」は、名前からカードを決める辞書（dict.js の CARD_DICT_INTL・CARD_SPELL_INTL）に
// 載っている語から選んで、絵の種類や呪文になるかが名前と合うようにしている。
// スペイン語・フランス語・ポルトガル語は、性で形の変わらない形容詞と「de ～」だけで組み立てる（性の一致を避ける）。
(function () {
  const split = s => s.trim().split(/\s+/);
  const list = s => s.split('|').map(x => x.trim()).filter(Boolean);

  const JA = {
    HEAD: split(`眠れる 最強の かわいい 泣き虫の 深夜の 炎の 氷の 雷の 光の さすらいの 伝説の 月夜の 森の 海辺の 星降る
      はらぺこの のんびり屋の 怒りの 微笑む 旅する 見習いの 不思議な 小さな 孤高の 気まぐれな 本気の 寝起きの 雨の日の 夕暮れの 朝焼けの
      古の 真紅の 蒼き 黄金の 白銀の 闇夜の ふわふわ もちもち きらきら ぷるぷる ガチの リアル 怖い 涙の 思い出の 無敵の 必殺の 日曜の 放課後の 残業中の`),
    WHO: split(`猫 子猫 黒猫 犬 柴犬 うさぎ 鳥 鷹 金魚 まぐろ カブトムシ 蝶 ホタテ 真珠貝 竜 飛竜 スライム ゴーレム おばけ 幽霊 小悪魔 サボテン
      騎士 勇者 侍 魔法使い 魔女 賢者 旅人 冒険家 料理人 シェフ 学生 受験生 会社員 部長 ロボ 機械人形 おにぎり ケーキ プリン 自転車 目覚まし時計`),
    TAIL: ['王', '番長', '隊長', '博士', '見習い', '名人', 'の子', '二世', '大将', '師匠'],
    SCENE: split(`流れ星 彗星 海 荒波 山 谷 森 嵐 台風 星空 銀河 月 満月 惑星 炎 光 夢 月曜日 締切 残業 連休 明日`),
    ACT: ['の祈り', 'の術', 'の歌', '斬り', 'の一撃', 'の波動', 'の必殺技', 'アタック', 'の呪文', 'の嵐'],
  };

  // 中国語（簡体字）: 形容＋だれ＋肩書き（日本語と同じ並び・空白なし）
  const ZH = {
    HEAD: split(`沉睡的 最强的 可爱的 爱哭的 深夜的 火焰 冰之 雷之 光之 流浪的 传说中的 月夜的 森林的 海边的 饿肚子的 慢吞吞的
      愤怒的 微笑的 旅行中的 见习 不可思议的 小小的 孤高的 任性的 认真的 刚睡醒的 雨天的 黄昏的 远古的 真红的 苍蓝的
      黄金 白银 暗夜的 软绵绵的 闪闪发光的 无敌的 周日的 放学后的 加班中的`),
    WHO: split(`猫咪 小猫 黑猫 狗狗 小狗 兔子 小鸟 老鹰 金鱼 鲨鱼 甲虫 蝴蝶 扇贝 珍珠 巨龙 史莱姆 巨人 幽灵 小恶魔 仙人掌
      骑士 勇者 武士 魔法师 女巫 贤者 旅行者 冒险家 厨师 学生 上班族 经理 机器人 人偶 饭团 蛋糕 布丁 自行车 闹钟 企鹅 狐狸 熊猫 海盗 忍者 吸血鬼 凤凰 独角兽`),
    TAIL: ['王', '老大', '队长', '博士', '学徒', '达人', '二世', '大将', '师父', '宝宝'],
    SCENE: split(`流星 彗星 大海 巨浪 高山 森林 暴风雨 台风 星空 银河 月亮 满月 行星 火焰 光芒 梦想 星期一 截止日 加班 长假 明天`),
    ACT: ['的祈祷', '之歌', '斩击', '光线', '必杀技', '攻击', '咒语', '奇迹', '诅咒'],
  };

  // 韓国語: 形容 だれ 肩書き（空白で区切る）
  const KO = {
    HEAD: list(`잠자는|최강의|귀여운|울보|한밤중의|불꽃의|얼음의|번개의|빛의|떠돌이|전설의|달밤의|숲속의|바닷가의|배고픈|느긋한|분노의|미소 짓는|
      여행하는|견습|신비한|작은|고독한|변덕쟁이|진지한|잠이 덜 깬|비 오는 날의|노을의|고대의|진홍의|푸른|황금|은빛|어둠의|말랑말랑|반짝반짝|무적의|일요일의|방과 후의|야근 중인`),
    WHO: split(`고양이 냥이 강아지 토끼 독수리 부엉이 금붕어 상어 나비 진주 조개 드래곤 슬라임 골렘 유령 악마 선인장
      기사 용사 무사 마법사 마녀 현자 여행자 모험가 요리사 학생 직장인 부장님 로봇 인형 주먹밥 케이크 푸딩 자전거 시계 펭귄 여우 판다 해적 닌자 뱀파이어 불사조 유니콘`),
    TAIL: ['왕', '대장', '박사', '견습생', '명인', '2세', '장군', '사부', '짱'],
    SCENE: split(`유성 혜성 바다 파도 산 숲 폭풍 태풍 별하늘 은하수 달 보름달 행성 불꽃 빛 꿈 월요일 마감 야근 연휴 내일`),
    ACT: ['의 기도', '의 마법', '의 노래', ' 베기', ' 펀치', ' 광선', '의 필살기', ' 공격', '의 주문', '의 기적'],
  };

  // 英語: [肩書き] [形容] だれ ／ [形容] 場面 技
  const EN = {
    TITLE: ['King', 'Captain', 'Doctor', 'Master', 'Little', 'Sir', 'Lady', 'Professor', 'Boss'],
    HEAD: list(`Sleepy|Mighty|Cute|Crybaby|Midnight|Flame|Frost|Thunder|Shining|Wandering|Legendary|Moonlit|Forest|Seaside|Starry|Hungry|Lazy|
      Angry|Smiling|Rookie|Mystic|Tiny|Lonely|Fickle|Serious|Rainy|Sunset|Ancient|Crimson|Azure|Golden|Silver|Shadow|Fluffy|Squishy|
      Sparkly|Wobbly|Epic|Spooky|Invincible|Sunday|Overtime`),
    WHO: list(`Cat|Kitten|Dog|Puppy|Bunny|Owl|Hawk|Goldfish|Shark|Beetle|Butterfly|Pearl|Dragon|Slime|Golem|Ghost|Imp|Cactus|Knight|Hero|
      Samurai|Wizard|Witch|Sage|Traveler|Adventurer|Chef|Student|Robot|Puppet|Rice Ball|Cake|Pudding|Bicycle|Alarm Clock|Penguin|Fox|
      Bear|Panda|Pirate|Ninja|Vampire|Phoenix|Unicorn|Mermaid`),
    TAIL: ['Jr.', 'II', 'the Great'],
    SCENE: list(`Meteor|Comet|Ocean|Mountain|Forest|Storm|Typhoon|Starlight|Galaxy|Moon|Full Moon|Planet|Flame|Light|Dream|Monday|Deadline|Overtime|Holiday|Tomorrow`),
    ACT: ['Prayer', 'Spell', 'Song', 'Slash', 'Strike', 'Wave', 'Blast', 'Attack', 'Beam', 'Punch', 'Miracle'],
  };

  // スペイン語・フランス語・ポルトガル語: [肩書き] だれ [形容] [de ～] ／ [大きい] 技 de 場面
  const ES = {
    TITLE: ['Rey', 'Capitán', 'Doctor', 'Maestro', 'Jefe', 'General', 'Súper'],
    WHO: list(`Gato|Gatito|Perro|Lobo|Conejo|Águila|Búho|Cuervo|Tiburón|Pulpo|Tortuga|Mariposa|Abeja|Dragón|Gelatina|Gigante|Fantasma|Demonio|
      Duende|Hongo|Caballero|Héroe|Guerrero|Samurái|Mago|Bruja|Sabio|Viajero|Aventurero|Cocinero|Estudiante|Robot|Muñeca|Pastel|Bicicleta|
      Reloj|Pingüino|Zorro|Oso|Panda|Pirata|Ninja|Vampiro|Fénix|Unicornio|Sirena`),
    ADJ: list(`Valiente|Salvaje|Rebelde|Veloz|Feliz|Gigante|Invencible|Imparable|Errante|Brillante|Elegante`),
    OF: list(`de Medianoche|de Fuego|de Hielo|del Trueno|de Luz|del Bosque|del Mar|de la Luna|de las Estrellas|del Lunes|del Domingo|de Oro|
      de Plata|de la Lluvia|del Atardecer|del Amanecer|de la Tormenta|del Abismo`),
    BIG: ['Gran', 'Súper'],
    ACT: list(`Hechizo|Magia|Ataque|Golpe|Puñetazo|Patada|Rayo|Oración|Canción|Maldición|Milagro`),
    SCENE: list(`Medianoche|Cometa|Estrellas|Tormenta|Lluvia|Viento|Fuego|Hielo|Trueno|Luna|Lunes|Domingo|Mar|Montaña|Bosque|Galaxia|Sueños|Amor|Esperanza|Volcán`),
    de: () => 'de ',
  };
  const FR = {
    TITLE: ['Roi', 'Capitaine', 'Docteur', 'Maître', 'Chef', 'Général', 'Super'],
    WHO: list(`Chat|Chaton|Chien|Loup|Lapin|Aigle|Hibou|Corbeau|Requin|Pieuvre|Tortue|Papillon|Abeille|Dragon|Gelée|Géant|Fantôme|Démon|Lutin|
      Champignon|Chevalier|Héros|Guerrier|Magicien|Sorcière|Sage|Voyageur|Aventurier|Cuisinier|Élève|Robot|Poupée|Gâteau|Vélo|Horloge|
      Pingouin|Renard|Ours|Panda|Pirate|Ninja|Vampire|Phénix|Licorne|Sirène`),
    ADJ: list(`Rebelle|Sauvage|Magique|Timide|Rapide|Céleste|Invincible|Fantastique|Étrange|Fidèle|Mystique|Terrible|Féroce|Énorme|Agile`),
    OF: list(`de Minuit|de Feu|de Glace|du Tonnerre|de Lumière|de la Forêt|de la Mer|de la Lune|des Étoiles|du Lundi|du Dimanche|d’Or|d’Argent|
      de la Pluie|du Crépuscule|de l’Aube|de la Tempête|de l’Abîme`),
    BIG: ['Grand', 'Super'],
    ACT: list(`Sort|Magie|Attaque|Coup|Prière|Chanson|Malédiction|Miracle`),
    SCENE: list(`Minuit|Comète|Étoiles|Tempête|Pluie|Vent|Feu|Glace|Tonnerre|Lune|Lundi|Mer|Montagne|Forêt|Galaxie|Rêve|Amour|Espoir|Volcan|Orage`),
    // 母音や h で始まる語の前は d’
    de: w => /^[AEIOUYÉÈÊÂÎÔH]/.test(w) ? 'd’' : 'de ',
  };
  const PT = {
    TITLE: ['Rei', 'Capitão', 'Doutor', 'Mestre', 'Chefe', 'General', 'Super'],
    WHO: list(`Gato|Gatinho|Cão|Lobo|Coelho|Águia|Coruja|Corvo|Tubarão|Polvo|Borboleta|Abelha|Dragão|Geleia|Gigante|Fantasma|Demônio|
      Cogumelo|Cavaleiro|Herói|Guerreiro|Samurai|Feiticeiro|Bruxa|Sábio|Viajante|Aventureiro|Cozinheiro|Estudante|Robô|Boneca|Bolo|
      Bicicleta|Relógio|Pinguim|Raposa|Urso|Panda|Pirata|Ninja|Vampiro|Fênix|Unicórnio|Sereia`),
    ADJ: list(`Valente|Selvagem|Rebelde|Veloz|Feliz|Gigante|Invencível|Imbatível|Terrível|Brilhante|Elegante|Errante`),
    OF: list(`da Meia-Noite|de Fogo|de Gelo|do Trovão|de Luz|da Floresta|do Mar|da Lua|das Estrelas|da Segunda|do Domingo|de Ouro|de Prata|
      da Chuva|do Amanhecer|da Tempestade|do Abismo`),
    BIG: ['Grande', 'Super'],
    ACT: list(`Feitiço|Magia|Ataque|Golpe|Soco|Chute|Oração|Canção|Maldição|Milagre`),
    SCENE: list(`Meia-Noite|Cometa|Estrelas|Tempestade|Chuva|Vento|Fogo|Gelo|Trovão|Lua|Segunda-Feira|Mar|Montanha|Floresta|Galáxia|Sonhos|Amor|Esperança|Vulcão`),
    de: () => 'de ',
  };

  function random() {
    if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }
  const pick = (r, l) => l[Math.floor(r() * l.length)];
  const join = (...parts) => parts.filter(Boolean).join(' ');

  // 日本語・中国語（空白なし）、韓国語（空白あり）: 形容＋だれ＋肩書き ／ 形容＋場面＋技
  const eastern = (W, sp) => r => {
    if (r() < .2) return (r() < .4 ? pick(r, W.HEAD) + sp : '') + pick(r, W.SCENE) + pick(r, W.ACT);
    const head = r() < .85 ? pick(r, W.HEAD) : '';
    const tail = r() < .18 || !head ? pick(r, W.TAIL) : '';
    return (head ? head + sp : '') + pick(r, W.WHO) + (tail ? sp + tail : '');
  };
  const english = r => {
    if (r() < .2) return join(pick(r, EN.SCENE), pick(r, EN.ACT));
    const title = r() < .18 ? pick(r, EN.TITLE) : '';
    const head = r() < .8 || !title ? pick(r, EN.HEAD) : '';
    const tail = !title && r() < .08 ? pick(r, EN.TAIL) : '';
    return join(title, head, pick(r, EN.WHO), tail);
  };
  const romance = W => r => {
    if (r() < .2) { const scene = pick(r, W.SCENE); return join(r() < .3 ? pick(r, W.BIG) : '', pick(r, W.ACT), W.de(scene) + scene).replace(/’ /g, '’'); }
    const title = r() < .18 ? pick(r, W.TITLE) : '';
    const adj = r() < .45 ? pick(r, W.ADJ) : '';
    const of = r() < .7 || (!adj && !title) ? pick(r, W.OF) : '';
    return join(title, pick(r, W.WHO), adj, of);
  };
  const MAKE = { ja: eastern(JA, ''), zh: eastern(ZH, ''), ko: eastern(KO, ' '), en: english, es: romance(ES), fr: romance(FR), pt: romance(PT) };
  const lang = () => (window.I18N && MAKE[window.I18N.lang]) ? window.I18N.lang : 'ja';

  function name(r = random, l = lang()) { return MAKE[l](r); }
  /** 持っていない言葉を n 個 */
  function names(n, owned = () => false, r = random, l = lang()) {
    const out = new Set();
    for (let i = 0; i < n * 50 && out.size < n; i++) { const x = name(r, l); if (x.length <= 20 && !owned(x)) out.add(x); }
    return [...out];
  }
  window.Words = { name, names };
})();
