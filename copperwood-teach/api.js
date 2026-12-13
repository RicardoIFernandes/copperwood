// Fake server for the static demo. Every screen's answer was recorded from the real server (demo/build.py) into data.json.
// The main actions are replayed here with the same rules as app/school.py, app/agent.py (script without AI) and app/billing.py:
// attendance and makeup credits, lesson notes, cancelling, the leads board, texting, follow-ups, invoices, the family portal.
// What the visitor does is kept as a list of actions in this browser only and replayed on the next visit.
const KEY='cwteach-demo',RD=Date;let S,R,ops=[],seq=900000,out=false,NOW=0;
const base=new URL('.',import.meta.url);
const ready=(async()=>{S=await(await fetch(new URL('data.json',base))).json();R=structuredClone(S.R);
  const t0=RD.now(),now=()=>S.now*1000+(RD.now()-t0);if(!globalThis.__cwtClock){globalThis.__cwtClock=1;globalThis.Date=class extends RD{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}}
  let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch{}if(s&&s.v===S.version)for(const o of s.ops){try{NOW=o.t;run(o);ops.push(o)}catch{}}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:S.version,ops}))}catch{}};
export const reset=()=>{localStorage.removeItem(KEY);location.hash='';location.reload()};
globalThis.__reset=reset;
export const pic=id=>new URL(`photo-${id}.jpg`,base).href;

