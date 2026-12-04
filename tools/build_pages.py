#!/usr/bin/env python3
"""法律まわりのページ（プライバシーポリシー・特商法・アカウント削除）を組み立てる。

    python3 tools/build_pages.py

原稿は `_src/*.md`（Jekyll は `_` で始まるフォルダを公開しない）。頭の項目で出力先と見出しを決め、
本文を Markdown から HTML にして、TCG-T のページと同じヘッダー・フッターで包む。
Markdown の変換は `marked`（npx で版を固定して呼ぶ）。出力した HTML もコミットする（GitHub Pages はそのまま配る）。

原稿を直したら、このスクリプトを流してから出力を確かめる。HTML を直接直さないこと（次に流すと消える）。
"""
import html
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
MARKED = 'marked@15.0.12'

LABELS = {
    'ja': {
        'skip': '本文へスキップ', 'nav': 'メインナビゲーション', 'guide': '使い方', 'support': 'サポート',
        'updated': '最終更新', 'home': 'AIyabane', 'root': '/', 'top': '/tcg-t/', 'support_url': '/tcg-t/support/', 'guide_url': '/tcg-t/guide/',
        'foot': [('/', 'AIyabane'), ('/tcg-t/support/', 'お問い合わせ'), ('/privacy/', 'プライバシーポリシー'),
                 ('/tokushoho/', '特定商取引法に基づく表記'), ('/delete-account/', 'アカウントの削除'),
                 ('/tcg-t/updates/', '更新情報')],
    },
    'en': {
        'skip': 'Skip to content', 'nav': 'Main navigation', 'guide': 'Guide', 'support': 'Support',
        'updated': 'Last updated', 'home': 'AIyabane', 'root': '/en/', 'top': '/tcg-t/en/', 'support_url': '/tcg-t/support/en/', 'guide_url': '/tcg-t/guide/en/',
        'foot': [('/en/', 'AIyabane'), ('/tcg-t/support/en/', 'Contact'), ('/privacy/en/', 'Privacy Policy'),
                 ('/delete-account/en/', 'Delete your account'), ('/tcg-t/updates/en/', 'Updates')],
    },
}

# 5言語（2026-12-04 追加）。ナビ・フッターの文言は TCG-T の各言語のページとそろえる
_MORE = {
    'zh': ('跳到正文', '主导航', '指南', '支持', '最后更新', '联系我们', '隐私政策', '删除账号', '更新信息'),
    'ko': ('본문으로 건너뛰기', '주 메뉴', '가이드', '지원', '최종 업데이트', '문의', '개인정보 처리방침', '계정 삭제', '업데이트 정보'),
    'es': ('Ir al contenido', 'Navegación principal', 'Guía', 'Soporte', 'Última actualización', 'Contacto', 'Política de privacidad', 'Eliminar tu cuenta', 'Novedades'),
    'fr': ('Aller au contenu', 'Navigation principale', 'Guide', 'Assistance', 'Dernière mise à jour', 'Contact', 'Politique de confidentialité', 'Supprimer votre compte', 'Nouveautés'),
    'pt': ('Pular para o conteúdo', 'Navegação principal', 'Guia', 'Suporte', 'Última atualização', 'Contato', 'Política de privacidade', 'Excluir sua conta', 'Novidades'),
}
for _l, (_skip, _nav, _guide, _support, _updated, _contact, _privacy, _delete, _updates) in _MORE.items():
    LABELS[_l] = {
        'skip': _skip, 'nav': _nav, 'guide': _guide, 'support': _support,
        'updated': _updated, 'home': 'AIyabane', 'root': f'/{_l}/', 'top': f'/tcg-t/{_l}/', 'support_url': f'/tcg-t/support/{_l}/', 'guide_url': f'/tcg-t/guide/{_l}/',
        'foot': [(f'/{_l}/', 'AIyabane'), (f'/tcg-t/support/{_l}/', _contact), (f'/privacy/{_l}/', _privacy),
                 (f'/delete-account/{_l}/', _delete), (f'/tcg-t/updates/{_l}/', _updates)],
    }

# 言語の切り替え（ヘッダーの地球の印）。並びと表示名はサイトの他のページと同じ
LANGS = ['ja', 'en', 'zh', 'ko', 'es', 'fr', 'pt']
LANG_NAMES = {'ja': '日本語', 'en': 'English', 'zh': '中文', 'ko': '한국어', 'es': 'Español', 'fr': 'Français', 'pt': 'Português'}
HTML_LANG = {'zh': 'zh-CN', 'pt': 'pt-BR'}
GLOBE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/></svg>'


def lang_url(base: str, lang: str) -> str:
    return base if lang == 'ja' else f'{base}{lang}/'


