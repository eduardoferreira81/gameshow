(function () {
  'use strict';
  const options = new Set(['auto', 'light', 'dark']);
  const binaryTheme = document.documentElement.dataset.gsTheme === 'next-level';
  let current = binaryTheme ? 'dark' : (document.documentElement.dataset.defaultTheme === 'dark' ? 'dark' : 'auto');
  try { const stored = localStorage.getItem('gs-theme'); if (options.has(stored) && (!binaryTheme || stored !== 'auto')) current = stored; } catch {}
  function paint() {
    if (current === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = current;
    document.querySelectorAll('[data-theme-choice]').forEach(button =>
      button.setAttribute('aria-pressed', String(button.dataset.themeChoice === current)));
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const light = current === 'light';
      button.setAttribute('aria-pressed', String(light));
      button.setAttribute('aria-label', light ? 'Mudar para tema escuro' : 'Mudar para tema claro');
      button.title = light ? 'Tema escuro' : 'Tema claro';
    });
    document.querySelectorAll('[data-theme-select]').forEach(select => { select.value = current; });
  }
  function choose(value) {
    if (!options.has(value)) return;
    current = value;
    try { localStorage.setItem('gs-theme', current); } catch {}
    paint();
  }
  paint();
  document.addEventListener('DOMContentLoaded', () => {
    paint();
    for (const select of document.querySelectorAll('[data-theme-select]')) {
      select.addEventListener('change', () => choose(select.value));
    }
    for (const button of document.querySelectorAll('[data-theme-choice]')) {
      button.addEventListener('click', () => {
        choose(button.dataset.themeChoice);
        const panel = button.closest('details');
        if (panel) { panel.open = false; panel.querySelector('summary').focus(); }
      });
    }
    for (const button of document.querySelectorAll('[data-theme-toggle]')) {
      button.addEventListener('click', () => choose(current === 'light' ? 'dark' : 'light'));
    }
    const panels = [...document.querySelectorAll('.gs-theme-menu, .gs-mobile-menu')];
    for (const panel of panels) {
      panel.addEventListener('toggle', () => {
        if (panel.open) for (const other of panels) if (other !== panel) other.open = false;
      });
      panel.addEventListener('keydown', e => {
        if (e.key === 'Escape' && panel.open) { panel.open = false; panel.querySelector('summary').focus(); }
      });
    }
    document.addEventListener('click', e => {
      for (const panel of panels) if (panel.open && !panel.contains(e.target)) panel.open = false;
    });
  });
})();