// ---- basics
const DAY=86400,clone=x=>x===undefined?x:JSON.parse(JSON.stringify(x)),ts=()=>NOW||Date.now()/1000;
const fail=(m,s=400)=>{const e=new Error(m);e.status=s;throw e};
const NA='This part is turned off in the demo. It works in the full version.';
const iso=t=>{const d=new RD(t*1000);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,0)}-${String(d.getDate()).padStart(2,0)}`};
const today=()=>iso(ts()),addDays=(s,n)=>{const d=new RD(s+'T12:00');d.setDate(d.getDate()+n);return iso(d/1000)};
const first=n=>(n||'').split(' ')[0],dig=v=>String(v??'').replace(/\D/g,''),tel=v=>{const d=dig(v);return d.length===10?'1'+d:d};
export const fold=v=>String(v??'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const money=c=>(c<0?'-':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const wd=s=>(new RD(s+'T12:00').getDay()+6)%7,clock=t=>{let [h,m]=t.split(':').map(Number);const p=h<12?'AM':'PM';h=h%12||12;return `${h}:${String(m).padStart(2,0)} ${p}`};
const say=(d,t)=>{const n=Math.round((new RD(d+'T12:00')-new RD(today()+'T12:00'))/864e5);return `${n===0?'today':n===1?'tomorrow':WEEK[wd(d)]}, ${MON[+d.slice(5,7)-1]} ${+d.slice(8)} at ${clock(t)}`};
const start=l=>new RD(`${l.date}T${l.time}`).getTime()/1000;
const office=()=>R['/me'].office,id=()=>++seq;
// every copy of a record in every recorded answer
function walk(fn,o=R){if(Array.isArray(o))o.forEach(x=>walk(fn,x));else if(o&&typeof o==='object'){fn(o);for(const k in o)if(o[k]&&typeof o[k]==='object')walk(fn,o[k])}}
const lists=p=>Object.keys(R).filter(k=>k===p||k.startsWith(p+'?')).map(k=>R[k]);

// ---- reading
export async function api(path,o={}){await ready;const m=o.method||(o.body||o.form?'POST':'GET');
  if(m==='GET')return clone(read(path));
  const b=o.form?Object.fromEntries([...o.form.entries()].filter(([,v])=>typeof v==='string')):clone(o.body||{});
  const op={m,path,b,t:Date.now()/1000};NOW=op.t;try{const r=run(op);ops.push(op);save();return clone(r)}finally{NOW=0}}
function read(path){
  if(path.startsWith('/portal')&&out&&!path.includes('/login'))fail('Please sign in.',401);
  if(path.startsWith('/search?q='))return search(decodeURIComponent(path.slice(10)));
  if(path in R)return R[path];
  const u=new URL(path,'http://x'),p=new URLSearchParams(u.search);
  if(p.has('branch')){p.delete('branch');const k=u.pathname+(p.size?'?'+p:'');if(k in R)return R[k]}
  if(u.pathname==='/lessons'){const a=p.get('start'),t=p.get('teacher');for(const k in R)if(k.startsWith('/lessons?start='+a)&&(!t||k.includes('teacher='+t)))return R[k];return {lessons:[],events:[],closures:[],holidays:{}}}
  fail('This screen is not part of the demo.',404)}
function search(q){const f=fold(q),hit=s=>fold(s).includes(f)||(dig(q).length>=4&&dig(s).includes(dig(q)));
  return {students:R['/students'].filter(s=>hit(s.name)).slice(0,6),classes:R['/classes'].filter(k=>hit(k.name)).slice(0,5),
    families:R['/clients'].filter(c=>hit(c.name)||hit(c.phone)).slice(0,6),leads:R['/contacts'].filter(c=>!c.client_id&&(hit(c.name)||hit(c.phone))).slice(0,5)}}

// ---- actions
const RULES=[];const on=(m,re,fn)=>RULES.push([m,re,fn]);
function run(op){for(const [m,re,fn] of RULES){const x=op.m===m&&re.exec(op.path.split('?')[0]);if(x)return fn(op.b,...x.slice(1).map(v=>isNaN(v)?v:+v))}fail(NA)}

// attendance (school.mark / school.credit)
const lesson=lid=>R['/lessons/'+lid]||fail('Not found.',404);
function credit(sid,l){const o=office(),mid=id(),m={id:mid,office_id:1,student_id:sid,from_lesson:l.id,to_lesson:null,expires:addDays(l.date,o.makeup_days),status:'open',created_at:ts(),missed:l.date,class:l.class,to_date:null,to_time:null};
  const st=R['/students/'+sid];if(st&&!st.makeups.some(x=>x.from_lesson===l.id&&x.status==='open'))st.makeups.push(m);return mid}
function mark(l,sid,status,note){const p=[...l.students,...l.makeups].find(s=>s.id==sid)||fail('This student is not in this lesson.');p.status=status;if(note)p.note=note;
  const all=[...l.students,...l.makeups];l.marked=all.filter(s=>s.status).length;l.came=all.filter(s=>['present','late'].includes(s.status)).length;l.taken_at??=ts();
  if(l.status==='scheduled'&&l.date<=today())l.status='held';
  walk(x=>{if(x.id===l.id&&'class_id' in x&&'date' in x&&x!==l)Object.assign(x,{marked:l.marked,came:l.came,status:l.status,taken_at:l.taken_at})});
  const st=R['/students/'+sid];if(st){const u=st.upcoming.find(x=>x.id===l.id);if(u)u.away=['absent','excused'].includes(status)?status:null;
    if(l.date<=today()){st.attendance=st.attendance.filter(a=>a.lesson_id!==l.id);st.attendance.unshift({status,note:note||null,lesson_id:l.id,date:l.date,time:l.time,topic:l.topic,class:l.class})}
    if(status!=='excused')st.makeups=st.makeups.filter(m=>!(m.from_lesson===l.id&&m.status==='open'))}
  return status==='excused'?credit(sid,l):null}
on('POST',/^\/lessons\/(\d+)\/attendance$/,(b,lid)=>{const l=lesson(lid);if(l.status==='canceled')fail('This lesson was cancelled.',409);
  if(start(l)-12*3600>ts()&&b.status!=='excused')fail('Attendance opens on the day of the lesson. To excuse an absence in advance, mark it excused.',409);
  if(b.contact_id){const t=l.trials.find(t=>t.id==b.contact_id)||fail("Pick came or didn't come.");t.trial_status=b.trial_status;
    walk(x=>{if(x.id==b.contact_id&&'stage' in x&&'phone' in x)Object.assign(x,{trial_status:b.trial_status,stage:b.trial_status==='came'?'trial_done':'trial',stage_at:ts()})});return l}
  if(b.all){for(const s of [...l.students,...l.makeups])if(!s.status)mark(l,s.id,b.all);return l}
  if(!['present','late','absent','excused'].includes(b.status))fail('Pick present, late, absent or excused.');
  const credit_=mark(l,+b.student_id,b.status,b.note);return {...l,credit:credit_}});
on('PATCH',/^\/lessons\/(\d+)$/,(b,lid)=>{const l=lesson(lid);for(const k of ['topic','homework','notes'])if(k in b)l[k]=b[k]||null;if(Object.keys(b).some(k=>!['topic','homework','notes'].includes(k)))fail(NA);return l});
const setLesson=(lid,up)=>{const l=lesson(lid);Object.assign(l,up);walk(x=>{if(x.id===l.id&&'class_id' in x&&'date' in x)Object.assign(x,up)});return l};
on('POST',/^\/lessons\/(\d+)\/cancel$/,(b,lid)=>{setLesson(lid,{status:'canceled',reason:b.reason||'Cancelled',edited:1});return {sent:0,failed:0}});
on('POST',/^\/lessons\/(\d+)\/restore$/,(b,lid)=>setLesson(lid,{status:'scheduled',reason:null}));
on('POST',/^\/makeups\/(\d+)\/book$/,(b,mid)=>{let to;for(const k in R)if(k.startsWith('/makeups/'+mid+'/'))to=R[k].find(x=>x.id==b.lesson_id);to||fail('That class just filled up.',409);
  walk(x=>{if(x.id===mid&&'from_lesson' in x)Object.assign(x,{status:'booked',to_lesson:to.id,to_date:to.date,to_time:to.time})});return to});
on('POST',/^\/makeups\/(\d+)\/release$/,(b,mid)=>{walk(x=>{if(x.id===mid&&'from_lesson' in x)Object.assign(x,{status:'open',to_lesson:null,to_date:null,to_time:null})});return {ok:true}});
on('POST',/^\/students\/(\d+)\/notes$/,(b,sid)=>{const st=R['/students/'+sid]||fail('Not found.',404),sk={};for(const k in b)if(k.startsWith('sk_')&&b[k])sk[k.slice(3)]=+b[k];
  const n={id:id(),student_id:sid,date:today(),kind:b.kind||'note',title:b.title||null,text:b.text||'',skills:sk,visible:b.visible?1:0,teacher:R['/me'].user.name};st.notes_list.unshift(n);return n});
on('PATCH',/^\/notes\/(\d+)$/,(b,nid)=>{let n;walk(x=>{if(x.id===nid&&'skills' in x&&'kind' in x){n=x;for(const k of ['title','text'])if(k in b)x[k]=b[k];if('visible' in b)x.visible=b.visible?1:0}});return n||fail('Not found.',404)});
on('POST',/^\/students\/(\d+)\/draft$/,()=>fail('Progress report drafts use the AI, which is off in the demo.'));

// conversations (crm.py, agent.py without AI)
const contacts=()=>R['/contacts'],detail=cid=>R['/contacts/'+cid];
const setContact=(cid,up)=>walk(x=>{if(x.id==cid&&'stage' in x&&'phone' in x&&'bot_enabled' in x)Object.assign(x,up)});
function say1(cid,direction,text,extra={}){const c=detail(cid),m={id:id(),direction,kind:'text',text,document_id:null,status:direction==='in'?null:'simulated',ts:ts(),...extra};c.messages.push(m);
  setContact(cid,{last_at:m.ts,last_preview:text.slice(0,200),last_direction:direction,...(direction==='in'?{last_in_at:m.ts,unread:1}:{})});
  const l=contacts(),i=l.findIndex(x=>x.id==cid);if(i>0)l.unshift(...l.splice(i,1));return m}
on('PATCH',/^\/contacts\/(\d+)$/,(b,cid)=>{const up={};for(const k of ['stage','lost_reason','needs_human','bot_enabled','archived','notes'])if(k in b)up[k]=typeof b[k]==='boolean'?+b[k]:b[k];
  if(up.stage)up.stage_at=ts();if(up.bot_enabled)up.bot_paused_until=null;if(up.needs_human===0)up.urgency=null;setContact(cid,up);
  if(up.archived)for(const l of [...lists('/contacts'),...lists('/pipeline').map(p=>p.contacts)])l.splice(0,l.length,...l.filter(x=>x.id!=cid));return detail(cid)});
on('POST',/^\/contacts\/(\d+)\/send$/,(b,cid)=>{detail(cid)||fail('Not found.',404);if(detail(cid).opted_out)fail('This number replied STOP.',409);say1(cid,'out',b.text);setContact(cid,{needs_human:0,unread:0,bot_paused_until:ts()+12*3600});return {ok:true,status:'simulated'}});
on('POST',/^\/contacts\/(\d+)\/(trial|enroll)$/,()=>fail(NA));
function newContact(phone,name){const cid=id(),c={id:cid,office_id:1,client_id:null,branch_id:null,phone,email:null,name:name||null,stage:'new',urgency:null,student:null,age:null,course_id:null,trial_lesson:null,trial_status:null,
  lost_reason:null,summary:null,wants:null,source:'sms',notes:null,offer:null,bot_enabled:1,bot_paused_until:null,needs_human:0,unread:1,last_at:ts(),last_in_at:ts(),last_preview:'',last_direction:'in',stage_at:ts(),consent_at:null,
  opted_out:0,archived:0,created_at:ts(),updated_at:ts(),course:null};contacts().unshift(c);R['/contacts/'+cid]={...clone(c),client:null,students:[],trial:null,next:[],messages:[]};
  for(const p of lists('/pipeline'))p.contacts.unshift({...clone(c),branch:null,subject:null,trial_date:null,trial_time:null});return cid}
const has=(t,ws)=>ws.some(w=>new RegExp(`\\b${w}\\b`).test(t));
function dayHint(t){const w=t.split(' ');if(w.includes('tomorrow'))return addDays(today(),1);if(w.includes('today')||w.includes('tonight'))return today();
  const D=['monday','tuesday','wednesday','thursday','friday','saturday','sunday'],n=wd(today());for(let i=0;i<7;i++)if(w.includes(D[i])||w.includes(D[i].slice(0,3)))return addDays(today(),i===n?0:((i-n)%7+7)%7||7);return null}
function bot(cid){const c=detail(cid),o=office(),t=fold(c.messages.at(-1).text);
  if(t==='stop'){setContact(cid,{opted_out:1});return say1(cid,'out',`${o.name}: you're unsubscribed and won't get more texts. Reply START to resubscribe.`)}
  if(t==='start'){setContact(cid,{opted_out:0});return say1(cid,'bot',`${o.name}: you're resubscribed. Reply STOP to opt out.`)}
  if(c.opted_out)return;if(t==='help')return say1(cid,'bot',`${o.name}: for help call ${o.phone?'('+o.phone.slice(1,4)+') '+o.phone.slice(4,7)+'-'+o.phone.slice(7):'us'}. Msg & data rates may apply. Reply STOP to opt out.`);
  if(!o.bot_enabled||!c.bot_enabled||(c.bot_paused_until||0)>ts())return setContact(cid,{needs_human:1});
  const hello=c.messages.some(m=>m.direction==='bot')?'':`Hi${c.client_id?' '+first(c.client||c.name):''}! This is the virtual assistant for ${o.name}. `;
  const team=(text,urgent)=>{setContact(cid,{needs_human:1,...(urgent?{urgency:'high'}:{})});return say1(cid,'bot',hello+text)};
  if(has(t,S.urgent.map(fold)))return team(`I've alerted our team right now and someone will reach you as soon as possible. You can also call ${o.phone?'('+o.phone.slice(1,4)+') '+o.phone.slice(4,7)+'-'+o.phone.slice(7):'us'}. If anyone is in danger, call 911.`,true);
  if(S.pickup.some(w=>t.includes(w)))return team("Thanks! A change in who picks up must be confirmed by our team, so I've passed this to them right now. They'll reply here; for today, please also call the front desk.");
  if(c.client_id&&S.absent.map(fold).some(w=>t.includes(w))){const day=dayHint(t),pool=c.next.map(x=>({...x,l:R['/lessons/'+x.id]})).filter(x=>x.l&&x.l.status!=='canceled'&&(day?x.l.date===day:x.l.date<=addDays(today(),2)&&start(x.l)>ts()-3600));
    const named=pool.filter(x=>t.split(' ').includes(fold(first(x.student)))),p=named.length?named:pool,kids=[...new Set(p.map(x=>x.student))];
    if(kids.length>1)return say1(cid,'bot',hello+'Sorry to hear that. Who will miss class? '+kids.map(first).sort().join(' or ')+'?');
    if(p.length){const x=p[0],l=x.l,sid=c.students.find(s=>s.name===x.student)?.id,notice=start(l)-ts()>=o.notice_hours*3600;
      const st=l.students.find(s=>s.id===sid);if(st){st.status='excused';st.note='Reported by text';const sr=R['/students/'+sid];const u=sr?.upcoming.find(u=>u.id===l.id);if(u)u.away='excused';if(notice)credit(sid,l)}
      const why=notice?`they get a makeup credit to use within ${o.makeup_days} days`:`absences reported less than ${o.notice_hours} hours before class don't get a makeup credit`;
      return say1(cid,'bot',`${hello}Thanks for letting us know. I've marked ${first(x.student)} absent for ${say(l.date,l.time)}; ${why}.${t.includes('sick')?' Feel better!':''}`)}}
  if(has(t,S.price.map(fold))||/\b(class|classes|course|courses|trial|enroll|sign up)\b/.test(t)){const cs=R['/courses'].filter(k=>k.active&&k.public),w=cs.filter(k=>t.includes(fold(k.subject))),l=(w.length?w:cs).slice(0,4);
    const P={monthly:'per month',lesson:'per lesson',term:'for the whole term'};
    return say1(cid,'bot',hello+l.map(k=>`${k.name}: ${money(k.price_cents)} ${P[k.pricing]}`).join('\n')+'\n\nThe first class is a free trial. Want me to find you a time?')}
  return team("Got it, I've passed this to our team and they'll reply here. To see our classes, just text “classes”.")}
