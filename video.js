(()=>{
window.__vinp=()=>[...document.querySelectorAll('input[type=file]')].filter(i=>i.id!=='dosyal')[0];
window.__btn=re=>__pb().find(b=>re.test(__lab(b)));
window.__vlog=[];window.__V=JSON.parse(localStorage.getItem('noelV')||'{}');
window.__video=async k=>{
 if(__V[k])return k+' zaten';
 for(let i=0;i<6;i++){const x=__btn(/^Remove/);if(!x)break;x.click();await __W(700)}
 const dt=new DataTransfer();dt.items.add(__X[k+'.jpg']);const i=__vinp();i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));
 let ok=false;for(let t=0;t<40;t++){await __W(1000);if(__btn(/^Remove/)&&t>6){ok=true;break}}
 __set(__box(),__D[k].v);await __W(1500);
 const c=__btn(/^Create Video/);const l=c?__lab(c):'yok';
 const good=ok&&/^Create Video 0(\s|$)/.test(l)&&!c.disabled&&!!__btn(/^Model Minimax H3 Fast/)&&!!__btn(/^Output ?15s.720p/)&&[...document.querySelectorAll('button')].some(b=>/^Reference to Video/.test(__lab(b)))&&__box().value===__D[k].v;
 if(!good){const s=k+' NO ref='+ok+' '+l;__vlog.push(s);return s}
 c.click();await __W(6000);__V[k]=Date.now();localStorage.setItem('noelV',JSON.stringify(__V));const s=k+' OK';__vlog.push(s);return s};
window.__vids=()=>{const s=[];[...document.querySelectorAll('video,img,source')].forEach(e=>{const m=((e.currentSrc||e.src||e.poster||'')+' '+(e.poster||'')).match(/\d{17,}_[0-9a-f]{6}/)?.[0];const r=e.getBoundingClientRect();if(m&&r.left>430&&!s.includes(m))s.push(m)});return s};
window.__vb=false;window.__vrun=async ks=>{window.__vb=true;for(const k of ks){let s;try{s=await __video(k)}catch(e){s=k+' ERR '+e.message;__vlog.push(s)}if(!/OK|zaten/.test(s)){__vlog.push('STOP');break}}window.__vb=false};
})()
