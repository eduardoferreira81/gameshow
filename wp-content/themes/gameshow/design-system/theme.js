(function () {
  'use strict';
  const names = new Set(['auto', 'light', 'dark']);
  let fallback = 'auto';
  try { fallback = localStorage.getItem('gs-theme') || 'auto'; } catch {}
  function apply(value) {
    if (value === 'light' || value === 'dark') document.documentElement.dataset.theme = value;
    else document.documentElement.removeAttribute('data-theme');
  }
  // Loaded synchronously before style sheets; no initial opposite-color paint.
  apply(fallback);
  document.addEventListener('DOMContentLoaded', function () {
    for (const control of document.querySelectorAll('[data-theme-select]')) {
      control.value = names.has(fallback) ? fallback : 'auto';
      control.addEventListener('change', () => {
        if (!names.has(control.value)) return;
        apply(control.value);
        try { localStorage.setItem('gs-theme', control.value); } catch {}
      });
    }
  });
})();
