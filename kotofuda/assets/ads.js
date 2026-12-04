// 帯の広告（AdSense）。docs/kotofuda-plan.md §5.3。
// window.SITE.ads.client が空のあいだは何もしない（審査が通って、発行者 ID と広告ユニットの ID を入れたら出る）。
// - 置き場所は、ページの一番下（本文と足もとのあいだ）の1か所だけ。自動広告は使わない
// - 対戦の最中は隠す（盤面のそばに置かない。body.in-battle のとき CSS で消す）
// - 読み込むのは UI.start() のあと（共有リンクの #n= を URL から消してから）
// - 欧州などの同意の画面は、AdSense の「プライバシーとメッセージ」で Google のものを出す（ここでは作らない）
(() => {
  const cfg = (window.SITE && window.SITE.ads) || {};
  if (!cfg.client || !cfg.slot) return;
  if (['localhost', '127.0.0.1'].includes(location.hostname) && !cfg.testOnLocal) return;

  const box = document.getElementById('ad-slot');
  if (!box) return;
  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.display = 'block';
  ins.dataset.adClient = cfg.client;
  ins.dataset.adSlot = cfg.slot;
  ins.dataset.adFormat = 'horizontal';
  ins.dataset.fullWidthResponsive = 'true';
  if (cfg.testOnLocal) ins.dataset.adtest = 'on';
  box.appendChild(ins);
  box.hidden = false;

  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.client);
  s.onload = () => { (window.adsbygoogle = window.adsbygoogle || []).push({}); };
  document.head.appendChild(s);
})();
