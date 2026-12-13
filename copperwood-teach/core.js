// The shell: sign-in, menu, branch picker, search, notices, routing and the helpers every screen uses.
import {html,raw,$,$$,api,toast,formData,busy,ago,phone} from './lib.js';
export const app=$('#app'),dlg=$('#dlg');
export let me;
let poll,page=0;export const live={t:0};

const I={today:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',schedule:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',classes:'M4 5c3-1.500 6-1.500 8 .500v14c-2-2-5-2-8-.500zM20 5c-3-1.500-6-1.500-8 .500v14c2-2 5-2 8-.500z',
students:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 4-7 8-7s7 2 8 7',families:'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM17 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM2.500 20c.700-4 2.800-6 5.500-6s4.800 2 5.500 6M14 15.500c.900-.900 1.900-1.300 3-1.300 2.300 0 4 1.700 4.500 5.800',
pipeline:'M3 5h18l-7 8v6l-4 2v-8z',inbox:'M4 5h16v11H9l-5 4z',events:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 13l1.200 2.400 2.600.400-1.900 1.800.500 2.600-2.400-1.300-2.400 1.300.500-2.600-1.900-1.800 2.600-.400z',
followups:'M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500',leads:'M12 3l2.200 5.600 5.800.700-4.400 3.900 1.300 5.800L12 16l-4.900 3 1.300-5.800L4 9.300l5.800-.700z',billing:'M3 6h18v12H3zM3 10h18M7 15h4',
documents:'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
bell:'M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4',menu:'M4 7h16M4 12h16M4 17h16',scan:'M3 8h4l2-3h6l2 3h4v12H3zM12 17a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7z'};
export const icon=n=>raw(`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`);
const NAV=[['today','Today'],['schedule','Schedule'],['classes','Classes'],['students','Students'],['families','Families',1],['pipeline','Leads',1],['inbox','Inbox',1],['events','Events'],['followups','Follow-ups',1],['leads','Special Leads',1],['billing','Billing',1],['documents','Documents',1],['settings','Settings']];
export const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const ATT={present:['Present','v'],late:['Late','a'],absent:['Absent','r'],excused:['Excused','']};
export const ENR={active:['Active','v'],paused:['Paused','a'],waitlist:['Waitlist','a'],ended:['Ended',''],dropped:['Dropped','']};