def lang_menu(base: str, cur: str, langs) -> str:
    if len(langs) < 2:
        return ''
    items = ''.join(
        f'<li><a href="{lang_url(base, l)}" hreflang="{l}" lang="{l}"' + (' aria-current="true"' if l == cur else '') + f'>{LANG_NAMES[l]}</a></li>'
        for l in langs)
    return f'<details class="langmenu"><summary aria-label="Language">{GLOBE}<span>{LANG_NAMES[cur]}</span></summary><ul>{items}</ul></details>'


def alternates(base: str, langs) -> str:
    if len(langs) < 2:
        return ''
    links = ''.join(f'<link rel="alternate" hreflang="{l}" href="https://aiyabane.com{lang_url(base, l)}">' for l in langs)
    return links + f'<link rel="alternate" hreflang="x-default" href="https://aiyabane.com{lang_url(base, "en")}">'

TEMPLATE = """<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{title}</title><meta name="description" content="{description}"><link rel="canonical" href="https://aiyabane.com/{path}">{alternates}<link rel="icon" href="/tcg-t/assets/icon.png"><link rel="stylesheet" href="/tcg-t/assets/site.css"><script src="/tcg-t/assets/site.js" defer></script></head>
<body><a class="skip" href="#main">{skip}</a><header class="top"><div class="wrap"><a class="brand" href="{top}"><img src="/tcg-t/assets/icon.png" width="40" height="40" alt=""><span>TCG-T<small>TCG TRAINING</small></span></a><nav aria-label="{nav}"><a href="{guide_url}">{guide}</a><a href="{support_url}">{support}</a>{langmenu}</nav></div></header>
<main id="main"><div class="page-head"><div class="wrap"><div class="breadcrumb"><a href="{root}">{home}</a><span>/</span><a href="{top}">TCG-T</a><span>/ {heading}</span></div><p class="eyebrow">{eyebrow}</p><h1>{heading}</h1><p class="description">{description}</p><div class="meta">{meta}</div></div></div>
<div class="wrap legal-body"><article class="article">
{body}
</article></div></main>
<footer><div class="wrap"><div><strong>TCG-T / TCG Training</strong><br>© AIyabane</div><div class="foot-links">{foot}</div></div></footer></body></html>
"""


def parse(path: pathlib.Path):
    text = path.read_text(encoding='utf-8')
    m = re.match(r'---\n(.*?)\n---\n(.*)', text, re.S)
    if not m:
        raise SystemExit(f'{path}: 頭の項目（--- で囲んだ部分）が無い')
    meta = dict(re.findall(r'^(\w+):\s*(.*)$', m.group(1), re.M))
    return meta, m.group(2)


def to_html(markdown: str) -> str:
    out = subprocess.run(['npx', '-y', MARKED, '--gfm'], input=markdown, capture_output=True, text=True, check=True)
    body = out.stdout
    # 表は横にはみ出すので、TCG-T と同じ枠で包む
    body = re.sub(r'<table>', '<div class="table-wrap"><table>', body)
    return re.sub(r'</table>', '</table></div>', body)


def build(src: pathlib.Path) -> pathlib.Path:
    meta, markdown = parse(src)
    lang = meta.get('lang', 'ja')
    lab = LABELS[lang]
    meta_parts = []
    if meta.get('updated'):
        meta_parts.append(f"{lab['updated']}: {html.escape(meta['updated'])}")
    if meta.get('alt'):
        meta_parts.append(f'<a href="{html.escape(meta["alt"])}">{html.escape(meta.get("altlabel", ""))}</a>')
    out_path = meta['out']
    base = '/' + re.sub(r'(?:(?:en|zh|ko|es|fr|pt)/)?index\.html$', '', out_path)
    stem = re.sub(r'-(?:en|zh|ko|es|fr|pt)$', '', src.stem)
    langs = [l for l in LANGS if (src.parent / (stem + ('' if l == 'ja' else f'-{l}') + '.md')).exists()]
    page = TEMPLATE.format(
        lang=HTML_LANG.get(lang, lang),
        alternates=alternates(base, langs),
        langmenu=lang_menu(base, lang, langs),
        title=html.escape(meta['title']),
        description=html.escape(meta.get('description', '')),
        path=re.sub(r'index\.html$', '', out_path),
        skip=lab['skip'], nav=lab['nav'], guide=lab['guide'], support=lab['support'], home=lab['home'],
        root=lab['root'], top=lab['top'], support_url=lab['support_url'], guide_url=lab['guide_url'],
        heading=html.escape(meta['heading']),
        eyebrow=html.escape(meta.get('eyebrow', '')),
        meta=' · '.join(meta_parts),
        body=to_html(markdown).strip(),
        foot=''.join(f'<a href="{href}">{html.escape(label)}</a>' for href, label in lab['foot']),
    )
    dest = ROOT / out_path
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(page, encoding='utf-8')
    return dest


if __name__ == '__main__':
    for src in sorted((ROOT / '_src').glob('*.md')):
        print(build(src).relative_to(ROOT))