on('POST',/^\/simulate$/,b=>{const p=tel(b.phone);if(p.length!==11)fail('Enter a 10-digit phone number.');if(!b.text)fail('Write the message.');
  let cid=contacts().find(c=>c.phone===p)?.id;if(!cid)cid=newContact(p,b.name);say1(cid,'in',b.text);bot(cid);return {id:cid}});
on('POST',/^\/message$/,b=>{let cid=b.contact_id||contacts().find(c=>c.client_id==b.client_id)?.id;
  if(!cid){const f=R['/clients/'+b.client_id]||fail('Not found.',404);cid=newContact(f.phone,f.name);setContact(cid,{client_id:f.id,stage:'family',unread:0});detail(cid).client=f.name}
  say1(cid,'out',b.text);setContact(cid,{unread:0});if(b.key){const f=R['/followups'];f.items=f.items.filter(i=>i.key!==b.key);f.result.sent++}return {ok:true,status:'simulated'}});
on('POST',/^\/followups\/skip$/,b=>{const f=R['/followups'];f.items=f.items.filter(i=>i.key!==b.key);return {ok:true}});
on('POST',/^\/leads\/mark$/,b=>{const L=R['/leads'];if(b.status==='person'){const [k,...rest]=b.key.split(':'),who=rest.pop(),camp=rest.length?[k,...rest].join(':'):k;
    for(const c of L.base)if(c.key===camp)c.people=c.people.filter(p=>String(p.client_id||'c'+p.contact_id)!==who);L.base=L.base.filter(c=>c.people.length)}
  else{L.base=L.base.filter(c=>c.key!==b.key);L.ideas=L.ideas.filter(c=>c.key!==b.key)}return {ok:true}});
