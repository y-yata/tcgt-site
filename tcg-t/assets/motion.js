/* AIyabane・TCG-T のページの動き（試し）。
   - [data-wall]      … 背景にカードと画面の列を流す（AIyabane のトップ）
   - [data-shots]     … スマホの枠の中の画面を順に切り替える（TCG-T）
   - [data-tilt]      … カーソル（指）に合わせて傾け、光をのせる
   - [data-reveal]    … 画面に入ったら下からふわっと出す（子を順に）
   端末で「視差効果を減らす」がオンなら、どれも動かさない。 */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const A = '/tcg-t/assets/motion/';
  const en = !document.documentElement.lang.startsWith('ja'); // 日本語以外のページでは英語版の画面を流す
  document.documentElement.classList.add('motion');

  /* ---- 背景の列 ---- */
  const KOTO = ['dragon', 'cat', 'phoenix', 'knight', 'mermaid', 'fox', 'robot', 'slime', 'samurai', 'unicorn', 'penguin', 'golem'];
  const SHOTS = ['01-board', '02-cards', '07-deck', '08-draw', '09-online'];
  function tile(kind, name) {
    const d = document.createElement('div');
    d.className = kind === 'k' ? 'hw-card' : 'hw-phone';
    const img = new Image();
    img.alt = ''; img.decoding = 'async';
    img.src = A + (kind === 'k' ? 'k-' : (en ? 't-en-' : 't-')) + name + '.webp';
    d.append(img);
    return d;
  }
  document.querySelectorAll('[data-wall]').forEach(host => {
    const wall = document.createElement('div');
    wall.className = 'hero-wall'; wall.setAttribute('aria-hidden', 'true');
    const cols = 4;
    let k = 0, t = 0;
    for (let c = 0; c < cols; c++) {
      const col = document.createElement('div'); col.className = 'hw-col';
      const track = document.createElement('div'); track.className = 'hw-track';
      const items = [];
      for (let i = 0; i < 5; i++) {
        // 列ごとに、ことふだのカード 2〜3 枚につき TCG-T の画面を 1 枚まぜる
        if ((i + c) % 3 === 2) items.push(tile('t', SHOTS[t++ % SHOTS.length]));
        else items.push(tile('k', KOTO[k++ % KOTO.length]));
      }
      items.forEach(n => track.append(n));
      if (!reduce) items.forEach(n => track.append(n.cloneNode(true))); // 途切れずに回すための写し
      track.style.setProperty('--dur', (46 + c * 9) + 's');
      col.append(track); wall.append(col);
    }
    host.classList.add('has-wall');
    host.prepend(wall);
    if (!reduce && fine) {
      host.addEventListener('pointermove', e => {
        const r = host.getBoundingClientRect();
        host.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
        host.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
      });
      host.addEventListener('pointerleave', () => { host.style.setProperty('--px', 0); host.style.setProperty('--py', 0); });
    }
  });

  /* ---- スマホの枠の中の画面を切り替える ---- */
  document.querySelectorAll('[data-shots]').forEach(phone => {
    if (reduce) return;
    const first = phone.querySelector('img');
    const list = phone.dataset.shots.split(',').map(s => s.trim()).filter(Boolean);
    if (!first || list.length < 2) return;
    phone.classList.add('cycling');
    first.classList.add('on');
    const imgs = [first];
    let started = false, i = 0;
    const start = () => {
      if (started) return; started = true;
      list.slice(1).forEach(src => {
        const img = new Image(); img.alt = ''; img.setAttribute('aria-hidden', 'true');
        img.width = first.width; img.height = first.height; img.src = src; img.decoding = 'async';
        phone.append(img); imgs.push(img);
      });
      setInterval(() => {
        if (document.hidden) return;
        imgs[i].classList.remove('on');
        i = (i + 1) % imgs.length;
        imgs[i].classList.add('on');
      }, 3400);
    };
    // 最初の画面が出てから、ほかの画面を読み込む
    if (document.readyState === 'complete') setTimeout(start, 1200);
    else addEventListener('load', () => setTimeout(start, 1200), { once: true });
  });

  /* ---- 傾き ---- */
  document.querySelectorAll('[data-tilt]').forEach(el => {
    if (reduce) return;
    const target = el;
    const glare = document.createElement('span'); glare.className = 'tilt-glare'; glare.setAttribute('aria-hidden', 'true');
    (el.querySelector('[data-tilt-glare]') || el).append(glare);
    const max = parseFloat(el.dataset.tilt) || 8;
    let raf = 0;
    const move = e => {
      const r = target.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        target.style.setProperty('--ry', ((x - .5) * max * 2).toFixed(2) + 'deg');
        target.style.setProperty('--rx', ((.5 - y) * max * 2).toFixed(2) + 'deg');
        target.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
        target.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        target.classList.add('tilting');
      });
    };
    const leave = () => {
      cancelAnimationFrame(raf);
      target.classList.remove('tilting');
      target.style.setProperty('--rx', '0deg'); target.style.setProperty('--ry', '0deg');
    };
    el.classList.add('tilt');
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('pointercancel', leave);
    el.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') leave(); });
  });

  /* ---- 画面に入ったら出す ---- */
  const groups = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(entries => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('rv-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  groups.forEach(g => {
    const items = g.dataset.reveal === 'self' ? [g] : [...g.children];
    items.forEach((el, i) => {
      // 最初から見えている所は、そのまま出す（読み込みの直後にちらつかないように）
      const r = el.getBoundingClientRect();
      if (r.top < innerHeight * .92) return;
      el.classList.add('rv'); el.style.setProperty('--i', i % 6);
      io.observe(el);
    });
  });
})();
// 言語のメニューは、外を押したら閉じる
document.addEventListener('click', e => { document.querySelectorAll('details.langmenu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
