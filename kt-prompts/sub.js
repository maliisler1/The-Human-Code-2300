(function(){
let sl=ms=>new Promise(r=>setTimeout(r,ms));
try{ const wk=new Worker(URL.createObjectURL(new Blob(["onmessage=e=>setTimeout(()=>postMessage(e.data.id),e.data.ms)"],{type:'text/javascript'}))); const pend={}; let cnt=0; wk.onmessage=e=>{ const f=pend[e.data]; delete pend[e.data]; if(f) f(); }; sl=ms=>new Promise(r=>{ const id=++cnt; pend[id]=r; wk.postMessage({id,ms}); }); window.__wk=true; }catch(e){ window.__wk=false; }
window.__net=window.__net||[]; window.__log3=window.__log3||[]; window.__fail=window.__fail||[];
if(!window.__hook7){ window.__hook7=true;
 const of=window.fetch; window.fetch=async function(...a){ const u=(typeof a[0]==='string'?a[0]:a[0]&&a[0].url)||''; const r=await of.apply(this,a); if(/animated-image\/create/.test(u)){ try{ window.__net.push({s:r.status,b:(await r.clone().text()).slice(0,1500)}); }catch(e){} } return r; };
 const oo=XMLHttpRequest.prototype.open, os=XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.open=function(m,u){this.__u5=String(u);return oo.apply(this,arguments)}; XMLHttpRequest.prototype.send=function(b){ if(/animated-image\/create/.test(this.__u5)) this.addEventListener('loadend',()=>{window.__net.push({s:this.status,b:String(this.responseText||'').slice(0,1500)})}); return os.apply(this,arguments)};
 const oc=HTMLInputElement.prototype.click; HTMLInputElement.prototype.click=function(){ if(this.type==='file') return; return oc.call(this); };
}
const slot=()=>[...document.querySelectorAll('small')].find(e=>/Add a start frame/i.test(e.textContent));
const isCreate=(r)=>/"data":\{/.test(r.b)||/"data":null/.test(r.b);
const BASE='https://raw.githubusercontent.com/maliisler1/the-human-code-2300/kt-yuz/';
const store=()=>{ try{return JSON.parse(localStorage.getItem('ktdone')||'{}')}catch(e){return {}} };
const put=(n,id)=>{ const s=store(); s[n]=id; localStorage.setItem('ktdone',JSON.stringify(s)); };
window.__done=()=>store();
const btnf=()=>[...document.querySelectorAll('button')].find(e=>/Create Video/.test(e.textContent)&&/0\s*150/.test(e.textContent.replace(/\s+/g,' ')));
const clickCreate=async(n,maxTry)=>{ for(let tr=0;tr<maxTry;tr++){ const btn=btnf(); if(!btn){window.__log3.push('NOBTN '+n);return false;} const k=window.__net.length; btn.click(); for(let w=0;w<30;w++){ await sl(500); if(window.__net.slice(k).some(isCreate)) break; } const r=window.__net.slice(k).filter(isCreate).pop(); const id=r&&(r.b.match(/"id":"(\d{15,})"/)||[])[1]; if(id){ put(n,id); window.__log3.push('ok '+n+' '+id.slice(-6)+' '+new Date().toISOString().slice(14,19)); return true;} window.__log3.push('rej '+n+' '+(r?'null':'none')); await sl(15000);} return false; };
window.__f2v4=async(L)=>{ const S=store();
 if(!slot()){ if(btnf()){ const ok=await clickCreate('dup'+Date.now(),20); for(let i=0;i<60&&!slot();i++) await sl(1000); await sl(1500);} }
 for(const [n,path,P] of L){ if(S[n]||store()[n]) continue; try{
  let s=slot(); if(!s){window.__log3.push('NOSLOT '+n);return;}
  s.parentElement.click(); await sl(800);
  const inp=document.querySelector('input[type=file]'); if(!inp){window.__log3.push('NOINPUT '+n);return;}
  const b=await (await fetch(BASE+path+'?cb='+Math.random())).blob();
  const dt=new DataTransfer(); dt.items.add(new File([b],n+'.jpg',{type:'image/jpeg'})); inp.files=dt.files; inp.dispatchEvent(new Event('change',{bubbles:true}));
  for(let i=0;i<60&&slot();i++) await sl(500); await sl(1000);
  const ta=document.querySelector('textarea'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(ta,P); ta.dispatchEvent(new Event('input',{bubbles:true})); await sl(900);
  if(!/Minimax H3 Fast/.test(document.body.innerText)){window.__log3.push('MODEL? '+n);return;}
  const ok=await clickCreate(n,40); if(!ok){window.__fail.push(n); window.__log3.push('STOP '+n); return;}
  for(let i=0;i<60&&!slot();i++) await sl(1000); await sl(1500);
 }catch(e){window.__log3.push('ERR '+n+' '+e.message);return;} } window.__log3.push('done'); };
window.__runS2=async()=>{ const J=await (await fetch(BASE+'kt-prompts/s2.json?cb='+Math.random())).json(); return window.__f2v4(Object.keys(J).map(n=>[n,J[n][0],J[n][1]])); };
window.__runDF=async(names)=>{ const J=await (await fetch(BASE+'kt-prompts/f2v.json?cb='+Math.random())).json(); return window.__f2v4((names||Object.keys(J)).map(n=>[n,J[n][0],J[n][1]])); };
return 'sub ok';
})()
