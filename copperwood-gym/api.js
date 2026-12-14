// Fake server for the static demo. Every screen's answer was recorded from the real server (demo/build.py) into data.json.
// The main actions are replayed here with the same rules as app/members.py, app/gym.py, app/crm.py, app/agent.py (script without AI) and app/billing.py:
// check-in at the door, bookings and attendance, the leads board, texting, follow-ups, invoices, the member portal and the website's free trial.
// What the visitor does is kept as a list of actions in this browser only and replayed on the next visit.
const KEY='cwgym-demo',RD=Date;let S,R,ops=[],seq=900000,out=false,NOW=0;
const base=new URL('.',import.meta.url);
const ready=(async()=>{S=await(await fetch(new URL('data.json',base))).json();R=structuredClone(S.R);
  const t0=RD.now(),now=()=>S.now*1000+(RD.now()-t0);if(!globalThis.__cwgClock){globalThis.__cwgClock=1;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}}
  let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch{}if(s&&s.v===S.version)for(const o of s.ops){try{NOW=o.t;run(o);ops.push(o)}catch{}}NOW=0})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:S.version,ops}))}catch{}};
export const reset=()=>{localStorage.removeItem(KEY);location.hash='';location.reload()};
globalThis.__reset=reset;

// ---- basics
const clone=x=>x===undefined?x:JSON.parse(JSON.stringify(x)),ts=()=>NOW||Date.now()/1000;
const fail=(m,s=400)=>{const e=new Error(m);e.status=s;throw e};
const NA='This part is turned off in the demo. It works in the full version.';
const iso=t=>{const d=new RD(t*1000);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}`};
const today=()=>iso(ts());
const first=n=>(n||'').split(' ')[0],dig=v=>String(v??'').replace(/\D/g,''),tel=v=>{const d=dig(v);return d.length===10?'1'+d:d};
const fold=v=>String(v??'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const money=c=>(c<0?'-':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const wd=s=>(new RD(s+'T12:00').getDay()+6)%7,clock=t=>{let [h,m]=t.split(':').map(Number);const p=h<12?'AM':'PM';h=h%12||12;return `${h}:${String(m).padStart(2,0)} ${p}`};
const say=(d,t)=>{const n=Math.round((new RD(d+'T12:00')-new RD(today()+'T12:00'))/864e5);return `${n===0?'today':n===1?'tomorrow':WEEK[wd(d)]}, ${MON[+d.slice(5,7)-1]} ${+d.slice(8)} at ${clock(t)}`};
const start=c=>new RD(`${c.date}T${c.time}`).getTime()/1000;
const office=()=>R['/me'].office,id=()=>++seq,user=()=>R['/me'].user.name;
function walk(fn,o=R){if(Array.isArray(o))o.forEach(x=>walk(fn,x));else if(o&&typeof o==='object'){fn(o);for(const k in o)if(o[k]&&typeof o[k]==='object')walk(fn,o[k])}}

// ---- reading
export async function api(path,o={}){await ready;const m=o.method||(o.body||o.form?'POST':'GET');
  if(m==='GET')return clone(read(path));
  const b=o.form?Object.fromEntries([...o.form.entries()].filter(([,v])=>typeof v==='string')):clone(o.body||{});
  const op={m,path,b,t:Date.now()/1000};NOW=op.t;try{const r=run(op);ops.push(op);save();return clone(r)}finally{NOW=0}}
function read(path){
  if(path==='/portal'&&out)fail('Please sign in.',401);
  if(path.startsWith('/search?q='))return search(decodeURIComponent(path.slice(10)));
  if(path in R)return R[path];
  const u=new URL(path,'http://x'),p=new URLSearchParams(u.search);
  if(u.pathname==='/schedule'){const a=p.get('start'),c=p.get('coach');for(const k in R)if(k.startsWith('/schedule?start='+a)&&(c?k.endsWith('coach='+c):!k.includes('coach=')))return R[k];return {classes:[],pt:[],holidays:{},hours:office().hours}}
  if(u.pathname==='/open-classes')return R['/open-classes'];
  fail('This screen is not part of the demo.',404)}
function search(q){const f=fold(q),d=dig(q),hit=(...s)=>s.some(x=>x&&(fold(x).includes(f)||(d.length>=4&&dig(x).includes(d))));
  return [...R['/members'].filter(m=>hit(m.name,m.phone,m.tag)).slice(0,8).map(m=>({t:'Member',name:m.name,sub:[m.phone&&`(${m.phone.slice(1,4)}) ${m.phone.slice(4,7)}-${m.phone.slice(7)}`,m.tag&&'tag '+m.tag].filter(Boolean).join(' · '),link:'#/members/'+m.id})),
    ...R['/setup'].types.filter(t=>hit(t.name)).map(t=>({t:'Class',name:t.name,sub:t.category,link:'#/classes'})),
    ...R['/contacts'].filter(c=>!c.member_id&&hit(c.name,c.phone)).slice(0,5).map(c=>({t:'Lead',name:c.name||c.phone,sub:c.goal||c.wants,link:'#/inbox/'+c.id})),
    ...R['/equipment'].items.filter(e=>hit(e.name)).map(e=>({t:'Machine',name:e.name,sub:e.area,link:'#/equipment/'+e.id}))].slice(0,20)}

// ---- actions
const RULES=[];const on=(m,re,fn)=>RULES.push([m,re,fn]);
function run(op){for(const [m,re,fn] of RULES){const x=op.m===m&&re.exec(op.path.split('?')[0]);if(x)return fn(op.b,...x.slice(1).map(v=>isNaN(v)?v:+v))}fail(NA)}

// classes: one object per class in every recorded answer
const klass=cid=>R['/classes/'+cid]||fail('This class is not part of the demo.',404);
function recount(cid){const c=klass(cid),n=s=>c.people.filter(p=>s.includes(p.status)).length;
  const v={booked:n(['booked','attended','no_show']),came:n(['attended']),waitlist:n(['waitlist'])};v.left=c.capacity-v.booked;Object.assign(c,v);
  walk(o=>{if(o.id===cid&&o!==c&&'time' in o&&'left' in o&&'date' in o&&!('member_id' in o)){if('booked' in o)Object.assign(o,v);else o.left=v.left;if('waitlist' in o)o.waitlist=v.waitlist}})}
const memberRow=mid=>R['/members'].find(m=>m.id===mid);
const memberOf=mid=>R['/members/'+mid]||fail('Member not found.',404);
function visit(mid,method,note){const m=memberOf(mid),k=R['/checkins'],row={id:id(),office_id:1,member_id:mid,contact_id:null,guest:null,date:today(),at:ts(),method,ok:1,note:note||null,by:user(),membership_id:null,created_at:ts(),name:m.name,phone:m.phone};
  k.list.unshift(row);k.count++;k.inside++;const h=new RD(ts()*1000).getHours();k.hours[h]=(k.hours[h]||0)+1;
  const t=R['/today'].checkins;t.count=k.count;t.inside=k.inside;t.hours=k.hours;t.last=k.list.slice(0,8);
  m.visits.unshift({id:row.id,date:today(),at:ts(),method,ok:1,note:row.note,by:user()});m.visit_count++;m.last_visit=ts();m.weeks[m.weeks.length-1].n++;
  const r=memberRow(mid);if(r){r.last_visit=ts();r.visits30++;r.days_away=0;r.risk=false}return row}
function bookIn(cid,mid,by,force){const c=klass(cid),m=memberOf(mid),a=m.access;
  if(c.status==='canceled')fail('This class is canceled.',409);if(start(c)+c.minutes*60<ts())fail('This class is over.',409);
  if(!a.classes&&!force)fail(`Can't book: ${{past_due:'there is a past-due balance',frozen:'the membership is frozen',pack_empty:'the class pack is used up',none:'there is no active membership'}[a.state]||"the plan doesn't include classes"}.`,409);
  const old=c.people.find(p=>p.member_id===mid);if(old&&['booked','waitlist','attended'].includes(old.status))fail('Already on the list for this class.',409);
  const status=c.left>0||force?'booked':'waitlist',row={id:id(),class_id:cid,member_id:mid,contact_id:null,status,membership_id:null,fee_cents:0,fee_billed:0,by,created_at:ts(),name:m.name,phone:m.phone,birthdate:m.birthdate,health:m.health,waiver_at:m.waiver_at,visits:m.visit_count,first:false,birthday:false,access:a.label,status_label:R['/me'].book[status]};
  if(old)c.people.splice(c.people.indexOf(old),1);c.people.push(row);recount(cid);
  const b={id:row.id,status,fee_cents:0,class_id:cid,date:c.date,time:c.time,class_status:c.status,class:c.name};m.bookings.unshift(b);m.next.push(b);m.next.sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time));
  const pc=R['/portal']?.classes.find(x=>x.id===cid);if(pc&&mid===portalId()){pc.mine=status;pc.booking_id=row.id}
  return {id:row.id,status}}
