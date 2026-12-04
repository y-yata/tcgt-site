// 名前からカードを決める決まり（同じ名前・同じ版なら、いつも同じカード）。
// 結果が1枚でも変わる変更をしたら CARD_VERSION を上げる。
/* ───────── 版 ─────────
 * カードを作る決まり一式（絵の材料・言葉の辞書・効果の候補・強さの配り方・選び方）の版。
 * 同じ言葉でも版が変わると別のカードになりうるので、作ったカードには必ず版を記す。
 * 上の一式のどれかを変えて、同じ言葉から出るカードが1枚でも変わるなら、版を上げる。
 * 見た目だけの変更（枠の色・光り方）は版を上げない。 */
// same: 中身がこの版とまったく同じ前の版（コード・ZIP・共有リンクを同じものとして読む）。1.0 は 0.27 と同じ中身で番号だけ上げた（2026-12-04）
const CARD_VERSION = { id: '1.0', date: '2026-12-04', same: ['0.27'] };

/* ───────── 材料 ───────── */
const ELEMENTS = [
  { id:'fire',  label:'火', fx:'fx-01-fire.png',    c1:'#d2553a', c2:'#ffc09a', keys:['炎','火','焔','ファイア','フレイム','赤','熱','燃','紅'] },
  { id:'ice',   label:'氷', fx:'fx-02-ice.png',     c1:'#3a8fd2', c2:'#b5e4ff', keys:['氷','雪','水','冷','凍','アイス','ブリザード','青','海','波','雨'] },
  { id:'volt',  label:'雷', fx:'fx-03-thunder.png', c1:'#c9a21a', c2:'#fff0a0', keys:['雷','電','稲妻','サンダー','ボルト','速','黄','嵐'] },
  { id:'light', label:'光', fx:'fx-04-light.png',   c1:'#8a63d6', c2:'#e8d8ff', keys:['光','聖','天','神','星','月','ライト','白','夢','祈'] },
];
// 主役（題材ごとに6つの雰囲気の絵がある）。7種類のうちキャラになる4種類
//   toned: 絵の置き場（<toned>-<雰囲気>.png）/ img: 絵がまだ無いときの代わり / special: SR・SSR 用の寄りの絵
const SUBJECTS = [
  // 動物
  { id:'cat',      cat:'動物', label:'猫',     toned:'chara/cat',      img:'sub-07-beast.png', special:['special/sp-cat.png'], keys:['猫','ねこ','ネコ','にゃ'] },
  { id:'dog',      cat:'動物', label:'犬',     toned:'chara/dog',      img:'sub-07-beast.png', special:['special/sp-dog.png'], keys:['犬','いぬ','イヌ','わん','ポチ'] },
  { id:'rabbit',   cat:'動物', label:'うさぎ', toned:'chara/rabbit',   img:'sub-07-beast.png', special:['special/sp-rabbit.png'], keys:['うさぎ','ウサギ','兎','ぴょん'] },
  { id:'bird',     cat:'動物', label:'鳥',     toned:'chara/bird',     img:'sub-06-bird.png',  special:['special/sp-06-bird-a.png'], keys:['鳥','鷹','翼','羽','鷲','つばさ'] },
  { id:'fish',     cat:'動物', label:'魚',     toned:'chara/fish',     img:'sub-06-bird.png', special:['special/sp-fish.png'],  keys:['魚','さかな','サカナ','鮭','まぐろ','金魚'] },
  { id:'bug',      cat:'動物', label:'虫',     toned:'chara/bug',      img:'sub-07-beast.png', special:['special/sp-bug.png'], keys:['虫','カブト','クワガタ','蝶','蜂','セミ'] },
  { id:'shell',    cat:'動物', label:'貝',     toned:'chara/shell',    img:'sub-04-slime.png', special:['special/sp-shell.png'], keys:['貝','ほたて','ホタテ','はまぐり','あさり','真珠'] },
  { id:'hamster', cat:'動物', label:'ハムスター', toned:'chara/hamster', img:'sub-07-beast.png', special:['special/sp-hamster.png'], keys:['ハムスター', 'はむすたー', 'ハムちゃん'] },
  { id:'bear', cat:'動物', label:'くま', toned:'chara/bear', img:'sub-07-beast.png', special:['special/sp-bear.png'], keys:['熊', 'くま', 'クマ'] },
  { id:'panda', cat:'動物', label:'パンダ', toned:'chara/panda', img:'sub-07-beast.png', special:['special/sp-panda.png'], keys:['パンダ', 'ぱんだ'] },
  { id:'fox', cat:'動物', label:'きつね', toned:'chara/fox', img:'sub-07-beast.png', special:['special/sp-fox.png'], keys:['狐', 'きつね', 'キツネ'] },
  { id:'penguin', cat:'動物', label:'ペンギン', toned:'chara/penguin', img:'sub-07-beast.png', special:['special/sp-penguin.png'], keys:['ペンギン', 'ぺんぎん'] },
  { id:'horse', cat:'動物', label:'馬', toned:'chara/horse', img:'sub-07-beast.png', special:['special/sp-horse.png'], keys:['馬', 'うま', 'ウマ'] },
  { id:'lion', cat:'動物', label:'ライオン', toned:'chara/lion', img:'sub-07-beast.png', special:['special/sp-lion.png'], keys:['ライオン', 'らいおん', '獅子'] },
  { id:'elephant', cat:'動物', label:'ぞう', toned:'chara/elephant', img:'sub-07-beast.png', special:['special/sp-elephant.png'], keys:['象', 'ゾウ', 'ぞうさん'] },
  { id:'cow', cat:'動物', label:'うし', toned:'chara/cow', img:'sub-07-beast.png', special:['special/sp-cow.png'], keys:['牛', 'ウシ', 'うしさん'] },
  { id:'pig', cat:'動物', label:'ぶた', toned:'chara/pig', img:'sub-07-beast.png', special:['special/sp-pig.png'], keys:['豚', 'ブタ', 'ぶた'] },
  { id:'sheep', cat:'動物', label:'ひつじ', toned:'chara/sheep', img:'sub-07-beast.png', special:['special/sp-sheep.png'], keys:['羊', 'ヒツジ', 'ひつじ'] },
  { id:'monkey', cat:'動物', label:'さる', toned:'chara/monkey', img:'sub-07-beast.png', special:['special/sp-monkey.png'], keys:['猿', 'サル', 'おさる'] },
  // モンスター
  { id:'dragon',   cat:'モンスター', label:'竜',       toned:'chara/dragon', img:'sub-01-dragon.png', special:['style-trial/style-b-print.png','style-trial/style-a-ink.png','style-trial/style-c-gouache.png'], keys:['竜','龍','ドラゴン','りゅう'] },
  { id:'slime',    cat:'モンスター', label:'スライム', toned:'chara/slime',  img:'sub-04-slime.png',  special:['special/sp-04-slime-c.png'], keys:['スライム','ぷる','もち','ゼリー','餅'] },
  { id:'golem',    cat:'モンスター', label:'ゴーレム', toned:'chara/golem',  img:'sub-05-golem.png',  special:['special/sp-05-golem-b.png'], keys:['岩','石','ゴーレム','巨人','壁','鉄'] },
  { id:'ghost',    cat:'モンスター', label:'おばけ',   toned:'chara/ghost',  img:'sub-04-slime.png', special:['special/sp-ghost.png'],  keys:['おばけ','お化け','幽霊','ゴースト','霊'] },
  { id:'imp',      cat:'モンスター', label:'小悪魔',   toned:'chara/imp',    img:'sub-01-dragon.png', special:['special/sp-imp.png'], keys:['悪魔','デビル','小悪魔','魔王'] },
  { id:'plant',    cat:'モンスター', label:'人食い植物', toned:'chara/plant', img:'sub-05-golem.png', special:['special/sp-plant.png'], keys:['植物','花','草','つる','サボテン'] },
  { id:'oni', cat:'モンスター', label:'鬼', toned:'chara/oni', img:'sub-01-dragon.png', special:['special/sp-oni.png'], keys:['鬼', 'オニ'] },
  { id:'skeleton', cat:'モンスター', label:'がいこつ', toned:'chara/skeleton', img:'sub-01-dragon.png', special:['special/sp-skeleton.png'], keys:['骸骨', 'がいこつ', 'ガイコツ'] },
  { id:'phoenix', cat:'モンスター', label:'不死鳥', toned:'chara/phoenix', img:'sub-01-dragon.png', special:['special/sp-phoenix.png'], keys:['不死鳥', 'フェニックス', 'ふしちょう'] },
  { id:'unicorn', cat:'モンスター', label:'ユニコーン', toned:'chara/unicorn', img:'sub-01-dragon.png', special:['special/sp-unicorn.png'], keys:['ユニコーン', '一角獣'] },
  { id:'mermaid', cat:'モンスター', label:'人魚', toned:'chara/mermaid', img:'sub-01-dragon.png', special:['special/sp-mermaid.png'], keys:['人魚', 'マーメイド', 'にんぎょ'] },
  { id:'vampire', cat:'モンスター', label:'吸血鬼', toned:'chara/vampire', img:'sub-01-dragon.png', special:['special/sp-vampire.png'], keys:['吸血鬼', 'ヴァンパイア', 'バンパイア'] },
  // 人
  { id:'knight',   cat:'人', label:'騎士',     toned:'chara/knight',   img:'sub-02-knight.png', special:['special/sp-02-knight-b.png'], keys:['騎士','剣','ナイト','勇者','戦士','侍','盾'] },
  { id:'mage',     cat:'人', label:'魔法使い', toned:'chara/mage',     img:'sub-03-mage.png',   special:['special/sp-03-mage-a.png'], keys:['魔法','魔女','賢者','魔導','ウィザード','博士'] },
  { id:'traveler', cat:'人', label:'旅人',     toned:'chara/traveler', img:'sub-03-mage.png', special:['special/sp-traveler.png'],   keys:['旅','冒険','さすらい','放浪'] },
  { id:'cook',     cat:'人', label:'料理人',   toned:'chara/cook',     img:'sub-02-knight.png', special:['special/sp-cook.png'], keys:['料理','シェフ','コック','ごはん','食堂'] },
  { id:'student',  cat:'人', label:'学生',     toned:'chara/student',  img:'sub-03-mage.png', special:['special/sp-student.png'],   keys:['学生','生徒','学校','受験','部活','先輩'] },
  { id:'office',   cat:'人', label:'会社員',   toned:'chara/office',   img:'sub-02-knight.png', special:['special/sp-office.png'], keys:['会社','社員','社長','部長','営業','出社'] },
  { id:'ninja', cat:'人', label:'忍者', toned:'chara/ninja', img:'sub-02-knight.png', special:['special/sp-ninja.png'], keys:['忍者', 'にんじゃ', 'くのいち'] },
  { id:'samurai', cat:'人', label:'侍', toned:'chara/samurai', img:'sub-02-knight.png', special:['special/sp-samurai.png'], keys:['侍', 'さむらい', '武士'] },
  { id:'pirate', cat:'人', label:'海賊', toned:'chara/pirate', img:'sub-02-knight.png', special:['special/sp-pirate.png'], keys:['海賊', 'かいぞく', 'パイレーツ'] },
  { id:'princess', cat:'人', label:'お姫様', toned:'chara/princess', img:'sub-02-knight.png', special:['special/sp-princess.png'], keys:['お姫様', '姫', 'プリンセス'] },
  { id:'doctor', cat:'人', label:'医者', toned:'chara/doctor', img:'sub-02-knight.png', special:['special/sp-doctor.png'], keys:['医者', 'お医者', 'ドクター'] },
  { id:'detective', cat:'人', label:'探偵', toned:'chara/detective', img:'sub-02-knight.png', special:['special/sp-detective.png'], keys:['探偵', 'たんてい', '名探偵'] },
  // もの
  { id:'robot',     cat:'もの', label:'ロボット',     toned:'chara/robot',     img:'sub-08-automaton.png', special:['special/sp-robot.png'], keys:['ロボ','メカ','マシン','bot','AI'] },
  { id:'automaton', cat:'もの', label:'機械人形',     toned:'chara/automaton', img:'sub-08-automaton.png', special:['special/sp-08-automaton-b.png'], keys:['機械','歯車','人形','ギア','ぜんまい'] },
  { id:'onigiri',   cat:'もの', label:'おにぎり',     toned:'chara/onigiri',   img:'sub-04-slime.png', special:['special/sp-onigiri.png'],     keys:['おにぎり','おむすび','米','弁当'] },
  { id:'cake',      cat:'もの', label:'ケーキ',       toned:'chara/cake',      img:'sub-04-slime.png', special:['special/sp-cake.png'],     keys:['ケーキ','スイーツ','お菓子','プリン','甘'] },
  { id:'bicycle',   cat:'もの', label:'自転車',       toned:'chara/bicycle',   img:'sub-08-automaton.png', special:['special/sp-bicycle.png'], keys:['自転車','チャリ','バイク','車'] },
  { id:'clock',     cat:'もの', label:'目覚まし時計', toned:'chara/clock',     img:'sub-08-automaton.png', special:['special/sp-clock.png'], keys:['時計','目覚まし','アラーム','寝坊'] },
  { id:'car', cat:'もの', label:'車', toned:'chara/car', img:'sub-08-automaton.png', special:['special/sp-car.png'], keys:['自動車', 'くるま'] },
  { id:'train', cat:'もの', label:'電車', toned:'chara/train', img:'sub-08-automaton.png', special:['special/sp-train.png'], keys:['電車', 'でんしゃ', '列車'] },
  { id:'sushi', cat:'もの', label:'すし', toned:'chara/sushi', img:'sub-08-automaton.png', special:['special/sp-sushi.png'], keys:['寿司', 'すし', 'お寿司'] },
  { id:'ramen', cat:'もの', label:'ラーメン', toned:'chara/ramen', img:'sub-04-slime.png', special:['special/sp-ramen.png'], keys:['ラーメン', 'らーめん', '拉麺'] },
  { id:'book', cat:'もの', label:'本', toned:'chara/book', img:'sub-08-automaton.png', special:['special/sp-book.png'], keys:['絵本', '図書館', '読書'] },
  { id:'plush', cat:'もの', label:'ぬいぐるみ', toned:'chara/plush', img:'sub-07-beast.png', special:['special/sp-plush.png'], keys:['ぬいぐるみ', 'テディベア'] },
];
const TONED_SUBJECTS = SUBJECTS;
// 雰囲気（絵の画風としぐさ、背景の天気、ひとことの調子を決める）
const TONES = [
  { id:'cool',  label:'かっこいい', keys:['かっこ','最強','伝説','覇','無敵','必殺'] },
  { id:'cute',  label:'かわいい',   keys:['かわい','ちゃん','もち','ぷる','ふわ','にゃ','ぴょん'] },
  { id:'daily', label:'日常',       keys:['日常','散歩','昼寝','会社','学校','月曜','ごはん'] },
  { id:'real',  label:'リアル',     keys:['リアル','本物','実録','ガチ'] },
  { id:'scary', label:'怖い',       keys:['怖','闇','呪','鬼','悪魔','ホラー','深夜','亡霊'] },
  { id:'sad',   label:'泣ける',     keys:['泣','涙','別れ','さよなら','夕','思い出','最後'] },
];
// 雰囲気つきの背景（主役と同じ雰囲気の組で使う。呪文の絵にもなる）
const TONED_BGS = [
  // 自然
  { id:'time',     label:'時間', path:'bg/time',  keys:['時間','曜日','残業','締切','連休','明日'] },
  { id:'meteor',   label:'流れ星', path:'bg/meteor',  keys:['流れ星','彗星','流星','願い'] },
  { id:'sea',      label:'海', path:'bg/sea',      keys:['海','波','浜','島','港','ブリザード'] },
  { id:'mountain', label:'山', path:'bg/mountain', keys:['山','峰','谷','崖'] },
  { id:'forest',   label:'森', path:'bg/forest',   keys:['森','木','葉','林'] },
  { id:'sky', label:'空', path:'bg/sky', keys:['空', '青空', '雲'] },
  { id:'snow', label:'雪', path:'bg/snow', keys:['雪', '雪原', '吹雪'] },
  { id:'flower', label:'花', path:'bg/flower', keys:['花', '花畑'] },
  { id:'river', label:'川', path:'bg/river', keys:['川', '滝', '清流'] },
  { id:'volcano', label:'火山', path:'bg/volcano', keys:['火山', '溶岩', '噴火'] },
  { id:'desert', label:'砂漠', path:'bg/desert', keys:['砂漠', '砂丘'] },
  { id:'storm',    label:'嵐', path:'bg/storm',    keys:['嵐','雨','雷','風','台風'] },
  // 宇宙
  { id:'starsky',  label:'星空',   path:'bg/starsky', keys:['星','銀河','宇宙','天の川'] },
  { id:'moon',     label:'月',     path:'bg/moon',    keys:['月','ムーン','夜'] },
  { id:'planet',   label:'惑星',   path:'bg/planet',  keys:['惑星','土星','火星','地球'] },
  { id:'sun', label:'太陽', path:'bg/sun', keys:['太陽', '日差し'] },
  { id:'nebula', label:'星雲', path:'bg/nebula', keys:['星雲', '超新星'] },
  { id:'blackhole', label:'ブラックホール', path:'bg/blackhole', keys:['ブラックホール', '重力'] },
  // 魔法
  { id:'flame',    label:'炎',   path:'bg/flame', keys:['炎','火','燃','ファイア'] },
  { id:'light',    label:'光',   path:'bg/light', keys:['光','聖','祈り','奇跡'] },
  { id:'dream',    label:'夢',   path:'bg/dream', keys:['夢','眠','二度寝','希望','ふわ'] },
  { id:'ice', label:'氷', path:'bg/ice', keys:['氷', '氷河', 'つらら'] },
  { id:'thunder', label:'雷', path:'bg/thunder', keys:['雷', '稲妻'] },
  { id:'dark', label:'闇', path:'bg/dark', keys:['闇', '暗黒', '漆黒'] },
];
// 雰囲気ごとのひとこと（遊びに関係しない）
const TONE_FLAVORS = {
  cool:  [n => `${n}が来た。それだけで空気が変わる。`, n => `背中で語る。語る内容はとくにない。`, n => `${n}に二度目はない。一度目もまだない。`, n => `その名を呼ぶとき、人は少し声をひそめる。`],
  cute:  [n => `${n}は、ほめられると伸びる。`, n => `今日もだいたいごきげん。`, n => `おやつの時間だけは、誰よりも早い。`, n => `${n}を見ると、なぜか少し元気になる。`],
  daily: [n => `${n}の朝は遅い。`, n => `本気を出すのは、たぶん明日から。`, n => `得意なことは、とくにない。苦手なこともない。`, n => `月曜日だけは、場に出たくない。`],
  real:  [n => `${n}。体長・体重ともに不明。`, n => `主に夕方に活動する。理由は分かっていない。`, n => `観察記録によると、よく寝る。`, n => `${n}の生態は、まだほとんど知られていない。`],
  scary: [n => `夜、${n}の名を呼んではいけない。`, n => `気づいたときには、もう後ろにいる。`, n => `誰も${n}の足音を聞いたことがない。`, n => `その目を見た者は、しばらく眠れない。`],
  sad:   [n => `${n}は、まだあの場所で待っている。`, n => `「またね」と言ったきり、季節がひとつ過ぎた。`, n => `夕暮れになると、少しだけ足が止まる。`, n => `${n}の帰りを、灯りがひとつ待っている。`],
};
const BACKGROUNDS = [
  { id:'volcano', label:'火山', img:'bg-01-volcano.png', keys:['火山','溶岩','マグマ','炎','火'] },
  { id:'forest',  label:'森',   img:'bg-02-forest.png',  keys:['森','木','葉','緑','草','花'] },
  { id:'sea',     label:'海辺', img:'bg-03-sea.png',     keys:['海','波','水','島','港','氷'] },
  { id:'ruins',   label:'遺跡', img:'bg-04-ruins.png',   keys:['遺跡','星','夜','古','城','月','神'] },
];
/* ───────── 効果の候補 ─────────
 * 効果は「いつ（ワッペン）」＋（条件 か 払うもの）＋「何が起きる」。強い効果にはデメリットが付く。
 * 数字は強さの目安。カードの持ち点からこれを引いた残りがパワーになる。 */
