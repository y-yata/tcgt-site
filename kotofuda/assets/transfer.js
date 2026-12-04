// 持っているカードの受け渡し。渡すのは言葉と版だけで、読み込む側がカードを作り直す
// （ファイルに書いてある強さや効果は使わないので、書き換えても反映されない）。画面には依存しない。
//   ことふだコード: "KF1." + base64url(JSON { c: [[言葉, 版, 開けた絵の段?, いまの絵の段?]], d: [[デッキ名, [[c の番号, 枚数]]]], g: 金箔, m: [受け取ったミッション, 勝った記録], f?: [お気に入りの c の番号（新しい順）] })
//   アプリ（TCG-T）で書き出した ZIP: cards/*.json の型番が「言葉と版から作る型番」と合うカードだけを読む
(function () {
  const PREFIX = 'KF1.';
  const MAX_CODE = 300000, MAX_ENTRY = 2 * 1024 * 1024;

  const toBase64 = text => {
    let bin = '';
    new TextEncoder().encode(text).forEach(b => { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
  const fromBase64 = s => {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    return new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0)));
  };

  function encode(cards, decks, gold = 0, mission = { claimed: [], beat: [] }) {
    const index = new Map(cards.map((c, i) => [c.name, i]));
    return PREFIX + toBase64(JSON.stringify({
      c: cards.map(c => (c.top ? [c.name, c.ver, c.top, c.use || 0] : [c.name, c.ver])),
      d: decks.map(d => [d.name, Object.entries(d.list).filter(([n]) => index.has(n)).map(([n, k]) => [index.get(n), k])]),
      g: gold,
      m: [mission.claimed, mission.beat],
      f: cards.map((c, i) => [c.fav || 0, i]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]),   // お気に入りの番号（付けた新しい順・古いコードには無い）
    }));
  }

  const usableVersion = v => v === window.CardCore.CARD_VERSION.id || (window.CardCore.CARD_VERSION.same || []).includes(v);
  const usableName = n => typeof n === 'string' && n.length > 0 && n.length <= 40;

  function decode(raw) {
    const code = String(raw).replace(/\s+/g, '');
    if (!code.startsWith(PREFIX) || code.length > MAX_CODE) throw new Error(_t('ことふだコードではありません'));
    let data;
    try { data = JSON.parse(fromBase64(code.slice(PREFIX.length))); } catch (e) { throw new Error(_t('コードが途中で切れているか、こわれています')); }
    if (!data || !Array.isArray(data.c)) throw new Error(_t('コードがこわれています'));
    let skipped = 0;
    const names = data.c.map(x => {
      if (Array.isArray(x) && usableName(x[0]) && usableVersion(x[1])) return x[0];
      skipped++; return null;
    });
    const decks = (Array.isArray(data.d) ? data.d : []).map(d => {
      const list = {};
      for (const [i, k] of (Array.isArray(d[1]) ? d[1] : [])) if (names[i] && (k === 1 || k === 2)) list[names[i]] = k;
      return { name: String(d[0] || 'デッキ').slice(0, 30), list };
    });
    const looks = {};
    data.c.forEach((x, i) => { if (names[i] && x[2] > 0) looks[names[i]] = { top: Number(x[2]) || 0, use: Number(x[3]) || 0 }; });
    const favs = (Array.isArray(data.f) ? data.f : []).map(i => names[i]).filter(Boolean);
    return { cards: names.filter(Boolean), decks, looks, favs, gold: Number(data.g) || 0,
      mission: { claimed: (data.m || [])[0], beat: (data.m || [])[1] }, skipped };
  }

  /* ── ZIP を読む（中央ディレクトリから、必要なものだけ） ── */
  function entries(buf) {
    const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let end = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { end = i; break; }
    if (end < 0) throw new Error(_t('ZIP ではないようです'));
    const count = v.getUint16(end + 10, true);
    let p = v.getUint32(end + 16, true);
    const map = new Map();
    for (let i = 0; i < count; i++) {
      if (v.getUint32(p, true) !== 0x02014b50) throw new Error(_t('ZIP がこわれています'));
      const nameLen = v.getUint16(p + 28, true);
      const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nameLen));
      map.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), full: v.getUint32(p + 24, true), local: v.getUint32(p + 42, true) });
      p += 46 + nameLen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return { v, map };
  }
  async function readText(buf, v, e) {
    if (e.full > MAX_ENTRY) throw new Error(_t('ZIP の中のファイルが大きすぎます'));
    const start = e.local + 30 + v.getUint16(e.local + 26, true) + v.getUint16(e.local + 28, true);
    const data = buf.subarray(start, start + e.size);
    if (e.method === 0) return new TextDecoder().decode(data);
    if (e.method !== 8 || typeof DecompressionStream === 'undefined') throw new Error(_t('このブラウザでは、この ZIP を開けません'));
    const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const reader = stream.getReader(), chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_ENTRY) { reader.cancel(); throw new Error(_t('ZIP の中のファイルが大きすぎます')); }
      chunks.push(value);
    }
    return new Blob(chunks).text();
  }

  async function readZip(arrayBuffer) {
    const buf = new Uint8Array(arrayBuffer);
    const { v, map } = entries(buf);
    const byCode = new Map(), names = [];
    let skipped = 0;
    for (const [path, e] of map) {
      if (!/^cards\/[^/]+\.json$/i.test(path)) continue;
      let list;
      try { list = JSON.parse(await readText(buf, v, e)); } catch (err) { if (err.message === _t('このブラウザでは、この ZIP を開けません') || err.message === _t('ZIP の中のファイルが大きすぎます')) throw err; skipped++; continue; }
      for (const item of Array.isArray(list) ? list : [list]) {
        const code = String(item && item.code || '').toUpperCase();
        const ver = String(item && item.attributes && item.attributes.ver || '').replace(/^v/, '');
        if (code === 'KF-RES') continue;
        if (!usableName(item && item.name) || !usableVersion(ver)) { skipped++; continue; }
        const card = window.Store.cardOf(item.name);
        if (card.name !== item.name || window.DeckZip.codeOf({ name: card.name, ver }) !== code) { skipped++; continue; }
        byCode.set(code, card.name);
        names.push(card.name);
      }
    }
    if (!names.length) throw new Error(_t('ことふだのカードが見つかりませんでした（このサイトで作ったカードだけを読み込めます）'));
    const decks = [];
    const deckEntry = map.get('deck.json');
    if (deckEntry) {
      try {
        const deck = JSON.parse(await readText(buf, v, deckEntry)).deck;
        const list = {};
        for (const pile of deck.piles || []) {
          if (pile.id !== 'mainDeck') continue;
          for (const c of pile.cards || []) { const n = byCode.get(String(c.code).toUpperCase()); if (n && c.count >= 1) list[n] = Math.min(2, c.count); }
        }
        decks.push({ name: String(deck.name || 'デッキ').slice(0, 30), list });
      } catch (e) { /* デッキが読めなくても、カードは読み込む */ }
    }
    return { cards: names, decks, skipped };
  }

  window.Transfer = { encode, decode, readZip };
})();
