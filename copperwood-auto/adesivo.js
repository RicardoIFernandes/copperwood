import {html,$,api,phone,dmy,tagPic} from './lib.js';
const tag=new URLSearchParams(location.search).get('t'),app=$('#app');
const km=n=>n?`${Math.round(n).toLocaleString('pt-BR')} km`:'';
(async()=>{let p;try{p=await api('/tag/'+tag)}catch(e){app.innerHTML=html`<div class="wrap"><h1>${e.message}</h1></div>`;return}
  const o=p.office,n=o.emergency_phone||o.phone,t=new Date().toISOString().slice(0,10);document.title='Manutenção · '+p.car;
  const st=x=>{const late=x.date&&x.date<t||x.km&&p.km_est&&x.km<p.km_est,near=x.date&&(new Date(x.date)-new Date(t))/864e5<=15||x.km&&p.km_est&&x.km-p.km_est<=800;return html`<span class="tag ${late?'r':near?'a':'v'}">${late?'vencida':near?'vence logo':'em dia'}</span>`};
  app.innerHTML=html`<header class="bar0"><div><img src="../logo.svg" alt=""><span style="flex:1">${o.name}</span></div></header><div class="wrap">
  <section class="card carc" style="margin-top:0"><div class="im">${p.photo?html`<img src="${tagPic(tag)}" alt="${p.car}">`:''}${p.plate?html`<span class="plate"><i>BRASIL</i>${p.plate}</span>`:''}</div><div class="tx"><h2>${p.car}</h2><p class="mut">${[p.year,p.color,p.km_est&&'cerca de '+km(p.km_est)+' hoje'].filter(Boolean).join(', ')}</p></div></section>
  <section class="card"><h2>Próximas manutenções</h2><p class="sm mut">Vale o que vier primeiro: a data ou a quilometragem.</p>${p.next.length?p.next.map(x=>html`<div class="it"><div class="x"><b>${x.name}</b><div class="sm mut">${[x.date&&'até '+dmy(x.date),x.km&&'aos '+km(x.km)].filter(Boolean).join(' ou ')}</div></div>${st(x)}</div>`):html`<p class="mut" style="margin-top:8px">Nada marcado ainda.</p>`}
  ${p.last?html`<p class="sm mut" style="margin-top:12px">Último serviço: ${p.last.title}, em ${dmy(p.last.date)}${p.last.km?', '+km(p.last.km):''}.</p>`:''}</section>
  <p style="margin-top:16px"><a class="btn y" style="width:100%" href="../agendar/">Marcar horário na ${o.name}</a></p>${n?html`<p style="margin-top:10px"><a class="btn" style="width:100%" href="tel:+${n}">Ligar ${phone(n)}</a></p>`:''}
  <p class="sm mut" style="margin-top:16px">${[o.address,o.city&&o.city+'/'+o.uf].filter(Boolean).join(', ')}. Esta página não mostra dados do dono do carro.</p></div>`})();
