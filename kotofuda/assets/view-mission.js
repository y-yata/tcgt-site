// 「ミッション」の画面と、上の帯の金箔の数（受け取れるものがあると印が付く）。
(function () {
  const { $, el, button, register } = window.UI;
  const Store = window.Store, Missions = window.Missions;

  /** 達成の度合いのバー。label は読み上げ用 */
  function bar(now, max, label) {
    const fill = el('i');
    fill.style.width = `${Math.round(now / max * 100)}%`;
    const track = el('span', { className: 'meter' + (now >= max ? ' full' : '') }, fill);
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-label', label);
    for (const [k, v] of [['aria-valuemin', 0], ['aria-valuemax', max], ['aria-valuenow', now]]) track.setAttribute(k, String(v));
    return el('div', { className: 'progress' }, track, el('span', { className: 'count', textContent: `${now} / ${max}` }));
  }

  function row(x) {
    const side = x.claimed ? el('span', { className: 'got', textContent: _t('受け取りました') })
      : x.done ? button(_t('受け取る'), () => { Missions.claim(x.id); render(); }, 'primary')
      : el('span', { className: 'todo', textContent: _t('未達成') });
    return el('li', { className: x.claimed ? 'claimed' : x.done ? 'ready' : '' },
      el('div', { className: 'body' }, el('b', { textContent: x.title }), el('small', { textContent: [x.note, _t('金箔 {n}', { n: x.reward })].filter(Boolean).join(I18N.gap) }),
        bar(x.now, x.max, _t('{x} の達成の度合い', { x: x.title }))), side);
  }
  function render() {
    const items = Missions.list();
    $('mission-gold').textContent = String(Store.gold());
    $('mission-daily').replaceChildren(...items.filter(x => x.daily).map(row));
    const once = items.filter(x => !x.daily);
    $('mission-total').replaceChildren(el('span', { className: 'small', textContent: _t('達成した目標') }), bar(once.filter(x => x.done).length, once.length, _t('達成した目標の数')));
    $('mission-once').replaceChildren(...once.map(row));
  }
  function header() {
    $('head-gold').textContent = String(Store.gold());
    const n = Missions.waiting().length;
    $('head-dot').hidden = !n;
    $('head-dot').textContent = String(n);
  }

  Store.subscribe(() => { header(); if (window.UI.current() === 'mission') render(); });
  header();
  register('mission', { show() { render(); header(); } });
})();