on('POST',/^\/notifications\/read$/,()=>{const n=R['/notifications'];n.items.forEach(i=>i.read=1);n.unread=0;return {ok:true}});

// billing (billing.py)
const invCopies=iid=>{const l=[];walk(x=>{if(x.id===iid&&'amount_cents' in x&&'due' in x)l.push(x)});return l};
function paid(iid,method){const l=invCopies(iid);l.length||fail('Not found.',404);const i=l[0];if(i.paid_at)return i;for(const x of l)Object.assign(x,{paid_at:today(),method});
  const tk=i.pay_token;if(tk&&R['/pay/'+tk])Object.assign(R['/pay/'+tk],{paid:true,paid_at:today()});const s=R['/billing/summary'];s.collected+=i.amount_cents;s.open-=i.amount_cents;if(i.due<today())s.overdue-=i.amount_cents;return i}
on('PATCH',/^\/invoices\/(\d+)$/,(b,iid)=>{if(b.paid)return paid(iid,b.method||'card');if(b.paid===false){for(const x of invCopies(iid))Object.assign(x,{paid_at:null,method:null});return {ok:true}}fail(NA)});
on('POST',/^\/invoices\/(\d+)\/send$/,(b,iid)=>{const i=invCopies(iid)[0]||fail('Not found.',404);for(const x of invCopies(iid))x.sent_at=ts();return {url:new URL('pay/?t='+i.pay_token,base).href,status:'simulated'}});
on('DELETE',/^\/invoices\/(\d+)$/,(b,iid)=>{for(const l of lists('/invoices'))l.splice(0,l.length,...l.filter(x=>x.id!==iid));return {ok:true}});
on('POST',/^\/billing\/run$/,b=>{const p=R['/billing/preview?period='+b.period]||(R['/billing/preview'].period===b.period?R['/billing/preview']:fail(NA));let n=0,tot=0;
  for(const f of p.families.filter(f=>!b.clients||b.clients.includes(f.client_id))){const iid=id(),tk='demo-'+iid,i={id:iid,office_id:1,client_id:f.client_id,branch_id:f.branch_id,title:`Tuition ${p.label}`,period:p.period,amount_cents:f.amount_cents,
    tax_cents:f.tax_cents,due:p.due,paid_at:null,method:null,pay_token:tk,sent_at:null,late_of:null,created_at:ts(),updated_at:ts(),client:f.client,phone:f.phone,branch:null};
    for(const [k,l] of Object.entries(R))if(k==='/invoices'||k==='/invoices?branch='+f.branch_id)l.unshift(clone(i));
    R['/pay/'+tk]={title:i.title,amount_cents:i.amount_cents,tax_cents:i.tax_cents,due:i.due,paid:false,paid_at:null,lines:f.lines,family:first(f.client),card:false,demo:true,office:R['/pay/'+Object.keys(R).find(k=>k.startsWith('/pay/'))?.slice(5)]?.office};
    const fam=R['/clients/'+f.client_id];if(fam)fam.invoices.unshift(clone(i));n++;tot+=f.amount_cents}
  for(const q of [p,R['/billing/preview'].period===b.period?R['/billing/preview']:null].filter(Boolean)){q.billed={n:q.billed.n+n,c:q.billed.c+tot};q.families=q.families.filter(f=>b.clients&&!b.clients.includes(f.client_id))}
  return {invoices:n,total_cents:tot}});