// いつ（ワッペン）: [記号, 表示, 強さの倍率]
const TIMINGS = [
  ['in',  '登場時',     1.0], ['in',  '登場時',     1.0], ['in', '登場時', 1.0], ['in', '登場時', 1.0],
  ['atk', '攻撃時',     1.4], ['atk', '攻撃時',     1.4],
  ['out', '倒された時', 0.8], ['out', '倒された時', 0.8],
];
// 条件（満たしているときだけ起きる）: [文, 強さの倍率]。5回に1回ほど付く
const CONDS = [
  ['自分の場にほかの{c}のキャラがいるなら、', 0.7],
  ['自分のライフが相手より少ないなら、', 0.7],
  ['相手の場にキャラが3枚以上いるなら、', 0.7],
  ['自分の手札が1枚以下なら、', 0.7],
];
// 払うもの（払ったときだけ起きる）: [文, 強さから引く数]。4回に1回ほど付く
const PAYS = [
  ['手札を1枚捨ててよい。そうしたら、', 1.2],
  ['リソースを1つ使ってよい。そうしたら、', 1.2],
  ['自分のライフを1減らしてよい。そうしたら、', 1.5],
  ['ほかの味方を1枚捨て札に置いてよい。そうしたら、', 2.0],
];
// 何が起きる（色ごと）: [文, 強さ, しばり]
//   最後の項目は「系統」。同じ系統の効果は、1枚のカードに2つ入れない（似た効果を重ねないため）
//   'once'=「攻撃時」に付けない / 'self'=このカード自身の話なので「倒された時」と呪文に付けない
//   強さ 3.5 以上は「強い効果」: デメリットか払うものが必ず付く。4.5 以上はコスト3だけ
const FX = {
  fire: [   // 倒す・削る・弱らせる
    ['相手のパワー2以下のキャラを1枚倒す。', 2, 'once', '倒す'],
    ['相手のパワー4以下のキャラを1枚倒す。', 3, 'once', '倒す'],
    ['相手のキャラを1枚倒す。', 5, 'once', '倒す'],
    ['相手のコスト2以上のキャラを1枚倒す。', 4, 'once', '倒す'],
    ['相手のコスト1のキャラを全部倒す。', 2.5, 'once', '倒す'],
    ['相手のライフを1減らす。', 3, 'once', 'ライフ削り'],
    ['このカードのパワーをこのターンだけ+2する。', 1.5, 'self', '強化'],
    ['相手のキャラ全部のパワーをこのターンだけ-1する。', 2, '', '弱らせる'],
    ['相手のキャラ1枚のパワーをこのターンだけ-4する。', 2.5, '', '弱らせる'],
    ['相手のキャラ全部のパワーをこのターンだけ-2する。', 3, 'once', '弱らせる'],
    ['自分の火のキャラ全部のパワーをこのターンだけ+2する。', 2, '', '強化'],
  ],
  ice: [    // 止める・戻す・捨てさせる
    ['相手のキャラを1枚、持ち主の手札に戻す。', 2.5, 'once', '戻す'],
    ['相手のコスト2以上のキャラを1枚、持ち主の手札に戻す。', 1.5, 'once', '戻す'],
    ['相手のキャラを2枚まで、持ち主の手札に戻す。', 4.5, 'once', '戻す'],
    ['相手のキャラを1枚選ぶ。それは次の相手のターン、攻撃できない。', 0.5, '', '止める'],
    ['相手のキャラ全部は、次の相手のターン、攻撃できない。', 2.0, 'once', '止める'],
    ['相手は手札を1枚選んで捨てる。', 2, 'once', '捨てさせる'],
    ['相手の手札を見る。', 0.5, '', '捨てさせる'],
    ['相手のキャラ1枚のパワーをこのターンだけ-2する。', 0.5, '', '弱らせる'],
    ['相手のキャラを1枚選ぶ。次の相手のターンの終わりまで、その効果はなくなる。', 1.0, '', '止める'],
    ['自分の場の氷のキャラ1枚につき、相手のキャラを1枚選ぶ。それらは次の相手のターン、攻撃できない。', 1.5, 'once', '止める'],
  ],
  volt: [   // 強くする・速く攻める・仲間を出す
    ['味方のキャラを1枚選ぶ。それは出したターンでも攻撃できる。', 1.5, 'once', '速攻'],
    ['味方全員のパワーをこのターンだけ+1する。', 1, '', '強化'],
    ['このカードのパワーをこのターンだけ+3する。', 2, 'self', '強化'],
    ['味方のキャラ1枚のパワーをこのターンだけ+2する。', 1, '', '強化'],
    ['味方のキャラ1枚のパワーをこのターンだけ2倍にする。', 2.5, 'once', '強化'],
    ['味方のキャラを1枚選ぶ。それはこのターン、もう1回攻撃できる。', 1.5, 'once', '再攻撃'],
    ['味方全員は、このターンもう1回攻撃できる。', 5, 'once', '再攻撃'],
    ['手札からコスト1のキャラを1枚、リソースを使わずに場に出す。', 2, 'once', '展開'],
    ['山札の上から3枚を見て、コスト1のキャラを1枚場に出す。残りは山札の下に置く。', 3, 'once', '展開'],
    ['このターン、自分が使えるリソースを1つ増やす。', 1, 'once', 'リソース'],
    ['このカードの攻撃は、このターンはブロックされない。', 2.5, 'self', '直接攻撃'],
    ['自分の雷のキャラを1枚選ぶ。それはこのターン、もう1回攻撃できる。', 2, 'once', '再攻撃'],
  ],
  light: [  // 引く・回復する・戻す・守る
    ['カードを1枚引く。', 3, '', '引く'],
    ['カードを2枚引く。', 4.5, 'once', '引く'],
    ['自分の手札が相手より少ないなら、同じ枚数になるまでカードを引く。', 4.5, 'once', '引く'],
    ['自分のライフを1増やす。', 3, 'once', '回復'],
    ['自分のライフを2増やす。', 4.5, 'once', '回復'],
    ['自分の捨て札からキャラを1枚、手札に戻す。', 4, 'once', '回収'],
    ['自分の捨て札からコスト1のキャラを1枚、場に出す。', 3, 'once', '展開'],
    ['山札の上から3枚を見て、1枚を手札に加える。残りは山札の下に置く。', 3.5, 'once', '引く'],
    ['味方を1枚選ぶ。それは次の相手のターン、戦いに負けても捨て札に置かれない。', 2, '', '守る'],
    ['味方全員は、次の相手のターン、相手のカードの効果を受けない。', 2.5, 'once', '守る'],
    ['自分の場に光のキャラが2枚以上いるなら、カードを2枚引く。', 4, 'once', '引く'],
  ],
};
// 常時（場にいるあいだずっと効く）: [文, 強さ]
const STATICS = [
  ['ほかの自分の{c}のキャラのパワーは+1される。', 2.5],
  ['このカードのパワーは、自分の場のほかの{c}のキャラ1枚につき+1される。', 2],
  ['相手はこのカードから先に攻撃しなければならない。', 1],
  ['このカードは、相手のカードの効果を受けない。', 2.5],
  ['このカードは、相手のターンのあいだパワーが+2される。', 2],
  ['相手のコスト1のキャラは、このカードを攻撃できない。', 1.5],
  ['このカードと戦ったキャラは、勝っても捨て札に置く。', 3.5],
  ['このカードの攻撃は、ブロックされない。', 3],
  ['速攻（このカードは、出したターンから攻撃できる）。', 2],
  ['ダブルアタック（このカードがライフを攻撃すると、ライフを2減らす）。', 3],
  ['このカードは、1ターンに2回攻撃できる。', 3.5],
  ['自分が1ターンに使えるリソースは1つ増える。', 3],
];
// 特徴シナジー: {t} は特徴（題材「猫」か、種類「動物」）。同じ特徴を集めると強くなる
const TRIBE_STATICS = [
  ['ほかの自分の{t}のキャラのパワーは+1される。', 1.5],
  ['このカードのパワーは、自分の場のほかの{t}のキャラ1枚につき+1される。', 1.5],
  ['自分の場にほかの{t}のキャラがいるなら、このカードのパワーは+2される。', 1.5],
];
const TRIBE_COND = ['自分の場にほかの{t}のキャラがいるなら、', 0.6];
// デメリット: [ワッペン, 文, 持ち点に足す数, しばり]。強い効果には必ず付く。パワーが足りないときにも付く
//   'noatk'=「攻撃時」の効果とは組み合わせない
const DEMERITS = [
  ['常時',   'このカードは、ブロックできない。', 1.0, ''],
  ['常時',   'このカードは、相手のライフを攻撃できない。', 1.5, 'noatk'],
  ['登場時', '自分は手札を1枚捨てる。', 1.5, ''],
  ['登場時', '自分のライフを1減らす。', 2.0, ''],
  ['登場時', 'ほかの味方を1枚、捨て札に置く。', 2.5, ''],
  ['倒された時', '相手はカードを1枚引く。', 1.0, ''],
  ['常時',   '自分のターンの終わりに、手札を1枚捨てる。捨てられないなら、このカードを捨て札に置く。', 2.5, ''],
];
// リソースのかわりの払い方（コスト2以上のキャラの一部にだけ付く）
const ALTS = [
  'リソースを使うかわりに、自分の場のキャラを2枚捨て札に置いて出してもよい。',
  'リソースを使うかわりに、手札を2枚捨てて出してもよい。',
  'リソースを使うかわりに、自分の場の{c}のキャラを1枚捨て札に置いて出してもよい。',
];
// 持ち点とパワーの幅（コストごと）。強いキャラはコストが大きい
// 合計点の下限と上限（弱すぎるカード・強すぎるカードを作らない）。キャラも呪文も同じ
const TOTAL_MIN = 0, TOTAL_MAX = 4;
// レア度の区切り（キャラも呪文も同じ）: N 0〜1 未満 ／ R 1〜2 未満 ／ SR 2〜3 未満 ／ SSR 3〜4 ／ UR 5（UR だけは上限 5）
const UR_TOTAL = 5;
const rarityOf = t => t < 1 ? 'N' : t < 2 ? 'R' : t < 3 ? 'SR' : t < 5 ? 'SSR' : 'UR';
// 呪文は呪文だけの物差しで数える（キャラの合計点とは比べない）
//   コストの点・レア度の区切り・合計点の幅のどれも、キャラとは別に持つ
const CHAR_COST = { 1: 3, 2: 6, 3: 8 };   // キャラのコストの点。小さいほど、そのコストのパワーが低くなる
// 色ごとの調整（キャラだけ）。+ならその色のキャラはパワーが高くなり、-なら低くなる。効果の点と呪文は変えない
const COLOR_ADJ = { fire: -1.5, ice: -1, volt: 1.5, light: 0 };
// 呪文の色ごとの調整。効果の点が小さい色は、呪文のコストの点を下げる（そうしないと高いレア度に届かない）
const SPELL_ADJ = { fire: -0.5, ice: -3, volt: -3, light: 0 };
const SPELL_COST = { 1: 4.5, 2: 7, 3: 9.5 };
const SPELL_TARGET = { N: 0.25, R: 1.25, SR: 2.25, SSR: 3.25, UR: 5 }, SPELL_MIN = 0, SPELL_MAX = 4;   // 呪文のコストの点（キャラは コスト×3）
const BUDGET = { 1: 3.2, 2: 5.8, 3: 8.8 }, PMIN = { 1: 1, 2: 2, 3: 4 }, PMAX = { 1: 3, 2: 5, 3: 8 };
const SPELL_KEYS = ['呪文','の術','斬り','ビーム','波動','一撃','パンチ','キック','嵐','祈り','の歌','ファイア','サンダー','ブリザード','アタック','必殺'];
// ひとこと（遊びに関係しない。おふざけはここだけ）
const FLAVORS = [
  n => `「${n}」と呼ばれると、だいたい振り向く。`,
  n => `${n}の朝は遅い。`,
  n => `強さの秘密は、よく寝ること。`,
  n => `${n}を見た者は、なぜか少し元気になるという。`,
  n => `戦いのあとは、必ずおやつを食べる。`,
  n => `本気を出すのは、たぶん明日から。`,
  n => `${n}の名は、となり町まで届いている。`,
  n => `負けた日は、何も言わずに帰る。`,
  n => `その一歩は小さいが、本人は満足している。`,
  n => `${n}が通ったあとには、なぜか猫が集まる。`,
  n => `場に出るたび、少し照れている。`,
  n => `攻撃の前に、心の中でどや顔をしている。`,
  n => `金曜日はいつもより強い気がする。気がするだけ。`,
  n => `眠いときは、だいたい負ける。`,
  n => `${n}は、ほめられると伸びる。`,
  n => `得意なことは、とくにない。苦手なこともない。`,
  n => `月曜日だけは、場に出たくない。`,
  n => `${n}の必殺技には、まだ名前がない。`,
  n => `勝ったときより、引き分けのときに喜ぶ。`,
  n => `誰よりも早く来て、誰よりも早く帰る。`,
];
const RARITY = [['N',50],['R',30],['SR',15],['SSR',5]];