export const desk=()=>['owner','manager'].includes(me.user.role);
export const owner=()=>me.user.role==='owner';
export const opts=(l,v)=>l.map(x=>{const [a,b]=Array.isArray(x)?x:[x,x];return html`<option value="${a}" ${String(a)===String(v??'')?raw('selected'):''}>${b}</option>`});
export const on=(sel,ev,fn,root=document)=>$$(sel,root).forEach(e=>e.addEventListener(ev,x=>fn(x,e)));
export const submit=(f,fn)=>f.addEventListener('submit',e=>{e.preventDefault();busy(f.querySelector('button[type=submit],button:not([type])'),()=>fn(formData(f)))});
export const empty=t=>html`<div class="empty">${t}</div>`;
export const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}`;
export const addDays=(s,n)=>{const d=new Date(s+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
export const monday=s=>{const d=new Date(s+'T12:00');return addDays(s,-((d.getDay()+6)%7))};
export const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5);
export const dollars=c=>c?(c/100).toFixed(2):'';
export const patch=(p,body)=>api(p,{method:'PATCH',body});
export const att=s=>s?html`<span class="tag ${ATT[s][1]}">${ATT[s][0]}</span>`:'';
export const enr=s=>html`<span class="tag ${ENR[s]?.[1]||''}">${ENR[s]?.[0]||s}</span>`;
export const dot=c=>html`<i class="dot" style="background:${c||'#8aa09b'}"></i>`;
export const age=n=>n==null?'':n>=18?'adult':`${n} yrs`;
export const branchName=id=>me.branches.find(b=>b.id==id)?.name||'';
// hours per weekday {"0":["15:00","19:00"]}: rows with a checkbox and two times; readHours turns them back into the object
export const hoursRows=(h,def=['15:00','19:00'])=>{h=h||{};return html`<div class="hrs">${WEEK.map((w,i)=>html`<div class="row hd" style="margin-bottom:8px;flex-wrap:nowrap"><label class="chk" style="width:118px"><input type="checkbox" ${h[i]?raw('checked'):''}>${w}</label><input type="time" step="900" value="${h[i]?.[0]||def[0]}" aria-label="${w}, from"><input type="time" step="900" value="${h[i]?.[1]||def[1]}" aria-label="${w}, until"></div>`)}</div>`};
export const readHours=root=>{const o={};$$('.hd',root).forEach((r,i)=>{const [c,a,z]=$$('input',r);if(c.checked)o[i]=[a.value,z.value]});return o};
export const hoursText=h=>h&&Object.keys(h).length?Object.entries(h).sort().map(([d,[a,z]])=>`${WEEK[d].slice(0,3)} ${clockShort(a)}–${clockShort(z)}`).join(', '):'Any time';
const clockShort=t=>{let [h,m]=t.split(':').map(Number);const p=h<12?'am':'pm';h=h%12||12;return m?`${h}:${String(m).padStart(2,0)}${p}`:`${h}${p}`};
export const teacherName=id=>me.team.find(t=>t.id==id)?.name||'';

// the branch picked in the top bar (0 = every branch the person works at)
export const branch=()=>{const v=+(localStorage.getItem('cwt_branch')||0);return me.branches.some(b=>b.id===v)?v:0};
export const bq=(p,k='branch')=>branch()?`${p}${p.includes('?')?'&':'?'}${k}=${branch()}`:p;

export function modal(title,body,wide){dlg.className=wide?'wide':'';dlg.innerHTML=html`<div class="dh"><h2>${title}</h2><button class="btn g s" data-x>Close</button></div><div class="db">${body}</div>`;if(!dlg.open)dlg.showModal();dlg.scrollTop=0;$('[data-x]',dlg).onclick=()=>dlg.close();return dlg}
export const ask=(t,b,ok='Confirm')=>new Promise(r=>{const d=modal(t,html`<p>${b}</p><div class="df"><button class="btn" id="no">Go back</button><button class="btn p" id="ok">${ok}</button></div>`);let v=false;$('#ok',d).onclick=()=>{v=true;d.close()};$('#no',d).onclick=()=>d.close();d.addEventListener('close',()=>r(v),{once:true})});
export async function copy(text,box){try{await navigator.clipboard.writeText(text);toast('Copied')}catch{box?.select()}}

// ---------- sign in
export function auth(mode='login'){clearInterval(poll);clearInterval(live.t);me=null;const s=mode==='signup';
  app.innerHTML=html`<div class="auth"><div class="l"><div class="row b"><img src="logo.svg" width="44" alt=""> Copperwood Teach</div><div><h1>Every class, every branch, one place.</h1><p>Schedules for each location, attendance in two taps, makeup credits, monthly tuition, a family portal and texting that answers parents for you.</p></div><span class="sm">Copperwood</span></div>
  <div class="r"><form><h1>${s?'Create your school':'Sign in'}</h1>${s?html`<label class="f">Your name<input name="name" required autocomplete="name"></label><label class="f">School name<input name="office" required></label><label class="f">First location<input name="branch" placeholder="E.g. Spring" required></label>`:''}
  <label class="f">Email<input name="email" type="email" required autocomplete="username"></label><label class="f">Password<input name="password" type="password" required minlength="${s?10:1}" autocomplete="${s?'new-password':'current-password'}"></label>${s?html`<p class="sm mut">At least 10 characters.</p>`:''}
  <button class="btn p">${s?'Create and sign in':'Sign in'}</button><button type="button" class="btn g" id="sw">${s?'I already have an account':'Create my school'}</button></form></div></div>`;
  $('#sw').onclick=()=>auth(s?'login':'signup');submit($('form'),async b=>{await api(s?'/signup':'/login',{body:b});boot()})}

export async function boot(){try{me=await api('/me')}catch(e){if(e.status===401)return auth();return toast(e.message,true)}
  const nav=NAV.filter(x=>!x[2]||desk());
  app.innerHTML=html`<div class="shell"><nav class="side" aria-label="Main"><div class="brand"><img src="logo.svg" alt=""><span>${me.office.name}</span></div>${nav.map(([k,t])=>html`<a href="#/${k}" data-n="${k}">${icon(k)}${t}</a>`)}<div class="foot">${me.user.name}<br><span class="sm">${{owner:'Owner',manager:'Front desk',teacher:'Teacher'}[me.user.role]}</span><br><button class="btn g s" id="out" style="padding-left:0">Sign out</button></div></nav>
  <div><div class="top"><button class="btn menu" aria-label="Menu">${icon('menu')}</button>${me.branches.length>1?html`<select id="br" class="brs" aria-label="Location"><option value="0">All locations</option>${opts(me.branches.map(b=>[b.id,b.name]),branch())}</select>`:''}<div class="find"><input id="q" type="search" placeholder="Search student, family, class or phone" aria-label="Search"><div class="res hide"></div></div><span class="sp"></span>${desk()?html`<button class="btn" id="scan" aria-label="Read a form">${icon('scan')}<span class="lbl">Read a form</span></button><button class="btn" id="bell" aria-label="Notices">${icon('bell')}<span id="bn"></span></button>`:''}</div><main class="main" id="main"></main></div></div>`;
  $('#out').onclick=async()=>{await api('/logout',{method:'POST'});location.hash='';location.reload()};
  $('.menu').onclick=e=>{e.stopPropagation();$('.side').classList.toggle('on')};
  document.onclick=e=>{if(!e.target.closest('.side')||e.target.closest('a'))$('.side')?.classList.remove('on');if(!e.target.closest('.find')||e.target.closest('.res a'))$('.res')?.classList.add('hide')};
  const br=$('#br');if(br)br.onchange=()=>{localStorage.setItem('cwt_branch',br.value);route()};
  if(desk()){$('#scan').onclick=()=>hooks.scan();$('#bell').onclick=bell}let qt;
  $('#q').oninput=e=>{clearTimeout(qt);const v=e.target.value;qt=setTimeout(async()=>{const r=$('.res');if(v.trim().length<2)return r.classList.add('hide');const l=await api('/search?q='+encodeURIComponent(v)).catch(()=>[]);r.innerHTML=html`${l.length?l.map(x=>html`<a href="${x.link}"><span class="ava t" aria-hidden="true">${(x.name||'?')[0]}</span><span><b>${x.name}</b> <span class="mut sm">${x.t}${x.sub?', '+x.sub:''}</span></span></a>`):empty('Nothing found.')}`;r.classList.remove('hide')},200)};
  clearInterval(poll);if(desk()){poll=setInterval(tick,8000);tick()}route()}
export const refreshMe=async()=>{me=await api('/me')};
export const hooks={scan:()=>{}};

export async function tick(){if(document.hidden||!desk())return;try{const n=await api('/notifications');if(!$('#bn'))return;$('#bn').textContent=n.unread||'';$$('.side a b').forEach(b=>b.remove());if(n.waiting)$('[data-n=inbox]')?.insertAdjacentHTML('beforeend',`<b>${+n.waiting}</b>`);document.title=(n.unread?`(${n.unread}) `:'')+'Copperwood Teach'}catch(e){if(e.status===401)auth()}}
async function bell(){const n=await api('/notifications');const d=modal('Notices',html`${n.items.length?n.items.map(x=>html`<div class="it" style="${x.read?'opacity:.6':''}"><div class="x"><a href="${x.link||'#/today'}" data-id="${x.id}">${x.title}</a><div class="sm mut pre">${x.body}</div></div>${x.level==='urgent'&&!x.read?html`<span class="tag r">Urgent</span>`:''}<span class="sm mut">${ago(x.created_at)}</span></div>`):empty('No notices.')}<div class="df"><button class="btn" id="all">Mark all as read</button></div>`);
  on('[data-id]','click',(e,a)=>{api('/notifications/read',{body:{id:+a.dataset.id}}).then(tick);d.close()},d);$('#all',d).onclick=async()=>{await api('/notifications/read',{body:{}});d.close();tick()}}

export const V={};
const PARENT={lessons:'schedule',plan:'schedule'};
export async function route(){if(!me)return;clearInterval(live.t);const [,v='today',id,sub]=location.hash.split('/');const k=V[v]?v:'today',mine=++page,nav=PARENT[k]||k;
  $$('.side a').forEach(a=>{a.classList.toggle('on',a.dataset.n===nav);a.dataset.n===nav?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  try{const f=await V[k](id?decodeURIComponent(id):undefined,sub);if(mine!==page)return;$('#main').innerHTML=f.h;f.go?.($('#main'))}catch(e){if(e.status===401)return auth();console.error(e);if(mine===page)$('#main').innerHTML=html`<div class="note r">${e.message}</div>`}}
let lastHash=location.hash;
addEventListener('hashchange',()=>{if(dlg.open)dlg.close();const a=lastHash.split('/').slice(0,3).join('/'),b=location.hash.split('/').slice(0,3).join('/');lastHash=location.hash;if(a!==b)scrollTo(0,0);route()});

// A text to a family or a lead. Marketing texts follow consent and quiet hours on the server.
export function write(who,text,to,marketing){const d=modal('Text to '+who,html`<form><label class="f">Message<textarea name="text" rows="5" required>${text}</textarea></label><p class="sm mut" style="margin-top:8px">${me.office.sms_live?'Goes out by text from your school number.':'Texting is in simulation: the message only shows in the Inbox.'}${marketing?' Marketing text: only to families who agreed, between 8 AM and 9 PM. “Reply STOP to opt out” is added at the end.':''}</p><div class="df"><button class="btn p">Send</button></div></form>`);
  submit($('form',d),async b=>{const r=await api('/message',{body:{...to,text:b.text}});d.close();toast(r.status==='simulated'?'Recorded (simulation)':'Sent');route()})}
export {phone};
