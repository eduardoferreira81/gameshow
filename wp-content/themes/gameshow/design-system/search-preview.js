'use strict';
(async function () {
  const query = new URL(location.href).searchParams.get('q') || '';
  const form = document.querySelector('#q');
  const results = document.querySelector('#search-results');
  const status = document.querySelector('#search-status');
  if (!form || !results || !status) return;
  form.value = query;
  if (!query.trim()) { status.textContent = 'Digite um termo para consultar a prévia.'; return; }
  const plain = (source) => source.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{Diacritic}/gu, '');
  try {
    const response = await fetch('/review-preview/search.json');
    if (!response.ok) throw new Error('Catalogue unavailable');
    const data = await response.json();
    const matches = data.filter(row => plain(row.title+' '+row.kind).includes(plain(query.trim())));
    status.textContent = `${matches.length} resultado(s) de demonstração.`;
    for (const row of matches) {
      if (!/^\/(?:materias|redacao)\/[a-z0-9-]+\/$/.test(row.href)) continue;
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href=row.href;
      link.textContent=row.title+' · '+row.kind;
      item.append(link);
      results.append(item);
    }
  } catch { status.textContent = 'A busca está indisponível no momento.'; }
})();
