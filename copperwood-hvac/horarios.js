import {html,$,$$,clock} from './lib.js';
// Day and time picker, used in the portal and on the public booking page. Returns a function that reads the choice.
export function picker(box,load){let l=[],d=0,t='';
  const draw=()=>{box.innerHTML=html`${l.length?html`<div class="days">${l.map((x,i)=>{const z=new Date(x.date+'T12:00');return html`<button type="button" data-d="${i}" aria-pressed="${i===d}">${z.toLocaleDateString('en-US',{weekday:'short'})}<b>${z.getDate()}</b>${z.toLocaleDateString('en-US',{month:'short'})}</button>`})}</div><div class="slots" style="margin-top:8px">${l[d].times.map(x=>html`<button type="button" data-t="${x}" aria-pressed="${x===t}">${clock(x)}</button>`)}</div>`:html`<p class="mut">No open times in the next few weeks. Please call us.</p>`}`;
    $$('[data-d]',box).forEach(b=>b.onclick=()=>{const s=$('.days',box).scrollLeft;d=+b.dataset.d;t='';draw();$('.days',box).scrollLeft=s});$$('[data-t]',box).forEach(b=>b.onclick=()=>{t=b.dataset.t;$$('[data-t]',box).forEach(x=>x.setAttribute('aria-pressed',x===b))})};
  const go=async kind=>{box.innerHTML='<p class="mut">Looking for open times...</p>';l=await load(kind);d=0;t='';draw()};
  return{go,get:()=>{if(!t)throw new Error('Pick a day and a time.');return{date:l[d].date,time:t}}}}
