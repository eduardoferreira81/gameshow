(function () {
  'use strict';
  const storage = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };
  const locales = new Set(['pt-BR', 'en', 'es']);
  const url = new URL(location.href);
  const explicitLocale = url.searchParams.get('lang');
  if (locales.has(explicitLocale)) storage.set('gs-locale', explicitLocale);
  else {
    const savedLocale = storage.get('gs-locale');
    if (locales.has(savedLocale) && savedLocale !== 'pt-BR') {
      url.searchParams.set('lang', savedLocale);
      location.replace(url.pathname + url.search + url.hash);
      return;
    }
  }

  function initDirectoryView() {
    const main = document.querySelector('main[data-directory-display]');
    const controls = [...document.querySelectorAll('[data-display-choice]')];
    if (!main || !controls.length) return;
    const valid = value => value === 'list' || value === 'grid';
    const saved = storage.get('gs-directory-view');
    const current = valid(saved) ? saved : (valid(main.dataset.directoryDisplay) ? main.dataset.directoryDisplay : 'list');
    function apply(value) {
      if (!valid(value)) return;
      main.dataset.directoryDisplay = value;
      controls.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.displayChoice === value)));
      storage.set('gs-directory-view', value);
    }
    apply(current);
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-display-choice]');
      if (button && controls.includes(button)) apply(button.dataset.displayChoice);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDirectoryView, {once:true});
  else initDirectoryView();
})();
