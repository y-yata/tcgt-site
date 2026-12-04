// カードを canvas に描く。画面の表示・画像の保存・デッキの ZIP で同じこの描画を使う。
// 寸法は試作の CSS と同じ「カード幅の 1/100」を単位（u）にしている。
(function () {
  const W = 630, H = 880, u = W / 100;
  const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","PingFang SC","Noto Sans SC","Apple SD Gothic Neo","Noto Sans KR",Meiryo,"Malgun Gothic",system-ui,sans-serif';
  const font = (size, weight = 400, style = 'normal') => `${style} ${weight} ${size}px ${FONT}`;

  const cache = new Map();
  function load(path) {
    if (!path) return Promise.resolve(null);
    if (!cache.has(path)) cache.set(path, new Promise(resolve => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => { cache.delete(path); resolve(null); };
      img.src = 'art/' + path.replace(/\.png$/, '.webp');
    }));
    return cache.get(path);
  }

  function round(ctx, x, y, w, h, r) {
    const [a, b, c, d] = Array.isArray(r) ? r : [r, r, r, r];
    ctx.beginPath();
    ctx.moveTo(x + a, y);
    ctx.arcTo(x + w, y, x + w, y + h, b); ctx.arcTo(x + w, y + h, x, y + h, c);
    ctx.arcTo(x, y + h, x, y, d); ctx.arcTo(x, y, x + w, y, a);
    ctx.closePath();
  }
  const fill = (ctx, x, y, w, h, r, style) => { round(ctx, x, y, w, h, r); ctx.fillStyle = style; ctx.fill(); };
  const stroke = (ctx, x, y, w, h, r, style, width) => { round(ctx, x, y, w, h, r); ctx.strokeStyle = style; ctx.lineWidth = width; ctx.stroke(); };
  /** CSS の linear-gradient(角度, …) と同じ向きのグラデーション */
  function linear(ctx, deg, x, y, w, h, stops) {
    const a = deg * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a);
    const len = Math.abs(w * dx) + Math.abs(h * dy), cx = x + w / 2, cy = y + h / 2;
    const g = ctx.createLinearGradient(cx - dx * len / 2, cy - dy * len / 2, cx + dx * len / 2, cy + dy * len / 2);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    return g;
  }
  function mix(hex, other, ratio) {   // hex を ratio、残りを other
    const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
    const a = p(hex), b = p(other);
    return '#' + a.map((v, i) => Math.round(v * ratio + b[i] * (1 - ratio)).toString(16).padStart(2, '0')).join('');
  }
  function cover(ctx, img, x, y, w, h) {
    const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
  }

  /* ── 絵 ── */
  function subLayout(c, full, second) {
    const duo = !!c.sub2, close = c.useClose;
    if (duo) {
      if (full) return second ? { left: 68, h: 50, b: 31, o: .6 } : { left: 33, h: 56, b: 31, o: .6 };
      return second ? { left: 70, h: close ? 86 : 104, b: close ? -6 : -24, o: .7 } : { left: 31, h: close ? 96 : 118, b: close ? -6 : -30, o: .7 };
    }
    if (!full) return { left: 50, h: close ? 112 : 150, b: close ? -10 : -46, o: .7 };
    if (c.rarity === 'UR') return { left: 50, h: 80, b: close ? 18 : 24, o: .6 };
    if (c.rarity === 'SSR') return { left: 50, h: close ? 76 : 86, b: close ? 20 : 17, o: .6 };
    return { left: 50, h: close ? 64 : 74, b: close ? 30 : 24, o: .6 };
  }
  function drawSub(ctx, img, box, l, look, second) {
    const h = box.h * l.h / 100, w = h * img.width / img.height;
    const sx = box.sub2 ? 0 : look.sx;
    const left = box.x + box.w * l.left / 100 - w / 2 + w * sx / 100;
    const top = box.y + box.h - box.h * l.b / 100 - h;
    ctx.save();
    ctx.translate(left + w / 2, top + h * l.o);
    ctx.rotate((second ? -look.rot : look.rot) * Math.PI / 180);
    ctx.scale(second ? -look.flip : look.flip, 1);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 1.6 * u; ctx.shadowOffsetY = 1.5 * u;
    ctx.drawImage(img, -w / 2, -h * l.o, w, h);
    ctx.restore();
  }
  function drawArt(ctx, c, im, box, radius, full) {
    ctx.save();
    round(ctx, box.x, box.y, box.w, box.h, radius); ctx.clip();
    ctx.fillStyle = linear(ctx, 180, box.x, box.y, box.w, box.h, [[0, mix(c.el.item.c1, '#222233', .6)], [1, '#0d0f14']]);
    ctx.fillRect(box.x, box.y, box.w, box.h);
    if (im.bg) {
      cover(ctx, im.bg, box.x, box.y, box.w, box.h);
      ctx.fillStyle = c.rarity === 'N' ? 'rgba(20,20,24,.18)' : 'rgba(0,0,0,.06)';
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = c.rarity === 'N' ? .3 : .55;
    ctx.fillStyle = c.el.item.c1; ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    if (!c.isSpell) {
      const duoBox = { ...box, sub2: !!c.sub2 };
      if (c.sub2 && im.sub2) drawSub(ctx, im.sub2, duoBox, subLayout(c, full, true), c.look, true);
      if (im.sub) drawSub(ctx, im.sub, duoBox, subLayout(c, full, false), c.look, false);
    }
    if (c.rarity !== 'N' && im.fx) {
      ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = c.isSpell ? 1 : c.rarity === 'R' ? .85 : .95;
      cover(ctx, im.fx, box.x, box.y, box.w, box.h);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (full) {
      ctx.fillStyle = linear(ctx, 180, box.x, box.y, box.w, box.h,
        [[0, 'rgba(0,0,0,.6)'], [.2, 'rgba(0,0,0,0)'], [.55, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.55)']]);
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }
    ctx.restore();
  }

  /* ── 文の折り返し ── */
  const NO_HEAD = '、。，．）」』】！？ー…・ぁぃぅぇぉっゃゅょァィゥェォッャュョ%)';
  const NO_TAIL = '（「『【(';
  const tokens = text => text.match(/[A-Za-z0-9+\-.×]+|[\s\S]/gu) || [];
  /** 1段落を幅に合わせて行に分ける。indent は1行目だけの字下げ（ワッペンの分） */
  function wrap(ctx, text, width, indent = 0) {
    const lines = []; let line = '', room = width - indent;
    for (const t of tokens(text)) {
      if (line && ctx.measureText(line + t).width > room) {
        let carry = '';
        if (NO_HEAD.includes(t[0])) { const chars = [...line]; carry = chars.pop(); line = chars.join(''); }
        else if (NO_TAIL.includes(line.slice(-1))) { carry = line.slice(-1); line = line.slice(0, -1); }
        lines.push(line); line = carry + t; room = width;
      } else if (line || t !== ' ') line += t;
    }
    if (line) lines.push(line);
    return lines;
  }

  const WP_COLOR = { '登場時': '#2e8b57', '攻撃時': '#c0392b', '倒された時': '#6c4bb4', '常時': '#2c6fbf' };
  /** 効果の欄。draw=false なら高さだけを返す */
  function textBlock(ctx, c, box, fs, colors, draw) {
    const padX = 2.8 * u, padY = 2.4 * u, gap = 1.2 * u, x = box.x + padX, w = box.w - padX * 2;
    let y = box.y + padY;
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';

    const resFs = fs * .86;
    ctx.font = font(resFs);
    for (const part of [c.res, c.alt].filter(Boolean)) {
      for (const line of wrap(ctx, part, w)) {
        if (draw) { ctx.fillStyle = colors.res; ctx.fillText(line, x, y + resFs * .7); }
        y += resFs * 1.4;
      }
    }
    y += gap;
    if (draw) {
      ctx.save(); ctx.strokeStyle = colors.rule; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke(); ctx.restore();
    }
    y += gap;

    for (const l of c.lines || []) {
      let indent = 0;
      if (l.wp) {
        const bfs = fs * .82;
        ctx.font = font(bfs, 800);
        const bw = ctx.measureText(l.wp).width + 3.2 * u;
        if (draw) {
          fill(ctx, x, y + fs * .09, bw, fs * 1.24, u, WP_COLOR[l.wj || l.wp] || '#555');
          ctx.fillStyle = '#fff'; ctx.fillText(l.wp, x + 1.6 * u, y + fs * .73);
        }
        indent = bw + 1.2 * u;
      }
      ctx.font = font(fs);
      wrap(ctx, l.text, w, indent).forEach((line, i) => {
        if (draw) { ctx.fillStyle = l.bad ? colors.bad : colors.text; ctx.fillText(line, x + (i ? 0 : indent), y + fs * .71); }
        y += fs * 1.42;
      });
      y += gap;
    }

    // ひとことは欄の下にそろえる（右下はパワーの分あける）
    const flFs = fs * .84;
    ctx.font = font(flFs, 400, 'italic');
    const fl = wrap(ctx, c.flavor, w - (c.isSpell ? 0 : 24 * u));
    const flH = fl.length * flFs * 1.42 + gap;
    const used = y - box.y + flH + padY;
    if (draw) {
      let fy = box.y + box.h - padY - flH;
      ctx.fillStyle = colors.rule; ctx.fillRect(x, fy, w, 1);
      fy += gap;
      ctx.fillStyle = colors.flavor;
      for (const line of fl) { ctx.fillText(line, x, fy + flFs * .71); fy += flFs * 1.42; }
    }
    return used;
  }

  const FRAME = {
    R: [[0, '#f4f6fa'], [.28, '#7d8696'], [.5, '#ffffff'], [.72, '#6b7382'], [1, '#dfe3ea']],
    SR: [[0, '#fff3b0'], [.3, '#c9952b'], [.5, '#fff8d6'], [.7, '#b17a17'], [1, '#ffe9a0']],
    SSR: [[0, '#ff9ad5'], [.25, '#ffe27a'], [.5, '#8affc1'], [.75, '#7ac8ff'], [1, '#c79aff']],
    UR: [[0, '#0c0a06'], [.08, '#ffe9a0'], [.14, '#b8861b'], [.25, '#0c0a06'], [.37, '#fff6cf'], [.44, '#7a560c'], [.55, '#0c0a06'], [.66, '#ffe9a0'], [.74, '#b8861b'], [.85, '#0c0a06'], [.93, '#fff6cf'], [1, '#0c0a06']],
  };

  function nameStyle(ctx, c, x, y, w, size) {
    const g = stops => linear(ctx, c.rarity === 'UR' ? 180 : 90, x, y - size / 2, w, size, stops);
    if (c.rarity === 'UR') return g([[.1, '#fffbe6'], [.55, '#ffd75e'], [.8, '#b87a10'], [1, '#fff0b0']]);
    if (c.rarity === 'SSR') return g([[0, '#fff'], [.25, '#ffe27a'], [.5, '#ff9ad5'], [.75, '#9ad8ff'], [1, '#fff']]);
    return c.rarity === 'SR' ? '#ffe9a8' : '#fff';
  }

  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR'];
  /** input.plus（無ければ持っているカードの設定）の段だけ、見た目を上にする。表示するレア度は本当のもの */
  async function drawCard(canvas, input) {
    const own = RARITIES.indexOf(input.rarity);
    const plus = Math.max(0, Math.min(4 - own, input.plus ?? window.Store?.lookOf(input.name) ?? 0));
    const c = { ...(window.CardText ? window.CardText.view(input) : input), rarity: RARITIES[own + plus], label: plus ? `${input.rarity} +${plus}` : input.rarity };
    const tr = window.I18N ? window.I18N.t : (s => s);
    const full = c.rarity === 'SR' || c.rarity === 'SSR' || c.rarity === 'UR';
    const high = c.rarity === 'SSR' || c.rarity === 'UR';
    // 絵: SR 以上は寄りの絵があればそれを使い、無ければふつうの絵
    const useSp = !c.isSpell && !c.sub2 && full && !!c.special;
    const [sp, base, sub2, bg, fx] = await Promise.all([
      load(useSp ? c.special : ''), load(c.isSpell ? '' : c.subImg), load(c.sub2 ? c.sub2Img : ''),
      load(c.bgImg), load('parts/' + c.el.item.fx),
    ]);
    const im = { sub: sp || base, sub2, bg, fx };
    const card = { ...c, useClose: !!sp || c.fit };

    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const el = c.el.item.c1, el2 = c.el.item.c2;

    // 外の枠
    let frame = '#2b2d34';
    if (c.rarity === 'UR' && ctx.createConicGradient) {
      frame = ctx.createConicGradient(0, W / 2, H / 2);
      FRAME.UR.forEach(([p, col]) => frame.addColorStop(p, col));
    } else if (FRAME[c.rarity]) frame = linear(ctx, 135, 0, 0, W, H, FRAME[c.rarity]);
    fill(ctx, 0, 0, W, H, 4.5 * u, frame);

    const inset = (c.rarity === 'UR' ? 4 : 3) * u, pad = 2.6 * u, gap = 2 * u;
    const inner = { x: inset, y: inset, w: W - inset * 2, h: H - inset * 2 };
    const cx = inner.x + pad, cw = inner.w - pad * 2;
    let innerFill = '#1c1e24';
    if (c.rarity !== 'N') innerFill = c.isSpell
      ? linear(ctx, 180, inner.x, inner.y, inner.w, inner.h, [[0, mix(el, '#000000', .7)], [.7, mix(el, '#101116', .25)]])
      : linear(ctx, 180, inner.x, inner.y, inner.w, inner.h, [[0, mix(el, '#111111', .55)], [.62, '#17191f']]);
    fill(ctx, inner.x, inner.y, inner.w, inner.h, 3 * u, full ? '#0d0f14' : innerFill);

    const textH = 39.47 * u;
    const text = { x: cx, y: inner.y + inner.h - pad - textH, w: cw, h: textH };
    const headY = inner.y + pad, headH = 11 * u;
    const typeH = 5 * u, typeY = text.y - gap - typeH;
    if (full) drawArt(ctx, card, im, inner, 3 * u, true);
    else {
      const art = { x: cx, y: headY + headH + gap, w: cw, h: cw * .75 };
      drawArt(ctx, card, im, art, 2 * u, false);
      if (c.rarity === 'R') {
        ctx.save(); ctx.shadowColor = el2; ctx.shadowBlur = 3 * u;
        stroke(ctx, art.x, art.y, art.w, art.h, 2 * u, el2, .6 * u); ctx.restore();
      } else stroke(ctx, art.x, art.y, art.w, art.h, 2 * u, 'rgba(255,255,255,.12)', .4 * u);
    }

    // 上の段: コスト・名前・レア度
    const cr = 5.5 * u, ccx = cx + cr, ccy = headY + cr;
    ctx.beginPath(); ctx.arc(ccx, ccy, cr, 0, Math.PI * 2);
    if (c.rarity === 'N') ctx.fillStyle = el;
    else {
      const g = ctx.createRadialGradient(ccx - cr * .3, ccy - cr * .4, 0, ccx, ccy, cr);
      g.addColorStop(0, '#fff'); g.addColorStop(.35, el2); g.addColorStop(.85, el); ctx.fillStyle = g;
    }
    ctx.fill();
    if (c.rarity !== 'N') { ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = .6 * u; ctx.stroke(); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font(6.6 * u, 800);
    ctx.fillStyle = c.rarity === 'N' ? '#fff' : '#14110d'; ctx.fillText(String(c.cost), ccx, ccy + .3 * u);

    ctx.font = font(3.6 * u, 800);
    const rw = ctx.measureText(c.label).width + 3.6 * u, rh = 5.2 * u, rx = cx + cw - rw, ry = ccy - rh / 2;
    const rarBg = { N: 'rgba(0,0,0,.45)', R: linear(ctx, 135, rx, ry, rw, rh, [[0, '#fff'], [1, '#aab2c0']]), SR: '#ffd866',
      SSR: linear(ctx, 90, rx, ry, rw, rh, [[0, '#ffe27a'], [.5, '#ff8bd0'], [1, '#7ad7ff']]), UR: '#0c0a06' }[c.rarity];
    fill(ctx, rx, ry, rw, rh, rh / 2, rarBg);
    if (c.rarity === 'UR') stroke(ctx, rx, ry, rw, rh, rh / 2, '#ffe28a', .5 * u);
    ctx.font = font(3.6 * u, 800);
    ctx.fillStyle = { N: '#9aa0ad', R: '#20242c', SR: '#2a1d00', SSR: '#1a1020', UR: '#ffe28a' }[c.rarity];
    ctx.fillText(c.label, rx + rw / 2, ccy + .2 * u);

    const nx = cx + cr * 2 + 2 * u, nw = rx - 2 * u - nx;
    let nfs = 6 * u; ctx.font = font(nfs, 800);
    while (ctx.measureText(c.name).width > nw && nfs > 2.6 * u) { nfs -= u * .2; ctx.font = font(nfs, 800); }
    ctx.textAlign = 'left';
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.75)'; ctx.shadowBlur = .8 * u; ctx.shadowOffsetY = .4 * u;
    ctx.fillStyle = nameStyle(ctx, c, nx, ccy, Math.min(nw, ctx.measureText(c.name).width), nfs);
    ctx.fillText(c.name, nx, ccy + .2 * u, nw);
    ctx.restore();

    // 種類の段
    const tcy = typeY + typeH / 2;
    ctx.save(); ctx.shadowColor = '#000'; ctx.shadowBlur = full ? .9 * u : 0;
    ctx.font = font(3.5 * u, 700); ctx.fillStyle = el2;
    const colorLabel = c.colorLabel || c.el.item.label;
    let tx = cx; ctx.fillText(colorLabel, tx, tcy); tx += ctx.measureText(colorLabel).width + 1.5 * u;
    const kind = tr(c.isSpell ? '呪文' : 'キャラ');
    ctx.font = font(3.2 * u, 800);
    const kw = ctx.measureText(kind).width + 3.6 * u;
    fill(ctx, tx, tcy - 2.3 * u, kw, 4.6 * u, 2.3 * u, el);
    ctx.fillStyle = '#fff'; ctx.fillText(kind, tx + 1.8 * u, tcy + .1 * u); tx += kw + 1.5 * u;
    ctx.font = font(3.5 * u, 700); ctx.fillStyle = el2;
    const sep = tr('・');
    const trait = c.isSpell ? (c.bgLabel || '') : (c.catLabel || c.sub.item.cat) + sep + (c.subLabel || c.sub.item.label) + (c.sub2 ? sep + (c.sub2Label || c.sub2.label) : '');
    ctx.fillText(trait, tx, tcy, cx + cw - tx);
    ctx.restore();

    // 効果の欄（場所と大きさは動かさず、入らないときは字を小さくする）
    const dark = full && high;
    fill(ctx, text.x, text.y, text.w, text.h, 2 * u, dark ? 'rgba(12,12,22,.55)' : full ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.93)');
    if (full) stroke(ctx, text.x, text.y, text.w, text.h, 2 * u, dark ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.6)', .4 * u);
    const colors = dark
      ? { text: '#fff', res: '#e4e6f0', flavor: '#d6d8e4', rule: 'rgba(255,255,255,.35)', bad: '#ffb4a8' }
      : { text: '#1c1d22', res: '#4b4e59', flavor: full ? '#3d3f48' : '#6a6d78', rule: 'rgba(0,0,0,.2)', bad: '#8a2b1f' };
    let fs = 3.7 * u;
    while (textBlock(ctx, c, text, fs, colors, false) > text.h && fs > 2.0 * u) fs -= .1 * u;
    ctx.save(); round(ctx, text.x, text.y, text.w, text.h, 2 * u); ctx.clip();
    if (dark) { ctx.shadowColor = '#000'; ctx.shadowBlur = .5 * u; }
    textBlock(ctx, c, text, fs, colors, true);
    ctx.restore();

    // パワー
    if (!c.isSpell) {
      ctx.textBaseline = 'middle';
      const num = String(c.power);
      ctx.font = font(2.8 * u, 700); const powerWord = tr('パワー'), lw = ctx.measureText(powerWord).width;
      ctx.font = font(5.6 * u, 800); const vw = ctx.measureText(num).width;
      const pw = lw + vw + 7 * u, ph = 8.2 * u, px = W - 4.5 * u - pw, py = H - 4.5 * u - ph;
      const pbg = c.rarity === 'UR' ? linear(ctx, 135, px, py, pw, ph, [[0, '#fff0b0'], [1, '#d39a1f']])
        : c.rarity === 'SSR' ? linear(ctx, 135, px, py, pw, ph, [[0, '#ffe27a'], [.5, '#ff9ad5'], [1, '#9ad8ff']]) : el;
      fill(ctx, px, py, pw, ph, [2 * u, 0, 2 * u, 0], pbg);
      stroke(ctx, px, py, pw, ph, [2 * u, 0, 2 * u, 0], 'rgba(0,0,0,.4)', .6 * u);
      ctx.fillStyle = c.rarity === 'UR' ? '#1a1000' : c.rarity === 'SSR' ? '#1a1020' : '#fff';
      ctx.textAlign = 'left';
      ctx.font = font(2.8 * u, 700); ctx.fillText(powerWord, px + 3 * u, py + ph / 2 + .7 * u);
      ctx.font = font(5.6 * u, 800); ctx.fillText(num, px + 4 * u + lw, py + ph / 2 + .3 * u);
    }

    if (c.rarity === 'UR') {
      stroke(ctx, 3.6 * u, 3.6 * u, W - 7.2 * u, H - 7.2 * u, 3.2 * u, '#ffe28a', .5 * u);
      stroke(ctx, 4.7 * u, 4.7 * u, W - 9.4 * u, H - 9.4 * u, 2.4 * u, '#c9952b', .35 * u);
    }

    // 版
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.font = font(2.2 * u, 400);
    const darkVer = c.rarity === 'R' || c.rarity === 'SR' || c.rarity === 'SSR';
    ctx.fillStyle = darkVer ? '#1c1d22' : 'rgba(255,255,255,.75)';
    ctx.fillText('v' + c.ver, 5 * u, H - .6 * u);
  }

  /** リソースのカード。絵と題字だけで、説明は書かない */
  async function drawResource(canvas) {
    const bg = await load('bg/light-real.png');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    fill(ctx, 0, 0, W, H, 28, linear(ctx, 135, 0, 0, W, H, [[0, '#fff3b0'], [.35, '#b8861b'], [.55, '#fff8d6'], [1, '#8a5f10']]));
    ctx.save(); round(ctx, 20, 20, W - 40, H - 40, 18); ctx.clip();
    if (bg) cover(ctx, bg, 20, 20, W - 40, H - 40);
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(20, 20, W - 40, H - 40);
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, H * .4); ctx.rotate(Math.PI / 4);
    const g = ctx.createRadialGradient(-34, -46, 0, 0, 0, 160);
    g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffe27a'); g.addColorStop(.75, '#e0961a'); g.addColorStop(1, '#8a5200');
    ctx.shadowColor = 'rgba(255,205,70,.85)'; ctx.shadowBlur = 90;
    fill(ctx, -115, -115, 230, 230, 34, g);
    ctx.shadowBlur = 0; stroke(ctx, -111, -111, 222, 222, 30, 'rgba(255,255,255,.55)', 8);
    ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.font = font(104, 900); ctx.fillStyle = '#fff';
    ctx.shadowColor = '#000'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
    ctx.fillText(window.I18N ? window.I18N.t('リソース') : 'リソース', W / 2, H - 150, W - 80);
    ctx.shadowColor = 'transparent';
  }

  window.CardRender = { W, H, drawCard, drawResource };
})();
