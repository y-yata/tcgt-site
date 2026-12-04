document.documentElement.classList.add('js');
const lang = (document.documentElement.lang || 'ja').slice(0, 2);
const texts = {
  ja: { found: n => `${n}件のガイドが見つかりました`, copied: 'コピーしました', selectToCopy: '選択してコピーしてください', copy: 'コピー' },
  en: { found: n => `${n} guide${n === 1 ? '' : 's'} found`, copied: 'Copied', selectToCopy: 'Select the text to copy', copy: 'Copy' },
  zh: { found: n => `找到 ${n} 篇指南`, copied: '已复制', selectToCopy: '请选中文字后复制', copy: '复制' },
  ko: { found: n => `가이드 ${n}개를 찾았습니다`, copied: '복사했습니다', selectToCopy: '텍스트를 선택해서 복사해 주세요', copy: '복사' },
  es: { found: n => `${n} guía${n === 1 ? '' : 's'} encontrada${n === 1 ? '' : 's'}`, copied: 'Copiado', selectToCopy: 'Selecciona el texto para copiarlo', copy: 'Copiar' },
  fr: { found: n => `${n} guide${n > 1 ? 's' : ''} trouvé${n > 1 ? 's' : ''}`, copied: 'Copié', selectToCopy: 'Sélectionnez le texte pour le copier', copy: 'Copier' },
  pt: { found: n => `${n} guia${n === 1 ? '' : 's'} encontrado${n === 1 ? '' : 's'}`, copied: 'Copiado', selectToCopy: 'Selecione o texto para copiar', copy: 'Copiar' },
};
const text = texts[lang] || texts.en;
const search = document.querySelector('#guide-search');
if (search) {
  const cards = [...document.querySelectorAll('[data-search]')];
  search.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    const words = query.split(/\s+/).filter(Boolean);
    let count = 0;
    cards.forEach(card => {
      const match = words.every(word => (card.textContent + ' ' + card.dataset.search).toLocaleLowerCase().includes(word));
      card.hidden = !match;
      if (match) count++;
    });
    document.querySelector('#no-results').hidden = count !== 0;
    document.querySelector('#search-status').textContent = query ? text.found(count) : '';
  });
}
document.querySelectorAll('[data-copy]').forEach(button => {
  button.addEventListener('click', async () => {
    const text = button.parentElement.querySelector('code').textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = text.copied;
    } catch {
      button.textContent = text.selectToCopy;
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(button.parentElement.querySelector('code'));
      selection.removeAllRanges(); selection.addRange(range);
    }
    setTimeout(() => { button.textContent = text.copy; }, 2500);
  });
});
if ('IntersectionObserver' in window) {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      links.forEach(link => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
    }
  }, { rootMargin: '-90px 0px -65% 0px' });
  document.querySelectorAll('.article section[id]').forEach(section => observer.observe(section));
}
// 言語のメニューは、外を押したら閉じる
document.addEventListener('click', e => { document.querySelectorAll('details.langmenu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
