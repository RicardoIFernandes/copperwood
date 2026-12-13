// The shell: sign-in, menu, search, notices, routing and the helpers every screen uses.
import {html,raw,$,$$,api,toast,formData,busy,ava,ago,phone} from './lib.js';
export const app=$('#app'),dlg=$('#dlg');
export let me;export const setMe=x=>me=x;
let poll,page=0;export const live={t:0};

const I={parts:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',board:'M4 4h4.500v16H4zM10 4h4.500v10H10zM16 4h4.500v13H16z',today:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',schedule:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
equipment:'M4 5h16v14H4zM12 12m-4.500 0a4.500 4.500 0 1 0 9 0a4.500 4.500 0 1 0-9 0M12 7.500v9M7.500 12h9',customers:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-7 8-7s7 2 8 7',inbox:'M4 5h16v11H9l-5 4z',followups:'M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500',leads:'M12 3l2.200 5.600 5.800.700-4.400 3.900 1.300 5.800L12 16l-4.900 3 1.300-5.800L4 9.300l5.800-.700z',
documents:'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z',invoices:'M3 6h18v12H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
bell:'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',menu:'M4 7h16M4 12h16M4 17h16',truck:'M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 18.500a1.500 1.500 0 1 0 0-.010M17 18.500a1.500 1.500 0 1 0 0-.010'};
export const icon=n=>raw(`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`);
const NAV=[['today','Today'],['board','Board'],['schedule','Schedule'],['equipment','Equipment'],['customers','Customers'],['inbox','Inbox'],['followups','Follow-ups'],['leads','Special Leads'],['parts','Parts'],['documents','Documents'],['invoices','Invoices'],['settings','Settings']];
export const ST={requested:['Requested','a'],scheduled:['Scheduled',''],confirmed:['Confirmed','v'],en_route:['On the way','v'],onsite:['On site','a'],estimate:['Waiting on customer','a'],parts:['Waiting on parts','a'],working:['Working','v'],done:['Done','v'],closed:['Closed',''],no_show:['No show','r'],canceled:['Canceled','']};
export const OPEN=['en_route','onsite','estimate','parts','working','done'],EARLY=['requested','scheduled','confirmed'];
export const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const FILTERS=[['clean','Clean'],['dirty','Dirty'],['missing','Missing'],['replaced','Replaced today']];

export const opts=(l,v)=>l.map(x=>{const [a,b]=Array.isArray(x)?x:[x,x];return html`<option value="${a}" ${String(a)===String(v??'')?raw('selected'):''}>${b}</option>`});
export const on=(sel,ev,fn,root=document)=>$$(sel,root).forEach(e=>e.addEventListener(ev,x=>fn(x,e)));
export const submit=(f,fn)=>f.addEventListener('submit',e=>{e.preventDefault();busy(f.querySelector('button[type=submit],button:not([type])'),()=>fn(formData(f)))});
export const empty=t=>html`<div class="empty">${t}</div>`;
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}`;
export const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
export const tag=s=>html`<span class="tag ${ST[s][1]}">${ST[s][0]}</span>`;
export const kindName=k=>me.job_kinds[k]?.name||k;
export const unitKind=k=>me.unit_kinds[k]||k;
export const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5);
export const since=t=>Math.max(0,Math.round((Date.now()/1000-t)/60));
export const span=n=>n<60?`${n} min`:n<1440?`${n/60|0} h${n%60?` ${n%60} min`:''}`:`${n/1440|0} day${n>=2880?'s':''}`;
export const member=c=>c&&c.plan_until&&c.plan_until>=me.today;
export const dollars=c=>c?(c/100).toFixed(2):'';
export const short=a=>(a||'').split(',')[0];
export const mapLink=a=>`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a||'')}`;
export const patch=(p,body)=>api(p,{method:'PATCH',body});
export const said=(r,ok='Saved')=>{const s=r?.sent;toast(s&&s.startsWith('not sent')?`${ok}, but the text did not go out (${s.slice(10)})`:s==='no phone'?`${ok}. No phone on file`:s==='simulated'?`${ok}. Text recorded (simulation)`:s?`${ok} and the customer was texted`:ok,!!(s&&s.startsWith('not sent')))};

export function modal(title,body,wide){dlg.className=wide?'wide':'';dlg.innerHTML=html`<div class="dh"><h2>${title}</h2><button class="btn g s" data-x>Close</button></div><div class="db">${body}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;$('[data-x]',dlg).onclick=()=>dlg.close();return dlg}
export const ask=(t,b,ok='Confirm')=>new Promise(r=>{const d=modal(t,html`<p>${b}</p><div class="df"><button class="btn" id="no">Go back</button><button class="btn p" id="ok">${ok}</button></div>`);let v=false;$('#ok',d).onclick=()=>{v=true;d.close()};$('#no',d).onclick=()=>d.close();d.addEventListener('close',()=>r(v),{once:true})});
export async function copy(text,box){try{await navigator.clipboard.writeText(text);toast('Copied')}catch{box?.select()}}

