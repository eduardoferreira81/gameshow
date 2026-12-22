import React from 'react';
export function CompanyBadge({maker,year,generation}){
 if(!maker)return null;
 return React.createElement('span',{className:'gs-company-badge','data-company':String(maker).toLowerCase()},
  React.createElement('span',{className:'gs-company-badge__name'},maker),
  (year||generation)&&React.createElement('span',{className:'gs-company-badge__meta'},[year,generation].filter(Boolean).join(' · ')));
}
