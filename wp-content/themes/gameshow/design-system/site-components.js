'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GSComponents=api;})(typeof window==='undefined'?globalThis:window,()=>{
 const defaults=()=>({radius:2,border:1,shadow:12,padding:16,titleSize:16,metaSize:13,lightHeader:'#272054',lightInk:'#17213d',lightSurface:'#ffffff',lightBorder:'#cfcaef'});
 const ranges={radius:[0,20],border:[0,3],shadow:[0,24],padding:[8,32],titleSize:[14,24],metaSize:[11,18]};
 const colors=['lightHeader','lightInk','lightSurface','lightBorder'];
 function valid(p){return !!p&&Object.keys(p).length===10&&Object.entries(ranges).every(([k,[a,b]])=>Number.isInteger(p[k])&&p[k]>=a&&p[k]<=b)&&colors.every(k=>typeof p[k]==='string'&&/^#[0-9a-f]{6}$/i.test(p[k]));}
 function css(p){if(!valid(p))p=defaults();return ':root:is([data-gs-theme="next-level"],[data-gs-concept]){--gs-card-radius:'+p.radius+'px;--gs-card-border:'+p.border+'px;--gs-card-shadow:0 4px '+p.shadow+'px #14153924;--gs-card-padding:'+p.padding+'px;--gs-card-title:'+p.titleSize+'px;--gs-card-meta:'+p.metaSize+'px;}\n:root[data-gs-theme="next-level"][data-theme="light"]{--gs-light-header:'+p.lightHeader+';--nl-light-shell:linear-gradient(105deg,'+p.lightHeader+',#302166);--gs-light-ink:'+p.lightInk+';--gs-light-surface:'+p.lightSurface+';--gs-light-border:'+p.lightBorder+';}\n@media(prefers-color-scheme:light){:root[data-gs-theme="next-level"]:not([data-theme]){--gs-light-header:'+p.lightHeader+';--nl-light-shell:linear-gradient(105deg,'+p.lightHeader+',#302166);--gs-light-ink:'+p.lightInk+';--gs-light-surface:'+p.lightSurface+';--gs-light-border:'+p.lightBorder+';}}';}
 return {defaults,ranges,colors,valid,css};
});


