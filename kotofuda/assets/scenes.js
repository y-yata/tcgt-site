// 対戦で「何が起きたか」を、1場面ずつ見せる。CPU がしたことと戦いの結果は、
// 「次へ」を押すまで（自動で進める設定なら少し待ってから）次に進まない。
(function () {
  const { $, el, button, paintThumb, modal, cardView } = window.UI;
  const Store = window.Store;
  const PACE_KEY = 'kotofuda.battle.autoScenes';
  const AUTO_MS = 3200;
  const auto = () => { try { return localStorage.getItem(PACE_KEY) === '1'; } catch (e) { return false; } };
  const setAuto = v => { try { localStorage.setItem(PACE_KEY, v ? '1' : '0'); } catch (e) { /* 保存できなくても遊べる */ } };

  const TITLES = { play: '{who}が場に出した', spell: '{who}が呪文を使った', effect: '{who}の効果', skip: '{who}の効果は起きなかった', attack: '{who}の攻撃', pitch: '{who}が手札を捨てて強くした', block: '{who}がブロックした' };

  /** 新しく増えた記録を、場面に分ける。cpu の行動と、戦いの結果だけを返す */
  function build(entries, cpu) {
    const scenes = [];
    let current = null;
    for (const e of entries) {
      const h = e.head;
      if (!h) { if (current) current.lines.push(e); continue; }
      if (h.kind === 'turn') { current = null; continue; }
      const [a, b] = h.cards;
      // 同じカードの「出た → 登場時の効果」「攻撃 → 攻撃時の効果」「攻撃 → 戦い」は、1つの場面にまとめる
      if (current && h.kind === 'effect' && current.p === e.p && ['play', 'attack'].includes(current.kind) && current.cards[0] === a) { current.lines.push(e); continue; }
      if (current && h.kind === 'fight' && current.kind === 'attack' && current.p === e.p && current.cards[0] === a && current.cards[1] === b) {
        current.kind = 'fight'; current.lines.push(e); continue;
      }
      current = { p: e.p, kind: h.kind, cards: h.cards.slice(), lines: [e], afterFight: !!scenes.length && scenes[scenes.length - 1].kind === 'fight' };
      scenes.push(current);
    }
    // 自分の効果も、戦いのあとに起きたもの（倒された時など）と、起きなかったものは見せる（なぜ起きないのかが分かるように）
    return scenes.filter(s => s.p === cpu || s.kind === 'fight' || s.kind === 'skip' || (s.kind === 'effect' && s.afterFight));
  }

  let queue = [], timer = 0, onDone = null, box = null, cpuSeat = 1;

  let foeName = 'CPU';
  const who = p => (p === null ? '' : (p === cpuSeat ? foeName : _t('あなた')) + ': ');
  function picture(name, size) {
    const canvas = el('canvas', { width: 210, height: 293 });
    const card = Store.cardOf(name);
    paintThumb(canvas, card);
    const b = el('button', { type: 'button', className: 'scene-card ' + size }, canvas);
    b.setAttribute('aria-label', _t('{name} をくわしく見る', { name }));
    b.onclick = () => { clearTimeout(timer); cardView(card).then(v => modal(v)); };
    if (size === 'one') cardView(card).then(v => b.replaceChildren(v));   // 1枚のときは、文が読める大きさで描き直す
    return b;
  }

  function next() {
    clearTimeout(timer);
    queue.shift();
    if (queue.length) { paint(); return; }
    close();
    const done = onDone; onDone = null;
    if (done) done();
  }

  function paint() {
    const s = queue[0];
    const [a, b] = s.cards;
    const title = s.kind === 'fight' ? _t('戦い') : _t(TITLES[s.kind], { who: s.p === cpuSeat ? foeName : _t('あなた') });
    let pictures;
    if (s.kind === 'attack' || s.kind === 'fight') {
      const target = b ? picture(b, 'two') : el('span', { className: 'scene-life', textContent: _t('{who}のライフ', { who: s.p === cpuSeat ? _t('あなた') : foeName }) });
      pictures = [picture(a, 'two'), el('span', { className: 'scene-arrow', textContent: '→' }), target];
    } else pictures = [picture(a, 'one')];

    const check = el('input', { type: 'checkbox', checked: auto() });
    check.onchange = () => { setAuto(check.checked); arm(); };
    const go = button(queue.length > 1 ? _t('次へ（あと{n}）', { n: queue.length - 1 }) : _t('次へ'), next, 'primary wide');
    box.firstChild.replaceChildren(
      el('p', { className: 'scene-title ' + (s.p === cpuSeat ? 'foe' : ''), textContent: title }),
      el('div', { className: 'scene-cards' }, ...pictures),
      el('ul', { className: 'scene-lines' }, ...s.lines.map(l => el('li', { textContent: (l.head && l.head.kind === 'effect' ? '' : who(l.p)) + I18N.tpl(l.text) }))),
      go,
      el('label', { className: 'check' }, check, _t('自動で次へ進む')));
    go.focus({ preventScroll: true });
    arm();
  }
  function arm() {
    clearTimeout(timer);
    // くわしく見ている（拡大の窓が開いている）あいだは進めない
    if (queue.length && auto()) timer = setTimeout(() => (document.querySelector('dialog[open]') ? arm() : next()), AUTO_MS);
  }

  function close() {
    clearTimeout(timer);
    if (box) { box.remove(); box = null; }
  }

  /** 場面を順に見せる。全部見たら done。見せるものが無ければ何もしない */
  function play(scenes, cpu, done) {
    if (!scenes.length) return false;
    cpuSeat = cpu;
    queue.push(...scenes);
    onDone = done;
    if (!box) {
      box = el('div', { className: 'scene', role: 'dialog' }, el('div', { className: 'scene-box' }));
      box.setAttribute('aria-label', _t('起きたこと'));
      $('battle-board').append(box);
      paint();
    }
    return true;
  }
  const clear = () => { queue = []; onDone = null; close(); };

  window.Scenes = { auto, setAuto, build, play, clear, busy: () => queue.length > 0, name: n => { foeName = n; } };
})();