const portalId=()=>R['/members'].find(m=>m.name===R['/portal']?.me)?.id;
function findBooking(bid){for(const k in R)if(k.startsWith('/classes/')){const p=R[k].people?.find(x=>x.id===bid);if(p)return [R[k],p]}fail('Booking not found.',404)}
function cancelBooking(bid,waive){const [c,p]=findBooking(bid);if(!['booked','waitlist'].includes(p.status))fail('This booking is not active.',409);
  const late=p.status==='booked'&&start(c)-ts()<office().late_cancel_hours*3600&&!waive,was=p.status;p.status=late?'late_cancel':'canceled';p.status_label=R['/me'].book[p.status];if(late&&p.member_id)p.fee_cents=office().no_show_fee_cents;
  let promoted=null;if(was==='booked'){const w=c.people.find(x=>x.status==='waitlist');if(w&&start(c)>ts()){w.status='booked';w.status_label='Booked';promoted=w.name;if(w.member_id)text(w.member_id,`Good news, ${first(w.name)}! A spot opened in ${c.name} ${say(c.date,c.time)} and it's yours. Reply "can't make it" if you can't come.`)}}
  recount(c.id);if(p.member_id){const m=R['/members/'+p.member_id];if(m){m.next=m.next.filter(x=>x.id!==bid);m.bookings.forEach(x=>{if(x.id===bid)x.status=p.status})}}
  const pc=R['/portal']?.classes.find(x=>x.booking_id===bid);if(pc){pc.mine=null;pc.booking_id=null}
  return {status:p.status,fee_cents:p.fee_cents||0,promoted}}

