// One-time migration data for the existing platform-tag palette.
// The CMS importer writes these values into company-tag-* settings records.
// Public rendering reads those records; this file is not used for styling at runtime.
export const legacyCompanyTagColors={
  sony:{title:'Sony',tagStyle:{base:'#2454a2',accent:'#a6c5ff'}},
  microsoft:{title:'Microsoft',tagStyle:{base:'#237c32',accent:'#91df91'}},
  nintendo:{title:'Nintendo',tagStyle:{base:'#b82030',accent:'#ff9aa4'}},
  sega:{title:'Sega',tagStyle:{base:'#0077b6',accent:'#81d4fa'}},
  atari:{title:'Atari',tagStyle:{base:'#8a4b2d',accent:'#dfad92'}}
};
export const legacyGenericTagColors=[
  {slug:'pc',title:'PC',tagStyle:{base:'#4c477b',accent:'#c6b8ff'}}
];
export const neutralCompanyTagStyle={base:'#46536d',accent:'#bdccec'};