/* ───────── 名前 → 数字 ───────── */
function seedOf(str){ let h = 2166136261; for (const ch of str){ h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed){ let a = seed; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const pick = (r, list) => list[Math.floor(r() * list.length)];
// 名前に言葉が入っていればそれを選ぶ。なければ数字で選ぶ
// 照合用にそろえる: 全角半角・大文字小文字をそろえ、カタカナをひらがなに直す
// 英字のアクセント（é ñ ç ü など）は外す（日本語の濁点には触らない）
const fold = t => t.normalize('NFKC').toLowerCase().replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
  .replace(/[à-öø-ÿœ]/g, ch => ch === 'œ' ? 'oe' : ch.normalize('NFD')[0]);
// 英字の言葉は、語の切れ目で当てる（「cat」が「category」に当たらないように）。複数形の s・es も当てる
const LATIN = /^[a-z0-9][a-z0-9 '-]*$/;
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const latinRe = w => new RegExp(`(?:^|[^a-z0-9])${escRe(w)}(?:e?s)?(?![a-z0-9])`);
// 言葉が入力に入っているか（英字は語の切れ目、ほかは含まれていれば当たり）
const hasWord = (f, w, re) => re ? re.test(f) : f.includes(w);
// 辞書（dict.js）を「言葉 → 材料の記号」の表にしておく
const DICT = {};
// 日本語の辞書（CARD_DICT）に、ほかの言語の辞書（CARD_DICT_INTL・言葉は「,」で区切る）を足す
for (const src of [window.CARD_DICT || {}, window.CARD_DICT_INTL || {}]) for (const [axis, groups] of Object.entries(src)) {
  DICT[axis] = DICT[axis] || [];
  const sep = src === window.CARD_DICT ? /\s+/ : /\s*,\s*/;
  for (const [id, words] of Object.entries(groups)) for (const w of words.split(sep).filter(Boolean)) {
    const f = fold(w); DICT[axis].push([f, id, LATIN.test(f) ? latinRe(f) : null]);
  }
}
for (const axis in DICT) DICT[axis].sort((x, y) => y[0].length - x[0].length);     // 長い言葉を先に見る
// 材料を1つ選ぶ。入力に辞書の言葉が入っていればそれ（いちばん長い言葉）。なければ名前の数字で選ぶ
function byWord(name, list, r, axis){
  const f = fold(name);
  const fallback = pick(r, list);           // 乱数は必ず1回使う（結果を安定させる）
  for (const [w, id, re] of (DICT[axis] || [])) {
    if (!hasWord(f, w, re)) continue;
    const item = list.find(x => x.id === id);
    if (item) return { item, matched: true, word: w };
  }
  return { item: fallback, matched: false, word: '' };
}

// 入力から「キャラ」か「呪文」かを判断する（AI は使わない。迷ったらキャラ）
//  1. 人や ID らしい名前（さん・くん・英数字だけ など）→ キャラ
//  2. 生き物や人を表す言葉が入っている → キャラ
//  3. 技・できごと・気持ちなど「ものごと」を表す言葉が入っている → 呪文
//  4. どれでもない → キャラ（個人名がいちばん多いはずなので）
const PERSON_RE = /(さん|くん|君|ちゃん|様|さま|氏|先生|先輩|部長|社長|店長|選手|男|女|人|マン|子|屋)$/;
const HANDLE_RE = /^[A-Za-z0-9_.@-]+$/;
const THING_KEYS = ['曜日','残業','締切','締め切り','眠気','寝坊','二度寝','休日','連休','給料日','月末','満員電車','会議',
  '愛','夢','希望','絶望','勇気','時間','魔法','呪い','奇跡','運命','約束','沈黙','ため息','深呼吸','乾杯','拍手','笑顔','涙',
  '雨','雪','風','嵐','雷鳴','夕焼け','朝焼け','流れ星','オーロラ','虹'];
// ほかの言語の「技・ものごと」の言葉（dict.js の CARD_SPELL_INTL・「,」で区切る）
const SPELL_INTL = (window.CARD_SPELL_INTL || '').split(/\s*,\s*/).filter(Boolean).map(w => { const f = fold(w); return [f, LATIN.test(f) ? latinRe(f) : null]; });
function guessSpell(name, creatureWord, sceneWord){
  // ID らしい名前（英数字だけで、数字や _ . @ を含む）はキャラ。英字だけの言葉は、ほかの言語の言葉として見る
  if (PERSON_RE.test(name) || (HANDLE_RE.test(name) && /[0-9_.@]/.test(name))) return false;
  if (creatureWord) return false;
  const f = fold(name);
  if (sceneWord && sceneWord.length / [...f].length >= 0.6) return true;
  return SPELL_KEYS.some(k => name.includes(k)) || THING_KEYS.some(k => name.includes(k)) || SPELL_INTL.some(([w, re]) => hasWord(f, w, re));
}
const CHARA_CATS = ['動物','モンスター','人','もの'], SPELL_CATS = ['自然','宇宙','魔法'];
const BG_CAT = { sea:'自然', mountain:'自然', forest:'自然', storm:'自然', starsky:'宇宙', moon:'宇宙', planet:'宇宙', meteor:'宇宙', flame:'魔法', light:'魔法', time:'魔法', dream:'魔法', sky:'自然', snow:'自然', flower:'自然', river:'自然', volcano:'自然', desert:'自然', sun:'宇宙', nebula:'宇宙', blackhole:'宇宙', ice:'魔法', thunder:'魔法', dark:'魔法' };
function makeCard(raw){
  const name = raw.trim().normalize('NFKC') || '名もなき者';
  const r = rng(seedOf(name));
  const el = byWord(name, ELEMENTS, r, 'color');
  const sub = byWord(name, SUBJECTS, r, 'subject');
  const bg = byWord(name, BACKGROUNDS, r);
  const list = FX[el.item.id];
  const spellRoll = r();
  const scene = byWord(name, TONED_BGS, rng(1), 'bg');
  const isSpell = guessSpell(name, sub.matched, scene.matched ? scene.word : '');
  /* ── 点数でカードを組む ──
   * 合計点 ＝ パワーの点 ＋ 効果の点（複数あれば足す）－ 払うものの点 － デメリットの点 － コストの点
   *   パワー: 1 につき +1 ／ コスト: 1 につき -3 ／ 効果: 候補ごとの点 ×（いつ・条件・しぼりの倍率）
   * 合計点が高いほどレア度が高い（コストのわりに強い）。先に「ねらうレア度」をくじで決め、
   * その合計点になるようにパワーを決める。最後に、実際の合計点からレア度を付け直す。 */
  const aimRoll = r() * 100;
  const aim = aimRoll < 22 ? 'N' : aimRoll < 52 ? 'R' : aimRoll < 86 ? 'SR' : aimRoll < 97 ? 'SSR' : 'UR';   // N 22%・R 30%・SR 34%・SSR 11%・UR 3%（キャラも呪文も）
  const TARGET = { N: 0.25, R: 1.25, SR: 2.25, SSR: 3.25, UR: UR_TOTAL }[aim];
  // 氷の呪文は効果の点が小さいので、SSR・UR をねらうときだけ、さらに調整する（そうしないと届かない）
  const spellAdj = SPELL_ADJ[el.item.id] - (el.item.id === 'ice' && (aim === 'SSR' || aim === 'UR') ? 2 : 0);
  // ねらったレア度になるまで、同じ名前から決まる乱数で中身を組み直す（同じ名前なら、いつも同じカードになる）
  const WANT = ['N','R','SR','SSR','UR'];
  let made = null;
  for (let attempt = 0; attempt < 200 && !(made && made.rarity === aim && (aim === 'UR' ? made.total === UR_TOTAL : made.total <= TOTAL_MAX)); attempt++) {
    const q = rng(seedOf(name + '/fx' + attempt));
    const cr = q(); let cost = cr < 0.45 ? 1 : cr < 0.8 ? 2 : 3;
    // 先に全部引いておく（どの形になっても、あとの乱数がずれないように）
    const kind = q(), tm = pick(q, TIMINGS), cond = pick(q, CONDS), pay = pick(q, PAYS), modRoll = q(), st = pick(q, STATICS);
    const fitsAt = t => x => !(x[3] === '速攻' && t[0] === 'out') && !((x[2] === 'once' && t[0] === 'atk') || (x[2] === 'self' && t[0] !== 'atk'));
    let eff = pick(q, list); for (let i = 0; i < 30 && !fitsAt(tm)(eff); i++) eff = pick(q, list);
    // 2つ目の効果（レア度が高いカード用）: 1つ目と別の「いつ」・別の内容
    let tm2 = pick(q, TIMINGS); for (let i = 0; i < 30 && tm2[0] === tm[0]; i++) tm2 = pick(q, TIMINGS);
    let eff2 = pick(q, list); for (let i = 0; i < 40 && (!fitsAt(tm2)(eff2) || eff2[3] === eff[3] || eff2[1] >= 3.5); i++) eff2 = pick(q, list);
    let sp = pick(q, list);  for (let i = 0; i < 30 && sp[2] === 'self'; i++) sp = pick(q, list);
    let sp2 = pick(q, list); for (let i = 0; i < 40 && (sp2[2] === 'self' || sp2 === sp); i++) sp2 = pick(q, list);
    let sp3 = pick(q, list); for (let i = 0; i < 40 && (sp3[2] === 'self' || sp3 === sp || sp3 === sp2); i++) sp3 = pick(q, list);
    const demFits = d => !(d[3] === 'noatk' && tm[0] === 'atk');
    let dem = pick(q, DEMERITS); for (let i = 0; i < 30 && !demFits(dem); i++) dem = pick(q, DEMERITS);
    const altRoll = q(), altPick = pick(q, ALTS), narrowRoll = q(), traitRoll = q(), twoRoll = q();
    const C = el.item.label, fill = t => t.replaceAll('{c}', C);
    // 特徴シナジー: 題材（猫・騎士など）を名指しするのが6割、種類（動物・人など）が4割
    const tribeRoll = q(), tribeKind = q(), tribeSt = pick(q, TRIBE_STATICS), tribeCondRoll = q();
    const tribe = tribeKind < 0.6 ? `特徴「${sub.item.label}」` : `特徴「${sub.item.cat}」`;
    // 対象をしぼる: 味方に効く効果は、色か特徴でしぼることがある。強い効果は必ずしぼる
    const trait = traitRoll < 0.5 ? `${C}` : traitRoll < 0.85 ? `特徴「${sub.item.cat}」` : `特徴「${sub.item.label}」`;
    const narrowBy = (t, by) => t.replace('味方全員', `自分の${by}のキャラ全部`).replace('味方のキャラを1枚選ぶ', `自分の${by}のキャラを1枚選ぶ`)
      .replace('味方のキャラ1枚', `自分の${by}のキャラ1枚`).replace('味方を1枚選ぶ', `自分の${by}のキャラを1枚選ぶ`);
    const lines = [];            // 効果の行: { wp: ワッペン, text, bad: デメリットか }
    const score = [];            // 点数の内訳: [名前, 点]
    const half = v => Math.round(v * 2) / 2;
    const wantTwo = ((aim === 'SSR' || aim === 'UR') && twoRoll < 0.7) || (aim === 'SR' && twoRoll < 0.2);
    let power = 0, alt = '';
    if (isSpell) {
      /* 呪文の点数は、キャラとは別の物差しで数える（2026-11-30・ユーザーが決めた）
       *   呪文の合計点 ＝ 効果の点（1〜3つ）－ 呪文のコストの点（コスト1: 4.5 ／ 2: 7 ／ 3: 9.5）
       * パワーが無く1回きりなので、同じコストのキャラの効果より強い効果を持たせる。 */
      const val = x => half(x[1] * (x[1] >= 3.5 && /味方/.test(x[0]) ? 0.75 : 1));
      // 候補3つから1つか2つを選び、コストも合わせて、ねらう合計点にいちばん近い組を採る
      const sets = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
      const usable = list.filter(x => x[2] !== 'self'), r2 = rng(seedOf(name + '/spell' + attempt));
      let cand = [sp, sp2, sp3], bestSet = sets[0], bestCost = cost, bestDiff = 99;
      for (let round = 0; round < 40 && bestDiff >= 50; round++) {
        if (round) cand = [pick(r2, usable), pick(r2, usable), pick(r2, usable)];
        for (const set of sets) for (const c of [1, 2, 3]) {
          if (set.some(i => cand[i][1] >= 4.5) && c < 3) continue;            // とくに強い効果はコスト3だけ
          if (new Set(set.map(i => cand[i][3])).size < set.length) continue;   // 同じ系統の効果は重ねない
          if (set.length === 3 && c < 3 && aim !== 'UR' && !(aim === 'SSR' && el.item.id === 'ice')) continue;            // 効果3つは、コスト3か UR だけ
          const e = set.reduce((t, i) => t + val(cand[i]), 0);
          const t = e - (SPELL_COST[c] + spellAdj);
          const diff = Math.abs(t - SPELL_TARGET[aim]) + (c === cost ? 0 : 0.2) + (set.length - 1) * 0.1 + (t < SPELL_MIN || t > (aim === 'UR' ? UR_TOTAL : SPELL_MAX) ? 50 : 0);   // 幅の外は選ばない
          if (diff < bestDiff) { bestDiff = diff; bestSet = set; bestCost = c; }
        }
      }
      cost = bestCost;
      for (const i of bestSet) { const x = cand[i], strongAlly = x[1] >= 3.5 && /味方/.test(x[0]);
        lines.push({ wp: '', text: strongAlly ? narrowBy(x[0], C) : x[0] }); score.push(['効果', val(x)]); }
    } else {
      let strong = false, paid = false, narrowed = false;
      const noEffect = aim === 'N' && kind < 0.2;
      if (noEffect) { /* 効果なし */ }
      else if (kind < 0.42 && kind >= 0.2) {
        const useTribe = tribeRoll < 0.4;                          // 常時の効果の4割は特徴シナジー
      const stx = useTribe ? [tribeSt[0].replaceAll('{t}', tribe), tribeSt[1]] : [st[0].replaceAll('{c}のキャラ', `${trait}のキャラ`), st[1]];
      lines.push({ wp: '常時', text: stx[0] }); score.push(['効果（常時）', stx[1]]); strong = stx[1] >= 3.5;
        if (stx[0].startsWith('ダブルアタック')) cost = 3;           // ダブルアタックはコスト3だけ
      } else {
        const useCond = modRoll < 0.2, usePay = !useCond && modRoll < 0.45;
        strong = eff[1] >= 3.5;
        narrowed = /味方/.test(eff[0]) && (strong || narrowRoll < 0.25);
        const useTribeCond = useCond && tribeCondRoll < 0.5;       // 条件の半分は特徴シナジー
      const condText = useTribeCond ? TRIBE_COND[0].replaceAll('{t}', tribe) : fill(cond[0]);
      const condMul = useTribeCond ? TRIBE_COND[1] : cond[1];
      lines.push({ wp: tm[1], text: (useCond ? condText : usePay ? pay[0] : '') + (narrowed ? narrowBy(eff[0], trait) : eff[0]) });
        score.push([`効果（${tm[1]}）`, half(eff[1] * tm[2] * (useCond ? condMul : 1) * (narrowed ? 0.75 : 1))]);
        if (usePay) { score.push(['払うもの', -pay[1]]); paid = true; }
        if (eff[1] >= 4.5) cost = 3;                     // とくに強い効果はコスト3だけ
        else if (strong && cost < 2) cost = 2;
      }
      if (wantTwo && !noEffect) { lines.push({ wp: tm2[1], text: eff2[0] }); score.push([`効果（${tm2[1]}）`, half(eff2[1] * tm2[2])]); }
      // N・R は、強い効果に「払うもの・対象のしぼり・デメリット」のどれかが必ず付く。SR・SSR は付かなくてよい
      let useDem = strong && !paid && !narrowed && (aim === 'N' || aim === 'R');
      const sumE = () => score.reduce((t, x) => t + x[1], 0) - (useDem ? dem[2] : 0);
      const adj = COLOR_ADJ[el.item.id];
      const raw = () => CHAR_COST[cost] + adj + TARGET - sumE();
      if (raw() < PMIN[cost] && !useDem && lines.length && (aim === 'N' || aim === 'R')) useDem = true;   // パワーが足りないならデメリットで補う
      while (raw() < PMIN[cost] && cost < 3) cost++;                                                    // それでも足りないならコストを上げる
      power = Math.max(PMIN[cost], Math.min(PMAX[cost], Math.round(raw())));
      const hasTop = lines.length && ((eff[1] >= 4.5 && kind >= 0.42) || lines.some(l => l.text.startsWith('ダブルアタック')));       // とくに強い効果はコスト3のまま
      for (let i = 0; i < 12; i++) {
        const t = power + sumE() - CHAR_COST[cost] - adj;
        if (t < TOTAL_MIN) {                                              // 弱すぎる: パワーを上げる → デメリットを外す → コストを下げる
          if (power < PMAX[cost]) power++;
          else if (useDem) useDem = false;
          else if (cost > 1 && !hasTop) { cost--; power = PMAX[cost]; }
          else if (power < PMAX[cost] + 3) power++;                       // どうしても届かないときだけ、パワーの幅を2つまで超えてよい
          else break;
        } else if (t > (aim === 'UR' ? UR_TOTAL : TOTAL_MAX)) {                                       // 強すぎる: パワーを下げる → コストを上げる
          if (power > PMIN[cost]) power--;
          else if (cost < 3) { cost++; power = PMIN[cost]; }
          else if (power > PMIN[cost] - 2) power--;                          // 合計点の上限を守るためなら、パワーの幅を2つまで下回ってよい
          else break;
        } else break;
      }
      if (useDem) { lines.push({ wp: dem[0], text: dem[1], bad: true }); score.push(['デメリット', -dem[2]]); }
      score.unshift(['パワー', power]);
      if (cost >= 2 && altRoll < 0.25) alt = fill(altPick);
    }
    score.push(isSpell ? ['コスト（呪文）', -(SPELL_COST[cost] + spellAdj)] : ['コスト', -CHAR_COST[cost] - COLOR_ADJ[el.item.id]]);
    const total = half(score.reduce((t, x) => t + x[1], 0));
    // 合計点 → レア度
    const rarity = rarityOf(total);
    const gap = aim === 'UR' ? (total === UR_TOTAL ? 0 : total > TOTAL_MAX ? 9 : UR_TOTAL - total) : Math.abs(WANT.indexOf(rarity) - WANT.indexOf(aim)) + (total > TOTAL_MAX ? 9 : 0);   // UR 以外は 4 点を超えさせない
    if (!made || gap < made.gap) made = { lines, score, power, alt, cost, total, rarity: total > TOTAL_MAX && total < UR_TOTAL ? 'SSR' : rarity, gap };
  }
  const { lines, score, power, alt, cost, total, rarity } = made;
  const text = lines.map(l => (l.wp ? `【${l.wp}】` : '') + l.text).join(' ');
  const res = isSpell ? `コスト${cost}（リソースを${cost}つ使って、自分のターンに使える。使ったら捨て札に置く）`
                      : `コスト${cost}（リソースを${cost}つ使って、自分のターンに場に出せる）`;
  const flavor = pick(r, FLAVORS)(name);
  // 絵の置き方のゆらぎ（同じ主役でも見え方を変える）
  const special = sub.item.special ? pick(r, sub.item.special) : '';
  const lowerName = name.toLowerCase();
  const hits = SUBJECTS.filter(x => x.id !== sub.item.id && !!x.toned === !!sub.item.toned && x.keys.some(k => lowerName.includes(k.toLowerCase())));
  const duoRoll = r(), duoPick = pick(r, SUBJECTS.filter(x => x.id !== sub.item.id && !!x.toned === !!sub.item.toned));
  const sub2 = isSpell ? null : (sub.matched && hits[0]) || (duoRoll < 0.12 ? duoPick : null);
  const look = { flip: r() < 0.5 ? -1 : 1, rot: Math.round(r() * 14 - 7), sx: Math.round(r() * 12 - 6) };
  // 雰囲気: 名前の言葉から。なければ名前の数字から
  const tone = byWord(name, TONES, r, 'tone');
  const tbg = byWord(name, TONED_BGS, r, 'bg');
  const tonedSub = !isSpell && !!sub.item.toned, tonedBg = tonedSub || isSpell;
  const t = tone.item.id, toneFlavor = pick(r, TONE_FLAVORS[t])(name);
  return { name, el, sub, bg, isSpell, res, text, lines, alt, power, cost, rarity, score, total, look, special, sub2,
    tone: tonedBg ? tone : null,
    flavor: tonedBg ? toneFlavor : flavor,
    subImg: tonedSub ? `${sub.item.toned}-${t}.png` : '',
    sub2Img: tonedSub && sub2 && sub2.toned ? `${sub2.toned}-${t}.png` : '',
    bgImg: tonedBg ? `${tbg.item.path}-${t}.png` : '', bgLabel: tonedBg ? tbg.item.label : bg.item.label,
    fit: tonedSub, tbg, ver: CARD_VERSION.id };
}

// TEXT: 訳の型を作るための元の文（assets/cardtext.js・tools/i18n-check.js が使う。カードの中身には関係しない）
window.CardCore = { CARD_VERSION, seedOf, makeCard,
  TEXT: { ELEMENTS, SUBJECTS, TONES, TONED_BGS, BACKGROUNDS, TIMINGS, CONDS, PAYS, FX, STATICS, TRIBE_STATICS, TRIBE_COND, DEMERITS, ALTS, FLAVORS, TONE_FLAVORS } };
