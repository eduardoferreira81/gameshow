// Upgrade the approved bundle's legacy buttons without changing their event hooks.
// The selected state is deliberately CSS-driven: the bundle updates aria-pressed.
export function normalizePublicControls(html) {
  return html.replace(/<button\b([^>]*\b(?:data-type-choice|data-console-view)="[^"]+"[^>]*)>([\s\S]*?)<\/button>/gi,
    (markup,attrs,content)=>{
      if(/\bclass="[^"]*\bds-action\b/.test(attrs))return markup;
      const classAttr=/\bclass="([^"]*)"/;
      attrs=classAttr.test(attrs)?attrs.replace(classAttr,'class="$1 ds-action"'):attrs+' class="ds-action"';
      return '<button'+attrs+' data-size="sm" data-variant="neutral" data-ds-toggle="true"><span class="ds-action__content">'+content+'</span></button>';
    });
}
