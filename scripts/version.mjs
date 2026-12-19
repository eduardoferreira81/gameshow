import {buildInfo} from '../server/build-info.mjs';
const info=buildInfo();
console.log(JSON.stringify(info,null,2));
