#!/usr/bin/env python3
"""Build noindex editorial QA pages from synthetic fixtures; no CMS credentials or ads."""
from datetime import date
from html import escape
from pathlib import Path
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
DS = '/wp-content/themes/gameshow/design-system/'
ASSETS = ROOT / DS.lstrip('/')
DATA = json.loads((ROOT/'review-preview/content.json').read_text(encoding='utf-8'))['items']
ROWS = {x['id']: x for x in DATA}
MEDIA_FILE = ROOT/'review-preview/media.json'
MEDIA = json.loads(MEDIA_FILE.read_text(encoding='utf-8')) if MEDIA_FILE.exists() else {}
NAV = [('Notícias','noticias'),('Reviews','reviews'),('Análises','analises'),('Guias','guias'),
       ('Lançamentos','lancamentos'),('Retro Lab','retro-lab'),('Hardware','hardware'),('Redação','redacao')]
MONTHS = 'JAN FEV MAR ABR MAI JUN JUL AGO SET OUT NOV DEZ'.split()
ICONS = {'game':'<path d="M6 7h12c2 0 3 2 4 6l1 4c0 2-2 3-4 1l-3-3H8l-3 3c-2 2-4 1-4-1l1-4c1-4 2-6 4-6Z"/><path d="M7 9v5m-2-2h4m7-1h.1m3 2h.1"/>',
         'search':'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
         'mail':'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 6 10 7 10-7"/>',
         'menu':'<path d="M4 6h16M4 12h16M4 18h16"/>',
         'sun':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
         'moon':'<path d="M20.5 15.3A8.8 8.8 0 0 1 8.7 3.5a9 9 0 1 0 11.8 11.8Z"/>',
         'spark':'<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
         'star':'<path d="m12 3 2.8 5.7 6.3.9-4.5 4.4 1 6.3-5.6-3-5.6 3 1-6.3-4.5-4.4 6.3-.9Z"/>',
         'calendar':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
         'chip':'<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M10 10h4v4h-4zM9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4"/>',
         'layers':'<path d="m12 3 9 4.5-9 4.5-9-4.5Zm-9 9 9 4.5 9-4.5m-18 5 9 4.5 9-4.5"/>',
         'team':'<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20c0-4 2-6 6-6s6 2 6 6m1-5c3 0 5 2 5 5"/>',
         'system':'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>'}

def e(s): return escape(str(s),quote=True)
def icon(name): return f'<svg viewBox="0 0 24 24" focusable="false" aria-hidden="true" class="nl-icon">{ICONS[name]}</svg>'
def item_url(r): return ('/redacao/' if 'profile' in r else '/materias/')+r['id']+'/'
def section_url(path): return '/'+path+'/'
def category_link(kind): return next((section_url(slug) for name,slug in NAV if name==kind),'/noticias/')
def link(name,url,cls=''): return f'<a class="{cls}" href="{e(url)}">{e(name)}</a>'
def editorial_link(r): return link(r['title'],item_url(r),'gs-editorial-link')
def brand(variant='default'):
    assert variant in ('default','footer','compact')
    # Essential SVG styling is explicit as well as tokenized in the DS.
    symbol=('<svg class="gs-brand-icon" width="28" height="28" viewBox="0 0 26 24" '
        'fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" '
        'aria-hidden="true" focusable="false"><path d="M8 6.5h10c3 0 4.3 2.1 5.4 5.6l1.2 4.4c.6 2.2-1.6 3.8-3.2 2.5l-4.2-3.2H8.8L4.6 19c-1.6 1.3-3.8-.3-3.2-2.5l1.2-4.4C3.7 8.6 5 6.5 8 6.5Z"/><path d="M8 9.8v4.2m-2.1-2.1h4.2m6.4-1h.1m2.5 2h.1"/></svg>')
    return f'<a class="nl-wordmark gs-brand gs-brand--{variant}" href="/" aria-label="Gameshow, início">{symbol}<span>GAME<em>SHOW</em></span></a>'
