/* 画面の言葉の切り替え（7言語: ja en zh ko es fr pt）。
 *
 * 決まり（docs/kotofuda-plan.md §15）
 *  - 元の言葉は日本語。訳の表は「日本語の文 → その言語の文」（assets/i18n/<言語>.js）。日本語は表を持たない
 *  - 文の中の差し込みは {名前}。例: _t('残り{n}枚', { n: 2 })（関数の名前は _t。t は変数名とぶつかるので使わない）
 *  - カードの効果・対戦の記録など、日本語で作られて届く文は tpl() で「型」に当てはめて訳す。
 *    中の処理とサーバーは日本語のまま（効果の文は対戦の処理が読む）。訳すのは表示するときだけ
 *  - 表に無い文は日本語のまま出す（壊れない）
 *  - 言語の決め方: 保存した選択 → ?lang= → ブラウザの言語 → 英語
 */
(function () {
  const LANGS = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt'];
  const NAMES = { ja: '日本語', en: 'English', zh: '中文', ko: '한국어', es: 'Español', fr: 'Français', pt: 'Português' };
  const KEY = 'kotofuda.lang';
  const supported = c => LANGS.includes(c) ? c : null;
  function detect() {
    try { const q = new URLSearchParams(location.search).get('lang'); if (supported(q)) { localStorage.setItem(KEY, q); return q; } } catch (e) { /* 無視 */ }
    try { const s = supported(localStorage.getItem(KEY)); if (s) return s; } catch (e) { /* 無視 */ }
    for (const l of navigator.languages || [navigator.language || '']) { const s = supported(String(l).toLowerCase().slice(0, 2)); if (s) return s; }
    return 'en';
  }
  const lang = detect();
  const MSG = {};          // 日本語 → 訳
  const TPL = [];          // 差し込みのある型: [正規表現, 差し込みの名前, 訳]
  const PH = /\{([a-z0-9_]+)\}/gi;
  // 差し込みの名前ごとに、当てはまる文字の形（ここに無い名前は「何でも」）
  const SLOT = { c: '火|氷|雷|光|特徴「[^」]+」', t: '特徴「[^」]+」', n: '-?\\d+', m: '-?\\d+' };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function add(code, table) {
    if (code !== lang) return;
    for (const [ja, tr] of Object.entries(table)) {
      MSG[ja] = tr;
      const names = [...ja.matchAll(PH)].map(m => m[1]);
      if (!names.length) continue;
      const src = ja.split(PH).map((part, i) => i % 2 ? `(${SLOT[part] || '.+?'})` : esc(part)).join('');
      TPL.push([new RegExp(`^${src}$`, 's'), names, tr, ja.length - names.join('').length]);
    }
    TPL.sort((a, b) => b[3] - a[3]);   // 固定の文字が多い型から当てる
  }
  const fill = (s, vars) => vars ? s.replace(PH, (m, k) => (k in vars ? vars[k] : m)) : s;
  /** 画面の言葉。表に無ければ日本語のまま */
  function t(ja, vars) { return fill(lang === 'ja' ? ja : (MSG[ja] ?? ja), vars); }
  /** 差し込みの値の訳（特徴「猫」・火 など）。それ以外は訳さずに返す */
  function slot(v) {
    if (lang === 'ja') return v;
    const m = /^特徴「([^」]+)」$/.exec(v);
    if (m) return fill(MSG['特徴「{x}」'] ?? '特徴「{x}」', { x: MSG[m[1]] ?? m[1] });
    return MSG[v] ?? v;
  }
  /** 日本語で作られた文を、型に当てはめて訳す（カードの効果・対戦の記録など）。当たらなければそのまま */
  function tpl(ja) {
    if (lang === 'ja' || ja == null || ja === '') return ja;
    if (ja in MSG) return MSG[ja];
    for (const [re, names, tr] of TPL) {
      const m = re.exec(ja);
      if (!m) continue;
      const vars = {};
      names.forEach((k, i) => { vars[k] = k.startsWith('name') ? m[i + 1] : sub(k, m[i + 1]); });
      return fill(tr, vars);
    }
    return ja;
  }
  // 差し込みの中身も訳せるものは訳す（効果の文・理由・特徴など）。名前（name）は訳さない
  function sub(k, v) {
    if (/^-?\d+$/.test(v)) return v;
    const s = slot(v); if (s !== v) return s;
    const a = tpl(v); if (a !== v) return a;
    if (window.CardText) {   // 効果の文（頭に条件の付いた文も）・「〜なら」だけの条件
      const b = window.CardText.line(v); if (b !== v) return b;
      const c = window.CardText.line(v + '、'); if (c !== v + '、') return c.replace(/[\s,，、]+$/, '');
    }
    return v;
  }

  function setLang(code) {
    if (!supported(code)) return;
    try { localStorage.setItem(KEY, code); } catch (e) { /* 無視 */ }
    const u = new URL(location.href); u.searchParams.delete('lang');
    // 同じ URL（# だけの移動）だと読み込み直さないので、そのときは reload
    if (u.search === location.search) location.reload(); else location.replace(u.toString());
  }
  /** HTML に書いた日本語を訳す。
   *  - 文字だけの部分（テキストノード）と placeholder・aria-label・title・alt は、表にあればそのまま置きかえる
   *  - 中にリンクなどを含む文は、その要素に data-i18n を付ける。キーは中身の HTML（空白を1つにつめたもの）
   *  - 同じ日本語でも場面で訳を変えたいときは data-i18n="別のキー" と書く（そのキーで引く。日本語の表示は中身のまま）
   *  - data-noi18n の付いた要素の中は訳さない */
  const norm = h => h.trim().replace(/\s+/g, ' ');
  function apply(root = document.body) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    if (lang === 'ja' || !root) return;
    if (MSG[document.title]) document.title = MSG[document.title];
    const meta = document.querySelector('meta[name="description"]');
    if (meta && MSG[meta.content]) meta.content = MSG[meta.content];
    root.querySelectorAll('[data-i18n]').forEach(e => { const tr = MSG[e.getAttribute('data-i18n') || norm(e.innerHTML)]; if (tr != null) e.innerHTML = tr; });
    const skip = n => { for (let e = n.parentElement; e && e !== root.parentElement; e = e.parentElement) if (e.hasAttribute('data-i18n') || e.hasAttribute('data-noi18n') || /^(SCRIPT|STYLE)$/.test(e.tagName)) return true; return false; };
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const list = []; for (let n = w.nextNode(); n; n = w.nextNode()) list.push(n);
    for (const n of list) { const k = n.nodeValue.trim(); if (k && MSG[k] != null && !skip(n)) n.nodeValue = n.nodeValue.replace(k, MSG[k]); }
    root.querySelectorAll('[placeholder],[aria-label],[title],img[alt]').forEach(e => {
      for (const a of ['placeholder', 'aria-label', 'title', 'alt']) { const v = e.getAttribute(a); if (v && MSG[v] != null) e.setAttribute(a, MSG[v]); }
    });
  }
  /** 言語を選ぶ <select> */
  function picker() {
    const s = document.createElement('select');
    s.className = 'lang-pick'; s.setAttribute('aria-label', 'Language');
    for (const c of LANGS) { const o = document.createElement('option'); o.value = c; o.textContent = NAMES[c]; o.selected = c === lang; s.append(o); }
    s.onchange = () => setLang(s.value);
    return s;
  }
  // gap: 文と文のあいだの空き（日本語は全角の空白）
  window.I18N = { lang, LANGS, NAMES, add, t, tpl, slot, setLang, apply, picker, norm, gap: lang === 'ja' ? '　' : ' ', has: ja => ja in MSG };
  window._t = t;
  // data-lang-pick の場所に言語の選択を置く
  // CSS の content に書いた文字（site.css の var(--t-…)）
  function cssWords() { const st = document.documentElement.style; st.setProperty('--t-res', JSON.stringify(t('リソース'))); st.setProperty('--t-ad', JSON.stringify(t('広告'))); }
  document.addEventListener('DOMContentLoaded', () => {
    if (lang !== 'ja') cssWords();
    for (const el of document.querySelectorAll('[data-lang-pick]')) {
      // data-lang-pick="icon": ヘッダーの小さいボタン（地球の印といまの言語の略号。押すと一覧が出る）
      if (el.dataset.langPick === 'icon') {
        el.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg><span aria-hidden="true">' + lang.toUpperCase() + '</span>');
      }
      el.append(picker());
    }
  });
  // 訳の表を読む（同期で読み、あとの script より先に効かせる）
  // i18n.js は body の終わり（ほかの script より前）で読む。表を読んだすぐあとに、そこまでの HTML を訳す
  if (lang !== 'ja') {
    const base = (document.currentScript && document.currentScript.src.replace(/i18n\.js(\?.*)?$/, '')) || 'assets/';
    // 遊び方・注意書きのページ（data-pages の付いた script）は、ページの文の表も読む
    const pages = document.currentScript && document.currentScript.hasAttribute('data-pages') ? `<script src="${base}i18n/pages-${lang}.js"><\/script>` : '';
    document.write(`<script src="${base}i18n/${lang}.js"><\/script>${pages}<script>I18N.apply()<\/script>`);
  } else document.documentElement.lang = 'ja';
})();
