// 自動で作ったファイル（tools/build.js が engine/*.ts から作る）。直接直さない
(function (root) {
const modules = {}, loaded = {};
modules['./effects'] = function (exports, require) {
"use strict";
// カードの効果の文を、対戦の処理が使うデータにする。
// 文はカードを作る決まり（site/assets/core.js）の型と一字一句合わせる。知らない文はエラーにする
// （tools/check-engine.js が、すべての型がここで読めることを確かめる）。
// 画面にもブラウザにも依存しない（docs/kotofuda-plan.md §3）。
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEffect = parseEffect;
exports.compile = compile;
const OPS = {
    '相手のパワー2以下のキャラを1枚倒す。': { k: 'destroy', filter: { maxPower: 2 } },
    '相手のパワー4以下のキャラを1枚倒す。': { k: 'destroy', filter: { maxPower: 4 } },
    '相手のキャラを1枚倒す。': { k: 'destroy' },
    '相手のコスト2以上のキャラを1枚倒す。': { k: 'destroy', filter: { minCost: 2 } },
    '相手のコスト1のキャラを全部倒す。': { k: 'destroy', all: true, filter: { cost: 1 } },
    '相手のライフを1減らす。': { k: 'damage' },
    'このカードのパワーをこのターンだけ+2する。': { k: 'pumpSelf', n: 2 },
    '相手のキャラ全部のパワーをこのターンだけ-1する。': { k: 'weaken', all: true, n: 1 },
    '相手のキャラ1枚のパワーをこのターンだけ-4する。': { k: 'weaken', n: 4 },
    '相手のキャラ全部のパワーをこのターンだけ-2する。': { k: 'weaken', all: true, n: 2 },
    '自分の火のキャラ全部のパワーをこのターンだけ+2する。': { k: 'pump', all: true, n: 2, filter: { trait: '火' } },
    '相手のキャラを1枚、持ち主の手札に戻す。': { k: 'bounce' },
    '相手のコスト2以上のキャラを1枚、持ち主の手札に戻す。': { k: 'bounce', filter: { minCost: 2 } },
    '相手のキャラを2枚まで、持ち主の手札に戻す。': { k: 'bounce', max: 2 },
    '相手のキャラを1枚選ぶ。それは次の相手のターン、攻撃できない。': { k: 'freeze', mode: 'one' },
    '相手のキャラ全部は、次の相手のターン、攻撃できない。': { k: 'freeze', mode: 'all' },
    '相手は手札を1枚選んで捨てる。': { k: 'enemyDiscard' },
    '相手の手札を見る。': { k: 'peek' },
    '相手のキャラ1枚のパワーをこのターンだけ-2する。': { k: 'weaken', n: 2 },
    '相手のキャラを1枚選ぶ。次の相手のターンの終わりまで、その効果はなくなる。': { k: 'silence' },
    '自分の場の氷のキャラ1枚につき、相手のキャラを1枚選ぶ。それらは次の相手のターン、攻撃できない。': { k: 'freeze', mode: 'perColor', color: '氷' },
    '味方のキャラを1枚選ぶ。それは出したターンでも攻撃できる。': { k: 'haste' },
    '味方全員のパワーをこのターンだけ+1する。': { k: 'pump', all: true, n: 1 },
    'このカードのパワーをこのターンだけ+3する。': { k: 'pumpSelf', n: 3 },
    '味方のキャラ1枚のパワーをこのターンだけ+2する。': { k: 'pump', n: 2 },
    '味方のキャラ1枚のパワーをこのターンだけ2倍にする。': { k: 'double' },
    '味方のキャラを1枚選ぶ。それはこのターン、もう1回攻撃できる。': { k: 'again' },
    '味方全員は、このターンもう1回攻撃できる。': { k: 'again', all: true },
    '手札からコスト1のキャラを1枚、リソースを使わずに場に出す。': { k: 'summonHand' },
    '山札の上から3枚を見て、コスト1のキャラを1枚場に出す。残りは山札の下に置く。': { k: 'digSummon' },
    'このターン、自分が使えるリソースを1つ増やす。': { k: 'resource' },
    'このカードの攻撃は、このターンはブロックされない。': { k: 'unblockable' },
    '自分の雷のキャラを1枚選ぶ。それはこのターン、もう1回攻撃できる。': { k: 'again', filter: { trait: '雷' } },
    'カードを1枚引く。': { k: 'draw', n: 1 },
    'カードを2枚引く。': { k: 'draw', n: 2 },
    '自分の手札が相手より少ないなら、同じ枚数になるまでカードを引く。': { k: 'drawToEnemy' },
    '自分のライフを1増やす。': { k: 'heal', n: 1 },
    '自分のライフを2増やす。': { k: 'heal', n: 2 },
    '自分の捨て札からキャラを1枚、手札に戻す。': { k: 'recover' },
    '自分の捨て札からコスト1のキャラを1枚、場に出す。': { k: 'revive' },
    '山札の上から3枚を見て、1枚を手札に加える。残りは山札の下に置く。': { k: 'digHand' },
    '味方を1枚選ぶ。それは次の相手のターン、戦いに負けても捨て札に置かれない。': { k: 'guard' },
    '味方全員は、次の相手のターン、相手のカードの効果を受けない。': { k: 'shield' },
    '自分の場に光のキャラが2枚以上いるなら、カードを2枚引く。': { k: 'colorDraw', color: '光' },
    // デメリット
    '自分は手札を1枚捨てる。': { k: 'selfDiscard' },
    '自分のライフを1減らす。': { k: 'selfDamage' },
    'ほかの味方を1枚、捨て札に置く。': { k: 'sacrificeOther' },
    '相手はカードを1枚引く。': { k: 'enemyDraw' },
};
const PAYS = {
    '手札を1枚捨ててよい。そうしたら、': 'discard',
    'リソースを1つ使ってよい。そうしたら、': 'resource',
    '自分のライフを1減らしてよい。そうしたら、': 'life',
    'ほかの味方を1枚捨て札に置いてよい。そうしたら、': 'ally',
};
const TRAIT = '(火|氷|雷|光|特徴「[^」]+」)';
function parseStatic(text) {
    let m;
    if ((m = text.match(new RegExp(`^ほかの自分の${TRAIT}のキャラのパワーは\\+1される。$`))))
        return { k: 'lord', filter: { trait: m[1] } };
    if ((m = text.match(new RegExp(`^このカードのパワーは、自分の場のほかの${TRAIT}のキャラ1枚につき\\+1される。$`))))
        return { k: 'perOther', filter: { trait: m[1] } };
    if ((m = text.match(new RegExp(`^自分の場にほかの${TRAIT}のキャラがいるなら、このカードのパワーは\\+2される。$`))))
        return { k: 'withOther', filter: { trait: m[1] } };
    const fixed = {
        '相手はこのカードから先に攻撃しなければならない。': { k: 'taunt' },
        'このカードは、相手のカードの効果を受けない。': { k: 'immune' },
        'このカードは、相手のターンのあいだパワーが+2される。': { k: 'enemyTurnPlus' },
        '相手のコスト1のキャラは、このカードを攻撃できない。': { k: 'noCost1Attackers' },
        'このカードと戦ったキャラは、勝っても捨て札に置く。': { k: 'deadly' },
        'このカードの攻撃は、ブロックされない。': { k: 'unblockable' },
        '速攻（このカードは、出したターンから攻撃できる）。': { k: 'haste' },
        'ダブルアタック（このカードがライフを攻撃すると、ライフを2減らす）。': { k: 'doubleAttack' },
        'このカードは、1ターンに2回攻撃できる。': { k: 'twice' },
        '自分が1ターンに使えるリソースは1つ増える。': { k: 'extraResource' },
        'このカードは、ブロックできない。': { k: 'cantBlock' },
        'このカードは、相手のライフを攻撃できない。': { k: 'cantHitLife' },
        '自分のターンの終わりに、手札を1枚捨てる。捨てられないなら、このカードを捨て札に置く。': { k: 'upkeep' },
    };
    return fixed[text] || null;
}
/** 条件の文（効果の前につく）。color はカードの色（「ほかの{色}のキャラ」の色） */
function parseCond(text) {
    let m;
    if ((m = text.match(new RegExp(`^自分の場にほかの${TRAIT}のキャラがいるなら、`)))) {
        return { cond: { k: 'otherAlly', filter: { trait: m[1] } }, rest: text.slice(m[0].length) };
    }
    const fixed = [
        ['自分のライフが相手より少ないなら、', { k: 'lifeLess' }],
        ['相手の場にキャラが3枚以上いるなら、', { k: 'enemyThree' }],
        ['自分の手札が1枚以下なら、', { k: 'handLow' }],
    ];
    for (const [prefix, cond] of fixed)
        if (text.startsWith(prefix))
            return { cond, rest: text.slice(prefix.length) };
    return null;
}
/** 「味方〜」を色や特徴で絞った文（「自分の火のキャラ全部」など）を、元の型と条件に分ける */
function parseNarrowed(text) {
    const m = text.match(new RegExp(`^自分の${TRAIT}の(キャラ全部|キャラを1枚選ぶ|キャラ1枚)`));
    if (!m)
        return null;
    const rest = text.slice(m[0].length);
    const heads = { キャラ全部: ['味方全員'], キャラを1枚選ぶ: ['味方のキャラを1枚選ぶ', '味方を1枚選ぶ'], キャラ1枚: ['味方のキャラ1枚'] };
    for (const head of heads[m[2]]) {
        const base = OPS[head + rest];
        if (base && (base.k === 'pump' || base.k === 'double' || base.k === 'again' || base.k === 'haste' || base.k === 'guard' || base.k === 'shield')) {
            return { ...base, filter: { trait: m[1] } };
        }
    }
    return null;
}
function parseEffect(text, when) {
    let rest = text;
    let pay;
    let cond;
    for (const [prefix, p] of Object.entries(PAYS))
        if (rest.startsWith(prefix)) {
            pay = p;
            rest = rest.slice(prefix.length);
            break;
        }
    // 全体が1つの型の文（条件で始まる型を含む）は、先にそのまま引く
    let op = OPS[rest] || null;
    if (!op) {
        const c = parseCond(rest);
        if (c) {
            cond = c.cond;
            rest = c.rest;
            op = OPS[rest] || null;
        }
    }
    if (!op)
        op = parseNarrowed(rest);
    if (!op)
        throw new Error('読めない効果の文: ' + text);
    return { when, op, text, ...(cond ? { cond } : {}), ...(pay ? { pay } : {}) };
}
function parseAlt(text) {
    if (!text)
        return null;
    if (text === 'リソースを使うかわりに、自分の場のキャラを2枚捨て札に置いて出してもよい。')
        return { k: 'sacrifice2' };
    if (text === 'リソースを使うかわりに、手札を2枚捨てて出してもよい。')
        return { k: 'discard2' };
    const m = text.match(/^リソースを使うかわりに、自分の場の(火|氷|雷|光)のキャラを1枚捨て札に置いて出してもよい。$/);
    if (m)
        return { k: 'sacrificeColor', color: m[1] };
    throw new Error('読めない代わりの払い方: ' + text);
}
const TIMING = { 登場時: 'in', 攻撃時: 'atk', 倒された時: 'out' };
function compile(card) {
    const effects = [];
    const statics = [];
    for (const line of card.lines) {
        if (card.isSpell)
            effects.push(parseEffect(line.text, 'spell'));
        else if (line.wp === '常時') {
            const s = parseStatic(line.text);
            if (!s)
                throw new Error('読めない常時の文: ' + line.text);
            statics.push(s);
        }
        else {
            const when = TIMING[line.wp];
            if (!when)
                throw new Error('知らないワッペン: ' + line.wp);
            effects.push(parseEffect(line.text, when));
        }
    }
    return { effects, statics, alt: parseAlt(card.alt) };
}

};
modules['./engine'] = function (exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.other = exports.IllegalAction = exports.RULES = void 0;
exports.shuffle = shuffle;
exports.findUnit = findUnit;
exports.staticsOf = staticsOf;
exports.matches = matches;
exports.powerOf = powerOf;
exports.enemyTargets = enemyTargets;
exports.canAffect = canAffect;
exports.attackLimit = attackLimit;
exports.attackTargets = attackTargets;
exports.blockers = blockers;
exports.createGame = createGame;
exports.playable = playable;
exports.canPitch = canPitch;
exports.act = act;
exports.RULES = { life: 5, hand: 5, resources: 3, firstResources: 2, maxField: 5, pitch: 2, maxTurns: 120 };
class IllegalAction extends Error {
}
exports.IllegalAction = IllegalAction;
const other = (p) => (p === 0 ? 1 : 0);
exports.other = other;
/* ── 乱数 ── */
function random(s) {
    s.rng = (s.rng + 0x6d2b79f5) | 0;
    let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function shuffle(s, list) {
    for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(random(s) * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
}
function say(s, p, text, head) {
    s.log.push(head ? { p, text, head } : { p, text });
    s.logCount++;
    if (s.log.length > 120)
        s.log.shift();
}
/* ── 調べる ── */
function findUnit(s, id) {
    for (const p of [0, 1]) {
        const unit = s.players[p].field.find(u => u.id === id);
        if (unit)
            return { unit, p };
    }
    return null;
}
const silenced = (s, u) => u.silencedUntil >= s.turn;
function staticsOf(s, u, lookup) {
    return silenced(s, u) ? [] : lookup(u.name).abilities.statics;
}
const has = (s, u, k, lookup) => staticsOf(s, u, lookup).some(x => x.k === k);
function matches(card, f, power) {
    if (!f)
        return true;
    if (f.trait) {
        const m = f.trait.match(/^特徴「(.+)」$/);
        if (m ? !card.traits.includes(m[1]) : card.color !== f.trait)
            return false;
    }
    if (f.maxPower !== undefined && power > f.maxPower)
        return false;
    if (f.minCost !== undefined && card.cost < f.minCost)
        return false;
    if (f.cost !== undefined && card.cost !== f.cost)
        return false;
    return true;
}
function powerOf(s, u, lookup) {
    const found = findUnit(s, u.id);
    const card = lookup(u.name);
    if (!found)
        return card.power;
    const field = s.players[found.p].field;
    let v = card.power + u.buff;
    for (const o of field) {
        if (o.id === u.id)
            continue;
        for (const x of staticsOf(s, o, lookup))
            if (x.k === 'lord' && matches(card, x.filter, 0))
                v += 1;
    }
    for (const x of staticsOf(s, u, lookup)) {
        const others = (f) => field.filter(o => o.id !== u.id && matches(lookup(o.name), f, 0)).length;
        if (x.k === 'perOther')
            v += others(x.filter);
        if (x.k === 'withOther' && others(x.filter) > 0)
            v += 2;
        if (x.k === 'enemyTurnPlus' && s.active !== found.p)
            v += 2;
    }
    return Math.max(0, v);
}
/** 相手の効果で選べる相手のキャラ */
function enemyTargets(s, me, f, lookup) {
    const foe = s.players[(0, exports.other)(me)];
    return foe.field.filter(u => u.shieldUntil < s.turn && !has(s, u, 'immune', lookup) && matches(lookup(u.name), f, powerOf(s, u, lookup)));
}
const allies = (s, me, f, lookup) => s.players[me].field.filter(u => matches(lookup(u.name), f, powerOf(s, u, lookup)));
/* ── 基本の操作 ── */
function refill(s, p) {
    const pl = s.players[p];
    if (!pl.deck.length && pl.trash.length) {
        pl.deck = shuffle(s, pl.trash.splice(0));
        say(s, p, '捨て札を混ぜて、新しい山札にした');
    }
}
function draw(s, p, n) {
    let got = 0;
    for (let i = 0; i < n; i++) {
        refill(s, p);
        const card = s.players[p].deck.shift();
        if (!card)
            break;
        s.players[p].hand.push(card);
        got++;
    }
    if (got)
        say(s, p, `${got}枚引いた`);
    return got;
}
function win(s, w) {
    if (s.winner !== null)
        return;
    s.winner = w;
    s.tasks = [];
    s.pending = null;
}
function loseLife(s, p, n) {
    const pl = s.players[p];
    pl.life -= n;
    say(s, p, `ライフが${n}減って、残り${Math.max(0, pl.life)}`);
    if (pl.life <= 0)
        win(s, (0, exports.other)(p));
    else
        draw(s, p, n);
}
/** そのとき起きた効果は、いまの処理のすぐあとに解決する */
function triggers(s, p, name, when, source, lookup, spawned) {
    lookup(name).abilities.effects.forEach((e, index) => {
        if (e.when === when)
            spawned.push({ t: 'effect', p, name, index, source });
    });
}
function destroy(s, u, lookup, spawned, _cause) {
    const found = findUnit(s, u.id);
    if (!found)
        return;
    const pl = s.players[found.p];
    const quiet = silenced(s, u);
    pl.field.splice(pl.field.indexOf(found.unit), 1);
    pl.trash.push({ id: u.id, name: u.name });
    say(s, found.p, `${u.name} は捨て札へ`);
    if (!quiet)
        triggers(s, found.p, u.name, 'out', null, lookup, spawned);
}
function summon(s, p, card, lookup, spawned) {
    const pl = s.players[p];
    if (pl.field.length >= exports.RULES.maxField)
        return false;
    pl.field.push({ id: card.id, name: card.name, tapped: false, attacks: 0, extra: 0, born: s.turn, buff: 0,
        frozenUntil: 0, silencedUntil: 0, guardUntil: 0, hasteTurn: 0, unblockTurn: 0, shieldUntil: 0 });
    say(s, p, `${card.name} が場に出た`, { kind: 'play', cards: [card.name] });
    triggers(s, p, card.name, 'in', card.id, lookup, spawned);
    return true;
}
function removeFrom(list, id) {
    const i = list.findIndex(c => c.id === id);
    if (i < 0)
        throw new IllegalAction('そのカードはありません');
    return list.splice(i, 1)[0];
}
/** 答えがあれば返す。無ければ pending を立てて null。選びようがないときは聞かない */
function ask(s, task, key, q) {
    const done = task.ans?.[key];
    if (done)
        return done;
    const max = Math.min(q.max ?? 1, q.ids.length);
    const min = Math.min(q.min ?? 1, max);
    const record = (ids) => { (task.ans ?? (task.ans = {}))[key] = ids; return ids; };
    if (!q.force && (q.ids.length === 0 || (min === max && q.ids.length === min)))
        return record(q.ids.slice(0, min));
    s.pending = { p: q.p, key, kind: q.kind, why: q.why, ids: q.ids, min, max, text: q.text, ...(q.shown ? { shown: q.shown } : {}) };
    return null;
}
/** その効果が、いま何かを起こせるか（起こせないのに払わせない・CPU が使わない） */
function canAffect(s, me, op, lookup) {
    const mine = s.players[me], foe = s.players[(0, exports.other)(me)];
    switch (op.k) {
        case 'destroy':
        case 'bounce': return enemyTargets(s, me, op.filter, lookup).length > 0;
        case 'weaken':
        case 'silence': return enemyTargets(s, me, undefined, lookup).length > 0;
        case 'freeze': return enemyTargets(s, me, undefined, lookup).length > 0 && (op.mode !== 'perColor' || allies(s, me, { trait: op.color }, lookup).length > 0);
        case 'pump':
        case 'double':
        case 'again':
        case 'haste':
        case 'guard': return allies(s, me, op.filter, lookup).length > 0;
        case 'enemyDiscard': return foe.hand.length > 0;
        case 'summonHand': return mine.field.length < exports.RULES.maxField && mine.hand.some(c => { const d = lookup(c.name); return !d.isSpell && d.cost === 1; });
        case 'digSummon': return mine.field.length < exports.RULES.maxField;
        case 'recover': return mine.trash.some(c => !lookup(c.name).isSpell);
        case 'revive': return mine.field.length < exports.RULES.maxField && mine.trash.some(c => { const d = lookup(c.name); return !d.isSpell && d.cost === 1; });
        case 'drawToEnemy': return foe.hand.length > mine.hand.length;
        case 'colorDraw': return allies(s, me, { trait: op.color }, lookup).length >= 2;
        case 'shield': return allies(s, me, op.filter, lookup).length > 0;
        case 'sacrificeOther': return mine.field.length > 0;
        case 'selfDiscard': return mine.hand.length > 0;
        default: return true;
    }
}
function condHolds(s, me, e, source, lookup) {
    const c = e.cond;
    if (!c)
        return true;
    const mine = s.players[me], foe = s.players[(0, exports.other)(me)];
    if (c.k === 'lifeLess')
        return mine.life < foe.life;
    if (c.k === 'enemyThree')
        return foe.field.length >= 3;
    if (c.k === 'handLow')
        return mine.hand.length <= 1;
    return allies(s, me, c.filter, lookup).some(u => u.id !== source);
}
/** 効果を1つ進める。終わったら true、選ぶのを待つなら false */
function runEffect(s, task, lookup, spawned) {
    const e = lookup(task.name).abilities.effects[task.index];
    const me = task.p, mine = s.players[me], foeSeat = (0, exports.other)(me), foe = s.players[foeSeat];
    const self = task.source === null ? null : mine.field.find(u => u.id === task.source) ?? null;
    const label = `${task.name}: `;
    // 効果が起きなかったときも、理由を記録に残す（画面に何も出ないと、不発なのか不具合なのか分からない）。
    // 画面に場面として出すのは「倒された時」だけ（登場時・攻撃時は、条件を満たさないのがよくあるので記録だけ）
    const skip = (reason) => {
        if (e.when !== 'spell')
            say(s, me, `${task.name} の効果は起きなかった（${reason}）`, e.when === 'out' ? { kind: 'skip', cards: [task.name] } : undefined);
        return true;
    };
    if (!task.checked) {
        if (!condHolds(s, me, e, task.source, lookup)) {
            const cond = e.text.match(/^(.+?なら)、/);
            return skip(`条件を満たさない: ${cond ? cond[1] : e.text}`);
        }
        task.checked = true;
    }
    if (e.pay && !task.paid) {
        const others = mine.field.filter(u => u.id !== task.source);
        const payable = e.pay === 'discard' ? mine.hand.length > 0
            // 余ったリソースは、相手の番でも「リソースを1つ使ってよい」に使える（2026-12-02・ユーザー）。次の自分の番には持ち越さない
            : e.pay === 'resource' ? mine.res > 0
                : e.pay === 'life' ? true : others.length > 0;
        if (!payable) {
            return skip(e.pay === 'discard' ? '払う手札が無い'
                : e.pay === 'resource' ? '使えるリソースが残っていない'
                    : '捨て札に置く、ほかの味方がいない');
        }
        if (!canAffect(s, me, e.op, lookup))
            return skip('効果の対象が無い');
        const yes = ask(s, task, 'yes', { p: me, kind: 'yesno', why: 'pay:' + e.pay, ids: [1], min: 0, text: label + e.text, force: true });
        if (!yes)
            return false;
        if (!yes.length) {
            say(s, me, `${task.name} の効果: 払わなかった`);
            return true;
        }
        if (e.pay === 'discard') {
            const pick = ask(s, task, 'pay', { p: me, kind: 'card', why: 'discard', ids: mine.hand.map(c => c.id), text: label + '捨てる手札を選ぶ' });
            if (!pick)
                return false;
            mine.trash.push(removeFrom(mine.hand, pick[0]));
            task.paid = true;
        }
        else if (e.pay === 'ally') {
            const pick = ask(s, task, 'pay', { p: me, kind: 'target', why: 'sacrifice', ids: others.map(u => u.id), text: label + '捨て札に置く味方を選ぶ' });
            if (!pick)
                return false;
            const victim = mine.field.find(u => u.id === pick[0]);
            if (victim)
                destroy(s, victim, lookup, spawned, 'cost');
            task.paid = true;
        }
        else {
            task.paid = true;
            if (e.pay === 'resource')
                mine.res -= 1;
            else
                loseLife(s, me, 1);
            if (s.winner !== null)
                return true;
        }
    }
    if (!task.said) {
        task.said = true;
        if (e.when !== 'spell')
            say(s, me, `${task.name} の効果: ${e.text}`, { kind: 'effect', cards: [task.name] });
    }
    const op = e.op;
    const pickUnits = (why, list, text, min = 1, max = 1) => ask(s, task, 'pick', { p: me, kind: 'target', why, ids: list.map(u => u.id), min, max, text: label + text });
    const byIds = (ids) => ids.map(id => findUnit(s, id)?.unit).filter((u) => !!u);
    const nextFoeTurn = s.active === me ? s.turn + 1 : s.turn + 2;
    switch (op.k) {
        case 'destroy': {
            const list = enemyTargets(s, me, op.filter, lookup);
            if (op.all) {
                list.slice().forEach(u => destroy(s, u, lookup, spawned, 'effect'));
                return true;
            }
            const ids = pickUnits('destroy', list, '倒す相手のキャラを選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => destroy(s, u, lookup, spawned, 'effect'));
            return true;
        }
        case 'damage':
            loseLife(s, foeSeat, 1);
            return true;
        case 'pumpSelf':
            if (self) {
                self.buff += op.n;
                say(s, me, `${self.name} のパワー+${op.n}`);
            }
            return true;
        case 'weaken': {
            const list = enemyTargets(s, me, undefined, lookup);
            if (op.all) {
                list.forEach(u => { u.buff -= op.n; });
                if (list.length)
                    say(s, me, `相手のキャラ全部のパワー-${op.n}`);
                return true;
            }
            const ids = pickUnits('weaken', list, `パワーを-${op.n}する相手を選ぶ`);
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.buff -= op.n; say(s, me, `${u.name} のパワー-${op.n}`); });
            return true;
        }
        case 'pump': {
            const list = allies(s, me, op.filter, lookup);
            if (op.all) {
                list.forEach(u => { u.buff += op.n; });
                if (list.length)
                    say(s, me, `味方のパワー+${op.n}`);
                return true;
            }
            const ids = pickUnits('pump', list, `パワーを+${op.n}する味方を選ぶ`);
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.buff += op.n; say(s, me, `${u.name} のパワー+${op.n}`); });
            return true;
        }
        case 'double': {
            const ids = pickUnits('double', allies(s, me, op.filter, lookup), 'パワーを2倍にする味方を選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.buff += powerOf(s, u, lookup); say(s, me, `${u.name} のパワーが2倍`); });
            return true;
        }
        case 'bounce': {
            const max = op.max ?? 1;
            const ids = pickUnits('bounce', enemyTargets(s, me, op.filter, lookup), '手札に戻す相手のキャラを選ぶ', op.max ? 0 : 1, max);
            if (!ids)
                return false;
            byIds(ids).forEach(u => {
                foe.field.splice(foe.field.indexOf(u), 1);
                foe.hand.push({ id: u.id, name: u.name });
                say(s, foeSeat, `${u.name} は手札に戻った`);
            });
            return true;
        }
        case 'freeze': {
            const list = enemyTargets(s, me, undefined, lookup);
            let chosen = list;
            if (op.mode !== 'all') {
                const n = op.mode === 'one' ? 1 : allies(s, me, { trait: op.color }, lookup).length;
                const ids = pickUnits('freeze', list, '次の相手のターンに攻撃できなくする相手を選ぶ', n, n);
                if (!ids)
                    return false;
                chosen = byIds(ids);
            }
            chosen.forEach(u => { u.frozenUntil = nextFoeTurn; say(s, me, `${u.name} は次のターン攻撃できない`); });
            return true;
        }
        case 'enemyDiscard':
        case 'selfDiscard': {
            const seat = op.k === 'enemyDiscard' ? foeSeat : me;
            const pl = s.players[seat];
            const ids = ask(s, task, 'pick', { p: seat, kind: 'card', why: 'discard', ids: pl.hand.map(c => c.id), text: label + '捨てる手札を選ぶ' });
            if (!ids)
                return false;
            ids.forEach(id => { const c = removeFrom(pl.hand, id); pl.trash.push(c); say(s, seat, `${c.name} を手札から捨てた`); });
            return true;
        }
        case 'peek': {
            const ids = ask(s, task, 'seen', { p: me, kind: 'card', why: 'peek', ids: [], min: 0, max: 0, force: foe.hand.length > 0,
                text: label + '相手の手札を見る', shown: foe.hand.map(c => ({ ...c })) });
            return !!ids;
        }
        case 'silence': {
            const ids = pickUnits('silence', enemyTargets(s, me, undefined, lookup), '効果をなくす相手を選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.silencedUntil = nextFoeTurn; say(s, me, `${u.name} の効果がなくなった`); });
            return true;
        }
        case 'haste': {
            const ids = pickUnits('haste', allies(s, me, op.filter, lookup), '出したターンでも攻撃できるようにする味方を選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.hasteTurn = s.turn; });
            return true;
        }
        case 'again': {
            let chosen = allies(s, me, op.filter, lookup);
            if (!op.all) {
                const ids = pickUnits('again', chosen, 'もう1回攻撃できるようにする味方を選ぶ');
                if (!ids)
                    return false;
                chosen = byIds(ids);
            }
            chosen.forEach(u => { u.extra += 1; });
            return true;
        }
        case 'summonHand': {
            if (mine.field.length >= exports.RULES.maxField)
                return true;
            const list = mine.hand.filter(c => { const d = lookup(c.name); return !d.isSpell && d.cost === 1; });
            const ids = ask(s, task, 'pick', { p: me, kind: 'card', why: 'summon', ids: list.map(c => c.id), text: label + '場に出すキャラを手札から選ぶ' });
            if (!ids)
                return false;
            ids.forEach(id => summon(s, me, removeFrom(mine.hand, id), lookup, spawned));
            return true;
        }
        case 'digSummon':
        case 'digHand': {
            if (!task.look) {
                if (mine.deck.length < 3 && mine.trash.length)
                    mine.deck.push(...shuffle(s, mine.trash.splice(0)));
                task.look = mine.deck.splice(0, 3);
            }
            const look = task.look;
            const list = op.k === 'digHand' ? look
                : mine.field.length >= exports.RULES.maxField ? [] : look.filter(c => { const d = lookup(c.name); return !d.isSpell && d.cost === 1; });
            const ids = ask(s, task, 'pick', { p: me, kind: 'card', why: op.k === 'digHand' ? 'take' : 'summon', ids: list.map(c => c.id), force: look.length > 0,
                min: op.k === 'digHand' ? 1 : 0, text: label + (op.k === 'digHand' ? '手札に加えるカードを選ぶ' : '場に出すコスト1のキャラを選ぶ'), shown: look.map(c => ({ ...c })) });
            if (!ids)
                return false;
            const rest = look.filter(c => !ids.includes(c.id));
            mine.deck.push(...rest);
            for (const c of look.filter(x => ids.includes(x.id))) {
                if (op.k === 'digHand')
                    mine.hand.push(c);
                else
                    summon(s, me, c, lookup, spawned);
            }
            return true;
        }
        case 'resource':
            mine.res += 1;
            mine.resMax = (mine.resMax ?? 0) + 1;
            say(s, me, 'リソースが1つ増えた');
            return true;
        case 'unblockable':
            if (self)
                self.unblockTurn = s.turn;
            return true;
        case 'draw':
            draw(s, me, op.n);
            return true;
        case 'drawToEnemy':
            draw(s, me, Math.max(0, foe.hand.length - mine.hand.length));
            return true;
        case 'heal':
            mine.life += op.n;
            say(s, me, `ライフが${op.n}増えた`);
            return true;
        case 'recover':
        case 'revive': {
            if (op.k === 'revive' && mine.field.length >= exports.RULES.maxField)
                return true;
            const list = mine.trash.filter(c => {
                const d = lookup(c.name);
                // 倒されたカード自身は戻せない（くり返しを防ぐ）
                return !d.isSpell && (op.k === 'recover' || (d.cost === 1 && c.name !== task.name));
            });
            const ids = ask(s, task, 'pick', { p: me, kind: 'card', why: op.k === 'recover' ? 'take' : 'summon', ids: list.map(c => c.id),
                text: label + (op.k === 'recover' ? '手札に戻すキャラを捨て札から選ぶ' : '場に出すキャラを捨て札から選ぶ'), shown: list.map(c => ({ ...c })) });
            if (!ids)
                return false;
            for (const id of ids) {
                const c = removeFrom(mine.trash, id);
                if (op.k === 'recover') {
                    mine.hand.push(c);
                    say(s, me, `${c.name} を手札に戻した`);
                }
                else
                    summon(s, me, c, lookup, spawned);
            }
            return true;
        }
        case 'guard': {
            const ids = pickUnits('guard', allies(s, me, op.filter, lookup), '守る味方を選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => { u.guardUntil = nextFoeTurn; });
            return true;
        }
        case 'shield': {
            const list = allies(s, me, op.filter, lookup);
            list.forEach(u => { u.shieldUntil = nextFoeTurn; });
            if (list.length)
                say(s, me, '次の相手のターン、味方は相手の効果を受けない');
            return true;
        }
        case 'colorDraw':
            if (allies(s, me, { trait: op.color }, lookup).length >= 2)
                draw(s, me, 2);
            return true;
        case 'selfDamage':
            loseLife(s, me, 1);
            return true;
        case 'sacrificeOther': {
            const ids = pickUnits('sacrifice', mine.field.filter(u => u.id !== task.source), '捨て札に置く味方を選ぶ');
            if (!ids)
                return false;
            byIds(ids).forEach(u => destroy(s, u, lookup, spawned, 'cost'));
            return true;
        }
        case 'enemyDraw':
            draw(s, foeSeat, 1);
            return true;
    }
}
/* ── 攻撃 ── */
function attackLimit(s, u, lookup) {
    return 1 + (has(s, u, 'twice', lookup) ? 1 : 0) + u.extra;
}
function attackTargets(s, u, lookup) {
    const found = findUnit(s, u.id);
    if (!found || found.p !== s.active)
        return [];
    if (u.frozenUntil >= s.turn || u.attacks >= attackLimit(s, u, lookup))
        return [];
    if (u.born === s.turn && u.hasteTurn !== s.turn && !has(s, u, 'haste', lookup))
        return [];
    const card = lookup(u.name);
    // 攻撃できるキャラは横向きだけ。「このカードから先に攻撃しなければならない」は縦向きでも狙える（そうしないと効果が働かない）
    const reachable = s.players[(0, exports.other)(found.p)].field.filter(t => (t.tapped || has(s, t, 'taunt', lookup))
        && !(card.cost === 1 && has(s, t, 'noCost1Attackers', lookup)));
    const taunts = reachable.filter(t => has(s, t, 'taunt', lookup));
    if (taunts.length)
        return taunts.map(t => t.id);
    const list = reachable.map(t => t.id);
    if (!has(s, u, 'cantHitLife', lookup))
        list.push('life');
    return list;
}
function blockers(s, attacker, lookup) {
    const found = findUnit(s, attacker.id);
    if (!found || attacker.unblockTurn === s.turn || has(s, attacker, 'unblockable', lookup))
        return [];
    return s.players[(0, exports.other)(found.p)].field.filter(u => !u.tapped && !has(s, u, 'cantBlock', lookup));
}
function runAttack(s, task, lookup, spawned) {
    const found = findUnit(s, task.attacker);
    if (!found)
        return true;
    const a = found.unit, defSeat = (0, exports.other)(task.p);
    if (task.target !== 'life' && !findUnit(s, task.target)) {
        say(s, task.p, '攻撃する相手がいなくなった');
        return true;
    }
    if (task.step === 'block') {
        if (task.target === 'life') {
            const list = blockers(s, a, lookup);
            const ids = ask(s, task, 'block', { p: defSeat, kind: 'block', why: 'block', ids: list.map(u => u.id), min: 0, force: list.length > 0,
                text: `${a.name} がライフを攻撃。ブロックしますか？` });
            if (!ids)
                return false;
            const b = ids.length ? findUnit(s, ids[0])?.unit : undefined;
            if (b) {
                b.tapped = true;
                task.target = b.id;
                task.blocked = true;
                say(s, defSeat, `${b.name} がブロック`, { kind: 'block', cards: [b.name] });
            }
        }
        task.step = 'combat';
    }
    if (task.step === 'combat') {
        if (task.target !== 'life' && s.players[task.p].hand.length > 0) {
            // 戦う前に、攻撃する側だけが手札を捨てて強くできる
            const ids = ask(s, task, 'combat', { p: task.p, kind: 'combat', why: 'combat', ids: [], min: 0, max: 0, force: true, text: '戦う前に、手札を捨てて強くできます' });
            if (!ids)
                return false;
        }
        task.step = 'strike';
    }
    if (task.target === 'life') {
        loseLife(s, defSeat, has(s, a, 'doubleAttack', lookup) ? 2 : 1);
        return true;
    }
    const d = findUnit(s, task.target).unit;
    const pa = powerOf(s, a, lookup), pd = powerOf(s, d, lookup);
    say(s, task.p, `${a.name}（${pa}）と ${d.name}（${pd}）が戦った`, { kind: 'fight', cards: [a.name, d.name] });
    const aDeadly = has(s, a, 'deadly', lookup), dDeadly = has(s, d, 'deadly', lookup);
    const falls = (unit, lost, touched) => (lost && unit.guardUntil < s.turn) || (!lost && touched);
    const aFalls = falls(a, pa <= pd, dDeadly), dFalls = falls(d, pd <= pa, aDeadly);
    // 同時に倒れるときは、攻撃した側の「倒された時」を先に解決する
    if (aFalls)
        destroy(s, a, lookup, spawned, 'battle');
    if (dFalls)
        destroy(s, d, lookup, spawned, 'battle');
    return true;
}
/* ── 出す・ターン ── */
function enter(s, p, card, lookup, spawned) {
    const data = lookup(card.name);
    if (data.isSpell) {
        s.players[p].trash.push(card);
        say(s, p, `呪文「${card.name}」を使った`, { kind: 'spell', cards: [card.name] });
        data.abilities.effects.forEach((_, index) => spawned.push({ t: 'effect', p, name: card.name, index, source: null }));
    }
    else if (!summon(s, p, card, lookup, spawned)) {
        s.players[p].hand.push(card);
    }
}
function altUnits(s, p, color, lookup) {
    return s.players[p].field.filter(u => !color || lookup(u.name).color === color);
}
function runAlt(s, task, lookup, spawned) {
    const p = task.p, pl = s.players[p], alt = lookup(task.card.name).abilities.alt;
    if (alt.k === 'discard2') {
        const ids = ask(s, task, 'pick', { p, kind: 'card', why: 'discard', ids: pl.hand.map(c => c.id), min: 2, max: 2, text: `${task.card.name}: 捨てる手札を2枚選ぶ` });
        if (!ids)
            return false;
        ids.forEach(id => { const c = removeFrom(pl.hand, id); pl.trash.push(c); say(s, p, `${c.name} を手札から捨てた`); });
    }
    else {
        const n = alt.k === 'sacrifice2' ? 2 : 1;
        const list = altUnits(s, p, alt.k === 'sacrificeColor' ? alt.color : undefined, lookup);
        const ids = ask(s, task, 'pick', { p, kind: 'target', why: 'sacrifice', ids: list.map(u => u.id), min: n, max: n, text: `${task.card.name}: 捨て札に置く味方を選ぶ` });
        if (!ids)
            return false;
        ids.forEach(id => { const u = pl.field.find(x => x.id === id); if (u)
            destroy(s, u, lookup, spawned, 'cost'); });
    }
    // 払ったあとで出る。払ったカードの「倒された時」は、そのあとに解決する
    const entering = [];
    enter(s, p, task.card, lookup, entering);
    spawned.push(...entering);
    return true;
}
function startTurn(s, lookup) {
    s.turn += 1;
    if (s.turn > exports.RULES.maxTurns) {
        say(s, null, '決着がつかないので引き分け');
        win(s, 'draw');
        return;
    }
    s.active = ((s.first + s.turn - 1) % 2);
    const p = s.active, pl = s.players[p];
    pl.field.forEach(u => { u.tapped = false; u.attacks = 0; });
    pl.res = (s.turn === 1 ? exports.RULES.firstResources : exports.RULES.resources) + pl.field.filter(u => has(s, u, 'extraResource', lookup)).length;
    pl.resMax = pl.res;
    say(s, p, `${s.turn}ターン目`, { kind: 'turn' });
    if (s.turn > 1)
        draw(s, p, 1);
}
function run(s, lookup) {
    let guard = 0;
    while (s.winner === null && !s.pending && s.tasks.length) {
        if (++guard > 500) {
            say(s, null, '処理が終わらないので引き分け');
            win(s, 'draw');
            return;
        }
        const task = s.tasks[0];
        const spawned = [];
        let done = true;
        if (task.t === 'effect')
            done = runEffect(s, task, lookup, spawned);
        else if (task.t === 'attack')
            done = runAttack(s, task, lookup, spawned);
        else if (task.t === 'alt')
            done = runAlt(s, task, lookup, spawned);
        else if (task.t === 'upkeep') {
            const u = s.players[task.p].field.find(x => x.id === task.unit);
            if (u) {
                const pl = s.players[task.p];
                if (!pl.hand.length)
                    destroy(s, u, lookup, spawned, 'cost');
                else {
                    const ids = ask(s, task, 'pick', { p: task.p, kind: 'card', why: 'discard', ids: pl.hand.map(c => c.id), text: `${u.name}: ターンの終わりに捨てる手札を選ぶ` });
                    if (!ids)
                        done = false;
                    else
                        ids.forEach(id => pl.trash.push(removeFrom(pl.hand, id)));
                }
            }
        }
        else {
            for (const pl of s.players)
                for (const u of pl.field) {
                    u.buff = 0;
                    u.extra = 0;
                }
            s.tasks.shift();
            startTurn(s, lookup);
            continue;
        }
        if (s.winner !== null)
            return;
        // 解決の途中で起きた効果は、いまの処理が終わったすぐあとに解決する
        if (done) {
            s.tasks.shift();
            s.tasks.unshift(...spawned);
        }
        else
            s.tasks.splice(1, 0, ...spawned);
    }
}
function createGame(setup, lookup) {
    const s = {
        v: 1, rng: setup.seed | 0, turn: 0, first: 0, active: 0, tasks: [], pending: null, winner: null, nextId: 1, log: [], logCount: 0,
        players: [0, 1].map(() => ({ deck: [], hand: [], trash: [], field: [], life: exports.RULES.life, res: 0 })),
    };
    s.first = setup.first ?? (random(s) < 0.5 ? 0 : 1);
    for (const p of [0, 1]) {
        s.players[p].deck = shuffle(s, setup.decks[p].map(name => ({ id: s.nextId++, name })));
        // id の順から中身が分からないように、混ぜたあとで番号を振り直す
        s.players[p].deck.forEach((c, i) => { c.id = p * 100 + i + 1; });
        draw(s, p, exports.RULES.hand);
    }
    s.nextId = 1000;
    startTurn(s, lookup);
    run(s, lookup);
    return s;
}
/** いま出せるカード。alt は代わりの払い方 */
function playable(s, lookup) {
    if (s.winner !== null || s.pending || s.tasks.length)
        return [];
    const p = s.active, pl = s.players[p];
    const out = [];
    for (const c of pl.hand) {
        const d = lookup(c.name);
        const room = pl.field.length < exports.RULES.maxField;
        if (d.cost <= pl.res && (d.isSpell || room))
            out.push({ id: c.id, alt: false });
        const alt = d.abilities.alt;
        if (!alt)
            continue;
        if (alt.k === 'discard2' ? pl.hand.length >= 3 && room
            : alt.k === 'sacrifice2' ? pl.field.length >= 2
                : altUnits(s, p, alt.color, lookup).length >= 1)
            out.push({ id: c.id, alt: true });
    }
    return out;
}
/** 手札を捨てて強くできるのは、自分のターンの手が空いているときと、戦う直前 */
function canPitch(s) {
    if (s.winner !== null || !s.players[s.active].hand.length || !s.players[s.active].field.length)
        return false;
    return s.pending ? s.pending.kind === 'combat' : !s.tasks.length;
}
function act(s, action, lookup) {
    if (s.winner !== null)
        throw new IllegalAction('対戦は終わっています');
    if (action.type === 'concede') {
        say(s, action.p, '投了した');
        win(s, (0, exports.other)(action.p));
        return s;
    }
    if (action.type === 'pitch') {
        if (!canPitch(s))
            throw new IllegalAction('いまは手札を捨てて強くできません');
        const pl = s.players[s.active];
        const unit = pl.field.find(u => u.id === action.unit);
        if (!unit)
            throw new IllegalAction('自分のキャラを選んでください');
        const card = removeFrom(pl.hand, action.card);
        pl.trash.push(card);
        unit.buff += exports.RULES.pitch;
        say(s, s.active, `${card.name} を捨てて、${unit.name} のパワー+${exports.RULES.pitch}`, { kind: 'pitch', cards: [unit.name] });
        return s;
    }
    if (action.type === 'choose') {
        const q = s.pending;
        if (!q)
            throw new IllegalAction('選ぶ場面ではありません');
        const ids = [...new Set(action.ids)];
        if (ids.length !== action.ids.length || ids.length < q.min || ids.length > q.max || ids.some(id => !q.ids.includes(id))) {
            throw new IllegalAction('選び方が違います');
        }
        const task = s.tasks[0];
        (task.ans ?? (task.ans = {}))[q.key] = ids;
        s.pending = null;
        run(s, lookup);
        return s;
    }
    if (s.pending || s.tasks.length)
        throw new IllegalAction('先に、いま聞かれていることに答えてください');
    const p = s.active, pl = s.players[p];
    if (action.type === 'end') {
        for (const u of pl.field)
            if (has(s, u, 'upkeep', lookup))
                s.tasks.push({ t: 'upkeep', p, unit: u.id });
        s.tasks.push({ t: 'cleanup' });
    }
    else if (action.type === 'play') {
        const useAlt = !!action.alt;
        if (!playable(s, lookup).some(x => x.id === action.id && x.alt === useAlt))
            throw new IllegalAction('そのカードは出せません');
        const card = removeFrom(pl.hand, action.id);
        if (useAlt)
            s.tasks.push({ t: 'alt', p, card });
        else {
            pl.res -= lookup(card.name).cost;
            const spawned = [];
            enter(s, p, card, lookup, spawned);
            s.tasks.push(...spawned);
        }
    }
    else {
        const unit = pl.field.find(u => u.id === action.id);
        if (!unit || !attackTargets(s, unit, lookup).includes(action.target))
            throw new IllegalAction('その攻撃はできません');
        unit.attacks += 1;
        unit.tapped = true;
        const targetName = action.target === 'life' ? 'ライフ' : findUnit(s, action.target).unit.name;
        say(s, p, `${unit.name} が ${targetName} を攻撃`, { kind: 'attack', cards: action.target === 'life' ? [unit.name] : [unit.name, targetName] });
        if (!silenced(s, unit))
            triggers(s, p, unit.name, 'atk', unit.id, lookup, s.tasks);
        s.tasks.push({ t: 'attack', p, attacker: unit.id, target: action.target, step: 'block' });
    }
    run(s, lookup);
    return s;
}

};
modules['./cpu'] = function (exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.STYLES = void 0;
exports.evaluate = evaluate;
exports.decide = decide;
exports.chooseAction = chooseAction;
// CPU。手を1つずつ試してみて、盤面の点がいちばん良くなる手を選ぶ。
// 戦い方（style: デッキの方針）と強さ（level）を Profile で変える。
// 試すときは、見えないはずのカード（相手の手札と両方の山札）を混ぜ直すので、のぞき見はしない。
const engine_1 = require("./engine");
exports.STYLES = {
    balance: { attack: 1, board: 1, hand: 1, caution: 1 },
    /** 群れ: 数をそろえて、そろったら攻める */
    swarm: { attack: 0.95, board: 1.2, hand: 1.1, caution: 1.3 },
    /** 速攻: 守りより、先にライフを削り切る */
    rush: { attack: 1.15, board: 0.9, hand: 1, caution: 0.9 },
    /** 足止め: 場と手札で有利を作ってから攻める */
    control: { attack: 0.85, board: 1.1, hand: 1.35, caution: 1.2 },
    /** 守り: 大きいキャラを残し、無理に攻めない */
    guard: { attack: 0.9, board: 1.2, hand: 1.1, caution: 1.4 },
    /** 討伐: 相手のキャラを減らすことを優先する */
    hunt: { attack: 0.9, board: 1.3, hand: 1.1, caution: 1.2 },
};
const DEFAULT = { level: 'normal', style: exports.STYLES.balance };
function unitValue(s, u, lookup) {
    const d = lookup(u.name);
    const keywords = (0, engine_1.staticsOf)(s, u, lookup).reduce((t, x) => t + (x.k === 'cantBlock' || x.k === 'cantHitLife' ? -1.5 : x.k === 'upkeep' ? -2.5 : 2), 0);
    const effects = d.abilities.effects.filter(e => e.when !== 'in').length;
    const v = 3 + (0, engine_1.powerOf)(s, u, lookup) * 1.3 + d.cost * 0.6 + keywords + effects * 0.8;
    return u.frozenUntil > s.turn ? v * 0.7 : v;
}
const cardValue = (c, lookup) => {
    const d = lookup(c.name);
    return d.cost + (d.isSpell ? d.abilities.effects.length * 1.5 : d.power * 0.5 + d.abilities.effects.length + d.abilities.statics.length);
};
function evaluate(s, me, lookup, style = exports.STYLES.balance) {
    if (s.winner !== null)
        return s.winner === 'draw' ? 0 : s.winner === me ? 1e6 : -1e6;
    const side = (p, lifeWeight, boardWeight) => {
        const pl = s.players[p];
        const life = pl.life * 5 + Math.sqrt(Math.max(0, pl.life)) * 8;
        return life * lifeWeight + pl.field.reduce((t, u) => t + unitValue(s, u, lookup), 0) * boardWeight + pl.hand.length * 2.2 * style.hand;
    };
    return side(me, 1, style.board) - side((0, engine_1.other)(me), style.attack, 1) * 1.05;
}
/** 選ぶ場面の、手早い決め方（試し打ちの中でも使う） */
function decide(s, lookup, level = 'normal') {
    const q = s.pending;
    const me = q.p;
    const units = q.ids.map(id => s.players.flatMap(pl => pl.field).find(u => u.id === id)).filter((u) => !!u);
    const cards = () => {
        const pool = [...(q.shown ?? []), ...s.players[me].hand, ...s.players[me].trash];
        return q.ids.map(id => pool.find(c => c.id === id)).filter((c) => !!c);
    };
    const bestUnits = (n, score) => units.slice().sort((a, b) => score(b) - score(a)).slice(0, n).map(u => u.id);
    const bestCards = (n, score) => cards().slice().sort((a, b) => score(b) - score(a)).slice(0, n).map(c => c.id);
    if (q.kind === 'combat')
        return [];
    if (q.kind === 'yesno') {
        const pl = s.players[me];
        if (q.why === 'pay:life')
            return pl.life > 2 ? [1] : [];
        if (q.why === 'pay:discard')
            return pl.hand.length > 1 ? [1] : [];
        if (q.why === 'pay:ally')
            return pl.field.length >= 2 && Math.min(...pl.field.map(u => unitValue(s, u, lookup))) < 8 ? [1] : [];
        return [1];
    }
    if (q.kind === 'block') {
        const task = s.tasks[0];
        if (task.t !== 'attack')
            return [];
        const attacker = s.players[task.p].field.find(u => u.id === task.attacker);
        if (!attacker)
            return [];
        const pa = (0, engine_1.powerOf)(s, attacker, lookup), av = unitValue(s, attacker, lookup);
        const life = s.players[me].life;
        const damage = (0, engine_1.staticsOf)(s, attacker, lookup).some(x => x.k === 'doubleAttack') ? 2 : 1;
        // 勝てる → 相打ちが得 → ライフが危ないときは安いキャラで受ける
        const winners = units.filter(u => (0, engine_1.powerOf)(s, u, lookup) > pa);
        if (winners.length)
            return [winners.sort((a, b) => unitValue(s, a, lookup) - unitValue(s, b, lookup))[0].id];
        if (level === 'easy')
            return life <= damage && units.length ? [units[0].id] : [];
        const trades = units.filter(u => (0, engine_1.powerOf)(s, u, lookup) === pa && unitValue(s, u, lookup) <= av);
        if (trades.length)
            return [trades[0].id];
        const cheap = units.slice().sort((a, b) => unitValue(s, a, lookup) - unitValue(s, b, lookup))[0];
        if (life <= damage)
            return cheap ? [cheap.id] : [];
        if (life <= 2 && cheap && unitValue(s, cheap, lookup) < 7)
            return [cheap.id];
        return [];
    }
    if (q.kind === 'target') {
        const n = q.max;
        if (q.why === 'sacrifice')
            return bestUnits(q.min, u => -unitValue(s, u, lookup));
        if (q.why === 'pump' || q.why === 'double' || q.why === 'again')
            return bestUnits(n, u => (0, engine_1.powerOf)(s, u, lookup) + (u.attacks ? 0 : 1));
        if (q.why === 'haste')
            return bestUnits(n, u => (u.born === s.turn ? 100 : 0) + (0, engine_1.powerOf)(s, u, lookup));
        if (q.why === 'weaken')
            return bestUnits(n, u => unitValue(s, u, lookup));
        return bestUnits(n, u => unitValue(s, u, lookup));
    }
    if (q.why === 'peek')
        return [];
    if (q.why === 'discard')
        return bestCards(q.min, c => -cardValue(c, lookup));
    return bestCards(q.max, c => cardValue(c, lookup));
}
/** 戦う直前: 手札を捨てれば勝てる戦いになるなら捨てる */
function combatPitch(s, lookup) {
    const task = s.tasks[0];
    if (!task || task.t !== 'attack' || task.target === 'life' || !(0, engine_1.canPitch)(s))
        return null;
    const me = task.p, pl = s.players[me];
    const a = pl.field.find(u => u.id === task.attacker);
    const d = s.players[(0, engine_1.other)(me)].field.find(u => u.id === task.target);
    if (!a || !d)
        return null;
    const need = (0, engine_1.powerOf)(s, d, lookup) - (0, engine_1.powerOf)(s, a, lookup) + 1;
    if (need <= 0)
        return null;
    const count = Math.ceil(need / engine_1.RULES.pitch);
    const cheapest = pl.hand.slice().sort((x, y) => cardValue(x, lookup) - cardValue(y, lookup));
    if (count > Math.min(2, cheapest.length))
        return null;
    const cost = count * 2.2;
    if (unitValue(s, d, lookup) + unitValue(s, a, lookup) < cost + 5)
        return null;
    return { type: 'pitch', card: cheapest[0].id, unit: a.id };
}
function settle(s, lookup, level = 'normal') {
    for (let i = 0; i < 40 && s.winner === null && s.pending; i++) {
        if (s.pending.kind === 'combat' && level !== 'easy') {
            const pitch = combatPitch(s, lookup);
            if (pitch) {
                (0, engine_1.act)(s, pitch, lookup);
                continue;
            }
        }
        (0, engine_1.act)(s, { type: 'choose', ids: decide(s, lookup, level) }, lookup);
    }
}
function imagine(s, me, salt) {
    const copy = JSON.parse(JSON.stringify(s));
    copy.rng = (copy.rng ^ (salt * 2654435761)) | 0;
    copy.log = [];
    const foe = copy.players[(0, engine_1.other)(me)];
    const hidden = (0, engine_1.shuffle)(copy, [...foe.hand, ...foe.deck]);
    foe.hand = hidden.splice(0, foe.hand.length);
    foe.deck = hidden;
    (0, engine_1.shuffle)(copy, copy.players[me].deck);
    return copy;
}
function candidatesOf(s, lookup) {
    const list = (0, engine_1.playable)(s, lookup).map(x => ({ type: 'play', id: x.id, alt: x.alt }));
    for (const u of s.players[s.active].field)
        for (const target of (0, engine_1.attackTargets)(s, u, lookup))
            list.push({ type: 'attack', id: u.id, target });
    return list;
}
/** 次の相手の番に、横向きの自分のキャラが狙い返される・守りが減る、という危なさ */
function danger(s, me, lookup) {
    const mine = s.players[me], foes = s.players[(0, engine_1.other)(me)].field.filter(u => u.frozenUntil <= s.turn);
    if (!foes.length)
        return 0;
    const powers = foes.map(u => (0, engine_1.powerOf)(s, u, lookup)).sort((a, b) => b - a);
    // 相手は1体につき1回しか狙えないので、危ないキャラは相手の数まで
    const risks = [];
    for (const u of mine.field) {
        if (!u.tapped || u.guardUntil > s.turn)
            continue;
        const p = (0, engine_1.powerOf)(s, u, lookup) - u.buff;
        if (powers[0] > p)
            risks.push(unitValue(s, u, lookup) * 0.55);
        else if (powers[0] === p)
            risks.push(unitValue(s, u, lookup) * 0.25);
    }
    const taken = risks.sort((a, b) => b - a).slice(0, foes.length).reduce((t, x) => t + x, 0);
    // 守りに使える縦向きのキャラが、相手の数より少ないほど、ライフが少ないときに危ない
    const guards = mine.field.filter(u => !u.tapped && !(0, engine_1.staticsOf)(s, u, lookup).some(x => x.k === 'cantBlock')).length;
    const open = Math.max(0, foes.length - guards);
    return taken + open * (mine.life <= 2 ? 6 : mine.life <= 3 ? 2.5 : 0.6);
}
/** ライフを攻撃し続ければ、このターンで勝てるなら、その最初の1手を返す */
function lethal(s, me, lookup) {
    const foe = s.players[(0, engine_1.other)(me)];
    const hits = [];
    let walls = 0;
    for (const u of s.players[me].field) {
        if (!(0, engine_1.attackTargets)(s, u, lookup).includes('life'))
            continue;
        const damage = (0, engine_1.staticsOf)(s, u, lookup).some(x => x.k === 'doubleAttack') ? 2 : 1;
        const open = !(0, engine_1.blockers)(s, u, lookup).length;
        const left = (0, engine_1.attackLimit)(s, u, lookup) - u.attacks;
        for (let i = 0; i < left; i++)
            hits.push({ id: u.id, damage, open });
        walls = Math.max(walls, (0, engine_1.blockers)(s, u, lookup).length);
    }
    const blockable = hits.filter(h => !h.open).map(h => h.damage).sort((a, b) => b - a);
    const total = hits.filter(h => h.open).reduce((t, h) => t + h.damage, 0) + blockable.slice(walls).reduce((t, d) => t + d, 0);
    if (!hits.length || total < foe.life)
        return null;
    // 先に、ブロックされうる小さい攻撃で守りを使わせる
    const first = hits.slice().sort((a, b) => Number(a.open) - Number(b.open) || a.damage - b.damage)[0];
    return { type: 'attack', id: first.id, target: 'life' };
}
/** ひと目の良さ。action を打ったあとの盤面の点（増えた分） */
function quickGain(s, me, action, lookup, profile, now, salt, tries) {
    const { style, level } = profile;
    let total = 0;
    for (let n = 0; n < tries; n++) {
        const sim = imagine(s, me, salt + n);
        (0, engine_1.act)(sim, action, lookup);
        settle(sim, lookup);
        let value = evaluate(sim, me, lookup, style);
        if (level !== 'easy' && sim.winner === null)
            value -= danger(sim, me, lookup) * style.caution;
        total += value;
    }
    let gain = total / tries - now;
    if (action.type === 'play') {
        const card = s.players[me].hand.find(c => c.id === action.id);
        const d = lookup(card.name);
        // キャラは場に残って後で働くので、少し前向きに。コストを使い切るほど良い
        if (!d.isSpell && !action.alt)
            gain += 1.5 + d.cost * 0.8;
    }
    else if (action.type === 'attack' && action.target === 'life') {
        const u = s.players[me].field.find(x => x.id === action.id);
        // 相手がブロックできないなら、ライフを削るのを少し優先する（手札が増える分を打ち消す）
        if (!(0, engine_1.blockers)(s, u, lookup).length)
            gain += 4 * style.attack;
    }
    return gain;
}
/** 自分の番の残りと、相手の次の番を、ふつうの打ち方で進めてみて点をつける */
function rollout(s, me, action, lookup, profile, salt) {
    const sim = imagine(s, me, salt);
    (0, engine_1.act)(sim, action, lookup);
    settle(sim, lookup);
    const startTurn = s.turn;
    for (let i = 0; i < 30 && sim.winner === null && sim.turn <= startTurn + 1; i++) {
        if (sim.pending) {
            settle(sim, lookup);
            continue;
        }
        const seat = sim.active;
        const next = greedy(sim, seat, lookup, { level: 'normal', style: seat === me ? profile.style : exports.STYLES.balance }, 1) ?? { type: 'end' };
        (0, engine_1.act)(sim, next, lookup);
        settle(sim, lookup);
    }
    return evaluate(sim, me, lookup, profile.style);
}
/** 1手だけ先を見て選ぶ */
function greedy(s, me, lookup, profile, tries) {
    const now = evaluate(s, me, lookup, profile.style) - (profile.level !== 'easy' ? danger(s, me, lookup) * profile.style.caution : 0);
    let best = { type: 'end' };
    let bestGain = 0.05;
    candidatesOf(s, lookup).forEach((action, i) => {
        const gain = quickGain(s, me, action, lookup, profile, now, i * 7 + 1, tries);
        if (gain > bestGain) {
            bestGain = gain;
            best = action;
        }
    });
    return best;
}
/** つよい: ひと目で良さそうな手に絞って、相手の次の番まで試して選ぶ */
function deep(s, me, lookup, profile) {
    const now = evaluate(s, me, lookup, profile.style) - danger(s, me, lookup) * profile.style.caution;
    const short = candidatesOf(s, lookup)
        .map((action, i) => ({ action, gain: quickGain(s, me, action, lookup, profile, now, i * 7 + 1, 2) }))
        .sort((a, b) => b.gain - a.gain).slice(0, 5);
    const options = [...short, { action: { type: 'end' }, gain: 0 }];
    let best = { type: 'end' };
    let bestScore = -Infinity;
    for (const option of options) {
        let total = 0;
        const tries = 4;
        // どの手も同じ混ぜ方で比べる（運の差で選ばないように）
        for (let n = 0; n < tries; n++)
            total += rollout(s, me, option.action, lookup, profile, 101 + n);
        // 先の読みは粗いので、ひと目の良さも少し混ぜる
        const score = total / tries + option.gain * 0.5;
        if (score > bestScore) {
            bestScore = score;
            best = option.action;
        }
    }
    return best;
}
/** いま席 me がする手を1つ返す。me の番でも選ぶ場面でもなければ null */
function chooseAction(s, me, lookup, profile = DEFAULT) {
    if (s.winner !== null)
        return null;
    const level = profile.level;
    if (s.pending) {
        if (s.pending.p !== me)
            return null;
        if (s.pending.kind === 'combat' && level !== 'easy') {
            const pitch = combatPitch(s, lookup);
            if (pitch)
                return pitch;
        }
        return { type: 'choose', ids: decide(s, lookup, level) };
    }
    if (s.active !== me || s.tasks.length)
        return null;
    const candidates = candidatesOf(s, lookup);
    if (!candidates.length)
        return { type: 'end' };
    if (level === 'easy') {
        // ときどき、よく考えずに打てる手を打つ（乱数は状態から決めるので、同じ状態なら同じ手）
        const dice = Math.abs(Math.imul(s.rng ^ (s.logCount * 2654435761), 0x27d4eb2d)) % 100;
        if (dice < 15)
            return candidates[dice % candidates.length];
        if (dice < 19)
            return { type: 'end' };
        return greedy(s, me, lookup, profile, 1);
    }
    if (level === 'hard')
        return lethal(s, me, lookup) ?? deep(s, me, lookup, profile);
    return greedy(s, me, lookup, profile, 2);
}

};
modules['./view'] = function (exports, require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.viewFor = viewFor;
/** 隠したカード。id は負の通し番号（本物の id とぶつからない）・名前は空 */
const hidden = (n, from) => Array.from({ length: n }, (_, i) => ({ id: -(from + i), name: '' }));
const copy = (x) => JSON.parse(JSON.stringify(x));
function playerView(pl, own, base) {
    return {
        ...copy({ trash: pl.trash, field: pl.field, life: pl.life, res: pl.res, ...(pl.resMax === undefined ? {} : { resMax: pl.resMax }) }),
        deck: hidden(pl.deck.length, base + 100),
        hand: own ? copy(pl.hand) : hidden(pl.hand.length, base + 1),
    };
}
function taskView(t, seat) {
    if (t.t === 'cleanup')
        return { t: 'cleanup' };
    const mine = t.p === seat;
    const c = copy(t);
    if (!mine) {
        delete c.ans;
        delete c.look;
    }
    return c;
}
function pendingView(q, seat) {
    if (q.p === seat)
        return copy(q);
    // 相手が選んでいる。何を選んでいるか（選択肢・見せているカード）は出さない
    return { p: q.p, key: '', kind: q.kind, why: '', ids: [], min: 0, max: 0, text: '' };
}
function viewFor(s, seat) {
    return {
        v: 1, rng: 0, turn: s.turn, first: s.first, active: s.active,
        players: [playerView(s.players[0], seat === 0, 1000), playerView(s.players[1], seat === 1, 2000)],
        tasks: s.tasks.map(t => taskView(t, seat)),
        pending: s.pending ? pendingView(s.pending, seat) : null,
        winner: s.winner, nextId: 0, log: copy(s.log), logCount: s.logCount,
    };
}

};
const require = id => { if (!loaded[id]) { loaded[id] = {}; modules[id](loaded[id], require); } return loaded[id]; };
root.KotofudaEngine = Object.assign({}, require('./effects'), require('./engine'), require('./cpu'), require('./view'));
})(typeof window !== 'undefined' ? window : globalThis);
