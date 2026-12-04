// オンライン対戦の、サーバーと話す部分（docs/kotofuda-online.md）。画面は view-battle.js。
//
// - サーバーが対戦を処理し、この端末には「自分に見えてよい範囲の盤面（見え方）」だけが届く。
// - supabase-js と接続先は、オンラインを開いたときに初めて読み込む（CPU と遊ぶだけなら、何も送らない）。
// - 利用者は匿名で入る（何も入力しない）。同じブラウザなら、開き直しても同じ人として続けられる。
// - ランクマッチだけは、ログイン（Google）が要る。ログインの部品（Google のスクリプト）は、ログインを押したときに初めて読み込む。
// - サーバーの席は 0 か 1。画面は「自分が席 0」の前提で作ってあるので、席 1 のときは受け取った見え方を裏返す。
(function () {
  const KEY = 'kotofuda.online.v1';       // いま入っている対戦（開き直したときに戻るため）
  const SEARCH_MS = 3000;                 // ランクマッチで相手を探しているあいだ、「まだ探している」と知らせる間隔
  let search = 0;
  // Google のログイン。アプリ（TCG-T）と同じ、ウェブ用のクライアント ID（公開してよい値）
  const GOOGLE_CLIENT_ID = '638335172859-e57gkc7561sm9nbfhr5oga9edv6h692e.apps.googleusercontent.com';
  // Apple のログイン（Apple Developer の Services ID。秘密ではない）。戻り先はこの1つだけ登録してある
  const APPLE_SERVICE_ID = 'com.tcgt.app.web';
  const APPLE_RETURN = 'https://aiyabane.com/kotofuda/';
  const AUTH_KEY = 'kotofuda.auth';
  const POLL_MS = 8000;                   // 相手の更新は Realtime で届く。取りこぼしに備えて、ときどき取り直す
  let client = null, loading = null, channel = null, poll = 0;
  let match = null;                       // { id, seat, version, status, code, deadline, foeName }
  let skew = 0;                           // サーバーの時計 − この端末の時計（ミリ秒）。残り時間の表示に使う
  let onUpdate = () => {};

  const script = src => new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = () => rej(new Error(_t('読み込めませんでした: {x}', { x: src })));
    document.head.append(s);
  });
  const remember = () => { try { if (match) localStorage.setItem(KEY, JSON.stringify({ id: match.id })); else localStorage.removeItem(KEY); } catch (e) { /* 覚えられなくても遊べる */ } };
  const remembered = () => { try { return (JSON.parse(localStorage.getItem(KEY) || 'null') || {}).id || ''; } catch (e) { return ''; } };

  /** 接続して、匿名で入る。2回目からは、すぐ返る */
  let connecting = null;
  /** 接続だけする（匿名では入らない）。ランキングを見るだけのときに使う */
  function connect() {
    if (!connecting) connecting = (async () => {
      if (!window.ONLINE) await script('gen/online-config.js');
      if (!window.ONLINE || !window.ONLINE.url) throw new Error(_t('オンライン対戦の接続先が設定されていません'));
      if (!window.supabase) await script('gen/supabase.js');
      client = window.supabase.createClient(window.ONLINE.url, window.ONLINE.key, { auth: { storageKey: AUTH_KEY } });
    })().catch(e => { connecting = null; throw e; });
    return connecting;
  }
  function ready() {
    if (!loading) loading = (async () => {
      await connect();
      const { data } = await client.auth.getSession();
      if (!data.session) {
        const { error } = await client.auth.signInAnonymously();
        if (error) throw new Error(_t('サーバーに入れませんでした'));
      }
    })().catch(e => { loading = null; throw e; });
    return loading;
  }

  /** 関数を呼ぶ。返り値は { ok, status, body }。通信そのものの失敗は status 0 */
  /* いま相手を探している人の数（watchWaiting） */
  const WAIT_MS = 15000;
  const waitWatchers = new Set();
  let waitTimer = null, waitLast = null;
  function paintWaiting(n) {
    for (const node of document.querySelectorAll('[data-waiting]')) {
      if (n === null) { node.hidden = true; continue; }
      const others = node.dataset.waiting === 'search' ? Math.max(0, n - 1) : n;
      node.hidden = false;
      node.classList.toggle('live', others > 0);
      node.textContent = node.dataset.waiting === 'search'
        ? (others ? _t('ほかに {n}人が相手を探しています', { n: others }) : _t('いま、ほかに探している人はいません'))
        : (others ? _t('いま {n}人が相手を探しています', { n: others }) : _t('いま相手を探している人はいません'));
    }
  }
  async function waitTick() {
    if (document.hidden) return;
    const r = await call('kotofuda-ranking', { only: 'waiting' }, true);
    waitLast = r.ok && typeof r.body.waiting === 'number' ? r.body.waiting : null;
    paintWaiting(waitLast);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && waitTimer) waitTick(); });

  async function call(fn, body, peek = false) {
    try {
      await (peek ? connect() : ready());
      const r = await client.functions.invoke(fn, { body });
      if (!r.error) return { ok: true, status: 200, body: r.data || {} };
      const res = r.error.context;
      const out = res && typeof res.json === 'function' ? await res.json().catch(() => ({})) : {};
      return { ok: false, status: (res && res.status) || 0, body: out || {} };
    } catch (e) {
      return { ok: false, status: 0, body: { error: 'NETWORK', message: e.message } };
    }
  }

  /** 席 1 の人の見え方を、「自分が席 0」の形に裏返す */
  function flip(view, seat) {
    if (!view || seat === 0) return view;
    const f = p => (p === 0 ? 1 : p === 1 ? 0 : p);
    return {
      ...view, first: f(view.first), active: f(view.active), winner: f(view.winner),
      players: [view.players[1], view.players[0]],
      tasks: view.tasks.map(t => ('p' in t ? { ...t, p: f(t.p) } : t)),
      pending: view.pending ? { ...view.pending, p: f(view.pending.p) } : null,
      log: view.log.map(l => ({ ...l, p: f(l.p) })),
    };
  }

  /** サーバーから来たものを取り込む。新しければ画面に知らせる */
  function take(b, { force = false } = {}) {
    if (!b || !b.match_id || !match || b.match_id !== match.id) return false;
    if (b.version < match.version) return false;
    // サーバーの時計とのずれは、返事が来るたびに測り直す（裏のタブでは処理が遅れて、ずれが大きく出ることがある）
    if (b.now) skew = Date.parse(b.now) - Date.now();
    // 期限は、この端末の時計に直して渡す
    const deadline = b.deadline ? Date.parse(b.deadline) - skew : 0;
    // 相手の名前は、取り直したときの返事にだけ入っている
    if (b.foe_name && b.foe_name !== match.foeName) { match.foeName = b.foe_name; onUpdate({ nameOnly: true, foeName: match.foeName }); }
    if (!force && b.version === match.version && b.status === match.status) {
      // 盤面は同じ。残り時間だけ合わせ直す
      if (b.now && deadline !== match.deadline) { match.deadline = deadline; onUpdate({ deadlineOnly: true, deadline }); }
      return false;
    }
    match.version = b.version; match.status = b.status; match.deadline = deadline;
    if (b.code !== undefined) match.code = b.code;
    if (b.mode) match.mode = b.mode;
    onUpdate({ status: b.status, code: match.code, state: flip(b.view, match.seat), deadline: match.deadline, mode: match.mode });
    // 部屋を作った人には、始まりが Realtime で届く（名前が入っていない）。すぐ取り直して、相手の名前をもらう
    if (b.status === 'playing' && !match.foeName && !b.foe_name) sync();
    return true;
  }

  function watch() {
    stopWatching();
    const id = match.id, seat = match.seat;
    channel = client.channel('kotofuda-' + id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kotofuda_match_views', filter: `match_id=eq.${id}` }, p => {
        if (p.new && p.new.seat === seat) take({ match_id: p.new.match_id, version: p.new.version, status: p.new.status, view: p.new.view, deadline: p.new.turn_deadline });
      }).subscribe();
    poll = setInterval(() => { if (match && match.status !== 'done' && !document.hidden) sync(); }, POLL_MS);
  }
  function stopWatching() {
    clearInterval(poll); poll = 0;
    if (channel && client) client.removeChannel(channel);
    channel = null;
  }
  // 画面に戻ってきたら、すぐ取り直す（スマホで別のアプリに行っていたあいだの分）
  document.addEventListener('visibilitychange', () => { if (!document.hidden && match && match.status !== 'done') sync(); });

  async function sync() {
    if (!match) return null;
    const r = await call('kotofuda-match-sync', { match_id: match.id });
    if (r.ok && r.body.match_id) take(r.body);
    return r;
  }

  const ERRORS = {
    DECK_SIZE: _t('デッキは20枚にしてください。'), DECK_SAME: _t('同じ名前のカードは2枚までです。'), DECK_UR: _t('UR は1種類までです。'), DECK_NAME: _t('デッキに、使えない名前のカードがあります。'),
    BAD_CODE: _t('合言葉は、数字6桁です。'), NOT_FOUND: _t('その合言葉の部屋が見つかりません。相手が作り直していないか、確かめてください。'), OWN_MATCH: _t('自分の作った部屋には入れません。'),
    NOT_WAITING: _t('その部屋は、もう始まっているか、閉じています。'), CARD_VERSION: _t('サイトが新しくなっています。ページを読み込み直してください。'),
    NAME_NG: _t('その名前は使えません。別の名前にしてください。'), NAME_LONG: _t('名前は12文字までです。'),
    RATE_LIMIT: _t('短い時間に何度も試されました。少し待ってから、もう一度試してください。'), PLAYING: _t('対戦が終わってから、もう一度試してください。'),
    NEED_LOGIN: _t('ランクマッチには、ログインが要ります。下の「ログインする」から、Google か Apple で入ってください。'),
    BANNED: _t('通報が重なったため、いまはオンライン対戦に入れません。時間をおいてください。'),
    NOT_YOUR_TURN: _t('いまは相手の番です。'), NOT_PLAYING: _t('この対戦は終わっています。'), NETWORK: _t('通信できませんでした。電波を確かめて、もう一度試してください。'),
  };
  const message = r => (r.body.error === 'ILLEGAL' && r.body.message)
    || (r.body.error === 'DECK_NG' && _t('オンラインでは使えない言葉がデッキに入っています: {list}', { list: (r.body.words || []).join(_t('・')) }))
    || ERRORS[r.body.error] || _t('うまくいきませんでした。少し待って、もう一度試してください。');

  const version = () => window.CardCore.CARD_VERSION.id;
  const stopSearch = () => { clearInterval(search); search = 0; };
  /** 待ち行列の返事を受ける。相手が決まっていたら対戦に入る */
  function searched(r) {
    if (!r.ok) return;
    if (r.body.match_id) { enter(r.body, r.body.seat); return; }
    if (r.body.status === 'searching') onUpdate({ status: 'searching', waited: r.body.waited, rating: r.body.rating });
    else if (search) { stopSearch(); onUpdate({ status: 'aborted' }); }   // 待ち行列から外れていた
  }
  function enter(b, seat) {
    stopSearch();
    match = { id: b.match_id, seat, version: -1, status: '', code: b.code || '', mode: b.mode || 'friend' };
    remember(); watch(); take(b, { force: true });
  }

  window.Online = {
    /** 画面が、更新を受け取る口を渡す: f({ status: 'waiting'|'playing'|'done'|'aborted', code, state }) */
    listen(f) { onUpdate = f; },
    active: () => !!match,
    remembered,
    message,
    /** 部屋を作る。返り値は { ok, message }。作れたら、listen の口に 'waiting' が来る */
    async create(words, name) {
      const r = await call('kotofuda-match-create', { words, name, card_version: version() });
      if (!r.ok) return { ok: false, message: message(r) };
      enter({ ...r.body, version: 0, view: null }, 0);
      return { ok: true };
    },
    /** 合言葉で入る。入れたら、listen の口に 'playing' が来る */
    async join(code, words, name) {
      const r = await call('kotofuda-match-join', { code, words, name, card_version: version() });
      if (!r.ok) return { ok: false, message: message(r) };
      enter(r.body, 1);
      return { ok: true };
    },
    /** ランクマッチの相手を探し始める。見つかるまで、listen の口に 'searching' が来る。見つかったら 'playing' */
    async rank(words, name) {
      const r = await call('kotofuda-queue', { op: 'join', words, name, card_version: version() });
      if (!r.ok) return { ok: false, message: message(r) };
      if (!r.body.match_id) search = setInterval(async () => { if (search) searched(await call('kotofuda-queue', { op: 'poll' })); }, SEARCH_MS);
      searched(r);
      return { ok: true };
    },
    /** 探すのをやめる */
    async rankLeave() {
      if (!search) return;
      stopSearch();
      await call('kotofuda-queue', { op: 'leave' });
    },
    searching: () => !!search,
    /** 自分の戦績（レート・勝敗・最近の対戦） */
    async profile() {
      const r = await call('kotofuda-profile', {});
      return r.ok ? { ok: true, ...r.body } : { ok: false, message: message(r) };
    },
    /** 前に入っていた対戦に戻る。もう無ければ ok: false */
    async resume() {
      const id = remembered();
      const r = await call('kotofuda-match-sync', id ? { match_id: id } : {});
      if (!r.ok) return { ok: false, message: message(r) };
      if (!r.body.match_id || r.body.status === 'aborted') { match = null; remember(); return { ok: false, message: _t('続きの対戦はありません。') }; }
      enter(r.body, r.body.seat);
      return { ok: true };
    },
    /** 操作を送る。通れば listen の口に新しい盤面が来る。版がずれていたら、最新を取り込んで ok: false */
    async act(action) {
      if (!match) return { ok: false, message: _t('対戦に入っていません。') };
      const r = await call('kotofuda-act', { match_id: match.id, version: match.version, action });
      if (r.ok) { take(r.body); return { ok: true }; }
      if (r.status === 409 && r.body.view) { take(r.body, { force: true }); return { ok: false, message: _t('盤面が進んでいました。もう一度選んでください。') }; }
      return { ok: false, message: message(r) };
    },
    sync,
    /** 残り時間が 0 になったときに呼ぶ。サーバーが期限切れを確かめて、代わりの手を打つ */
    async tick() {
      if (!match) return;
      const r = await call('kotofuda-match-tick', { match_id: match.id });
      if (r.ok && r.body.match_id) take(r.body);
    },
    /** いまの対戦の相手を通報する。reason: 'words' | 'name' | 'stall' | 'other' */
    async report(reason) {
      if (!match) return { ok: false, message: _t('対戦に入っていません。') };
      const r = await call('kotofuda-report', { match_id: match.id, reason });
      return r.ok ? { ok: true, already: !!r.body.already } : { ok: false, message: message(r) };
    },
    /** この端末で、前にオンラインを使ったことがあるか（あるときだけ、開いた時にアカウントの状態を見に行く） */
    known: () => { try { return !!localStorage.getItem(AUTH_KEY); } catch (e) { return false; } },
    /** いまのアカウント: { ok, anonymous, email } */
    async account() {
      try {
        await ready();
        const { data } = await client.auth.getSession();
        const u = data.session && data.session.user;
        return { ok: true, anonymous: !u || u.is_anonymous !== false, email: (u && u.email) || '', id: (u && u.id) || '' };
      } catch (e) { return { ok: false, message: e.message }; }
    },
    /**
     * Google のログインのボタンを el の中に出す。押してログインが済むと done({ ok, message })。
     * ログインすると、匿名のときとは別の利用者になる（匿名のときの対戦には戻れない）。
     */
    async googleButton(el, done) {
      try {
        await ready();
        if (!(window.google && window.google.accounts)) await script('https://accounts.google.com/gsi/client');
        // nonce: Google には SHA-256 の値を渡し、Supabase には元の値を渡す（トークンの使い回しを防ぐ）
        const raw = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map(b => b.toString(16).padStart(2, '0')).join('');
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID, nonce: hash, use_fedcm_for_prompt: true,
          callback: async res => {
            if (match || search) { done({ ok: false, message: _t('対戦が終わってから、ログインしてください。') }); return; }
            const { error } = await client.auth.signInWithIdToken({ provider: 'google', token: res.credential, nonce: raw });
            if (!error) { remember(); if (window.Sync) window.Sync.start(); }   // 匿名のときの対戦の覚えを消す。カードを預け始める
            done(error ? { ok: false, message: _t('ログインできませんでした。もう一度試してください。') } : { ok: true });
          },
        });
        window.google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'signin_with', locale: I18N.lang, width: Math.min(400, (el.parentElement && el.parentElement.clientWidth) || 400) });   // Apple のボタンと幅をそろえる（Google の上限は 400）
        return { ok: true };
      } catch (e) { return { ok: false, message: _t('ログインの部品を読み込めませんでした。') }; }
    },
    /**
     * Apple のログインのボタンを el の中に出す（Apple の JS が描くボタン。ポップアップで開く）。押してログインが済むと done({ ok, message })。
     * 受け取った ID トークンを Supabase に渡す（Google と同じ形。サーバーに Apple の秘密鍵は置かない）。
     * 戻り先は Apple Developer の Services ID（com.tcgt.app.web）に登録した https://aiyabane.com/kotofuda/ だけ。ほかの場所では Apple が断る。
     */
    async appleButton(el, done) {
      try {
        await ready();
        if (!(window.AppleID && window.AppleID.auth)) await script('https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/' + ({ ja: 'ja_JP', en: 'en_US', zh: 'zh_CN', ko: 'ko_KR', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR' }[I18N.lang] || 'en_US') + '/appleid.auth.js');
        const raw = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
        const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)))].map(b => b.toString(16).padStart(2, '0')).join('');
        // scope は email だけ（Supabase の設定で「メールの無い利用者」を断っているため。Apple の「メールを非公開」を選ぶと、Apple の中継のアドレスになる）
        el.replaceChildren();
        const holder = document.createElement('div');
        holder.id = 'appleid-signin';
        Object.assign(holder.dataset, { color: 'black', border: 'false', type: 'sign-in', height: '44', width: '100%', borderRadius: '12' });
        el.appendChild(holder);
        window.AppleID.auth.init({ clientId: APPLE_SERVICE_ID, scope: 'email', redirectURI: APPLE_RETURN, usePopup: true, nonce: hash });
        const ok = async e => {
          off();
          if (match || search) { done({ ok: false, message: _t('対戦が終わってから、ログインしてください。') }); return; }
          const token = e.detail && e.detail.authorization && e.detail.authorization.id_token;
          const { error } = token ? await client.auth.signInWithIdToken({ provider: 'apple', token, nonce: raw }) : { error: true };
          if (!error) { remember(); if (window.Sync) window.Sync.start(); }
          done(error ? { ok: false, message: _t('ログインできませんでした。もう一度試してください。') } : { ok: true });
        };
        const fail = e => {
          off();
          const closed = e.detail && /popup_closed|user_cancelled/.test(String(e.detail.error));
          done({ ok: false, message: closed ? _t('Apple のログインをやめました。') : _t('Apple でログインできませんでした。') });
        };
        const off = () => { document.removeEventListener('AppleIDSignInOnSuccess', ok); document.removeEventListener('AppleIDSignInOnFailure', fail); };
        document.addEventListener('AppleIDSignInOnSuccess', ok);
        document.addEventListener('AppleIDSignInOnFailure', fail);
        return { ok: true };
      } catch (e) { return { ok: false, message: _t('Apple のログインの部品を読み込めませんでした。') }; }
    },
    /** ランクマッチのランキング（上位と、自分の順位）。まだオンラインを使っていない人は、匿名で入らずに見るだけ（me は null） */
    async ranking() {
      const r = await call('kotofuda-ranking', {}, true);
      return r.ok ? { ok: true, ...r.body } : { ok: false, message: message(r) };
    },
    /**
     * いま相手を探している人の数を、画面が開いているあいだ 15 秒おきに聞いて、
     * data-waiting を付けた要素に書く（"all" … 全員の数 / "search" … 自分が探している最中の画面。自分を除いた数）。
     * 返り値は止める関数。いくつの画面から呼んでも、聞くのは1つのタイマーだけ。
     */
    watchWaiting() {
      const token = {};
      waitWatchers.add(token);
      if (waitLast !== null) paintWaiting(waitLast);
      if (!waitTimer) { waitTick(); waitTimer = setInterval(waitTick, WAIT_MS); }
      return () => {
        waitWatchers.delete(token);
        if (!waitWatchers.size && waitTimer) { clearInterval(waitTimer); waitTimer = null; }
      };
    },
    /** 預けたカード・デッキを読む / 書く（sync.js が使う）。{ ok, status, body } */
    save: body => call('kotofuda-save', body),
    /** ことふだのデータ（表示名・レート・戦績・預けたカードとデッキ）をサーバーから消す。ログインは残る */
    async forget() {
      const r = await call('kotofuda-forget', {});
      return r.ok ? { ok: true } : { ok: false, message: message(r) };
    },
    /** ログアウトする（次にオンラインを使うときは、新しい匿名の利用者になる） */
    async logout() {
      if (window.Sync) await window.Sync.stop();   // 預けていない変更があれば、先に送る
      stopWatching(); stopSearch(); match = null; remember();
      if (client) await client.auth.signOut().catch(() => {});
      loading = null; connecting = null; client = null;
    },
    /** 待っている部屋を閉じる（相手が入る前だけ） */
    async cancel() {
      if (match) await call('kotofuda-match-leave', { match_id: match.id });
    },
    /** この端末で対戦を見るのをやめる（サーバーの対戦は消えない） */
    leave({ forget = false } = {}) {
      stopWatching(); stopSearch();
      if (forget) { match = null; remember(); } else match = null;
    },
  };
})();