def themes():
    opts=(('auto','Sistema','system'),('light','Claro','sun'),('dark','Escuro','moon'))
    def choices(compact):
        return ''.join(f'<button type="button" class="gs-theme-option gs-icon-button" data-theme-choice="{slug}" aria-label="{name}" aria-pressed="{str(slug=="auto").lower()}">{icon(pic)}'+(f'<span>{name}</span>' if compact else '')+'</button>' for slug,name,pic in opts)
    return (f'<div class="gs-theme-desk" role="group" aria-label="Tema">{choices(False)}</div>'
        f'<details class="gs-theme-menu"><summary class="gs-icon-button" aria-label="Tema">{icon("sun")}{icon("moon")}</summary>'
        f'<div class="gs-control-popover" role="group" aria-label="Preferência de tema">{choices(True)}</div></details>')
def button(name,url,secondary=False): return link(name,url,'nl-button'+(' nl-button--outline' if secondary else ''))
def hero_actions(primary_url):
    play = '<svg aria-hidden="true" focusable="false" viewBox="0 0 16 16"><path fill="currentColor" d="M3 1.6a.55.55 0 0 1 .83-.47l10.2 6a.55.55 0 0 1 0 .95l-10.2 6a.55.55 0 0 1-.83-.47z"/></svg>'
    arrow = '<svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M1.7 8h11.9m-4.5-4.6L13.7 8l-4.6 4.6"/></svg>'
    return (f'<div class="gs-actions gs-hero-actions"><a class="nl-button gs-hero-action" href="{e(primary_url)}">'
            f'{play}<span>Ler análise</span>{arrow}</a>'
            '<a class="nl-button nl-button--outline gs-hero-action" href="/analises/">Mais análises</a></div>')
def tags(r): return '<ul class="gs-tags">'+''.join(f'<li>{e(tag)}</li>' for tag in r['tags'])+'</ul>'
def art(r, lead=False, attach_credit=False):
    key=r['image']
    hints={'hero':'summit','city':'orbit','retro':'lab','race':'orbit','battle':'summit','indie':'lab','hardware':'console'}
    src=MEDIA.get(key,{}).get('file',hints.get(key,key)+'.svg')
    width,height=MEDIA.get(key,{}).get('size',[960,540])
    if key.startswith("avatar-"): width,height=96,96
    folder='media/' if key in MEDIA else 'art/'
    loading='fetchpriority="high" loading="eager"' if lead else 'loading="lazy"'
    mobile=MEDIA.get(key,{}).get('small')
    srcset=f' srcset="{DS}{folder}{e(mobile)} 720w, {DS}{folder}{e(src)} {width}w" sizes="(min-width: 1024px) 880px, 100vw"' if mobile else ''
    return f'<img class="gs-editorial-image" src="{DS}{folder}{e(src)}"{srcset} alt="" width="{width}" height="{height}" {loading} decoding="async">'
def tile(r,cls='nl-tile-art',lead=False): return f'<div class="{cls}">{art(r,lead)}</div>'
def mast():
    nav=''.join(link(n,section_url(s)) for n,s in NAV)
    mark=brand()
    theme=themes()
    return f'''<header class="nl-brand-zone gs-mast">
    <div class="nl-wrap nl-head-row">{mark}
      <nav class="nl-nav nl-desktop-nav" aria-label="Navegação principal">{nav}</nav>
      <div class="nl-head-controls">
        <a class="nl-search-link" href="/busca/" aria-label="Busca">{icon("search")}</a>
        {theme}
        <details class="gs-mobile-menu"><summary class="gs-icon-button" aria-label="Seções">{icon("menu")}</summary>
          <nav class="nl-nav" aria-label="Navegação móvel">{nav}</nav>
        </details>
      </div>
    </div></header>'''
def footer():
    return f'''<footer class="nl-footer nl-brand-zone"><div class="nl-wrap nl-footer-inner">
      {brand("footer")}
      <span>Jogos, cultura e memória dos videogames.</span>
      <nav class="gs-footer-nav" aria-label="Links editoriais">{link("Notícias","/noticias/")}{link("Retro Lab","/retro-lab/")}{link("Redação","/redacao/")}{link("Créditos","/creditos/")}{link("Catálogo do DS","/design-system/")}</nav>
    </div></footer>'''