// ---------- sign in
export function auth(mode='login'){clearInterval(poll);clearInterval(live.t);me=null;const s=mode==='signup';
  app.innerHTML=html`<div class="auth"><div class="l"><div class="row b"><img src="logo.svg" width="44" alt=""> Copperwood HVAC</div><div><h1>Every system with its own history.</h1><p>Arrival inspection with photos, estimates approved by text, a live dispatch board and two-way texting in one place.</p></div><span class="sm">Copperwood</span></div>
  <div class="r"><form><h1>${s?'Create your company':'Sign in'}</h1>${s?html`<label class="f">Your name<input name="name" required autocomplete="name"></label><label class="f">Company name<input name="office" required></label>`:''}
  <label class="f">Email<input name="email" type="email" required autocomplete="username"></label><label class="f">Password<input name="password" type="password" required minlength="${s?10:1}" autocomplete="${s?'new-password':'current-password'}"></label>${s?html`<p class="sm mut">At least 10 characters.</p>`:''}
  <button class="btn p">${s?'Create and sign in':'Sign in'}</button><button type="button" class="btn g" id="sw">${s?'I already have an account':'Create my company'}</button></form></div></div>`;
  $('#sw').onclick=()=>auth(s?'login':'signup');submit($('form'),async b=>{await api(s?'/signup':'/login',{body:b});boot()})}

export async function boot(){try{me=await api('/me')}catch(e){if(e.status===401)return auth();return toast(e.message,true)}
  app.innerHTML=html`<div class="shell"><nav class="side" aria-label="Main"><div class="brand"><img src="logo.svg" alt=""><span>${me.office.name}</span></div>${NAV.map(([k,t])=>html`<a href="#/${k}" data-n="${k}">${icon(k)}${t}</a>`)}<div class="foot">${me.user.name}<br><button class="btn g s" id="out" style="padding-left:0">Sign out</button></div></nav>
  <div><div class="top"><button class="btn menu" aria-label="Menu">${icon('menu')}</button><div class="find"><input id="q" type="search" placeholder="Search customer, address, model or serial" aria-label="Search"><div class="res hide"></div></div><span class="sp"></span><button class="btn" id="scan" aria-label="Read a data plate or document">${icon('documents')}<span class="lbl">Read a photo</span></button><button class="btn" id="bell" aria-label="Notices">${icon('bell')}<span id="bn"></span></button></div><main class="main" id="main"></main></div></div>`;
  $('#out').onclick=async()=>{await api('/logout',{method:'POST'});location.hash='';location.reload()};
  $('.menu').onclick=e=>{e.stopPropagation();$('.side').classList.toggle('on')};
  document.onclick=e=>{if(!e.target.closest('.side')||e.target.closest('a'))$('.side')?.classList.remove('on');if(!e.target.closest('.find')||e.target.closest('.res a'))$('.res')?.classList.add('hide')};
  $('#scan').onclick=()=>hooks.scan();$('#bell').onclick=bell;let qt;
  $('#q').oninput=e=>{clearTimeout(qt);const v=e.target.value;qt=setTimeout(async()=>{const r=$('.res');if(v.trim().length<2)return r.classList.add('hide');const l=await api('/search?q='+encodeURIComponent(v)).catch(()=>[]);r.innerHTML=html`${l.length?l.map(x=>html`<a href="${x.link}">${ava(x.photo_id,x.name,'t')}<span><b>${x.name}</b> <span class="mut sm">${x.sub||x.t}</span></span></a>`):empty('Nothing found.')}`;r.classList.remove('hide')},200)};
  clearInterval(poll);poll=setInterval(tick,8000);tick();route()}
