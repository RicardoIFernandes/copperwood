import {html,$,api,phone,mdy,tagPic} from './lib.js';
const tag=new URLSearchParams(location.search).get('t')||'demo-1-ac-2012',app=$('#app');
(async()=>{let p;try{p=await api('/unit/'+tag)}catch(e){app.innerHTML=html`<div class="wrap"><h1>${e.message}</h1></div>`;return}
  const o=p.office,n=o.emergency_phone||o.phone,t=new Date().toISOString().slice(0,10);document.title=p.unit+' · '+o.name;
  const st=x=>{const late=x.date&&x.date<t,near=x.date&&(new Date(x.date)-new Date(t))/864e5<=30;return html`<span class="tag ${late?'r':near?'a':'v'}">${late?'overdue':near?'due soon':'on track'}</span>`};
  app.innerHTML=html`<header class="bar0"><div><img src="../logo.svg" alt=""><span style="flex:1">${o.name}</span></div></header><div class="wrap">
  <section class="card carc" style="margin-top:0"><div class="im">${p.photo?html`<img src="${tagPic(tag)}" alt="${p.unit}">`:''}</div><div class="tx"><h2>${p.unit}</h2><p class="mut">${[p.model,p.year&&'installed '+p.year,p.tons&&p.tons+' ton',p.refrigerant].filter(Boolean).join(', ')}</p>${p.filter?html`<p style="margin-top:10px"><b>Air filter size:</b> ${p.filter}</p>`:''}${p.warranty_until?html`<p class="sm mut" style="margin-top:6px">Parts warranty until ${mdy(p.warranty_until)}</p>`:''}</div></section>
  <section class="card"><h2>Next maintenance</h2>${p.next.length?p.next.map(x=>html`<div class="it"><div class="x"><b>${x.name}</b><div class="sm mut">${x.date?'by '+mdy(x.date):''}</div></div>${st(x)}</div>`):html`<p class="mut" style="margin-top:8px">Nothing scheduled yet.</p>`}
  ${p.last?html`<p class="sm mut" style="margin-top:12px">Last service: ${p.last.title}, ${mdy(p.last.date)}.</p>`:''}</section>
  <p style="margin-top:16px"><a class="btn y" style="width:100%" href="../book/">Book service with ${o.name}</a></p>${n?html`<p style="margin-top:10px"><a class="btn" style="width:100%" href="tel:+${n}">Call ${phone(n)}</a></p>`:''}
  <p class="sm mut" style="margin-top:16px">${[o.city,o.state].filter(Boolean).join(', ')}${o.license?`. TX license ${o.license}`:''}. This page never shows the owner's information.</p></div>`})();