def document(title, body, extra=''):
    styles=''.join(f'<link rel="stylesheet" href="{DS}{name}.css">' for name in ('tokens','themes','components','layouts'))
    return f'''<!doctype html>
<html lang="pt-BR" data-direction="next-level">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow, noarchive"><meta name="gameshow-build" content="next-level-qa-v0.3-redacao">
<title>{e(title)} | Gameshow</title><script src="{DS}theme.js"></script>{styles}{extra}
</head><body class="gs-v2 gs-v3"><a class="skip" href="#conteudo">Pular para o conteúdo</a>{mast()}
<main id="conteudo"><div class="gs-preview-notice"><span class="nl-wrap">Homologação · Conteúdo demonstrativo</span></div>{body}</main>{footer()}</body></html>
'''
def section_header(title,url=None,*,mark=None,heading_id=None):
    heading_attr=f' id="{e(heading_id)}"' if heading_id else ''
    return f'<div class="gs-section-header"><h2 class="nl-section-title"{heading_attr}>{icon(mark) if mark else ""}{e(title)}</h2>{link("Ver mais →",url,"gs-more") if url else ""}</div>'
def review_score(r):
    score=r['score']
    assert isinstance(score,int) and 0<=score<=100
    label=f'{score//10},{score%10}'
    return f'''<div class="nl-review-score" aria-label="Nota demonstrativa: {label} de 10, Excelente">
      <span class="gs-score" aria-hidden="true"><svg viewBox="0 0 64 64" focusable="false">
        <circle cx="32" cy="32" r="27" class="gs-score-track" />
        <circle cx="32" cy="32" r="27" class="gs-score-progress" pathLength="100" stroke-dasharray="{score} {100-score}" transform="rotate(-90 32 32)"/>
      </svg><b>{label}</b></span><span class="gs-review-score-copy">Excelente · demo</span></div>'''
def rail_story(r):
    return f'<article class="nl-feature gs-story">{tile(r)}<div class="nl-feature-copy"><span class="gs-category">{e(r["kind"])}</span><h3>{editorial_link(r)}</h3></div></article>'
def news_card(r):
    return f'<article class="nl-news">{tile(r)}<div class="nl-news-copy"><h3>{editorial_link(r)}</h3><div class="gs-news-meta"><small>Demonstração</small>{tags(r)}</div></div></article>'
def review_card(r):
    return f'<article class="nl-review">{tile(r)}<div class="nl-feature-copy"><h3>{editorial_link(r)}</h3>{tags(r)}</div>{review_score(r)}</article>'
def dates():
    rows=[]
    for r in DATA:
        if 'date' not in r: continue
        d=date.fromisoformat(r['date']); const=MONTHS[d.month-1]
        rows.append(f'<li><time datetime="{e(r["date"])}"><b>{d.day:02d}</b><small>{const}</small></time>{tile(r)}<div>{link(r["title"],item_url(r))}{tags(r)}</div></li>')
    return '<ol class="gs-releases">'+''.join(rows)+'</ol>'
def editorial_profile_card(r):
    return f'<article class="gs-persona">{art(r)}<div><h3>{editorial_link(r)}</h3><p>{e(r["summary"])}</p><small>Identidade provisória · demonstração</small></div></article>'
def retro(compact=False):
    links=[('ROM Hacks','rom-hacks'),('Homebrews','homebrews'),('Traduções','traducoes'),('Projetos em andamento','em-andamento')]
    if compact:
        return f'''<section class="nl-retro gs-retro gs-retro-panel" aria-labelledby="retro-titulo">
        {section_header("Retro Lab",mark="game",heading_id="retro-titulo")}
        <div class="gs-retro-stage">{tile(ROWS["arquivo-pixel"])}
        <div class="gs-retro-copy"><p>ROM hacks, homebrews e traduções.</p>
        {button("Explorar →","/retro-lab/")}</div></div>
        <ul class="nl-retro-links">{''.join(f'<li>{link(n,"/retro-lab/#"+slug)}</li>' for n,slug in links)}</ul></section>'''
    return f'''<section class="nl-retro gs-retro" aria-labelledby="retro-titulo">{tile(ROWS["arquivo-pixel"])}
        <div class="gs-retro-copy"><h2 class="nl-minor-title" id="retro-titulo">{icon("game")} Retro Lab</h2>
        <p>ROM hacks, homebrews, traduções e projetos da comunidade retrô.</p>{button("Explorar Retro Lab →","/retro-lab/")}</div>
        <ul class="nl-retro-links">{''.join(f'<li>{link(n,"/retro-lab/#"+s)}</li>' for n,s in links)}</ul></section>'''