on('PATCH',/^\/office$/,b=>{const o=office();for(const k in b)if(!/token|key|sid|disconnect/.test(k))o[k]=b[k];return o});

// family portal, public page and pay page (portal.py)
const P=()=>R['/portal'];
on('POST',/^\/portal\/[\w-]+\/(login|accept)$/,()=>{out=false;return {ok:true}});
on('POST',/^\/portal\/logout$/,()=>{out=true;return {ok:true}});
on('POST',/^\/portal\/absence$/,b=>{const k=P().students.find(s=>s.id==b.student_id)||fail('Not found.',404),x=k.next.find(x=>x.id==b.lesson_id)||fail('Pick the class.'),l=R['/lessons/'+x.id],o=office();
  x.away='excused';const notice=l&&start(l)-ts()>=o.notice_hours*3600;if(l){const st=l.students.find(s=>s.id===k.id);if(st)st.status='excused'}
  if(notice){const mid=l?credit(k.id,l):id();k.makeups.push({id:mid,expires:addDays(x.date,o.makeup_days),status:'open',missed:x.date,class:l?.class||x.course,to_date:null,to_time:null})}
  return {ok:true,why:`Thanks! ${first(k.name)} is marked absent. `+(notice?`You have a makeup credit to use within ${o.makeup_days} days.`:`Absences reported less than ${o.notice_hours} hours before class don't get a makeup credit.`)}});