on('POST',/^\/checkin$/,b=>{let m;if(b.member_id)m=memberOf(+b.member_id);else{const code=String(b.code||'').trim(),d=dig(code);const r=R['/members'].find(x=>!x.archived&&(x.tag===code||(d.length>=10&&dig(x.phone).endsWith(d.slice(-10)))));if(!r)fail('No member with this key tag or phone.',404);m=memberOf(r.id)}
  const a=clone(m.access),info={id:m.id,name:m.name,phone:m.phone,birthdate:m.birthdate,health:m.health,age:m.age};
  const last=m.visits[0];if(last&&last.date===today()&&ts()-last.at<3600)return {id:last.id,access:a,repeat:true,member:info};
  if(!a.floor&&!b.force){if(a.classes)a.notes.unshift('Class pack: comes in for a booked class');return {id:null,access:a,refused:true,member:info}}
  const row=visit(m.id,b.method||'desk',b.force?(b.note||`Let in: ${a.label.toLowerCase()}`):null);return {id:row.id,access:a,member:info}});
on('POST',/^\/checkin\/guest$/,b=>{if(!b.name)fail("Enter the guest's name.");const k=R['/checkins'],row={id:id(),member_id:null,guest:b.name,date:today(),at:ts(),method:'guest',ok:1,note:b.free?'Free guest pass':null,by:user(),name:null};k.list.unshift(row);k.count++;k.inside++;R['/today'].checkins.count=k.count;R['/today'].checkins.last=k.list.slice(0,8);
  if(b.phone){const c=contact(b.phone,b.name,'day pass');c.stage='contacted'}return {id:row.id}});
on('DELETE',/^\/checkins\/(\d+)$/,cid=>{const k=R['/checkins'],r=k.list.find(x=>x.id===cid)||fail('Not found.',404);k.list.splice(k.list.indexOf(r),1);k.count--;R['/today'].checkins.count=k.count;R['/today'].checkins.last=k.list.slice(0,8);if(r.member_id){const m=R['/members/'+r.member_id];if(m){m.visits=m.visits.filter(v=>v.id!==cid);m.visit_count--}}return {ok:true}});

on('POST',/^\/classes\/(\d+)\/book$/,(b,cid)=>bookIn(cid,+b.member_id,user(),b.force));
on('POST',/^\/bookings\/(\d+)\/cancel$/,(b,bid)=>cancelBooking(bid,b.waive));
on('POST',/^\/bookings\/(\d+)\/waive$/,(b,bid)=>{const [,p]=findBooking(bid);p.fee_cents=0;return {ok:true}});
function markOne(c,p,status){if(c.date>today())fail("This class hasn't happened yet.",409);if(!['booked','attended','no_show'].includes(p.status))fail('Only people with a seat can be marked.',409);
  p.status=status;p.status_label=R['/me'].book[status];p.fee_cents=status==='no_show'&&p.member_id?office().no_show_fee_cents:0;if(status==='attended'&&p.member_id&&!memberOf(p.member_id).visits.some(v=>v.date===c.date))visit(p.member_id,'class');
  if(c.status==='scheduled')c.status='held';c.taken_at??=ts();walk(o=>{if(o.id===c.id&&o!==c&&'slot_id' in o)o.status=c.status})}
on('POST',/^\/bookings\/(\d+)\/mark$/,(b,bid)=>{const [c,p]=findBooking(bid);markOne(c,p,b.status);recount(c.id);return {status:b.status,fee_cents:p.fee_cents}});
on('POST',/^\/classes\/(\d+)\/all-came$/,(b,cid)=>{const c=klass(cid),l=c.people.filter(p=>p.status==='booked');l.forEach(p=>markOne(c,p,'attended'));recount(cid);R['/today'].unmarked=R['/today'].unmarked.filter(x=>x.id!==cid);return {marked:l.length}});
on('PATCH',/^\/classes\/(\d+)$/,(b,cid)=>{const c=klass(cid);if(b.coach_id){const t=R['/me'].team.find(x=>x.id===+b.coach_id);c.coach_id=t.id;c.coach=t.name}if(b.capacity)c.capacity=+b.capacity;c.notes=b.notes||null;
  walk(o=>{if(o.id===cid&&o!==c&&'slot_id' in o){o.coach=c.coach;o.coach_id=c.coach_id;o.capacity=c.capacity}});recount(cid);return {ok:true}});
on('POST',/^\/classes\/(\d+)\/cancel$/,(b,cid)=>{const c=klass(cid);let n=0;if(b.undo){c.status='scheduled';c.reason=null}else{c.status='canceled';c.reason=b.reason;c.people.forEach(p=>{if(['booked','waitlist'].includes(p.status)){p.status='canceled';if(b.text&&p.member_id){n++;text(p.member_id,`Hi ${first(p.name)}, ${c.name} ${say(c.date,c.time)} is canceled (${b.reason}). Sorry about that! Your pack class was given back. Book another time in the portal.`)}}})}
  walk(o=>{if(o.id===cid&&o!==c&&'slot_id' in o){o.status=c.status;o.reason=c.reason}});recount(cid);return {texted:n}});