def hardware(r):
    return f'''<article class="gs-hardware">{tile(r)}<div><span class="gs-category">Hardware</span><h3>{editorial_link(r)}</h3></div></article>'''
def content_hub():
    cards=[
      ('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21V5.5Z"/><path d="M4 6h12M8 9h8m-8 3h8"/>','Guias e detonados','/guias/'),
      ('<path d="M4 3h16v18H4z"/><path d="M8 7h8m-8 4h8m-8 4h5"/>','Análises técnicas','/analises/'),
      ('<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 20c0-4 2-6 6-6s6 2 6 6m1-5c3 0 5 2 5 5"/>','Comunidade','/noticias/'),
      ('<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>','Especiais e coleções','/retro-lab/')]
    links=''.join(f'<a class="gs-content-card" href="{target}"><svg viewBox="0 0 24 24" aria-hidden="true" class="nl-icon" focusable="false">{paths}</svg><span>{label}</span></a>' for paths,label,target in cards)
    return f'<section class="gs-content-hub" aria-labelledby="mais-conteudos">{section_header("Mais conteúdos",mark="layers",heading_id="mais-conteudos")}<div class="gs-content-grid">{links}</div></section>'
def newsletter():
    return f'''<section class="nl-brand-zone gs-newsletter" aria-label="Newsletter">
        <h2>{icon("mail")} Newsletter Gameshow</h2><p>Notícias, reviews e lançamentos em uma edição por e-mail.</p>
        <div class="gs-newsletter-controls"><label for="newsletter-email" class="nl-sr">Seu e-mail</label>
            <input id="newsletter-email" type="email" placeholder="Seu e-mail" disabled aria-describedby="news-status">
            <button type="button" class="nl-button" disabled>Inscrever-se</button></div>
        <small id="news-status">Inscrições ainda não abertas; nenhum dado é enviado.</small></section>'''
def ad_slot(active=False):
    return f'''<aside class="nl-ad-slot" aria-label="Espaço publicitário" {"hidden" if not active else ""}>
    {icon("game")} <div><b>Espaço publicitário</b><small>Reserva demonstrativa · nenhum anúncio ativo</small></div></aside>'''
def home():
    hero=ROWS['caminhos-da-antiguidade']
    rail=[ROWS[x] for x in ('fortalezas-e-cidades','novas-rotas','arquivo-pixel')]
    news=[ROWS[x] for x in ('comunidade-joga','olhar-estrategico','novas-equipes')]
    reviews=[r for r in DATA if r['kind']=='Reviews']
    return f'''<div class="nl-hero-band"><div class="nl-wrap nl-cover-grid">
      <section class="nl-hero gs-hero" aria-labelledby="capa-titulo">
      <div class="gs-hero-lead">{tile(hero,"nl-hero-art",True)}
        <div class="gs-hero-heading"><span class="nl-label">Análise</span>
        <h1 id="capa-titulo" class="nl-heading">{e(hero["title"])}</h1></div></div>
      <div class="gs-hero-tail"><p>{e(hero["summary"])}</p>
      {hero_actions(item_url(hero))}</div></section>
      <section class="nl-feature-rail" aria-label="Mais destaques">{''.join(rail_story(r) for r in rail)}</section>
    </div></div>
    <div class="nl-wrap nl-home-sections">
      {ad_slot(True)}
      <div class="nl-split">
        <section class="nl-stories" id="ultimas">{section_header("Últimas notícias","/noticias/",mark="spark")}<div class="nl-news-grid">{''.join(news_card(r) for r in news)}</div></section>
        <section class="nl-reviews">{section_header("Reviews em destaque","/reviews/",mark="star")}<div class="nl-review-list">{''.join(review_card(r) for r in reviews)}</div></section>
      </div>
      <div class="gs-edition-grid">
        <section class="gs-calendar">{section_header("Calendário de lançamentos","/lancamentos/",mark="calendar")}{dates()}</section>
        {retro(compact=True)}
        <section class="gs-hardware-section">{section_header("Hardware e tecnologia","/hardware/",mark="chip")}{hardware(ROWS["o-que-observar-num-controle"])}</section>
      </div>
      <div class="gs-extra-hub">
      <section class="gs-people">{section_header("Nossa redação","/redacao/",mark="team")}<div class="gs-persona-grid">{''.join(editorial_profile_card(r) for r in DATA if "profile" in r)}</div></section>
      {content_hub()}
      </div>
      {newsletter()}
    </div>'''
