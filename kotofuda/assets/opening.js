// パック開封の演出。袋を押して開け、カードを1枚ずつめくる。「まとめて見る」でいつでも飛ばせる。
// 「動きを減らす」設定や「演出を省く」では、何も出さずに終わる。
(function () {
  const { el, button, fullCanvas, reducedMotion, wait } = window.UI;
  const SKIP_KEY = 'kotofuda.skipOpening';
  const skipped = () => { try { return localStorage.getItem(SKIP_KEY) === '1'; } catch (e) { return false; } };
  const setSkipped = v => { try { localStorage.setItem(SKIP_KEY, v ? '1' : '0'); } catch (e) { /* 保存できなくても遊べる */ } };

  const LEVEL = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

  /** cards を開ける。終わる（または飛ばす）と解決する。
   * showNames: めくる前に言葉を出す（名前を入れて作ったとき、だれのカードかを分かってからめくる） */
  function open(cards, { showNames = false } = {}) {
    if (skipped() || reducedMotion()) return Promise.resolve();
    return new Promise(resolve => {
      const best = Math.max(...cards.map(c => LEVEL[c.rarity]));
      const dialog = el('dialog', { className: 'opening' });
      const stage = el('div', { className: 'stage' });
      const hint = el('p', { className: 'hint', role: 'status' });
      let done = false;
      const finish = () => { if (done) return; done = true; dialog.close(); dialog.remove(); resolve(); };
      const skip = button(cards.length > 1 ? _t('まとめて見る') : _t('演出を飛ばす'), finish, 'skip');
      dialog.append(stage, hint, skip);
      dialog.addEventListener('cancel', e => { e.preventDefault(); finish(); });
      document.body.append(dialog);
      dialog.showModal();

      // 絵は先に描き始めておく（めくる瞬間に待たせない）
      const faces = new Map();
      const face = i => { if (!faces.has(i)) faces.set(i, fullCanvas(cards[i])); return faces.get(i); };
      face(0);

      const pack = el('button', { type: 'button', className: 'pack' },
        el('span', { className: 'pack-top' }), el('span', { className: 'pack-body' }));
      pack.setAttribute('aria-label', _t('パックを開ける'));
      stage.append(pack);
      hint.textContent = _t('袋をタップして開ける');
      pack.focus();

      pack.onclick = async () => {
        pack.onclick = null;
        pack.classList.add('shake'); hint.textContent = '';
        await wait(520);
        pack.classList.remove('shake'); pack.classList.add('torn');
        dialog.append(el('span', { className: 'flash', dataset: { best: String(best) } }));
        await wait(620);
        pack.remove();
        reveal(0);
      };

      async function reveal(i) {
        if (done) return;
        dialog.querySelector('.flash')?.remove();
        const card = cards[i];
        const canvas = await face(i);
        if (done) return;
        if (i + 1 < cards.length) face(i + 1);
        const flip = el('button', { type: 'button', className: 'flip enter', dataset: { r: card.rarity } },
          el('span', { className: 'side back' }), el('span', { className: 'side front cardwrap', dataset: { r: window.UI.lookRarity(card) } }, canvas));
        flip.setAttribute('aria-label', _t('{n}枚目をめくる', { n: i + 1 }));
        stage.replaceChildren(el('span', { className: 'aura', dataset: { r: card.rarity } }), flip);
        const count = cards.length > 1 ? `${i + 1} / ${cards.length}　` : '';
        hint.textContent = count + (showNames ? _t('「{name}」のカードは…（タップでめくる）', { name: card.name }) : _t('タップでめくる'));
        flip.focus();
        let opened = false;
        flip.onclick = async () => {
          if (!opened) {
            opened = true;
            // SSR・UR はめくる前に一拍ためる
            if (LEVEL[card.rarity] >= 3) { flip.classList.add('charge'); await wait(card.rarity === 'UR' ? 1100 : 700); flip.classList.remove('charge'); }
            flip.classList.add('open'); stage.classList.add('revealed');
            stage.dataset.r = card.rarity;
            flip.setAttribute('aria-label', _t('{name} {r}。次へ', { name: card.name, r: card.rarity }));
            hint.textContent = (i + 1 < cards.length ? _t('{r}　{name}（タップで次へ）', { name: card.name, r: card.rarity }) : _t('{r}　{name}（タップで閉じる）', { name: card.name, r: card.rarity }));
          } else {
            stage.classList.remove('revealed'); delete stage.dataset.r;
            if (i + 1 < cards.length) reveal(i + 1); else finish();
          }
        };
      }
    });
  }

  window.Opening = { open, skipped, setSkipped };
})();