on('POST',/^\/portal\/message$/,b=>{if(!b.text)fail('Write the message.');P().messages.push({direction:'in',text:b.text,ts:ts()});const c=contacts().find(c=>c.client_id===1);
  if(c){say1(c.id,'in',b.text,{kind:'portal'});setContact(c.id,{needs_human:1})}return {ok:true,urgent:has(fold(b.text),S.urgent.map(fold))}});
on('POST',/^\/portal\/events\/(\d+)$/,(b,eid)=>{const e=P().events.find(e=>e.id===eid)||fail('Event not found.',404);e.mine=b.going===false?null:'going';return {status:e.mine||'no'}});
on('POST',/^\/portal\/makeups\/(\d+)$/,(b,mid)=>{const to=(R[`/portal/makeups/${mid}/options`]||[]).find(x=>x.id==b.lesson_id)||fail('That class just filled up.',409);
  for(const k of P().students)for(const m of k.makeups)if(m.id===mid)Object.assign(m,{status:'booked',to_date:to.date,to_time:to.time});return to});
on('POST',/^\/portal\/documents$/,()=>fail(NA));
// schedule builder: the demo shows a plan already built; the search itself runs on the server
const PLAN='The demo shows a schedule already built. In the full version you change the plan and the builder runs again in about two seconds.';
on('POST',/^\/plans\/(\d+)\/solve$/,(b,pid)=>R['/plans/'+pid]||fail('Not found.',404));
on('PATCH',/^\/plans\/(\d+)$/,()=>fail(PLAN));on('POST',/^\/plans(?:\/(\d+)\/apply)?$/,()=>fail(PLAN));on('DELETE',/^\/plans\/(\d+)$/,()=>fail(PLAN));
on('POST',/^\/public\/[\w-]+\/trial$/,b=>{if(!b.name||!b.student||dig(b.phone).length<10)fail("Enter your name, the student's first name and a 10-digit phone number.");
  let x;for(const k in R)if(k.includes('/trials?'))x??=R[k].find(l=>l.id==b.lesson_id);x||fail('That class just filled up. Please pick another time.',409);return {ok:true,lesson:x}});
on('POST',/^\/public\/[\w-]+\/events\/(\d+)$/,b=>{if(!b.name||dig(b.phone).length<10)fail('Enter your name and a 10-digit phone number.');return {ok:true,status:'going'}});
on('POST',/^\/pay\/([\w-]+)$/,(b,tk)=>{let iid;walk(x=>{if(x.pay_token===tk&&'amount_cents' in x)iid=x.id});if(iid)paid(iid,'card');else if(R['/pay/'+tk])Object.assign(R['/pay/'+tk],{paid:true,paid_at:today()});return {}});
on('POST',/^\/logout$/,()=>({ok:true}));
export const _test={ready,read,run:op=>{NOW=op.t||Date.now()/1000;try{return run(op)}finally{NOW=0}},get R(){return R}};
