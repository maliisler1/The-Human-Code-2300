(async()=>{const U='https://raw.githubusercontent.com/maliisler1/The-Human-Code-2300/gecici-noel/';window.__X={};
window.__al=async n=>{for(const x of n){if(__X[x])continue;const r=await fetch(U+x+'?t='+Date.now());if(!r.ok)throw Error(x+' '+r.status);__X[x]=new File([await r.blob()],x,{type:'image/jpeg'})}return Object.keys(__X).length};
window.__D=await(await fetch(U+'sahneler.json?t='+Date.now())).json();
for(const f of ['yardimci.js','video.js'])(0,eval)(await(await fetch(U+f+'?t='+Date.now())).text());
const st=window.__still;window.__still=async k=>{await __al(__D[k].r);return st(k)};
return 'ok '+Object.keys(__D).length})()