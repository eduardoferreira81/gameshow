(() => {
  let serial = 0;
  let dismissOpen;
  const syncControls = new WeakMap();
  function enhance(native) {
    if (native.dataset.gsEnhanced) return;
    // Deliberately leave advanced or validated inputs with their native UI.
    if (native.multiple || native.size > 1 || native.required || native.querySelector('optgroup') || !native.options.length) return;
    const label = native.labels?.[0];
    const nested = label?.contains(native);
    const labelText = native.getAttribute('aria-label') || (nested
      ? ([...label.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() || label.querySelector('span')?.textContent.trim())
      : label?.textContent.trim());
    if (!labelText) return;

    const id = `gs-select-list-${++serial}`;
    const wrapper = document.createElement('span');
    wrapper.className = 'gs-choice';
    const trigger = document.createElement('span');
    trigger.className = 'gs-choice__trigger';
    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-label', labelText);
    trigger.setAttribute('aria-controls', id);
    trigger.setAttribute('aria-expanded', 'false');
    const text = document.createElement('span');
    text.className = 'gs-choice__value';
    trigger.append(text);
    const list = document.createElement('span');
    list.className = 'gs-choice__list';
    list.id = id;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', labelText);
    list.hidden = true;

    let options = [], entries = [], available = [];
    function rebuild() {
    options = Array.from(native.options);
    list.replaceChildren();
    entries = options.map((option, index) => {
      const entry = document.createElement('span');
      entry.className = 'gs-choice__option';
      entry.id = `${id}-${index}`;
      entry.setAttribute('role', 'option');
      if (option.disabled) entry.setAttribute('aria-disabled', 'true');
      entry.textContent = option.label;
      list.append(entry);
      return entry;
    });
    available = options.flatMap((option,index) => option.disabled ? [] : [index]);
    }
    rebuild();
    let active = -1;
    let prefix = '';
    let lastTyped = 0;
    function sync() {
      text.textContent = options[native.selectedIndex]?.label ?? '';
      entries.forEach((entry,i) => entry.setAttribute('aria-selected', String(i === native.selectedIndex)));
      const disabled = native.matches(':disabled') || !available.length;
      trigger.tabIndex = disabled ? -1 : 0;
      if (disabled) trigger.setAttribute('aria-disabled','true');
      else trigger.removeAttribute('aria-disabled');
    }
    function focusOption(index) {
      entries[active]?.classList.remove('is-current');
      active = index;
      if (index < 0) { trigger.removeAttribute('aria-activedescendant'); return; }
      const entry = entries[index];
      entry.classList.add('is-current');
      trigger.setAttribute('aria-activedescendant', entry.id);
      const top = entry.offsetTop;
      if (top < list.scrollTop) list.scrollTop = top;
      if (top + entry.offsetHeight > list.scrollTop + list.clientHeight)
        list.scrollTop = top + entry.offsetHeight - list.clientHeight;
    }
    function close() {
      list.hidden = true;
      trigger.setAttribute('aria-expanded','false');
      focusOption(-1);
      prefix = '';
      document.removeEventListener('pointerdown',outside);
      window.removeEventListener('resize',place);
      if (dismissOpen === close) dismissOpen = undefined;
    }
    function outside(event) { if (!wrapper.contains(event.target)) close(); }
    function place() {
      const bounds = trigger.getBoundingClientRect();
      const viewport = window.visualViewport;
      const above = bounds.top - (viewport?.offsetTop ?? 0);
      const below = (viewport?.height ?? window.innerHeight) + (viewport?.offsetTop ?? 0) - bounds.bottom;
      wrapper.classList.toggle('gs-choice--up', list.offsetHeight > below && above > below);
    }
    function open(index = native.selectedIndex) {
      if (native.matches(':disabled') || !available.length) return;
      dismissOpen?.();
      sync();
      list.hidden = false;
      trigger.setAttribute('aria-expanded','true');
      place();
      focusOption(available.includes(index) ? index : available[0]);
      dismissOpen = close;
      document.addEventListener('pointerdown',outside);
      window.addEventListener('resize',place);
    }
    function choose(index) {
      if (!available.includes(index) || native.matches(':disabled')) { close(); return; }
      const changed = index !== native.selectedIndex;
      native.selectedIndex = index;
      sync();
      close();
      if (changed) {
        native.dispatchEvent(new Event('input', {bubbles:true}));
        native.dispatchEvent(new Event('change', {bubbles:true}));
      }
    }
    trigger.addEventListener('click', () => {
      if (trigger.tabIndex < 0) return;
      trigger.focus();
      if (list.hidden) open(); else close();
    });
    trigger.addEventListener('blur', close);
    list.addEventListener('mousedown', event => event.preventDefault());
    list.addEventListener('click', event => {
      const index = entries.indexOf(event.target);
      if (available.includes(index)) { trigger.focus(); choose(index); }
    });
    trigger.addEventListener('keydown', event => {
      const key = event.key;
      if (trigger.tabIndex < 0 || event.ctrlKey || event.metaKey || event.isComposing) return;
      const expanded = !list.hidden;
      const step = direction => available[Math.min(available.length-1,Math.max(0,available.indexOf(active)+direction))];
      const consume = () => event.preventDefault();
      if (key === 'Escape' && expanded) { consume(); event.stopPropagation(); close(); }
      else if (key === 'Tab') { if (expanded) choose(active); }
      else if (key === 'Enter' || key === ' ') { consume(); if (expanded) choose(active); else open(); }
      else if (key === 'ArrowDown' || key === 'ArrowUp') {
        consume();
        if (!expanded) open(key === 'ArrowUp' ? available.at(-1) : native.selectedIndex);
        else if (event.altKey && key === 'ArrowUp') choose(active);
        else focusOption(step(key === 'ArrowDown' ? 1 : -1));
      } else if (key === 'Home' || key === 'End') {
        consume();
        const index = key === 'Home' ? available[0] : available.at(-1);
        if (expanded) focusOption(index); else open(index);
      } else if (key.length === 1 && !event.altKey) {
        consume();
        const now = Date.now();
        const normalize = value => value.toLocaleLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
        const char = normalize(key);
        if (now - lastTyped > 700) prefix = '';
        const matches = (index, pattern) => normalize(options[index].label).startsWith(pattern);
        const repeated = prefix.length === 1 && prefix === char;
        prefix = repeated ? char : prefix + char;
        lastTyped = now;
        const start = available.indexOf(expanded ? active : native.selectedIndex);
        const candidates = prefix.length === 1 ? [...available.slice(start+1), ...available.slice(0,start+1)] : available;
        const match = candidates.find(index => matches(index,prefix));
        if (match !== undefined) { if (expanded) focusOption(match); else open(match); }
      }
    });
    native.addEventListener('change', sync);
    native.form?.addEventListener('reset', () => setTimeout(sync,0));
    window.addEventListener('pageshow', sync);
    // The native select is still successful in form submission. It is hidden
    // only after the replacement and all its interaction handlers are ready.
    wrapper.append(trigger,list);
    native.after(wrapper);
    native.dataset.gsEnhanced = 'true';
    syncControls.set(native, sync);
    native.hidden = true;
    sync();
    new MutationObserver(() => { close(); rebuild(); sync(); }).observe(native,
      {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['disabled','label','selected']});
  }
  document.querySelectorAll('select[data-gs-select]').forEach(enhance);
  if (document.body.classList.contains('newsroom')) {
    const scan = root => {
      if (root.nodeType !== 1) return;
      if (root.matches('select')) enhance(root);
      root.querySelectorAll('select').forEach(enhance);
    };
    scan(document.body);
    document.addEventListener('change', () => queueMicrotask(() => {
      document.querySelectorAll('select[data-gs-enhanced]').forEach(select => syncControls.get(select)?.());
    }), true);
    new MutationObserver(records => {
      for (const record of records) for (const added of record.addedNodes) scan(added);
    }).observe(document.body, {childList:true, subtree:true});
  }
})();