def listing(name):
    if name=="Retro Lab":
        parts=[('rom-hacks','ROM Hacks'),('homebrews','Homebrews'),('traducoes','Traduções'),('em-andamento','Projetos em andamento')]
        body=retro()+''.join(f'<section class="gs-panel" id="{s}"><h2>{e(n)}</h2><p>Área de homologação: sem catálogo real publicado.</p></section>' for s,n in parts)
        return body+news_card(ROWS['arquivo-pixel'])
    if name=="Lançamentos": return dates()
    rs=[r for r in DATA if r['kind']==name]
    if name=="Redação":
        return '<p>Conheça as perspectivas editoriais que orientam esta prévia. Os perfis são fictícios e provisórios; não representam biografias ou credenciais reais.</p><div class="gs-persona-grid">'+''.join(editorial_profile_card(r) for r in rs)+'</div>'
    markup=review_card if name=='Reviews' else news_card
    return '<div class="gs-listing">'+''.join(markup(r) for r in rs)+'</div>'
def intro(title):
    return f'<div class="gs-page-intro"><p class="gs-demo-label">Homologação · Conteúdo demonstrativo</p><h1 class="nl-heading">{e(title)}</h1></div>'
def article(r):
    src=f'<p>Conheça a fonte: {link("site oficial do projeto",r["source"])}</p>' if r.get('source') else ''
    visuals=review_score(r) if 'score' in r else ''
    kind=r['kind']
    author=ROWS.get(r.get('byline_id'))
    signature=f'<p class="gs-byline">Assinatura demonstrativa: {link(author["title"],item_url(author))}</p>' if author else ''
    specifics = '<div class="gs-panel"><h2>Veredito demonstrativo</h2><p>Exemplo de estrutura editorial. Os critérios e o ambiente da avaliação são obrigatórios para atribuir uma nota real.</p><h3>Metodologia</h3><p>Nenhum teste prático nesta homologação.</p></div>' if 'score' in r else ''
    legal=link("Créditos das imagens","/creditos/")
    return f'''<div class="nl-wrap gs-internal"><article class="entry gs-article">
      <nav aria-label="Caminho">{link("Início","/")} / {link(kind,category_link(kind))}</nav>
      {intro(r["title"])}<p class="gs-lede">{e(r["summary"])}</p>{signature}{tags(r)}{visuals}
      <figure class="gs-figure">{art(r,True)}<figcaption>{legal}</figcaption></figure>
      <div class="entry-content"><p>{e(r["body"])}</p>{src}</div>{specifics}
      <aside class="gs-panel"><h2>Veja também</h2>{link(kind,category_link(kind))}</aside></article></div>'''
def profile(r):
    details=r['profile']
    def group(label,values):
        return f'<div><dt>{e(label)}</dt><dd>{e(" · ".join(values))}</dd></div>'
    history=[a for a in DATA if a.get('byline_id')==r['id']]
    criteria=''.join(f'<li>{e(c)}</li>' for c in details['criteria'])
    stories=''.join(f'<li>{editorial_link(a)} <small>{e(a["kind"])}</small></li>' for a in history)
    return f'<div class="nl-wrap gs-internal"><article class="entry gs-editor-profile">' \
        f'<nav aria-label="Caminho">{link("Início","/")} / {link("Redação","/redacao/")}</nav>' \
        f'<div class="gs-profile-head">{art(r,True)}<div><p class="gs-demo-label">{e(details["label"])}</p><h1 class="nl-heading">{e(r["title"])}</h1><p>{e(r["summary"])}</p></div></div>' \
        f'<p>{e(r["body"])}</p><section class="gs-panel"><h2>Perspectiva editorial</h2><p>{e(details["voice"])}</p><dl>{group("Especialidades",details["specialties"])}{group("Gêneros de interesse",details["genres"])}{group("Plataformas de interesse",details["platforms"])}</dl></section>' \
        f'<section class="gs-panel"><h2>Critérios de avaliação</h2><ul>{criteria}</ul></section>' \
        f'<section class="gs-panel"><h2>Pautas de demonstração</h2><ul class="gs-editor-stories">{stories}</ul></section></article></div>'

