/* カードの文を、表示する言語に訳す（docs/kotofuda-plan.md §15）。
 * カードは日本語の文で作られ、対戦の処理もその文を読む。ここは表示のためだけに訳を返す。
 * 名前（カード名）は訳さない（入れた言葉のまま）。 */
(function () {
  const I = window.I18N, T = window.CardCore.TEXT;
  const LATIN = ['en', 'es', 'fr', 'pt'].includes(I.lang);
  // 効果の頭に付く「条件」「払うもの」の型（{c} {t} 入り）
  const HEADS = [...T.CONDS.map(x => x[0]), ...T.PAYS.map(x => x[0]), T.TRIBE_COND[0]];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const HEAD_RE = HEADS.map(h => new RegExp('^(' + esc(h).replace(/\\\{c\\\}/g, '(?:火|氷|雷|光|特徴「[^」]+」)').replace(/\\\{t\\\}/g, '特徴「[^」]+」') + ')(.+)$', 's'));
  const lower = s => s ? s[0].toLocaleLowerCase(I.lang) + s.slice(1) : s;

  /** 効果の1行（ワッペンを除いた文） */
  function line(ja) {
    if (I.lang === 'ja' || !ja) return ja;
    const whole = I.tpl(ja);
    if (whole !== ja) return whole;
    for (const re of HEAD_RE) {
      const m = re.exec(ja);
      if (!m) continue;
      const body = I.tpl(m[2]);
      return I.tpl(m[1]) + (LATIN ? lower(body) : body);
    }
    return ja;
  }
  /** 「【登場時】…【常時】…」とつないだ文 */
  function joined(ja) {
    if (I.lang === 'ja' || !ja) return ja;
    return ja.split(/(?=【)/).map(part => {
      const m = /^【([^】]+)】(.*)$/s.exec(part.trim());
      if (m) return `【${I.t(m[1])}】${line(m[2])}`;
      // 呪文などは1文ずつ並ぶ（「。」のあとの空白・改行で区切る）
      return part.trim().split(/\n|(?<=。)\s+/).map(line).join(' ');
    }).join(' ');
  }
  const label = v => I.slot(v);
  /** カード1枚の表示用の文。もとのカードは変えない */
  function view(c) {
    if (I.lang === 'ja') return c;
    return Object.assign(Object.create(Object.getPrototypeOf(c)), c, {
      lines: (c.lines || []).map(l => ({ ...l, wj: l.wp, wp: l.wp ? I.t(l.wp) : l.wp, text: line(l.text) })),
      text: joined(c.text), res: I.tpl(c.res), alt: c.alt ? line(c.alt) : c.alt, flavor: I.tpl(c.flavor),
      bgLabel: c.bgLabel ? label(c.bgLabel) : c.bgLabel,
      colorLabel: label(c.el.item.label),
      catLabel: c.sub && label(c.sub.item.cat), subLabel: c.sub && label(c.sub.item.label), sub2Label: c.sub2 && label(c.sub2.label),
    });
  }
  /** 訳の表に要る、カードの文の型の一覧（日本語）。tools/i18n-check.js が使う */
  function keys() {
    const out = new Set(['効果なし', '呪文', 'キャラ', 'パワー', 'リソース', '・', '特徴「{x}」',
      'コスト{n}（リソースを{n}つ使って、自分のターンに使える。使ったら捨て札に置く）', 'コスト{n}（リソースを{n}つ使って、自分のターンに場に出せる）']);
    const narrow = s => s.replace('味方全員', '自分の{c}のキャラ全部').replace('味方のキャラを1枚選ぶ', '自分の{c}のキャラを1枚選ぶ')
      .replace('味方のキャラ1枚', '自分の{c}のキャラ1枚').replace('味方を1枚選ぶ', '自分の{c}のキャラを1枚選ぶ');
    for (const x of T.ELEMENTS) out.add(x.label);
    for (const x of T.SUBJECTS) { out.add(x.label); out.add(x.cat); }
    for (const x of [...T.TONED_BGS, ...T.BACKGROUNDS, ...T.TONES]) out.add(x.label);
    for (const x of T.TIMINGS) out.add(x[1]);
    for (const x of T.DEMERITS) { out.add(x[0]); out.add(x[1]); }
    for (const list of Object.values(T.FX)) for (const x of list) { out.add(x[0]); if (narrow(x[0]) !== x[0]) out.add(narrow(x[0])); }
    for (const x of [...T.STATICS, ...T.TRIBE_STATICS, ...T.CONDS, ...T.PAYS, T.TRIBE_COND]) out.add(x[0]);
    for (const x of T.ALTS) out.add(x);
    for (const f of [...T.FLAVORS, ...Object.values(T.TONE_FLAVORS).flat()]) out.add(f('{name}'));
    return [...out];
  }
  window.CardText = { line, joined, view, label, keys };
})();
