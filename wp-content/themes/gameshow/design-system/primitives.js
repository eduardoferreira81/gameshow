'use strict';
// The SSR fallback is a list of section links with every panel visible.
// Add ARIA roles only once browser interaction is attached.
for (const root of document.querySelectorAll('[data-ds-tabs]')) {
  const tablist=root.querySelector('[data-ds-tabs-list]');
  const tabs=Array.from(tablist.querySelectorAll('[data-ds-tab]'));
  const panelByTab=new Map(tabs.map(tab=>[tab,document.getElementById(tab.hash.slice(1))]));
  if (!tabs.length || Array.from(panelByTab.values()).some(panel=>!panel||!root.contains(panel))) continue;
  tablist.setAttribute('role','tablist');
  tablist.setAttribute('aria-label',tablist.dataset.dsLabel);
  function select(index, focus=false) {
    tabs.forEach((tab,i)=>{
      const selected=i===index;
      tab.tabIndex=selected?0:-1;
      tab.setAttribute('aria-selected',String(selected));
      panelByTab.get(tab).hidden=!selected;
    });
    if(focus)tabs[index].focus();
  }
  tabs.forEach((tab,index)=>{
    const panel=panelByTab.get(tab);
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panel.id);
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    panel.tabIndex=0;
    tab.addEventListener('click',event=>{event.preventDefault();select(index);});
    tab.addEventListener('keydown',event=>{
      let destination;
      if(event.key==='ArrowLeft')destination=(index+tabs.length-1)%tabs.length;
      else if(event.key==='ArrowRight')destination=(index+1)%tabs.length;
      else if(event.key==='Home')destination=0;
      else if(event.key==='End')destination=tabs.length-1;
      else if(event.key===' ')destination=index;
      else return;
      event.preventDefault();select(destination,true);
    });
  });
  const initial=tabs.findIndex(tab=>tab.hash===location.hash);
  select(Math.max(0,initial));
}
for (const trigger of document.querySelectorAll('[data-ds-open-dialog]')) {
  const target=document.getElementById(trigger.dataset.dsOpenDialog);
  if (!(target instanceof HTMLDialogElement)) continue;
  trigger.hidden=false;
  trigger.addEventListener('click',()=>{if(!target.open)target.showModal();});
  target.addEventListener('close',()=>{if(document.activeElement===document.body)trigger.focus();});
}
for (const button of document.querySelectorAll('.ds-tooltip > button')) {
  button.addEventListener('keydown',event=>{
    if(event.key==='Escape')button.parentElement.classList.add('ds-tooltip-dismissed');
  });
  button.addEventListener('blur',()=>button.parentElement.classList.remove('ds-tooltip-dismissed'));
}
