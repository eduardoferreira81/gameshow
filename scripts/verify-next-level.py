#!/usr/bin/env python3
"""Audit noindex, HTML structure, file paths and V2 layer discipline."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
import hashlib

ROOT=Path(__file__).resolve().parents[1]
DS=ROOT/'wp-content/themes/gameshow/design-system'
PAGES=sorted(p for p in ROOT.rglob('index.html') if 'node_modules' not in p.parts and '.git' not in p.parts)
class Page(HTMLParser):
    def __init__(self):
        super().__init__();self.refs=[];self.noindex=False;self.heads=0;self.ids=[]
    def handle_starttag(self,tag,items):
        a=dict(items)
        assert 'style' not in a and tag!='style' and (tag!='script' or a.get('src')), (tag,a)
        assert not any(k.startswith('on') for k in a)
        if tag=='meta' and a.get('name')=='robots':
            self.noindex='noindex' in a.get('content','')
        self.heads+=tag=='h1'
        if a.get('id'): self.ids.append(a['id'])
        for attr in ('src','href'):
            if a.get(attr,'').startswith('/'): self.refs.append(a[attr])

ids={}; parsed={}
for p in PAGES:
    q=Page();q.feed(p.read_text());parsed[p]=q
    assert q.noindex and q.heads==1 and len(q.ids)==len(set(q.ids)),p
for p,q in parsed.items():
    for uri in q.refs:
        d=urlsplit(uri)
        target=ROOT / d.path.lstrip('/')
        if d.path.endswith('/'): target/= 'index.html'
        assert target.is_file(), (p,uri)
        if d.fragment and target in parsed: assert d.fragment in parsed[target].ids,(p,uri)
    assert '/wp-content/themes/gameshow/design-system/' in p.read_text(),p

for filename in ('components.css','layouts.css','editorial-section.css','editorial-article.css','admin-console-panel.css','primitives.css'):
    text=(DS/filename).read_text()
    if filename in ('components.css','layouts.css'): text=text.split('/* Next Level 0.2',1)[1]
    text=re.sub(r'/\*.*?\*/','',text,flags=re.S)
    # Keep this allowlist aligned with the intentional content-grid breakpoint
    # that reserves the desktop ad rail at 1120px.
    assert set(re.findall(r'@media\s*\([^)]*?(\d+)px',text)) <= {'768','1024','1120','1440'}
    for value in re.findall(r'(?<=[;{])\s*[\w-]+\s*:\s*([^{};]+)',text):
        assert not re.search(r'#[\da-f]{3,8}\b|(?:rgb|hsl)a?\(',value,re.I),value
        assert not re.search(r'(?<![\w-])-?\d+(?:\.\d+)?(?:px|rem|em|ms|vw|vh|deg)\b',value),value
for item in json.loads((ROOT/'review-preview/media-technical.json').read_text()):
    assert hashlib.sha256((DS/'media'/item['file']).read_bytes()).hexdigest()==item['web_sha256'],item['file']
assert not (ROOT/'docs/design/references/next-level-original.jpg').exists()
print(f'{len(PAGES)} rotas, links locais/âncoras, noindex, DS e hashes de mídia verificados.')
