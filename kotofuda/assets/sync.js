// ログインしている人のカード・デッキを、サーバーに預ける（docs/kotofuda-online.md §14）。
//
// - 預けるのは「言葉と版」などの短い記録だけ（Store.portable）。カードの絵や強さは、言葉から作り直す。
// - Google・Apple でログインしている人だけ。匿名の人とログインなしの人は、これまでどおり端末の中だけ。
// - 開いたとき・ログインしたとき・画面に戻ったときにサーバーの分を読み、変わっていれば取り込む。
//   この端末で変えたら、少しまとめてから送る。2台で別々に変えていたら、足し合わせてから送る（Store.combine）。
// - サーバーは「読んだときの番号（rev）」が合うときだけ書く。合わなければ、いまの分を返してくるので、足し合わせて書き直す。
// - この端末の分が、どのアカウントのものかを覚えておく（user）。
//   まだどのアカウントにも預けていない分は、ログインしたアカウントに引き継ぐ。
//   別のアカウントの分だったときは足さずに、ログインしたアカウントの分に置き換える（1台を2人で使っても混ざらないように）。
(function () {
  const KEY = 'kotofuda.sync';
  const DELAY = 4000;          // 変えてから送るまで（続けて変えたら、まとめて1回）
  const PULL_GAP = 30000;      // 画面に戻ったときに読み直す間隔の下限
  let meta = load();           // { user, rev, dirty }
  let on = false, userId = '', timer = 0, busy = null, lastPull = 0, status = 'off';
  let seen = window.Store.edited(), adopting = false;
  /** サーバーの分を取り込む（取り込んだことは「この端末で変えた」に数えない） */
  function adopt(data) {
    adopting = true;
    try { window.Store.adopt(data); } finally { adopting = false; seen = window.Store.edited(); }
  }
  const mergeWith = remote => window.Store.combine(window.Store.portable(), remote);
  function schedule() { clearTimeout(timer); timer = setTimeout(run, DELAY); }
  const watchers = new Set();

  function load() {
    try { const m = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; return { user: String(m.user || ''), rev: Number(m.rev) || 0, dirty: !!m.dirty }; }
    catch (e) { return { user: '', rev: 0, dirty: false }; }
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (e) { /* 覚えられなくても、次に開いたとき足し合わせる */ } }
  function tell(s) { status = s; watchers.forEach(f => f(s)); }

  /** 1回ぶん合わせる。読んで、必要なら取り込み、必要なら書く */
  function run() {
    if (busy) return busy.then(() => (meta.dirty ? run() : undefined));
    busy = (async () => {
      tell('busy');
      const got = await window.Online.save({ op: 'get' });
      if (!got.ok) { tell(got.status === 403 ? 'off' : 'error'); return; }
      lastPull = Date.now();
      let rev = got.body.rev || 0, remote = got.body.data;
      if (meta.user !== userId) {
        // この端末の分が、まだどこにも預けていないものなら引き継ぐ。別のアカウントのものなら置き換える
        const mine = !meta.user;
        if (remote) adopt(mine ? mergeWith(remote) : remote);
        else if (!mine) adopt({});   // 別のアカウントの分は持ち込まない
        meta = { user: userId, rev, dirty: mine || !remote };
        keep();
      } else if (rev !== meta.rev) {
        if (remote) adopt(meta.dirty ? mergeWith(remote) : remote);
        meta.rev = rev; keep();
      }
      // 書く（ほかの端末が先に書いていたら、足し合わせて書き直す。3回まで）
      let failed = false;
      for (let i = 0; meta.dirty && i < 3; i++) {
        const sent = window.Store.edited();
        const put = await window.Online.save({ op: 'put', data: window.Store.portable(), base: rev });
        if (!put.ok) { failed = true; break; }
        if (put.body.ok) {
          meta.rev = rev = put.body.rev;
          meta.dirty = window.Store.edited() !== sent;   // 送っているあいだに変わっていたら、もう一度
          keep();
          break;
        }
        rev = put.body.rev;
        if (put.body.data) adopt(mergeWith(put.body.data));
        if (i === 2) failed = true;
      }
      tell(failed ? 'error' : 'ok');
    })().catch(() => tell('error')).finally(() => {
      busy = null;
      if (on && meta.dirty && status !== 'error') schedule();   // 送っているあいだに変わった分
    });
    return busy;
  }

  // この端末で変わったら、少しして送る
  // ログアウトしていても、前に預けた端末なら「変えた」と覚えておく（次にログインしたとき足し合わせる）
  window.Store.subscribe(() => {
    if (adopting || window.Store.edited() === seen) return;
    seen = window.Store.edited();
    if (!on && !meta.user) return;
    meta.dirty = true; keep();
    if (on && !busy) schedule();
  });
  document.addEventListener('visibilitychange', () => {
    if (!on) return;
    if (document.hidden) { if (meta.dirty) { clearTimeout(timer); run(); } }
    else if (Date.now() - lastPull > PULL_GAP) run();
  });

  window.Sync = {
    /** ログインしていれば預け始める（開いたとき・ログインしたとき） */
    async start() {
      if (!window.Online || !window.Online.known()) return;
      const a = await window.Online.account();
      if (!a.ok || a.anonymous || !a.id) { on = false; tell('off'); return; }
      on = true; userId = a.id;
      await run();
    },
    /** ログアウトの前に呼ぶ。送っていない変更を送ってから止める */
    async stop() {
      clearTimeout(timer);
      if (on && meta.dirty) await run();
      on = false; userId = ''; tell('off');
    },
    /** 'off' … 預けていない / 'busy' … 合わせている / 'ok' … 預けてある / 'error' … 送れなかった（あとでまた試す） */
    status: () => status,
    watch(f) { watchers.add(f); f(status); return () => watchers.delete(f); },
  };
  window.Sync.start();
})();
