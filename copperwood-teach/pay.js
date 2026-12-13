// Pay one invoice from the link in a text: Stripe Checkout, or a simulated payment in the demo school.
import {html,$,api,money,phone,mdy,busy} from './lib.js';
const token=new URLSearchParams(location.search).get('t')||'',app=$('#app'),session=new URLSearchParams(location.search).get('session')||'';
async function load(){let p;try{p=await api(`/pay/${token}${session?'?session='+encodeURIComponent(session):''}`)}catch(e){app.innerHTML=html`<div class="wrap"><h1>${e.message}</h1></div>`;return}
  const o=p.office;document.title='Invoice · '+o.name;
  app.innerHTML=html`<header class="bar0"><div><img src="../logo.svg" alt=""><span style="flex:1">${o.name}</span></div></header><div class="wrap">
  <section class="card" style="margin-top:0;text-align:center"><p class="sm mut b">INVOICE</p><h1 style="margin-top:6px">${money(p.amount_cents)}</h1><p class="mut" style="margin-top:6px">${p.title}${p.paid?'':`, due ${mdy(p.due)}`}</p>
  ${p.lines.length>1||p.tax_cents?html`<div style="text-align:left;margin-top:16px">${p.lines.map(l=>html`<div class="it"><div class="x sm">${l.name}${l.qty>1?` × ${l.qty}`:''}</div><b class="sm">${money(l.price_cents*l.qty)}</b></div>`)}${p.tax_cents?html`<div class="it"><div class="x sm">Sales tax on materials</div><b class="sm">${money(p.tax_cents)}</b></div>`:''}</div>`:''}
  ${p.paid?html`<div class="note" style="margin-top:18px;background:var(--green-bg)"><b>Paid${p.paid_at?' on '+mdy(p.paid_at):''}. Thank you, ${p.family}!</b></div>`:html`<p style="margin-top:18px">Hi ${p.family}, you can pay securely by card.</p><button class="btn p" id="go" style="width:100%;margin-top:14px">Pay ${money(p.amount_cents)} by card</button>
  <p class="sm mut" style="margin-top:10px">${p.card?'You type your card on Stripe\'s secure page. The school never sees your card number.':p.demo?'Demo school: this button marks the invoice as paid without charging anything.':'Card payments are not set up yet. Please pay at the front desk.'}</p>`}</section>
  <p class="sm mut" style="margin-top:16px">${[o.name,[o.city,o.state].filter(Boolean).join(', '),o.phone&&phone(o.phone)].filter(Boolean).join(' · ')}</p></div>`;
  const b=$('#go');if(b)b.onclick=()=>busy(b,async()=>{const r=await api('/pay/'+token,{method:'POST'});if(r.url)return location.href=r.url;load()})}
load();
