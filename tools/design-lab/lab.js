(() => {
  'use strict';
  const ideas = Object.freeze({
    press: ['Capa de banca', 'Paginação de revista · serifas grandes · papel e tinta'],
    grid: ['Banco de testes', 'Painel de evidências · linhas de referência · medidas tabulares'],
    archive: ['Videoteca de bairro', 'Prateleira e fichário · metadados · capas catalogadas'],
    montage: ['Pavilhão independente', 'Cartazes de evento · recortes · programação em blocos'],
    'next-level': ['Next Level', 'Azul-violeta, verde-lima e contrastes editoriais'],
  });
  const pages = new Set(['home','article','catalog']);
  const q = new URLSearchParams(location.search);
  let direction = Object.hasOwn(ideas, q.get('direcao')) ? q.get('direcao') : 'press';
  let page = pages.has(q.get('pagina')) ? q.get('pagina') : 'home';
  const dirControl = document.querySelector('#ds-direction');
  const pageControl = document.querySelector('#ds-page');
  const main = document.querySelector('#ds-content');
  const href = (name, anchor = '') => {
    const params = new URLSearchParams({ direcao: direction, pagina: name });
    return '?' + params.toString() + (anchor ? '#' + anchor : '');
  };
  // All article and design data below are immutable synthetic gallery strings.
  const story = {
    title: 'O que um patch muda?',
    excerpt: 'Uma ficha útil separa a versão do patch, a edição do jogo-base e onde o resultado foi testado.',
  };
  const samples = [
    ['news','Notícia','Da fonte à matéria','A página do criador documenta um anúncio, mas não substitui a conferência da licença.'],
    ['review','Review · ficha demo','O mesmo jogo, outra versão','Um exemplo de como organizar região, revisão e plataforma. Não houve avaliação prática.'],
    ['project','Retro Lab','Ficha de patch · modelo','Projeto fictício, sem jogo, download ou patch associado.'],
  ];
  function card(item) {
    const [kind, label, title, desc] = item;
    return `<article class="ds-card ds-card--${kind}"><div><span class="ds-badge ds-badge--${kind}">${label}</span>
      <h3><a href="${href('article')}">${title}</a></h3></div><p>${desc}${kind === 'review' ? ' <span class="ds-rating">Sem nota</span>' : ''}</p></article>`;
  }
  const ad = (filled = false) => `<aside class="ds-ad ds-ad--${filled ? 'filled' : 'empty'}" aria-label="Espaço publicitário de exemplo">
    ${filled ? 'Publicidade · preenchimento fictício' : 'Publicidade · reserva demonstrativa (sem anúncio)'}</aside>`;
  const art = () => '<div class="ds-cover-art" aria-hidden="true"><small class="ds-meta">PRÉVIA / 01</small></div>';
  const mast = () => `<div class="ds-labmast"><a class="ds-mark" href="${href('home')}">Gameshow</a>
   <nav aria-label="Navegação editorial" class="ds-nav"><a href="${href('home')}" ${page === 'home' ? 'aria-current="page"' : ''}>Capa</a>
   <a href="${href('article')}" ${page === 'article' ? 'aria-current="page"' : ''}>Matéria</a><a href="${href('catalog')}" ${page === 'catalog' ? 'aria-current="page"' : ''}>Componentes</a></nav></div>`;
  function homepage() {
    const cover = `<div class="ds-cover"><section class="ds-cover-copy" aria-labelledby="ds-story"><p class="ds-kicker">${ideas[direction][0]} · Preservação</p><h1 id="ds-story">${story.title}</h1><p>${story.excerpt}</p>
      <a class="ds-button ds-button--primary ds-button--angle" href="${href('article')}">Ler matéria</a></section>${art()}</div>`;
    const collection = `<section aria-labelledby="ds-na-revista"><header class="ds-section-title"><h2 id="ds-na-revista">Na revista</h2><span class="ds-meta">${ideas[direction][1]}</span></header><div class="ds-editorial-grid">${samples.map(card).join('')}</div></section>`;
    if (direction === 'grid') {
      return `<div class="ds-workbench"><div>${cover}${collection}</div><aside class="ds-docket" aria-label="Índice da edição">
       <header class="ds-section-title"><h2>Ficha editorial</h2></header><dl><dt>Assunto</dt><dd>Preservação</dd><dt>Tipo</dt><dd>Modelo de matéria</dd><dt>Evidência</dt><dd>Sem medição prática</dd></dl>${ad(false)}</aside></div>`;
    }
    if (direction === 'archive') {
      return `<div class="ds-archive-index">${cover}${collection}</div>${ad(false)}`;
    }
    if (direction === 'montage') {
      return cover+collection+ad(false);
    }
    return cover+ad(false)+collection;
  }
  function article() {
    return `<nav class="ds-breadcrumb" aria-label="Caminho"><a href="${href('home')}">Capa</a><span aria-hidden="true">›</span><span aria-current="page">Preservação</span></nav>
     <div class="ds-article-grid"><article class="ds-entry"><header><p class="ds-kicker">Matéria de demonstração · Preservação</p><h1>${story.title}</h1><p>${story.excerpt}</p>
      <p class="ds-meta">Redação demonstrativa · Leitura de 2 minutos</p></header>${art()}
      <h2>Uma versão por vez</h2><p>Um patch é publicado para uma edição específica. Em vez de escrever apenas “funciona”, uma ficha separa a versão do patch, a região do jogo-base e o ambiente testado.</p>
      <h2>O que foi realmente observado?</h2><p>Um relato do autor não é um teste da redação. Identificar a fonte e a versão ajuda o leitor a distinguir documentação de observação própria.</p>
      <div class="ds-tags"><span class="ds-tag">Preservação</span><span class="ds-tag">Retro Lab</span></div>
      <p><a class="ds-link" href="${href('home')}">Voltar à capa</a></p></article>
      <aside class="ds-rail"><header class="ds-section-title"><h2>Também na revista</h2></header>${card(samples[1])}${ad(true)}</aside></div>`;
  }
  function catalog() {
    return `<header class="ds-section-title"><h1>Catálogo do Design System</h1></header>
    <p>Estados e componentes de demonstração. Navegue com teclado e confira os dois temas.</p>
    <div class="ds-catalog-grid">
      <section class="ds-box" aria-label="Tokens"><h2>Tokens e tipos</h2>
        <table class="ds-table"><caption>Papéis semânticos</caption><thead><tr><th scope="col">Token</th><th scope="col">Uso</th></tr></thead>
        <tbody><tr><td>--bg</td><td>Página</td></tr><tr><td>--panel</td><td>Superfície</td></tr><tr><td>--action</td><td>Ação e foco</td></tr></tbody></table>
        <p class="ds-meta">Tipografia de metadados</p><span class="ds-badge">Badge</span> <span class="ds-tag">Tag</span>
        <p>Cor sozinha não indica estado. Combine legenda, ícone ou texto.</p>
      </section>
      <section class="ds-box" aria-label="Controles"><h2>Controles</h2><div class="ds-cluster"><button class="ds-button ds-button--primary" id="ds-open">Abrir diálogo</button><button class="ds-button" disabled>Indisponível</button></div>
        <p><label>Busca <input class="ds-input" type="search" placeholder="Nome do projeto"></label></p>
        <p><label><input type="checkbox" id="ds-ad-switch" checked> Mostrar reserva publicitária</label></p>
        <details class="ds-tooltip"><summary>Ajuda de uso</summary><p>Exemplo de instrução disponível por teclado; não depende de hover.</p></details>
        <dialog class="ds-dialog" id="ds-dialog" aria-labelledby="ds-dialog-title"><form method="dialog"><h2 id="ds-dialog-title">Diálogo de exemplo</h2><p>Pode ser fechado com Escape ou pelo botão.</p><button class="ds-button ds-button--primary">Fechar</button></form></dialog>
      </section>
      <section class="ds-box" aria-label="Estados"><h2>Estados</h2>
        <div class="ds-status ds-status--ok"><strong>Salvo</strong><p>Exemplo de sucesso.</p></div>
        <div class="ds-status ds-status--error"><strong>Não foi possível salvar</strong><p>Exemplo de erro recuperável.</p></div>
        <div class="ds-status"><strong>Nenhuma matéria neste filtro</strong><p>Exemplo de estado vazio.</p></div>
        <div class="ds-status" aria-label="Exemplo de carregamento"><strong>Carregando</strong><div class="ds-skeleton" aria-hidden="true"></div></div>
      </section>
    </div>
    <section class="ds-box" aria-label="Abas de exemplo"><h2>Abas e paginação</h2><div class="ds-tabs ds-cluster" role="tablist" aria-label="Conteúdo ilustrativo">
      <button class="ds-button" role="tab" id="ds-tab-news" aria-selected="true" aria-controls="ds-demo-news">Notícias</button>
      <button class="ds-button" role="tab" id="ds-tab-lab" aria-selected="false" aria-controls="ds-demo-lab" tabindex="-1">Retro Lab</button>
      </div><div id="ds-demo-news" role="tabpanel" aria-labelledby="ds-tab-news" tabindex="0"><p>Exemplo de notícias.</p></div>
      <div id="ds-demo-lab" role="tabpanel" aria-labelledby="ds-tab-lab" tabindex="0" hidden><p>Exemplo de catálogo Retro Lab.</p></div>
      <nav class="ds-paging" aria-label="Exemplo de paginação"><button class="ds-button" disabled>Anterior</button><span aria-current="page">Página 1 de 1</span></nav>
    </section>
    <section aria-labelledby="ds-card-types"><header class="ds-section-title"><h2 id="ds-card-types">Cards editoriais</h2></header>
    <div class="ds-editorial-grid">${samples.map(card).join('')}
      ${card(['persona','Persona fictícia','Teca Cartucho','Proposta de personagem de preservação, sem credenciais reais.'])}
      ${card(['game','Jogo fictício','Ilha de Teste','Registro demonstrativo sem jogo comercial associado.'])}
      ${card(['guide','Guia','Como ler a ficha','Instruções editoriais de exemplo; não distribui conteúdo protegido.'])}
    </div></section>
    <section class="ds-box" aria-labelledby="ds-gallery-title"><h2 id="ds-gallery-title">Galeria de exemplo</h2>
      <div class="ds-cluster"><button class="ds-button" type="button" data-shift="-1">Anterior</button>
      <button class="ds-button" type="button" data-shift="1">Próxima</button><span class="ds-meta" id="ds-frame-state" aria-live="polite">1 de 2</span></div>
      <figure class="ds-attachment" data-frame><figcaption>01 · Estudo geométrico original</figcaption></figure>
      <figure class="ds-attachment" data-frame hidden><figcaption>02 · Cartão editorial de demonstração</figcaption></figure>
    </section>
    <section class="ds-box" id="ds-ad-example" aria-label="Exemplos de publicidade">${ad(false)}${ad(true)}</section>`;
  }
  function bindCatalog() {
    const opener = document.querySelector('#ds-open');
    const dialog = document.querySelector('#ds-dialog');
    opener.addEventListener('click', () => dialog.showModal());
    document.querySelector('#ds-ad-switch').addEventListener('change', e => {
      document.querySelector('#ds-ad-example').hidden = !e.currentTarget.checked;
    });
    const frames = [...document.querySelectorAll('[data-frame]')];
    let frame = 0;
    for (const button of document.querySelectorAll('[data-shift]')) {
      button.addEventListener('click', () => {
        frame = (frame + Number(button.dataset.shift) + frames.length) % frames.length;
        frames.forEach((slide, index) => { slide.hidden = index !== frame; });
        document.querySelector('#ds-frame-state').textContent = `${frame + 1} de ${frames.length}`;
      });
    }
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const show = index => tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', i === index ? 'true' : 'false');
      tab.tabIndex = i === index ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = i !== index;
    });
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => show(i));
      tab.addEventListener('keydown', event => {
        const next = event.key === 'ArrowRight' ? (i+1)%tabs.length :
          event.key === 'ArrowLeft' ? (i+tabs.length-1)%tabs.length :
          event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length-1 : null;
        if (next !== null) { event.preventDefault(); show(next); tabs[next].focus(); }
      });
    });
  }
  function render() {
    document.documentElement.dataset.direction = direction;
    dirControl.value = direction;
    pageControl.value = page;
    main.innerHTML = mast() + (page === 'article' ? article() : page === 'catalog' ? catalog() : homepage());
    if (page === 'catalog') bindCatalog();
  }
  dirControl.addEventListener('change', () => { if (Object.hasOwn(ideas, dirControl.value)) direction = dirControl.value; history.replaceState(null, '', href(page)); render(); });
  pageControl.addEventListener('change', () => { if (pages.has(pageControl.value)) page = pageControl.value; history.replaceState(null, '', href(page)); render(); });
  render();
})();
