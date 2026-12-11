(()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));window.__log=window.__log||[];window.__SUB=window.__SUB||[];window.__R2=window.__R2||{};
if(!window.__hk2){window.__hk2=true;const eat=t=>{try{const j=JSON.parse(t);const a=(j.data&&(j.data.data||j.data.list||j.data))||[];if(Array.isArray(a))a.forEach(it=>{if(it&&it.id){const p=it.image2videoPrompt||'';window.__R2[it.id]={s:it.status,v:it.videoUrl||'',k:p.slice(-170),h:p.length+':'+p.slice(0,60)}}})}catch(e){}};
const of=window.fetch;window.fetch=async function(...a){const u=(typeof a[0]==='string'?a[0]:a[0]&&a[0].url)||'';const r=await of.apply(this,a);if(/animated-image\/query/.test(u)){try{eat(await r.clone().text())}catch(e){}}return r};
const oo=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u){this.__uq=String(u);return oo.apply(this,arguments)};const os=XMLHttpRequest.prototype.send;XMLHttpRequest.prototype.send=function(b){if(/animated-image\/query/.test(this.__uq||''))this.addEventListener('loadend',()=>eat(String(this.responseText||'')));return os.apply(this,arguments)};
const oc=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file'){window.__fi=this;return}return oc.apply(this,arguments)}}
window.__base=BigInt(Date.UTC(2026,11,11,6,50,0))<<22n;
const RB='https://raw.githubusercontent.com/maliisler1/the-human-code-2300/';
window.__loadP=async(sha)=>{const R=RB+sha+'/lx/';window.__P3=await (await fetch(R+'plan.json')).json();window.__M3=await (await fetch(R+'rmap.json')).json();window.__T3={};Object.keys(window.__P3).forEach(n=>{if(/^r\d/.test(n))window.__T3[window.__P3[n].slice(-170)]=(window.__T3[window.__P3[n].slice(-170)]||[]).concat(n)});return Object.keys(window.__P3).filter(n=>/^r\d/.test(n)).length};
window.__res=(names)=>{const best={};Object.entries(window.__R2).forEach(([id,a])=>{if(BigInt(id)<window.__base)return;const ns=window.__T3[a.k];if(!ns)return;ns.forEach(n=>{if(!best[n]||BigInt(id)>BigInt(best[n].id))best[n]={id,a}})});return names.map(n=>{const b=best[n];if(!b)return n+'(none)';return b.a.v?n+'='+b.a.v.split('/').pop().replace('.mp4',''):n+'(P'+b.a.s+')'}).join(' ')};
window.__all=()=>Object.entries(window.__R2).filter(([id])=>BigInt(id)>=window.__base&&window.__T3&&window.__T3[window.__R2[id].k]).map(([id,a])=>id+' '+window.__T3[a.k].join('/')+' '+(a.v?a.v.split('/').pop().replace('.mp4',''):'P'+a.s)+' '+a.h.slice(0,40));
const hasAdd=()=>[...document.querySelectorAll('small')].some(e=>/Add a start frame/.test(e.textContent));
const st=()=>{const b=[...document.querySelectorAll('button')].find(b=>/^Create Video/.test(b.innerText.trim()));const m=((document.body.innerText.match(/Model\s*\n\s*[^\n]+/)||['?'])[0]).replace(/\n/g,' ');return{b,btn:b?b.innerText.trim().replace(/\s+/g,' '):'none',m}};
window.__go3=async(names,sha)=>{const R=RB+sha+'/lx/';const P=await (await fetch(R+'plan.json')).json();const M=await (await fetch(R+'rmap.json')).json();
for(const n of names){let ok=false;
for(let t=1;t<=3&&!ok;t++){const s=st();if(!/H3 Fast/.test(s.m)){window.__log.push('ABORT model '+n+' '+s.m);return false}
const rm=document.querySelector('.toolbox-video-frame-remove');if(rm){rm.click();await sl(800)}
window.__fi=null;const ub=document.querySelector('button.toolbox-video-frame-upload');if(!ub){window.__log.push('NOUB '+n);await sl(1500);continue}ub.click();await sl(600);if(!window.__fi){window.__log.push('NOFI '+n);continue}
const bl=await (await fetch(R+'refs/'+M[n]+'.jpg')).blob();const dt=new DataTransfer();dt.items.add(new File([bl],M[n]+'.jpg',{type:'image/jpeg'}));window.__fi.files=dt.files;window.__fi.dispatchEvent(new Event('change',{bubbles:true}));
let att=false;for(let i=0;i<24;i++){await sl(500);if(document.querySelector('.toolbox-video-frame-remove')&&!hasAdd()){att=true;break}}
if(!att){window.__log.push('NOATT '+n+' t'+t+' rm'+!!document.querySelector('.toolbox-video-frame-remove')+' add'+hasAdd()+' bl'+bl.size);continue}
const ta=document.querySelector('textarea');Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,P[n]);ta.dispatchEvent(new Event('input',{bubbles:true}));await sl(900);
const s2=st();if(!/^Create Video 0( \d+)?$/.test(s2.btn)){window.__log.push('ABORT2 '+n+' '+s2.btn);return false}
s2.b.click();for(let i=0;i<30;i++){await sl(500);if(hasAdd()){ok=true;break}}
window.__log.push((ok?'sub ':'FAILSUB ')+n+' try'+t+' '+new Date().toISOString().slice(11,19));if(ok)window.__SUB.push(n)}
if(!ok){window.__log.push('GIVEUP '+n);return false}await sl(3000)}
window.__log.push('done');return true};
return 'ok'})()