def redirect(path,target):
    # Static fallback for links already shared; no host rewrites or indexing change.
    assert target.startswith('/redacao/') and not target.startswith('//')
    markup=f'<div class="nl-wrap gs-internal">{intro("O endereço mudou")}<p>{link("Ir para a Redação",target)}</p></div>'
    write(path,document("O endereço mudou",markup,f'<meta http-equiv="refresh" content="0;url={e(target)}">'))

def credits():
    entries=''.join(f'<li><b>{e(m["title"])}</b> — {e(m["author"])}. {link("Fonte",m["source"])} · {link(m["license"],m["license_url"])}. {e(m.get("changes",""))}</li>' for m in MEDIA.values())
    return f'<div class="nl-wrap gs-internal">{intro("Créditos")}<ul>{entries}</ul><p>Avatares, ícones e vetores sem crédito de terceiros são originais do projeto. Inter e Barlow: SIL Open Font License 1.1.</p></div>'
def catalog():
    return f'''<div class="nl-wrap gs-internal">{intro("Catálogo do Design System")}
      {section_header("Marca e botões")}{brand("compact")}<div class="gs-actions">{button("Ação primária","/")}{button("Ação secundária","/busca/",True)}</div>
      <div class="nl-split"><section class="nl-stories">{section_header("NewsCard")}{news_card(ROWS["comunidade-joga"])}</section>
      <section class="nl-reviews">{section_header("ReviewCard e ReviewScore")}{review_card(ROWS["limiar-celeste"])}</section></div>
      {retro()}{ad_slot(True)}{newsletter()}
      <div class="gs-panel"><h2>Tokens</h2><p>Fundo indigo, ação verde-lima, fonte Inter e display Barlow. Grid 4/8/12 com recortes de 12 graus.</p></div></div>'''
def write(path,text):
    p=ROOT/path
    if '--check' in sys.argv:
        if not p.exists() or p.read_text(encoding='utf-8')!=text: raise SystemExit(f'Output is not current: {path}')
        return
    p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text,encoding='utf-8')
write(Path('index.html'),document("Prévia editorial Next Level",home()))
for name,slug in NAV:
    write(Path(slug)/'index.html',document(name,f'<div class="nl-wrap gs-internal">{intro(name)}{listing(name)}</div>'))
redirect(Path('personagens/index.html'),'/redacao/')
for r in DATA:
    page=Path('materias')/r['id']/'index.html'
    if 'profile' in r:
        write(Path('redacao')/r['id']/'index.html',document(r['title']+' · identidade editorial',profile(r)))
        redirect(page,item_url(r))
    else:
        write(page,document(r['title']+' · demonstração',article(r)))
payload=[{'title':r['title'],'kind':r['kind'],'href':item_url(r)} for r in DATA]
search=f'''<div class="nl-wrap gs-internal">{intro("Busca")}<form class="searchbox" role="search" action="/busca/" method="get">
<label for="q">Buscar no catálogo demonstrativo</label><input type="search" id="q" name="q"><button type="submit">Buscar</button>
</form><p role="status" id="search-status"></p><ul id="search-results"></ul>
<noscript><p>A busca demonstrativa precisa de JavaScript. Use os links das seções acima.</p></noscript></div>'''
write(Path('busca/index.html'),document("Busca",search,f'<script defer src="{DS}search-preview.js"></script>'))
write(Path('review-preview/search.json'),json.dumps(payload,ensure_ascii=False,indent=2)+'\n')
write(Path('creditos/index.html'),document('Créditos',credits()))
write(Path('design-system/index.html'),document("Catálogo",catalog()))