export const refreshMe=async()=>{me=await api('/me')};
export const hooks={scan:()=>{}};

export async function tick(){if(document.hidden)return;try{const n=await api('/notifications');if(!$('#bn'))return;$('#bn').textContent=n.unread||'';$$('.side a b').forEach(b=>b.remove());if(n.waiting)$('[data-n=inbox]').insertAdjacentHTML('beforeend',`<b>${+n.waiting}</b>`);if(n.stock)$('[data-n=parts]').insertAdjacentHTML('beforeend',`<b title="Parts running out">${+n.stock}</b>`);document.title=(n.unread?`(${n.unread}) `:'')+'Copperwood HVAC'}catch(e){if(e.status===401)auth()}}
async function bell(){const n=await api('/notifications');const d=modal('Notices',html`${n.items.length?n.items.map(x=>html`<div class="it" style="${x.read?'opacity:.6':''}"><div class="x"><a href="${x.link||'#/today'}" data-id="${x.id}">${x.title}</a><div class="sm mut pre">${x.body}</div></div>${x.level==='urgent'&&!x.read?html`<span class="tag r">Urgent</span>`:''}<span class="sm mut">${ago(x.created_at)}</span></div>`):empty('No notices.')}<div class="df"><button class="btn" id="all">Mark all as read</button></div>`);
  on('[data-id]','click',(e,a)=>{api('/notifications/read',{body:{id:+a.dataset.id}}).then(tick);d.close()},d);$('#all',d).onclick=async()=>{await api('/notifications/read',{body:{}});d.close();tick()}}

export const V={};
const PARENT={jobs:'board',route:'schedule'};
export async function route(){if(!me)return;clearInterval(live.t);const [,v='today',id,sub]=location.hash.split('/');const k=V[v]?v:'today',mine=++page,nav=PARENT[k]||k;
  $$('.side a').forEach(a=>{a.classList.toggle('on',a.dataset.n===nav);a.dataset.n===nav?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  try{const f=await V[k](id?decodeURIComponent(id):undefined,sub);if(mine!==page)return;$('#main').innerHTML=f.h;f.go?.($('#main'))}catch(e){if(e.status===401)return auth();console.error(e);if(mine===page)$('#main').innerHTML=html`<div class="note r">${e.message}</div>`}}
let lastHash=location.hash;
addEventListener('hashchange',()=>{if(dlg.open)dlg.close();const a=lastHash.split('/').slice(0,3).join('/'),b=location.hash.split('/').slice(0,3).join('/');lastHash=location.hash;if(a!==b)scrollTo(0,0);route()});

// A text to a customer. Marketing texts (Special Leads) follow consent and quiet hours on the server.
export function write(who,text,to,send,marketing){const d=modal('Text to '+who,html`<form><label class="f">Message<textarea name="text" rows="5" required>${text}</textarea></label><p class="sm mut" style="margin-top:8px">${me.office.sms_live?'Goes out by text from your business number.':'Texting is in simulation: the message only shows in the Inbox.'}${marketing?' Marketing text: only to customers who agreed, between 8 AM and 9 PM. “Reply STOP to opt out” is added at the end.':''}</p><div class="df"><button class="btn p">Send</button></div></form>`);
  submit($('form',d),async b=>{const r=await (send?send(b.text):api('/message',{body:{...to,text:b.text}}));d.close();toast(r.status==='simulated'?'Recorded (simulation)':'Sent');route()})}
export {phone};
