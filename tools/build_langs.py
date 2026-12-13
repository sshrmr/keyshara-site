#!/usr/bin/env python3
"""Собирает страницы сайта на всех языках из template.html и i18n/<код>.json.

Английская — index.html (keyshara.com/), остальные — <код>/index.html
(keyshara.com/ru/ и т.д.). Текст вписан в страницу сразу — поисковики видят
его без скрипта. Плюс sitemap.xml и robots.txt.

Запуск после любых правок template.html или i18n:  python3 tools/build_langs.py
Сам index.html и папки языков руками не править.
"""
import html, json, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://keyshara.com'
app = open(os.path.join(ROOT, 'app.js'), encoding='utf-8').read()
codes = re.findall(r"'([a-z]{2,3})'", app[app.index('const AVAILABLE'):app.index('];', app.index('const AVAILABLE'))])
rtl = set(re.findall(r"'([a-z]{2,3})'", app[app.index('const RTL'):app.index(');', app.index('const RTL'))]))
tpl = open(os.path.join(ROOT, 'template.html'), encoding='utf-8').read()
url = lambda c: f'{SITE}/' if c == 'en' else f'{SITE}/{c}/'
alts = '\n'.join(f'<link rel="alternate" hreflang="{c}" href="{url(c)}">' for c in codes)
alts += f'\n<link rel="alternate" hreflang="x-default" href="{SITE}/">'
esc = lambda t: html.escape(t, quote=True)

def page(c):
    T = json.load(open(os.path.join(ROOT, 'i18n', f'{c}.json'), encoding='utf-8'))
    s = tpl
    attrs = f'lang="{c}"' + (' dir="rtl"' if c in rtl else '') + ('' if c == 'en' else f' data-lang="{c}"')
    s = re.sub(r'<html[^>]*>', f'<html {attrs}>', s, count=1)
    s = re.sub(r'<title>.*?</title>', f'<title>{esc(T["metaTitle"])}</title>', s, count=1)
    s = re.sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{esc(T["metaDescription"])}">', s, count=1)
    s = s.replace('<meta charset="utf-8">', f'<meta charset="utf-8">\n<link rel="canonical" href="{url(c)}">\n{alts}', 1)
    # Пустые элементы с data-t — вписать перевод (скрипт потом все равно перерисует).
    s = re.sub(r'(data-t="(\w+)"[^>]*>)(</)', lambda m: m.group(1) + esc(T.get(m.group(2), '')) + m.group(3), s)
    s = re.sub(r'data-t-placeholder="(\w+)"', lambda m: m.group(0) + f' placeholder="{esc(T.get(m.group(1), ""))}"', s)
    return s

for c in codes:
    if c == 'en':
        open(os.path.join(ROOT, 'index.html'), 'w', encoding='utf-8').write(page(c))
    else:
        os.makedirs(os.path.join(ROOT, c), exist_ok=True)
        open(os.path.join(ROOT, c, 'index.html'), 'w', encoding='utf-8').write(page(c))
sm = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
for c in codes:
    sm.append(f'<url><loc>{url(c)}</loc>' + ''.join(f'<xhtml:link rel="alternate" hreflang="{d}" href="{url(d)}"/>' for d in codes) + '</url>')
sm.append('</urlset>')
open(os.path.join(ROOT, 'sitemap.xml'), 'w', encoding='utf-8').write('\n'.join(sm) + '\n')
open(os.path.join(ROOT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
print('страниц:', len(codes))