on('PATCH',/^\/pt\/(\d+)$/,(b,pid)=>{const l=R['/pt'];const p=l.upcoming.find(x=>x.id===pid)||fail('Not found.',404);p.status=b.status;l.upcoming=l.upcoming.filter(x=>x.status==='booked');
  walk(o=>{if(o.id===pid&&'coach_id' in o&&'member_id' in o&&'minutes' in o)o.status=b.status});if(b.status!=='canceled'){const k=l.packages.find(x=>x.member_id===p.member_id&&x.left_visits>0);if(k)k.left_visits--;if(b.status==='done'&&!memberOf(p.member_id).visits.some(v=>v.date===today()))visit(p.member_id,'pt')}return {ok:true}});
on('POST',/^\/pt$/,b=>{const m=memberOf(+b.member_id),t=R['/me'].team.find(x=>x.id===+b.coach_id),p={id:id(),office_id:1,coach_id:t.id,member_id:m.id,membership_id:null,date:b.date,time:b.time,minutes:+b.minutes||60,status:'booked',notes:b.notes||null,member:m.name,coach:t.name};
  R['/pt'].upcoming.push(p);R['/pt'].upcoming.sort((x,y)=>(x.date+x.time).localeCompare(y.date+y.time));m.pt.unshift({...p});return {id:p.id}});

// texting: the scripted assistant (agent.local_turn without AI)
const has=(t,w)=>w.some(x=>new RegExp(`\\b${x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\b`).test(t));
function contact(phone,name,source){const p=tel(phone);let c=R['/contacts'].find(x=>x.phone===p);
  if(!c){const m=R['/members'].find(x=>x.phone===p);c={id:id(),office_id:1,member_id:m?.id||null,phone:p,email:null,name:name||m?.name||null,stage:m?'member':'new',urgency:null,plan_id:null,trial_class:null,trial_status:null,tour_at:null,lost_reason:null,summary:null,wants:null,goal:null,source:source||'sms',notes:null,offer:null,bot_enabled:1,bot_paused_until:null,needs_human:0,unread:0,last_at:ts(),last_in_at:null,last_preview:'',last_direction:null,stage_at:ts(),consent_at:null,opted_out:0,archived:0,created_at:ts(),plan:null};
    R['/contacts'].unshift(c);R['/contacts/'+c.id]={...clone(c),member:m?{id:m.id,name:m.name,access:memberOf(m.id).access}:null,trial:null,messages:[]};if(!m)R['/pipeline'].contacts.unshift(c)}
  else if(name&&!c.name)c.name=name;return c}
function record(c,dir,txt,kind='text'){const d=R['/contacts/'+c.id],msg={id:id(),direction:dir,kind,text:txt,document_id:null,status:dir==='in'?null:'simulated',ts:ts()};d.messages.push(msg);
  const up={last_at:ts(),last_preview:txt.slice(0,80),last_direction:dir};if(dir==='in')Object.assign(up,{last_in_at:ts(),unread:(c.unread||0)+1});Object.assign(c,up);Object.assign(d,up);
  const i=R['/contacts'].indexOf(c);R['/contacts'].splice(i,1);R['/contacts'].unshift(c);
  if(c.member_id&&R['/portal']&&c.member_id===portalId())R['/portal'].messages.push({direction:dir,text:txt,ts:ts()})}
