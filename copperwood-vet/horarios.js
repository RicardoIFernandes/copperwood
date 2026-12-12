import {html,$,$$} from './lib.js';
// Escolha de dia e hora, usada no portal e na página pública. Devolve uma função que lê a escolha.
export function picker(box,load){let l=[],d=0,t='';
  const draw=()=>{box.innerHTML=html`${l.length?html`<div class="days">${l.map((x,i)=>{const z=new Date(x.date+'T12:00');return html`<button type="button" data-d="${i}" aria-pressed="${i===d}">${z.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.','')}<b>${z.getDate()}</b>${z.toLocaleDateString('pt-BR',{month:'short'}).replace('.','')}</button>`})}</div><div class="slots" style="margin-top:8px">${l[d].times.map(x=>html`<button type="button" data-t="${x}" aria-pressed="${x===t}">${x}</button>`)}</div>`:html`<p class="mut">Sem horário livre nas próximas semanas. Fale com a clínica.</p>`}`;
    $$('[data-d]',box).forEach(b=>b.onclick=()=>{const s=$('.days',box).scrollLeft;d=+b.dataset.d;t='';draw();$('.days',box).scrollLeft=s});$$('[data-t]',box).forEach(b=>b.onclick=()=>{t=b.dataset.t;$$('[data-t]',box).forEach(x=>x.setAttribute('aria-pressed',x===b))})};
  const go=async kind=>{box.innerHTML='<p class="mut">Buscando horários...</p>';l=await load(kind);d=0;t='';draw()};
  return{go,get:()=>{if(!t)throw new Error('Escolha um dia e um horário.');return{date:l[d].date,time:t}}}}
