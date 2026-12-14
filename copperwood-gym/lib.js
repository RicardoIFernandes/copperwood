import {api,reset} from './api.js';
export {api,reset};
// Small base with no dependencies. html`` escapes everything; only raw() lets ready HTML through.
export class Raw{constructor(s){this.s=s}toString(){return this.s}}
export const raw=s=>new Raw(s);
const E={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const out=v=>v==null||v===false?'':Array.isArray(v)?v.map(out).join(''):v instanceof Raw?v.s:String(v).replace(/[&<>"']/g,c=>E[c]);
export const html=(t,...v)=>new Raw(t.reduce((a,s,i)=>a+s+(i<v.length?out(v[i]):''),''));
export const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
let tt;export function toast(m,bad){let t=$('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}
  (document.querySelector('dialog[open]')||document.body).append(t);t.textContent=m;t.className='toast on'+(bad?' bad':'');clearTimeout(tt);tt=setTimeout(()=>t.className='toast',bad?6000:3000)}
export const money=c=>((c||0)/100).toLocaleString('en-US',{style:'currency',currency:'USD'});
export const cents=v=>Math.round(parseFloat(String(v??'').replace(/[^\d.]/g,''))*100)||0;
export const mdy=s=>{if(!s)return'';const [y,m,d]=s.slice(0,10).split('-');return `${+m}/${+d}/${y}`};
export const md=s=>s?mdy(s).split('/').slice(0,2).join('/'):'';
export const clock=t=>{if(!t)return'';let [h,m]=t.split(':').map(Number);const p=h<12?'AM':'PM';h=h%12||12;return `${h}:${String(m).padStart(2,0)} ${p}`};
export const when=t=>new Date(t*1000).toLocaleString('en-US',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'});
export const ago=t=>{const s=Date.now()/1000-t;return s<90?'now':s<3600?`${s/60|0} min`:s<86400?`${s/3600|0} h`:`${s/86400|0} d`};
export const phone=p=>{const m=/^1?(\d{3})(\d{3})(\d{4})$/.exec(String(p||'').replace(/\D/g,''));return m?`(${m[1]}) ${m[2]}-${m[3]}`:p||''};
export const formData=f=>Object.fromEntries([...f.elements].filter(e=>e.name).map(e=>[e.name,e.type==='checkbox'?e.checked:e.value]));
export async function busy(btn,fn){if(btn?.disabled)return;if(btn)btn.disabled=true;try{return await fn()}catch(e){toast(e.message,true)}finally{if(btn)btn.disabled=false}}
export const pic=id=>`/api/documents/${id}/thumb`;
export const ava=(id,name,c='')=>id?html`<img class="ava ${c}" src="${pic(id)}" alt="">`:html`<span class="ava ${c}" aria-hidden="true">${(name||'?').trim()[0]?.toUpperCase()}</span>`;
export const longDay=s=>new Date(s+'T12:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
export const firstName=s=>(s||'').trim().split(' ')[0]||'';
export const yrs=n=>n==null?'':`${n} yr${n===1?'':'s'}`;