function text(mid,txt){const m=memberOf(mid);const c=contact(m.phone,m.name,'manual');record(c,'out',txt)}
const set=(c,f)=>{Object.assign(c,f);Object.assign(R['/contacts/'+c.id],f);const p=R['/pipeline'].contacts.find(x=>x.id===c.id);if(p&&p!==c)Object.assign(p,f)};
function notify(title,body,link,level='info'){const n=R['/notifications'];n.items.unshift({id:id(),title,body,link,level,read:0,created_at:ts()});n.unread++}
function bot(c){const d=R['/contacts/'+c.id],ins=d.messages.filter(x=>x.direction==='in'),raw=ins[ins.length-1]?.text||'',t=fold(raw),o=office();
  const mid=c.member_id,m=mid&&R['/members/'+mid],said=d.messages.some(x=>x.direction==='bot');const hello=said?'':`Hi${m?' '+first(m.name):''}! This is the virtual assistant for ${o.name}. `;
  const reply=(x,call,urgent)=>{record(c,'bot',(hello+x).trim());if(call){set(c,{needs_human:1,urgency:urgent?'high':null,wants:raw.slice(0,160)});notify(`${urgent?'Urgent: ':''}${c.name||c.phone} needs the team`,raw,'#/inbox/'+c.id,urgent?'urgent':'info')}};
  const offer=c.offer?JSON.parse(c.offer):null;
  if(['stop','unsubscribe','end','quit','cancel'].includes(t)){set(c,{opted_out:1});return record(c,'out',`You're unsubscribed from ${o.name} texts. Reply START to get them again.`)}
  if(has(t,S.urgent))return reply(`I've alerted our team right now and someone will reach you as soon as possible. You can also call (${o.phone.slice(1,4)}) ${o.phone.slice(4,7)}-${o.phone.slice(7)}. If anyone is in danger, call 911.`,true,true);
  if(m&&has(t,S.cancel)){const n=m.next.filter(x=>x.status==='booked'&&x.date===today())[0]||m.next.find(x=>x.status==='booked');if(n){const r=cancelBooking(n.id);return reply(`Done: you're off ${n.class} ${say(n.date,n.time)}.${r.status==='late_cancel'?` It's less than ${o.late_cancel_hours} hours before class, so it counts as a late cancel.`:''} See you next time!`)}return reply("I don't see a class booked for you then. Our team will double-check.",true)}
  if(has(t,S.person)){const w=/freeze|cancel|pause|quit/.test(t)?' To freeze or cancel, the gym needs the request in writing: this text starts it, and the team will confirm the dates.':'';return reply(`Sure, I've let our team know and they'll reply here soon.${w}`,true)}
  if(offer?.slots&&!m){const g=/^(?:option |number |the |#)?([1-9])/.exec(t);if(g&&+g[1]<=offer.slots.length){const x=offer.slots[+g[1]-1];trial(c,x.id);set(c,{offer:null});return reply(`You're booked for a free ${x.name} class ${say(x.date,x.time)}! Come 10 minutes early to sign the waiver, and bring water and a towel.${c.name?'':' What should we call you?'}`)}}
  if(!m&&!c.name&&said&&c.trial_class&&t.split(' ').length<=4&&/^[a-z ]+$/.test(t)){const nm=raw.trim().replace(/^(i m|im|it s|this is|my name is)\s+/i,'').replace(/\b\w/g,x=>x.toUpperCase());set(c,{name:nm});return reply(`Thanks, ${first(nm)}! See you at class.`)}
  if(m&&has(t,S.money)){const own=m.invoices.filter(i=>!i.paid_at);const n=own.reduce((s,i)=>s+i.amount_cents,0);return reply(n?`Your open balance is ${money(n)}. You can pay in the member portal or at the front desk.`:"You're all paid up. Thank you!")}
  if(has(t,S.hours))return reply(`Our hours: ${R['/public/'+S.slug].hours_text}. ${o.access||''}${m?'':' Want to come try a free class?'}`);
  if(has(t,S.price)&&!(offer?.slots&&/class/.test(t))){const P=R['/public/'+S.slug].plans.filter(p=>['monthly','pack','day'].includes(p.kind)&&!p.addon).slice(0,6);
    return reply(`Our plans:\n\n${P.map(p=>`${p.name}: ${money(p.price_cents)}${p.kind==='monthly'?'/month':p.kind==='pack'?` for ${p.visits} classes`:''}${p.classes&&p.kind==='monthly'?' (classes included)':''}${p.term_months?`, ${p.term_months}-month agreement`:''}`).join('\n')}\n\nEnrollment fee ${money(o.join_fee_cents)}. Your first class is free. Want me to find you one?`)}
  if(has(t,S.classes)||/\b(yes|sure|ok|okay)\b/.test(t)){const cat=R['/setup'].categories.find(k=>t.includes(fold(k)))||'';const l=R['/open-classes'].filter(x=>start(x)>ts()+7200&&(!cat||x.category===cat)).slice(0,3);
    if(m)return reply(`You can book any class in the member portal${l.length?`. Spots open soon: ${l.map(x=>`${x.name} ${say(x.date,x.time)}`).join('; ')}`:''}.`);
    if(l.length){set(c,{offer:JSON.stringify({slots:l})});return reply(`Your first class is free! A few with open spots:\n\n${l.map((x,i)=>`${i+1}. ${x.name} ${say(x.date,x.time)} with ${first(x.coach)}`).join('\n')}\n\nReply with the number and I'll save your spot.`)}}
  return reply(m?"Thanks! I've passed this to the front desk and they'll reply here.":`Thanks for reaching out! I can help with prices, hours, the class schedule or a free first class. What would you like to know?`,!!m)}
function trial(c,cid){const k=klass(cid);k.people.push({id:id(),class_id:cid,member_id:null,contact_id:c.id,status:'booked',fee_cents:0,name:null,guest:c.name||'New lead',guest_phone:c.phone,status_label:'Booked'});recount(cid);
  set(c,{trial_class:cid,trial_status:'booked',stage:'trial',stage_at:ts(),trial_date:k.date,trial_time:k.time,trial_name:k.name});R['/contacts/'+c.id].trial={...k,people:undefined};
  R['/today'].trials.push({id:c.id,name:c.name,phone:c.phone,date:k.date,time:k.time,class:k.name,trial_status:'booked'})}
on('POST',/^\/simulate$/,b=>{if(dig(b.phone).length!==10&&dig(b.phone).length!==11)fail('Enter a 10-digit US phone number and a message.');const c=contact(b.phone,b.name||null,'sms');record(c,'in',b.text||'');if(c.opted_out&&fold(b.text)!=='start')return {id:c.id};if(fold(b.text)==='start'){set(c,{opted_out:0});record(c,'out','You are subscribed again. Reply STOP to opt out.');return {id:c.id}}if(c.bot_enabled)bot(c);return {id:c.id}});
on('POST',/^\/contacts\/(\d+)\/send$/,(b,cid)=>{const c=R['/contacts'].find(x=>x.id===cid);record(c,'out',b.text);set(c,{needs_human:0,unread:0,bot_paused_until:ts()+3600,...(c.stage==='new'?{stage:'contacted'}:{})});return {status:'simulated'}});
on('POST',/^\/message$/,b=>{let c;if(b.contact_id)c=R['/contacts'].find(x=>x.id===+b.contact_id);else{const m=memberOf(+b.member_id);c=contact(m.phone,m.name,'manual')}
  if(b.key){const f=R['/followups'];f.items=f.items.filter(i=>i.key!==b.key);f.result.sent++}const txt=b.text+(b.marketing&&!/stop/i.test(b.text)?' Reply STOP to opt out.':'');record(c,'out',txt);return {status:'simulated',contact_id:c.id}});
on('PATCH',/^\/contacts\/(\d+)$/,(b,cid)=>{const c=R['/contacts'].find(x=>x.id===cid)||R['/pipeline'].contacts.find(x=>x.id===cid);const f={};
  for(const k of ['stage','lost_reason','tour_at','notes','goal']) if(k in b)f[k]=b[k];if('needs_human' in b)f.needs_human=b.needs_human?1:0;if('bot_enabled' in b){f.bot_enabled=b.bot_enabled?1:0;f.bot_paused_until=null}if('archived' in b)f.archived=b.archived?1:0;
  if(f.stage)f.stage_at=ts();if(f.tour_at&&['new','contacted'].includes(c.stage))f.stage='trial';set(c,f);if(f.archived)R['/contacts']=R['/contacts'].filter(x=>x.id!==cid);return {ok:true}});
on('POST',/^\/contacts$/,b=>{const c=b.phone?contact(b.phone,b.name,b.source):contact('1555'+String(id()).slice(-7),b.name,b.source);if(!b.phone)c.phone=null;set(c,{goal:b.goal||null,notes:b.notes||null,source:b.source,stage:'new'});return {id:c.id}});
on('POST',/^\/contacts\/(\d+)\/trial$/,(b,cid)=>{const c=R['/contacts'].find(x=>x.id===cid),x=R['/open-classes'].find(k=>k.id===+b.class_id)||fail('That class is full or already started. Pick another one.',409);trial(c,x.id);
  if(b.text&&c.phone)record(c,'out',`Hi${c.name?' '+first(c.name):''}, this is ${office().name}. Your free trial class is ${x.name} ${say(x.date,x.time)}. Come 10 minutes early to sign the waiver, and bring water and a towel. Reply here with any questions.`);return {class:x}});
on('POST',/^\/contacts\/(\d+)\/came$/,(b,cid)=>{const c=R['/contacts'].find(x=>x.id===cid)||R['/pipeline'].contacts.find(x=>x.id===cid);set(c,b.no_show?{trial_status:'no_show'}:{trial_status:'done',stage:'trial_done',stage_at:ts()});return {ok:true}});
on('POST',/^\/contacts\/(\d+)\/join$/,(b,cid)=>{const c=R['/contacts'].find(x=>x.id===cid)||R['/pipeline'].contacts.find(x=>x.id===cid),p=R['/me'].plans.find(x=>x.id===+b.plan_id);const mid=id(),nm=b.name||c.name||'New member';
  const row={id:mid,name:nm,phone:c.phone,email:b.email||null,birthdate:b.birthdate||null,payer_id:null,waiver_at:b.waiver?ts():null,consent_at:c.consent_at,last_visit:null,created_at:ts(),tag:String(200000+mid%100000),archived:0,plan:p?.name||null,state:p?'active':'none',visits30:0,days_away:null,past_due_cents:0,risk:false,age:null,mrr_cents:p&&p.kind==='monthly'?p.price_cents:0};
  R['/members'].push(row);R['/members'].sort((x,y)=>x.name.localeCompare(y.name));
  R['/members/'+mid]={...row,office_id:1,address:null,city:null,zip:null,emergency_name:null,emergency_phone:null,health:null,goals:c.goal,notes:null,source:c.source,referred_by:null,reminders:1,last_contact:null,portal:false,
    access:{state:p?'ok':'none',label:p?'Good to go':'No active plan',tone:p?'v':'r',ok:!!p,floor:!!p,classes:!!p?.classes,plan:p?.name||null,membership_id:null,notes:b.waiver?[]:['No signed waiver on file'],waiver:!!b.waiver,health:null,past_due_cents:0,pack_id:null,day_id:null},
    memberships:p?[{id:id(),plan:p.name,kind:p.kind,status:'active',start:today(),end:null,contract_end:null,price_cents:p.price_cents,left_visits:p.visits,expires:null,freeze_start:null,freeze_end:null,payer:null,reason:null}]:[],household:[],payer:null,referred:null,referrals:[],visits:[],visit_count:0,bookings:[],next:[],pt:[],
    invoices:p?[{id:id(),title:'Welcome',amount_cents:p.kind==='monthly'?p.price_cents+office().join_fee_cents:p.price_cents,due:today(),paid_at:b.paid_method?today():null,member_id:mid,pay_token:'demo'}]:[],documents:[],contact:{id:c.id,unread:0,opted_out:0},weeks:R['/members/'+R['/members'][0].id].weeks.map(w=>({week:w.week,n:0}))};
  set(c,{member_id:mid,name:nm,stage:'joined',stage_at:ts()});R['/contacts/'+c.id].member={id:mid,name:nm,access:R['/members/'+mid].access};return {member_id:mid}});
on('POST',/^\/followups\/skip$/,b=>{const f=R['/followups'];f.items=f.items.filter(i=>i.key!==b.key);return {ok:true}});
on('POST',/^\/leads\/mark$/,b=>{const l=R['/leads'],[k,who]=b.key.includes(':')&&b.status==='person'?[b.key.slice(0,b.key.lastIndexOf(':')),b.key.slice(b.key.lastIndexOf(':')+1)]:[b.key,null];
  if(who){const c=l.base.find(x=>x.key===k);if(c){c.people=c.people.filter(p=>String(p.member_id||'c'+p.contact_id)!==who);if(!c.people.length)l.base=l.base.filter(x=>x!==c)}}else{l.base=l.base.filter(x=>x.key!==k);l.ideas=l.ideas.filter(x=>x.key!==k)}return {ok:true}});
on('POST',/^\/notifications\/read$/,b=>{const n=R['/notifications'];n.items.forEach(x=>{if(!b.id||x.id===b.id)x.read=1});n.unread=n.items.filter(x=>!x.read).length;return {ok:true}});

// invoices
const invs=iid=>{const l=[];walk(o=>{if(o.id===iid&&'amount_cents' in o&&'due' in o)l.push(o)});l.length||fail('Invoice not found.',404);return l};
function paid(iid,method){const l=invs(iid),amt=l[0].amount_cents;let was=l[0].paid_at;l.forEach(i=>{i.paid_at=method?today():null;i.method=method||null;if('paid' in i)i.paid=!!method});
  const s=R['/billing/summary'];if(method&&!was){s.collected+=amt;s.open-=amt;if(l[0].due<today()){s.overdue-=amt;s.overdue_n--;R['/today'].overdue.c-=amt;R['/today'].overdue.n--}}return {ok:true}}
on('PATCH',/^\/invoices\/(\d+)$/,(b,iid)=>paid(iid,b.paid?(b.method||'card'):null));
on('DELETE',/^\/invoices\/(\d+)$/,(b,iid)=>{const i=invs(iid)[0];if(!i.paid_at){R['/billing/summary'].open-=i.amount_cents}R['/invoices']=R['/invoices'].filter(x=>x.id!==iid);walk(o=>{for(const k of ['invoices'])if(Array.isArray(o[k]))o[k]=o[k].filter(x=>x.id!==iid)});return {ok:true}});
on('POST',/^\/invoices\/(\d+)\/send$/,(b,iid)=>{const i=R['/invoices'].find(x=>x.id===iid)||fail('Not found.',404),url=new URL(`pay/?t=${i.pay_token}`,base).href;const m=memberOf(i.member_id);text(m.id,`Hi ${first(m.name)}, your ${office().name} bill (${i.title}) is ${money(i.amount_cents)}. Pay securely by card: ${url}`);i.sent_at=ts();return {status:'simulated',url}});
on('POST',/^\/pay\/([\w-]+)$/,(b,tok)=>{const p=R['/pay/'+tok]||fail('Not found.',404);p.paid=true;p.paid_at=today();const i=R['/invoices'].find(x=>x.pay_token===tok);if(i)paid(i.id,'card (demo)');return {ok:true}});
on('POST',/^\/billing\/run$/,b=>{const p=R['/billing/preview'];let n=0,tot=0;p.members.forEach(f=>{n++;tot+=f.amount_cents;const inv={id:id(),office_id:1,member_id:f.member_id,title:`Dues ${p.label}`,period:p.period,amount_cents:f.amount_cents,tax_cents:0,due:p.period+'-0'+office().dues_day,paid_at:null,method:null,pay_token:'demo',sent_at:null,member:f.member,phone:f.phone};R['/invoices'].unshift(inv);const m=R['/members/'+f.member_id];if(m)m.invoices.unshift({...inv})});
  p.billed={n,c:tot};p.members=[];p.total_cents=0;R['/billing/summary'].open+=tot;R['/today'].billing.done=true;return {invoices:n,total_cents:tot}});
on('POST',/^\/sale$/,b=>{const s=R['/billing/summary'];let tot=0;for(const x of b.items){const p=s.products.find(y=>y.id===x.product_id);if(p.stock!=null){if(p.stock<x.qty)fail(`Only ${p.stock} ${p.name} left in stock.`,409);p.stock-=x.qty}tot+=Math.round(p.price_cents*x.qty*(1+(p.taxable?office().tax_rate/100:0)))}if(b.method)s.collected+=tot;else s.open+=tot;return {id:id()}});

// the member portal and the website
on('POST',/^\/portal\/[\w-]+\/login$/,b=>{const p=R['/portal'],m=R['/members'].find(x=>x.name===p.me);if(!(dig(b.login).endsWith(dig(m.phone).slice(-10))||fold(b.login)===fold(m.email))||b.password!==S.portal_pw)fail("That didn't match. In the demo: (281) 555-0101 and "+S.portal_pw+'.',401);out=false;return {ok:true}});
on('POST',/^\/public\/[\w-]+\/trial$/,b=>{if(b.site)return {ok:true};if(!b.name?.trim()||dig(b.phone||'').length<10)fail('Enter your name and a 10-digit phone number.');
  const c=contact(b.phone,b.name.trim(),'website');const x=b.class_id?klass(b.class_id):null;if(x&&x.people.filter(p=>p.status==='booked').length>=x.capacity)fail('That class just filled up. Please pick another time.',409);
  set(c,{needs_human:1,wants:b.notes||null,email:b.email||null,goal:b.goal||null,tour_at:b.tour_at||null,consent_at:b.consent?ts():null,source:'website',...(x||b.tour_at?{stage:'trial',stage_at:ts()}:{})});if(x)trial(c,x.id);
  const what=x?`free trial: ${x.name} ${say(x.date,x.time)}`:b.tour_at?`tour ${b.tour_at.replace('T',' at ')}`:'information';record(c,'in',`Website request (${what}).`+(b.goal?` Goal: ${b.goal}.`:'')+(b.notes?`\n${b.notes}`:''),'form');
  notify(`Website: ${b.name.trim()}`,what,'#/inbox/'+c.id);return {ok:true,class:x&&{id:x.id,date:x.date,time:x.time,name:x.name}}});
on('POST',/^\/portal\/logout$/,()=>{out=true;return {ok:true}});
on('POST',/^\/portal\/book\/(\d+)$/,(b,cid)=>bookIn(cid,portalId(),'member (portal)'));
on('POST',/^\/portal\/cancel\/(\d+)$/,(b,bid)=>cancelBooking(bid));
on('POST',/^\/portal\/message$/,b=>{const m=memberOf(portalId()),c=contact(m.phone,m.name,'portal');record(c,'in',b.text,'portal');set(c,{needs_human:1});notify(`${m.name} wrote in the portal`,b.text.slice(0,200),'#/inbox/'+c.id);return {ok:true}});
on('POST',/^\/portal\/request$/,b=>{const m=memberOf(portalId()),c=contact(m.phone,m.name,'portal'),o=office();const t=b.kind==='freeze'?`Freeze request from the portal: ${b.start} to ${b.end}.`:`Cancellation request from the portal, received ${today()}.`;
  if(b.kind==='freeze'&&(!b.start||!b.end||b.end<b.start))fail('Pick the first and last day of the freeze.');record(c,'in',t+(b.reason?` Reason: ${b.reason}`:''),'portal');set(c,{needs_human:1});notify(`${m.name}: ${b.kind} request`,t,'#/inbox/'+c.id,b.kind==='cancel'?'urgent':'info');
  return {ok:true,text:`Received. The front desk will confirm the dates by text.${b.kind==='cancel'?` Your notice period is ${o.cancel_days} days from today.`:''}`}});
on('POST',/^\/public\/[\w-]+\/trial$/,b=>{if(!b.name||![10,11].includes(dig(b.phone).length))fail('Enter your name and a 10-digit phone number.');let x=null;if(b.class_id){x=R['/open-classes'].find(k=>k.id===+b.class_id)||fail('That class just filled up. Please pick another time.',409)}
  const c=contact(b.phone,b.name,'website');set(c,{needs_human:1,email:b.email||null,goal:b.goal||null,wants:b.notes||null,stage:x||b.tour_at?'trial':'contacted',stage_at:ts(),tour_at:b.tour_at||null,...(b.consent?{consent_at:ts()}:{})});if(x)trial(c,x.id);
  record(c,'in',`Website request (${x?'free trial: '+x.name+' '+say(x.date,x.time):b.tour_at?'tour '+b.tour_at.replace('T',' at '):'information'}).${b.goal?' Goal: '+b.goal+'.':''}`,'form');notify(`Website: ${b.name}`,x?`Free trial: ${x.name}`:'Tour','#/inbox/'+c.id);
  return {ok:true,class:x&&{id:x.id,date:x.date,time:x.time,name:x.name}}});

// memberships at the desk
on('POST',/^\/memberships\/(\d+)\/freeze$/,(b,msid)=>{walk(o=>{if(o.id===msid&&'freeze_start' in o){if(b.off){o.freeze_start=null;o.freeze_end=null;if(o.status==='frozen')o.status='active'}else{o.freeze_start=b.start;o.freeze_end=b.end;if(b.start<=today())o.status='frozen'}}});return {ok:true}});
on('POST',/^\/memberships\/(\d+)\/cancel$/,(b,msid)=>{let end=b.end||R[`/memberships/${msid}/cancel`]?.end;walk(o=>{if(o.id===msid&&'freeze_start' in o){if(b.undo){o.status='active';o.end=null}else{o.status='canceling';o.end=end;o.reason=b.reason}}});return {end}});
on('POST',/^\/members\/(\d+)\/portal$/,(b,mid)=>{const m=memberOf(mid);return {login:`(${m.phone.slice(1,4)}) ${m.phone.slice(4,7)}-${m.phone.slice(7)}`,password:'demo-'+String(mid).padStart(4,'0')}});
on('PATCH',/^\/equipment\/(\d+)$/,(b,eid)=>{walk(o=>{if(o.id===eid&&'every_days' in o&&b.status)o.status=b.status});if(b.status&&b.status!=='ok'){const e=R['/equipment/'+eid];e.log.unshift({id:id(),date:today(),kind:'issue',text:b.text||'Flagged',cost_cents:0,by:user()});if(!R['/today'].equipment.some(x=>x.id===eid))R['/today'].equipment.push({id:eid,name:e.name,area:e.area,status:b.status})}else R['/today'].equipment=R['/today'].equipment.filter(x=>x.id!==eid);return {ok:true}});
on('POST',/^\/equipment\/(\d+)\/log$/,(b,eid)=>{const e=R['/equipment/'+eid];e.log.unshift({id:id(),date:b.date,kind:b.kind,text:b.text,cost_cents:b.cost_cents||0,by:user()});R['/equipment'].spent+=b.cost_cents||0;return {ok:true}});
on('POST',/^\/logout$/,()=>({ok:true}));
