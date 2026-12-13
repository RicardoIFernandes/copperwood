import {api,reset,pic,tagPic,quotePic} from './api.js';
export {api,reset,pic,tagPic,quotePic};
// Pequena base sem dependências. html`` escapa tudo; só raw() passa HTML pronto.
export class Raw{constructor(s){this.s=s}toString(){return this.s}}
export const raw=s=>new Raw(s);
const E={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const out=v=>v==null||v===false?'':Array.isArray(v)?v.map(out).join(''):v instanceof Raw?v.s:String(v).replace(/[&<>"']/g,c=>E[c]);
export const html=(t,...v)=>new Raw(t.reduce((a,s,i)=>a+s+(i<v.length?out(v[i]):''),''));
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let tt;export function toast(m,bad){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}
  (document.querySelector('dialog[open]')||document.body).append(t);t.textContent=m;t.className='toast on'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.className='toast',bad?6000:3000)}
export const money=c=>(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export const cents=v=>{v=String(v).replace(/[^\d,.]/g,'');if(v.includes(','))v=v.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(v))v=v.replace(/\./g,'');return Math.round(parseFloat(v)*100)||0};
export const dmy=s=>s?s.slice(0,10).split('-').reverse().join('/'):'';
export const when=t=>new Date(t*1000).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
export const ago=t=>{const s=Date.now()/1000-t;return s<90?'agora':s<3600?`${s/60|0} min`:s<86400?`${s/3600|0} h`:`${s/86400|0} d`};
export const phone=p=>{const m=/^55(\d\d)(\d{4,5})(\d{4})$/.exec(p||'');return m?`(${m[1]}) ${m[2]}-${m[3]}`:p||''};
export const doc=v=>{const d=(v||'').toUpperCase().replace(/[^0-9A-Z]/g,'');return d.length===11?d.replace(/(...)(...)(...)(..)/,'$1.$2.$3-$4'):d.length===14?d.replace(/(..)(...)(...)(....)(..)/,'$1.$2.$3/$4-$5'):v||''};
export const formData=f=>Object.fromEntries([...f.elements].filter(e=>e.name).map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]));
export async function busy(btn,fn){if(btn?.disabled)return;if(btn)btn.disabled=true;try{return await fn()}catch(e){toast(e.message,true)}finally{if(btn)btn.disabled=false}}
export const ava=(id,name,c='')=>id?html`<img class="ava ${c}" src="${pic(id)}" alt="">`:html`<span class="ava ${c}" aria-hidden="true">${(name||'?').trim()[0]?.toUpperCase()}</span>`;
export const age=b=>{if(!b)return'';const a=new Date(b+'T12:00'),n=new Date();let m=(n.getFullYear()-a.getFullYear())*12+n.getMonth()-a.getMonth();if(n.getDate()<a.getDate())m--;return m<1?'menos de 1 mês':m<12?`${m} ${m>1?'meses':'mês'}`:`${m/12|0} ano${m>=24?'s':''}`};
export const kg=g=>g==null?'':g<1000?`${g} g`:`${(g/1000).toLocaleString('pt-BR',{maximumFractionDigits:2})} kg`;
export const longDay=s=>new Date(s+'T12:00').toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'});
export const safeName=s=>(s||'').split(' ').filter(x=>!/^dra?\.?$/i.test(x))[0]||'';
