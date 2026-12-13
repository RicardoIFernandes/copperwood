// Fake server: answers inside the browser from the fictional data in data.json.
// Nothing typed here leaves the visitor's computer. The rules copy app/agenda.py, app/jobs.py, app/parts.py, app/followups.py,
// app/agent.py (script without AI) and app/main.py; demo/check.py compares the key ones with the Python.
const KEY='cwhvac-demo',R=Date;let S,T,seq=90000;
const base=new URL('.',import.meta.url);
const ready=typeof document==='undefined'?null:(async()=>{S=await(await fetch(new URL('data.json',base))).json();let s;try{s=JSON.parse(localStorage.getItem(KEY))}catch{}
  if(s&&s.v===S.version){T=s.T;seq=s.seq}else T=structuredClone(S.tables);
  const t0=R.now(),now=()=>S.now*1000+(R.now()-t0);globalThis.Date=class extends R{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}})();
let warned;const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({v:S.version,T,seq}))}catch{warned??=setTimeout(()=>alert('The demo ran out of space in this browser. Use “Start over” on the Today screen.'))}};
globalThis.addEventListener?.('storage',e=>{if(e.key===KEY&&e.newValue){const s=JSON.parse(e.newValue);if(s.v===S?.version){T=s.T;seq=s.seq}}});
export const reset=()=>{localStorage.removeItem(KEY);location.hash='';location.reload()};
export const pic=id=>T?.documents.find(d=>d.id==id)?.url||new URL(`photo-${id}.jpg`,base).href;
export const tagPic=tag=>pic(T.equipment.find(e=>e.tag===tag)?.photo_id);

// ---- basics
const DAY=86400,ts=()=>Date.now()/1000,id=()=>++seq,fail=(m,s=400)=>{const e=new Error(m);e.status=s;throw e};
const get=(t,i)=>T[t].find(x=>x.id==i)||fail('Not found.',404),find=(t,i)=>i==null||i===''?undefined:T[t].find(x=>x.id==i);
const NA='This is turned off in the demo. It works in the full version.',first=n=>(n||'').split(' ')[0],token=()=>'demo-'+Math.random().toString(36).slice(2,12)+Math.random().toString(36).slice(2,8);
export const fold=v=>String(v??'').normalize('NFKD').replace(/[^\x00-\x7f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const s=(b,k,n=300)=>b[k]==null?'':String(b[k]).trim().slice(0,n),pickKeys=(o,ks)=>Object.fromEntries(ks.map(k=>[k,o[k]??null]));
const cmp=(a,b)=>(a??'')<(b??'')?-1:(a??'')>(b??'')?1:0,nocase=(a,b)=>cmp((a||'').toLowerCase(),(b||'').toLowerCase()),byId=(a,b)=>a.id-b.id;
const desc=(...ks)=>(a,b)=>{for(const k of ks){const c=cmp(b[k],a[k]);if(c)return c}return b.id-a.id};
const byTime=(a,b)=>cmp(a.date,b.date)||cmp(a.time,b.time)||a.id-b.id,byTs=(a,b)=>a.ts-b.ts||a.id-b.id;
const pyRound=x=>{const f=Math.floor(x),r=x-f;return r>.5?f+1:r<.5?f:(f%2?f+1:f)},roundN=(x,n)=>{const a=Math.abs(x),s=a.toFixed(n+30),dot=s.indexOf('.'),cut=s.slice(0,n?dot+1+n:dot),v=/^50*$/.test(s.slice(dot+1+n))&&+cut.at(-1)%2===0?+cut:+a.toFixed(n);return x<0?-v:v};
const sqlRound=x=>Math.sign(x)*Math.floor(Math.abs(x)+.5);
const num=(v,l,lo,hi)=>{if(v==null||v==='')return null;const t=String(v).replaceAll(',','').trim(),x=Number(t);if(t===''||Number.isNaN(x))fail(`${l}: not a number.`);if(!(x>=lo&&x<=hi))fail(`${l}: please check the number.`);return x};
const dig=v=>String(v??'').replace(/\D/g,''),tel=v=>{const d=dig(v);return d.length===10?'1'+d:d},telOk=v=>{const d=tel(v);return d.length===11&&d[0]==='1'&&!'01'.includes(d[1])&&!'01'.includes(d[4])},telKey=v=>tel(v).slice(-10);
const showTel=p=>{const m=/^1(\d{3})(\d{3})(\d{4})$/.exec(p||'');return m?`(${m[1]}) ${m[2]}-${m[3]}`:p||''};
const money=c=>(c<0?'-':'')+'$'+(Math.abs(c)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const mdy=v=>v?`${v.slice(5,7)}/${v.slice(8,10)}/${v.slice(0,4)}`:'',clock=t=>{if(!t)return'';const h=+t.slice(0,2);return`${h%12||12}:${t.slice(3,5)} ${h<12?'AM':'PM'}`};
const D=x=>new R(x+'T00:00:00Z'),iso=d=>d.toISOString().slice(0,10),add=(x,n)=>iso(new R(D(x).getTime()+n*864e5)),diff=(a,b)=>Math.round((D(a)-D(b))/864e5);
const today=()=>S.me.today,wd=x=>(D(x).getUTCDay()+6)%7,office=()=>S.me.office,team=i=>S.me.team.find(t=>t.id==i);
const isoD=(v,l='Date')=>{const x=String(v??'');if(!/^\d{4}-\d\d-\d\d$/.test(x)||Number.isNaN(D(x).getTime())||iso(D(x))!==x)fail(`${l} is not valid.`);return x};
const hour=v=>{const x=String(v??'').slice(0,5);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(x))fail('Pick a time.');return x};

// ---- schedule (app/agenda.py, app/us.py)
function nth(y,mo,w,n){if(n>0){const d=new R(R.UTC(y,mo-1,1)),off=(w-(d.getUTCDay()+6)%7+7)%7;return iso(new R(d.getTime()+(off+7*(n-1))*864e5))}const d=new R(R.UTC(y,mo,0));return iso(new R(d.getTime()-(((d.getUTCDay()+6)%7)-w+7)%7*864e5))}
const HOL={},holidays=y=>HOL[y]??={[`${y}-01-01`]:"New Year's Day",[nth(y,5,0,-1)]:'Memorial Day',[`${y}-07-04`]:'Independence Day',[nth(y,9,0,1)]:'Labor Day',[nth(y,11,3,4)]:'Thanksgiving',[`${y}-12-25`]:'Christmas Day'};
const holiday=x=>!!holidays(+x.slice(0,4))[x];
const mins=t=>+t.slice(0,2)*60+ +t.slice(3,5),hhmm=m=>`${String(m/60|0).padStart(2,0)}:${String(m%60).padStart(2,0)}`;
const STATUS=['requested','scheduled','confirmed','en_route','onsite','estimate','parts','working','done','closed','no_show','canceled'],BUSY=STATUS.slice(0,10),OPEN=['en_route','onsite','estimate','parts','working','done'];
const PUBLIC=['maintenance','diagnostic','repair','estimate','iaq','thermostat','duct'],WINDOW=120,UPCOMING=['requested','scheduled','confirmed'];
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()},techs=()=>S.me.team.filter(u=>u.active&&u.role==='tech');
export function freeSlots(o,jobs,day,minutes,now,tod,crews,user){const h=o.hours[String(wd(day))];if(!h||day<tod||holiday(day))return[];const drive=o.travel_min,cap=user?1:Math.max(1,crews),out=[],end=mins(h[1]),floor=day===tod?now+60:-1;
  const taken=jobs.filter(j=>j.date===day&&BUSY.includes(j.status)&&(!user||j.user_id==user)).map(j=>[mins(j.time),mins(j.time)+j.minutes+drive]);
  for(let m=mins(h[0]);m+minutes<=end;m+=o.slot_min){const pts=[m,...taken.map(x=>x[0]).filter(a=>m<a&&a<m+minutes+drive)];if(m>floor&&pts.every(p=>taken.filter(([a,b])=>a<=p&&p<b).length<cap))out.push(hhmm(m))}return out}
const free=(day,minutes=60,user=0)=>freeSlots(office(),T.jobs,day,+minutes,nowMin(),today(),techs().length,user);
function nextFree(minutes=60,n=3,start=today(),part=''){const out=[];let day=start;for(let i=0;i<30;i++){const l=free(day,minutes).filter(t=>!part||(t<'12:00')===(part==='morning'));if(l.length)out.push(...(l.length>1?[l[0],l[l.length>>1]]:l).map(time=>({date:day,time})));if(out.length>=n)break;day=add(day,1)}return out.slice(0,n)}
const WEEK=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const say=(d,h)=>{const n=diff(d,today());return`${n===0?'today':n===1?'tomorrow':WEEK[wd(d)]}, ${MON[+d.slice(5,7)-1]} ${+d.slice(8)}, arriving between ${clock(h)} and ${clock(hhmm(Math.min(mins(h)+WINDOW,23*60+59)))}`};
const kname=k=>S.me.job_kinds[k].name;
function book(o){const k=S.me.job_kinds[o.kind]||fail('Unknown job type.'),minutes=Math.trunc(+o.minutes||k.minutes);if(!(minutes>=15&&minutes<=720))fail('Job length is not valid.');const strict=o.strict!==false;delete o.strict;
  if(strict&&!free(o.date,minutes).includes(o.time))fail('That time was just taken. Please pick another one.',409);
  const j={client_id:null,contact_id:null,user_id:null,who:null,units:[],priority:'normal',address:null,reason:null,notes:null,source:null,en_route_at:null,arrived_at:null,started_at:null,done_at:null,closed_at:null,stage_at:null,reminded_at:null,quote_token:null,quote_sent_at:null,quote_answered_at:null,...o,minutes,id:id(),created_at:ts(),updated_at:ts()};T.jobs.push(j);return j}
const note=(key,title,body,link,level='info')=>{if(T.notifications.some(n=>n.key===key))return false;T.notifications.unshift({id:id(),key,level,title,body:body||'',link:link||'',read:0,created_at:ts()});return true};
const touch=cid=>{const c=find('clients',cid);if(c)c.last_contact=ts()};

// ---- jobs (app/jobs.py)
const VIEWS=['house','outdoor','indoor'],MARKS=['repair','existing','watch'],FILTERS=['clean','dirty','missing','replaced'],INSPECTED=['estimate','parts','working','done','closed'],ANSWERABLE=['estimate','onsite','working','parts'];
const STAMP={en_route:'en_route_at',onsite:'arrived_at',working:'started_at',done:'done_at',closed:'closed_at'};
const PHOTO=['id','filename','caption','taken_on','kind','record_id','job_id','equipment_id','mark','client_visible','created_at'],photoRow=d=>pickKeys(d,PHOTO);
const unitsOf=j=>(j.units||[]).map(i=>find('equipment',i)).filter(Boolean);
function seeJob(j){const k=find('clients',j.client_id),ct=find('contacts',j.contact_id),u=team(j.user_id),L=T.lines.filter(q=>q.job_id==j.id),us=unitsOf(j);
  return{...j,client:k?.name??null,phone:k?.phone??ct?.phone??null,plan_until:k?.plan_until??null,tech:u?.name??null,color:u?.color??null,lines_n:L.length,quote_total:L.filter(q=>q.approved!==0).reduce((a,q)=>a+sqlRound(q.qty*q.price_cents),0),
    pending:L.filter(q=>q.approved==null).length,checked:T.inspections.some(i=>i.job_id==j.id)?1:null,unit_names:us.map(e=>e.name).join(', ')||j.who||'',photo_id:us.find(e=>e.photo_id)?.photo_id??null}}
function totals(jid,rate,only=true){const L=T.lines.filter(q=>q.job_id==jid&&(!only||q.approved===1)),line=q=>pyRound(q.qty*q.price_cents),sub=L.reduce((a,q)=>a+line(q),0),tax=pyRound(L.filter(q=>q.kind==='part').reduce((a,q)=>a+line(q),0)*(rate||0)/100);return{sub,tax,total:sub+tax}}
function missing(j){const ins=T.inspections.find(i=>i.job_id==j.id),out=[];if(!(j.units||[]).length)out.push('link the job to the equipment on file');if(!(j.reason||'').trim())out.push('what the customer reported');
  if(!ins)return[...out,'supply and return air temperatures','filter condition','marks on the diagram or “no issues found”','at least one photo'];
  if(ins.supply==null||ins.ret==null)out.push('supply and return air temperatures');if(!ins.filter)out.push('filter condition');if(!ins.clean&&!ins.marks.length)out.push('marks on the diagram or “no issues found”');
  if(!T.documents.some(d=>d.job_id==j.id&&d.kind==='Photo'))out.push('at least one photo');return out}
const member=cid=>{const c=find('clients',cid);return!!(c&&c.plan_until&&c.plan_until>=today())};
function checkUnits(ids,cid){const out=[];for(const i of (ids||[]).slice(0,8)){const e=get('equipment',i);if(e.status!=='active')fail(`${e.name} was removed from the home.`);if(cid&&e.client_id!=cid)fail(`${e.name} belongs to another customer.`);cid=e.client_id;out.push(e.id)}return out}
function clientSend(jid,text){const n=seeJob(get('jobs',jid));if(!n.phone)return'no phone';const c=contact(n.phone,n.client||n.who,'manual');try{return send(c,typeof text==='function'?text(n):text).status}catch(e){return'not sent: '+e.message}}
function closeRecord(j){const ids=j.units||[];if(!ids.length||T.records.some(r=>r.job_id==j.id))return;const L=T.lines.filter(q=>q.job_id==j.id),ok=L.filter(q=>q.approved===1).sort((a,b)=>cmp(a.kind,b.kind)||a.id-b.id),later=L.filter(q=>q.approved===0).sort(byId),ins=T.inspections.find(i=>i.job_id==j.id),labor=ok.filter(q=>q.kind==='labor').map(q=>q.name),t=today(),me=S.me.user.id;
  const title=labor.length?labor.slice(0,2).join(', ')+(labor.length>2?` and ${labor.length-2} more`:''):kname(j.kind),done=ok.map(q=>`${q.kind==='part'?'Part':'Labor'}: ${q.name}`).join('\n')||null;
  const found=ins?ins.marks.filter(m=>m.kind==='repair').map(m=>`${m.zone||'System'}: ${m.note||'needs repair'}`).join('; ')||null:null,kind=S.me.record_kinds[j.kind]?j.kind:'repair',until=add(t,office().labor_warranty_days||365);
  for(const eid of ids){T.records.push({id:id(),equipment_id:eid,job_id:j.id,user_id:j.user_id||me,kind,date:t,title:title.slice(0,200),complaint:j.reason,found,done,plain:later.length?'Left for later: '+later.map(q=>q.name).join(', '):null,warranty_until:until,visible:1,versions:[],created_at:ts(),updated_at:ts()});
    if(j.kind==='maintenance'){const e=get('equipment',eid);let season=[9,10,11,12,1,2].includes(+t.slice(5,7))?'heat':'cool';if(e.kind==='furnace')season='heat';else if(['ac','coil'].includes(e.kind))season='cool';
      if(e.kind!=='thermostat'){const M=S.me.maint_kinds[season];T.maint.push({id:id(),equipment_id:eid,user_id:j.user_id||me,kind:season,name:M.name,date:t,next_due:add(t,M.days),part:null,elsewhere:0,created_at:ts()})}}}}
function bill(j){if(!j.client_id)return null;const ex=T.invoices.filter(i=>i.job_id==j.id).sort((a,b)=>b.id-a.id)[0];if(ex)return ex;const o=office(),t=totals(j.id,o.tax_rate);let amount=t.total,title=kname(j.kind);
  if(!amount&&['diagnostic','repair','emergency'].includes(j.kind)&&o.trip_fee_cents){amount=o.trip_fee_cents;title='Service call'}if(!amount)return null;
  const i={id:id(),client_id:j.client_id,job_id:j.id,title:`${title} (job #${j.id})`,amount_cents:amount,due:today(),paid_at:null,method:null,pay_token:token(),created_at:ts(),updated_at:ts()};T.invoices.push(i);return i}
function jobGet(i){const j=get('jobs',i),ins=T.inspections.find(x=>x.job_id==j.id),o=office(),past=[],c=find('clients',j.client_id);
  T.inspections.filter(x=>x.job_id!=j.id&&j.client_id&&find('jobs',x.job_id)?.client_id==j.client_id).sort(desc('date')).slice(0,6).forEach(x=>x.marks.filter(m=>m.kind!=='watch').forEach(m=>past.push({...m,job_id:x.job_id,date:x.date})));
  return{...seeJob(j),inspection:ins?{...ins}:null,units_rows:unitsOf(j),past_marks:past,missing:missing(j),client_row:c?pickKeys(c,['id','name','phone','address','city','state','zip','access','plan_until','consent_at']):null,member:member(j.client_id),
    others:T.equipment.filter(e=>j.client_id&&e.client_id==j.client_id&&e.status==='active').sort(byId).map(e=>pickKeys(e,['id','name','kind'])),
    lines:T.lines.filter(q=>q.job_id==j.id).sort((a,b)=>cmp(a.kind,b.kind)||a.id-b.id).map(q=>({...q,item:find('items',q.item_id)?.name??null,unit:find('items',q.item_id)?.unit??null})),
    totals:totals(j.id,o.tax_rate,false),approved:totals(j.id,o.tax_rate),photos:T.documents.filter(d=>d.job_id==j.id&&d.kind==='Photo').sort(byId).map(photoRow),records:T.records.filter(r=>r.job_id==j.id).sort(byId),
    invoice:T.invoices.filter(x=>x.job_id==j.id).sort((a,b)=>b.id-a.id)[0]??null,short:partsMissing(j.id)}}
function cleanMarks(l){return(l||[]).slice(0,60).map(x=>{if(!x||typeof x!=='object'||!VIEWS.includes(x.view)||!MARKS.includes(x.kind))fail('Unknown mark on the system diagram.');const X=parseFloat(x.x??-1),Y=parseFloat(x.y??-1);if(!(X>=0&&X<=1&&Y>=0&&Y<=1))fail('Mark outside the diagram.');
  return{id:String(x.id||Math.random().toString(16).slice(2,8)).replace(/[^\w-]/g,'').slice(0,20),view:x.view,x:roundN(X,4),y:roundN(Y,4),kind:x.kind,zone:s(x,'zone',80),note:s(x,'note',400)}})}
function lineFields(b){const u={};if(b.item_id){const i=get('items',b.item_id);Object.assign(u,{item_id:i.id,kind:'part'});if(!s(b,'name'))u.name=i.name;if(b.price_cents==null||b.price_cents==='')u.price_cents=i.price_cents||0}else if('item_id'in b)u.item_id=null;
  if('name'in b&&s(b,'name'))u.name=s(b,'name',200);if('kind'in b&&!('item_id'in u))u.kind=b.kind==='part'?'part':'labor';if('qty'in b)u.qty=roundN(num(b.qty,'Quantity',.001,10000)||1,3);
  if(b.price_cents!=null&&b.price_cents!=='')u.price_cents=Math.trunc(num(b.price_cents,'Price',0,1e9));if('mark'in b)u.mark=s(b,'mark',20)||null;if('urgent'in b)u.urgent=+!!b.urgent;return u}
const stillOpen=j=>{if(['done','closed','canceled'].includes(j.status))fail('This job is already finished.',409)};
function answered(j,who){const ok=T.lines.filter(q=>q.job_id==j.id&&q.approved===1).length;let st=j.status;
  if(['estimate','onsite'].includes(st)){st=ok?(partsMissing(j.id).length?'parts':'working'):'estimate';Object.assign(j,{status:st,quote_answered_at:ts(),stage_at:ts(),started_at:j.started_at||(st==='working'?ts():null),updated_at:ts()})}else Object.assign(j,{quote_answered_at:ts(),updated_at:ts()});
  const c=find('clients',j.client_id);note(`est:${j.id}:${Math.trunc(ts())}`,`${c?.name||j.who||'Customer'}: estimate answered`,`${who}: ${ok} item${ok!==1?'s':''} approved.`+(st==='parts'?' A part is out of stock.':''),'#/jobs/'+j.id,'info');return st}
function publicEstimate(j){const o=office(),ins=T.inspections.find(x=>x.job_id==j.id),marks=ins?ins.marks:[];
  return{office:pickKeys(o,['name','phone','address','city','state','license','labor_warranty_days','tax_rate']),id:j.id,status:j.status,reason:j.reason,units:unitsOf(j).map(e=>({...pickKeys(e,['name','kind','brand','year','tons','refrigerant']),photo:!!e.photo_id,photo_id:e.photo_id})),
    temps:ins?pickKeys(ins,['thermostat','indoor','outdoor','supply','ret','filter']):{},marks:marks.filter(m=>m.kind!=='existing'),existing:marks.filter(m=>m.kind==='existing'),
    photos:T.documents.filter(d=>d.job_id==j.id&&d.kind==='Photo'&&d.client_visible).sort(byId).map(d=>pickKeys(d,['id','caption','mark'])),
    items:T.lines.filter(q=>q.job_id==j.id).sort((a,b)=>b.urgent-a.urgent||cmp(a.kind,b.kind)||a.id-b.id).map(q=>pickKeys(q,['id','kind','name','qty','price_cents','mark','urgent','approved'])),answered:!!j.quote_answered_at,locked:!ANSWERABLE.includes(j.status)}}
const byToken=t=>T.jobs.find(j=>j.quote_token===t)||fail('Estimate not found. Ask the company for a new link.',404);
const maps=(stops,origin)=>{stops=stops.filter(Boolean);if(!stops.length)return'';const q={api:'1',destination:stops.at(-1),travelmode:'driving'};if(origin)q.origin=origin;if(stops.length>1)q.waypoints=stops.slice(0,-1).slice(0,9).join('|');return'https://www.google.com/maps/dir/?'+Object.entries(q).map(([k,v])=>`${k}=${encodeURIComponent(v)}`).join('&')};

// ---- equipment, history and tune-ups
const EQ_TEXT=['brand','model','serial','seer','location','filter','notes','name'];
const kindName=k=>{const l=S.me.unit_kinds[k]||'Unit';return/^[A-Z]{2}/.test(l)?l:l[0].toLowerCase()+l.slice(1)};
const autoName=x=>x.brand?`${x.brand} ${kindName(x.kind||'ac')}`:S.me.unit_kinds[x.kind||'ac']||'Unit';
function named(up,old){if(up.name)return up;const cleared='name'in up;delete up.name;if(!old||cleared||old.name===autoName(old))up.name=autoName({...(old||{}),...up});return up}
function eqFields(b){const u={};EQ_TEXT.forEach(k=>{if(k in b)u[k]=s(b,k,k==='notes'?2000:80)||null});['model','serial'].forEach(k=>{if(u[k])u[k]=u[k].toUpperCase()});
  if('kind'in b)u.kind=b.kind in S.me.unit_kinds?b.kind:'ac';if('refrigerant'in b)u.refrigerant=S.me.refrigerants.includes(b.refrigerant)?b.refrigerant:null;if('fuel'in b)u.fuel=['Natural gas','Propane','Electric'].includes(b.fuel)?b.fuel:null;
  if('year'in b){const y=num(b.year,'Year installed',1960,+today().slice(0,4)+1);u.year=y?Math.trunc(y):null}if('tons'in b)u.tons=num(b.tons,'Tons',.5,25);if('warranty_until'in b)u.warranty_until=b.warranty_until?isoD(b.warranty_until,'Warranty'):null;
  if('status'in b)u.status=['active','removed'].includes(b.status)?b.status:'active';if(b.client_id)u.client_id=get('clients',b.client_id).id;if(b.photo_id)u.photo_id=get('documents',b.photo_id).id;return u}
function newUnit(b){if(!b.client_id)fail('Pick the customer.');const up=named(eqFields({kind:'ac',...b}));
  const d=up.serial&&T.equipment.find(e=>e.serial===up.serial&&(e.brand??null)===(up.brand??null));if(d)fail(`Serial ${up.serial} is already on file: ${d.name} at ${get('clients',d.client_id).name}.`,409);
  const i=id(),e={brand:null,model:null,serial:null,tons:null,seer:null,refrigerant:null,fuel:null,year:null,location:null,filter:null,warranty_until:null,notes:null,photo_id:null,status:'active',...up,id:i,tag:'new-'+i,created_at:ts(),updated_at:ts()};T.equipment.push(e);return e}
const ageOf=e=>e.year?+today().slice(0,4)-e.year:null;
function maintView(eid){const cur=new Set(openMaint().map(m=>m.id));return T.maint.filter(m=>m.equipment_id==eid).sort(desc('date')).map(m=>{const c=cur.has(m.id);return{...m,user:team(m.user_id)?.name??null,current:c,days:c&&m.next_due?diff(m.next_due,today()):null}})}
function unitGet(i){const e=get('equipment',i),k=get('clients',e.client_id),js=T.jobs.filter(j=>j.units.includes(e.id)).sort((a,b)=>cmp(b.date,a.date)||cmp(b.time,a.time)),marks=[];
  T.inspections.filter(x=>find('jobs',x.job_id)?.units.includes(e.id)).sort(desc('date')).forEach(x=>{const j=find('jobs',x.job_id);x.marks.forEach(m=>marks.push({...m,job_id:x.job_id,date:x.date,open:OPEN.includes(j.status)}))});
  const ct=T.contacts.filter(c=>c.client_id==e.client_id&&!c.archived).sort((a,b)=>b.id-a.id)[0];
  return{...e,client:pickKeys(k,['id','name','phone','address','city','state','zip','reminders','plan_until']),records:T.records.filter(r=>r.equipment_id==e.id).sort(desc('date')).map(r=>({...r,user:team(r.user_id)?.name??null})),maint:maintView(e.id),
    jobs:js.map(j=>({...j,tech:team(j.user_id)?.name??null,total:totals(j.id,0).sub})),marks,age:ageOf(e),life:S.me.life[e.kind]??15,photos:T.documents.filter(d=>d.equipment_id==e.id&&d.kind==='Photo').sort(desc('taken_on')).map(photoRow),
    documents:T.documents.filter(d=>d.equipment_id==e.id&&d.kind!=='Photo').sort((a,b)=>b.id-a.id).map(d=>pickKeys(d,['id','filename','kind','status','client_visible','created_at'])),
    siblings:T.equipment.filter(x=>x.client_id==e.client_id&&x.id!=e.id&&x.status==='active').sort(byId).map(x=>pickKeys(x,['id','name','kind','year'])),contact:ct?{id:ct.id}:null}}
function recFields(b){const u={};['title','complaint','found','done','plain'].forEach(k=>{if(k in b)u[k]=s(b,k,k==='title'?200:12000)||null});if('title'in u&&!u.title)fail('Give the service a title.');if('kind'in b)u.kind=b.kind in S.me.record_kinds?b.kind:'note';
  if('date'in b){u.date=isoD(b.date);if(u.date>today())fail('The history records what already happened. For the future, use the schedule.')}if('warranty_until'in b)u.warranty_until=b.warranty_until?isoD(b.warranty_until,'Warranty'):null;if('visible'in b)u.visible=+!!b.visible;return u}
function maintFields(b){const u={};['name','part'].forEach(k=>{if(k in b)u[k]=s(b,k,120)||null});const MK=S.me.maint_kinds;if('kind'in b){u.kind=b.kind in MK?b.kind:'other';if(!u.name&&!('name'in b))u.name=MK[u.kind].name}if('name'in u&&!u.name)fail('Which maintenance?');
  if('date'in b){u.date=isoD(b.date);if(u.date>today())fail("Maintenance done can't be in the future.")}if('next_due'in b)u.next_due=b.next_due?isoD(b.next_due,'Next due'):null;if('elsewhere'in b)u.elsewhere=+!!b.elsewhere;
  if(b.auto&&!('next_due'in b)){const d=(MK[u.kind||'other']||MK.other).days;if(d&&u.date)u.next_due=add(u.date,d)}if(u.next_due&&u.date&&u.next_due<=u.date)fail('The next date must be after this one.');return u}
function openMaint(){return T.maint.filter(m=>{const e=find('equipment',m.equipment_id);return e&&e.status==='active'&&m.next_due&&!T.maint.some(x=>x.equipment_id==m.equipment_id&&x.name.toLowerCase()===m.name.toLowerCase()&&(x.date>m.date||(x.date===m.date&&x.id>m.id)))})
  .map(m=>{const e=find('equipment',m.equipment_id);return{...m,unit:e.name,client_id:e.client_id}}).sort((a,b)=>cmp(a.next_due,b.next_due)||a.id-b.id)}

// ---- follow-ups (app/followups.py)
const QUIET=14*DAY,BACK=45,GONE=540,NEAR=15;
export function followBuild(t=today()){const name=office().name,C=new Map(T.clients.map(c=>[c.id,c])),out=[];
  const busy=new Set(T.jobs.filter(j=>j.client_id&&((j.date>=t&&UPCOMING.includes(j.status))||OPEN.includes(j.status))).map(j=>j.client_id));
  const put=(cid,kind,key,level,why,text)=>{const c=C.get(cid);if(c&&c.reminders&&!busy.has(cid))out.push({kind,key:`${kind}:${cid}:${key}`,level,client_id:cid,client:c.name,phone:c.phone,address:c.address,why,message:`Hi ${first(c.name)}, this is ${name}. ${text}`})};
  const due=new Map();for(const m of openMaint()){const left=diff(m.next_due,t);if(left<=NEAR){if(!due.has(m.client_id))due.set(m.client_id,[]);due.get(m.client_id).push([left,m])}}
  for(const [cid,l] of due){l.sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id);const [left,m]=l[0],names=[...new Set(l.slice(0,2).map(x=>`${x[1].name.toLowerCase()} for the ${x[1].unit}`))].join(' and ');
    put(cid,'Tune-up due',l.map(x=>x[1].id).join(','),left<0?3:2,`${m.name} (${m.unit}): ${left<0?'overdue since '+mdy(m.next_due):left===0?'due today':'due '+mdy(m.next_due)}`,`It's time for the ${names}. A tune-up keeps the bills down and catches small problems early. Want me to save you a spot?`)}
  for(const c of T.clients)if(c.plan_until){const left=diff(c.plan_until,t);if(left>=-60&&left<=30)put(c.id,'Plan renewal',c.plan_until,2,`Maintenance plan ${left<0?'ended':'ends'} ${mdy(c.plan_until)}`,
    `Your maintenance plan ${left<0?'ended':'ends'} on ${mdy(c.plan_until)}. Renewing keeps your two tune-ups a year, priority scheduling and member pricing. Want me to renew it?`)}
  const fin=j=>['done','closed'].includes(j.status);
  for(const j of T.jobs.filter(j=>fin(j)&&j.client_id&&j.date>=add(t,-150)&&j.date<=add(t,-7)).sort(byId)){const later=T.jobs.some(x=>x.client_id==j.client_id&&fin(x)&&(x.date>j.date||(x.date===j.date&&x.id>j.id))),left=T.lines.filter(q=>q.job_id==j.id&&q.approved===0).sort((a,b)=>b.urgent-a.urgent||a.id-b.id);
    if(left.length&&!later){const names=left.slice(0,3).map(q=>q.name).join(', ')+(left.length>3?` and ${left.length-3} more`:'');put(j.client_id,'Left for later',j.id,left.some(q=>q.urgent)?3:2,`Left for later on ${mdy(j.date)}: ${names}`,`On our last visit you chose to wait on ${names.toLowerCase()}. Would you like to get it scheduled before the weather turns?`)}}
  for(const j of T.jobs.filter(j=>j.status==='no_show'&&j.date>add(t,-45)&&j.client_id).sort(byId))if(!T.jobs.some(x=>x.client_id==j.client_id&&(x.date>j.date||(x.date===j.date&&x.id>j.id))&&!['no_show','canceled'].includes(x.status)))
    put(j.client_id,'Missed visit',j.id,2,`Nobody home on ${mdy(j.date)}, not rebooked`,`Our technician stopped by on ${mdy(j.date)} but couldn't get in. Is everything OK? I can offer you another time.`);
  for(const e of T.equipment.filter(e=>e.status==='active'&&e.warranty_until&&e.warranty_until>=t&&e.warranty_until<=add(t,60)).sort(byId))
    put(e.client_id,'Warranty ending',e.id,2,`${e.name}: parts warranty ends ${mdy(e.warranty_until)}`,`The parts warranty on your ${e.name} ends on ${mdy(e.warranty_until)}. A check-up before then lets us fix anything still under warranty. Want to book one?`);
  const seen=new Set(out.map(x=>x.client_id)),last=new Map();T.jobs.filter(j=>fin(j)&&j.client_id).forEach(j=>{if(!last.has(j.client_id)||j.date>last.get(j.client_id))last.set(j.client_id,j.date)});
  for(const [cid,d] of [...last].sort((a,b)=>a[0]-b[0]))if(diff(t,d)>=GONE&&!seen.has(cid))put(cid,'Gone quiet',d,1,`Last visit ${mdy(d)}`,"It's been a while since we checked your system. A tune-up before the next season can prevent a breakdown on the hottest day. Want me to find you a time?");
  const rest=T.nudges.filter(n=>n.created_at>ts()-QUIET),keys=new Set(rest.map(n=>n.key)),done=new Set(rest.map(n=>n.client_id)),talking=new Set(T.contacts.filter(c=>!c.archived&&c.needs_human&&c.client_id).map(c=>c.client_id)),one=new Map();
  for(const x of [...out].sort((a,b)=>b.level-a.level)){if(keys.has(x.key)||done.has(x.client_id)||talking.has(x.client_id))continue;const o=one.get(x.client_id);if(o)o.why+='. '+x.why;else one.set(x.client_id,x)}return[...one.values()]}
export function followResult(days=90){const g=new Map();T.nudges.filter(n=>n.created_at>ts()-days*DAY&&n.client_id&&n.equipment_id!=null).forEach(n=>g.set(n.client_id,Math.min(g.get(n.client_id)??Infinity,n.created_at)));let back=0,cents=0;
  for(const [c,at] of g){const js=T.jobs.filter(j=>j.client_id==c&&j.created_at>at&&j.created_at<at+BACK*DAY&&!['canceled','no_show','requested'].includes(j.status));if(js.length){back++;cents+=T.invoices.filter(i=>i.paid_at&&js.some(j=>j.id==i.job_id)).reduce((a,i)=>a+i.amount_cents,0)}}return{sent:g.size,back,cents}}

// ---- parts: warehouse and trucks (app/parts.py)
const WIN=60,MOVES=['in','use','transfer','count','loss'];
const places=()=>[{id:0,name:'Warehouse'},...techs().sort((a,b)=>cmp(a.name,b.name)).map(u=>({id:u.id,name:`${u.name.split(' ')[0]}'s truck`}))];
const qtyAt=(i,p)=>T.stock.find(x=>x.item_id==i&&x.place==p)?.qty||0,addQ=(i,p,q)=>{let x=T.stock.find(y=>y.item_id==i&&y.place==p);if(!x)T.stock.push(x={item_id:+i,place:+p,qty:0});x.qty+=q};
function move(iid,kind,qty,place=0,o={}){const it=get('items',iid),have=qtyAt(iid,place);let short=0,q=qty;
  if(kind==='in'){addQ(iid,place,qty);it.ordered_q=Math.max(0,it.ordered_q-qty);if(o.cost_cents!=null)it.cost_cents=o.cost_cents;it.updated_at=ts()}
  else if(kind==='count'){addQ(iid,place,qty-have);q=qty-have}
  else if(kind==='transfer'){if(o.to==null||o.to==place)fail('Pick where the parts go.');const tk=Math.min(qty,Math.max(have,0));short=qty-tk;addQ(iid,place,-tk);addQ(iid,o.to,tk);q=tk}
  else{const tk=Math.min(qty,Math.max(have,0));short=qty-tk;addQ(iid,place,-tk)}
  T.moves.push({id:id(),item_id:+iid,place:+place,kind,qty:['in','count','transfer'].includes(kind)?q:-q,short,date:o.day||today(),user_id:o.user_id??S.me.user.id,job_id:o.job_id??null,line_id:o.line_id??null,cost_cents:o.cost_cents??null,note:o.note??null,created_at:ts()});return short}
export function view(it,t=today()){const st={};T.stock.filter(x=>x.item_id==it.id).forEach(x=>st[x.place]=x.qty);const total=roundN(Object.values(st).reduce((a,b)=>a+b,0),3),since=add(t,-WIN);
  const used=-T.moves.filter(m=>m.item_id==it.id&&m.kind==='use'&&m.date>=since).reduce((a,m)=>a+m.qty,0)||0,perDay=used/WIN,need=Math.max(it.target,it.min_q,perDay*(it.lead+14));
  const buy=total<=Math.max(it.min_q,perDay*it.lead)?Math.max(0,roundN(need-total-it.ordered_q,1)):0,level=total<=0?3:total<it.min_q/2?2:total<=it.min_q?1:0;
  return{...it,total,places:Object.fromEntries(Object.entries(st).map(([k,v])=>[String(k),v])),used:roundN(used,2),days_left:perDay>0?pyRound(total/perDay):null,buy,level,low_trucks:places().filter(p=>p.id&&it.truck_min&&(st[p.id]||0)<it.truck_min).map(p=>p.name)}}
export const allItems=()=>T.items.filter(i=>i.active).sort((a,b)=>cmp(a.cat,b.cat)||cmp(a.name,b.name)).map(i=>view(i));
function partsMissing(jid){const g=new Map();T.lines.filter(q=>q.job_id==jid&&q.approved===1&&!q.taken&&q.item_id).forEach(q=>{const x=g.get(q.item_id)||{q:0,name:''};x.q+=q.qty;if(q.name>x.name)x.name=q.name;g.set(q.item_id,x)});
  return[...g].sort((a,b)=>a[0]-b[0]).filter(([i,x])=>T.stock.filter(y=>y.item_id==i).reduce((a,y)=>a+y.qty,0)<x.q).map(([,x])=>x.name)}
function takeParts(j){const out=[],me=S.me.user.id;
  for(const q of T.lines.filter(q=>q.job_id==j.id&&q.approved===1&&!q.taken&&q.item_id).sort(byId)){let left=q.qty;
    for(const p of [...(j.user_id?[j.user_id]:[]),0]){const have=qtyAt(q.item_id,p);if(left<=0||have<=0)continue;const n=Math.min(left,have);move(q.item_id,'use',n,p,{user_id:me,job_id:j.id,line_id:q.id});left-=n}
    if(left>0){move(q.item_id,'use',left,j.user_id||0,{user_id:me,job_id:j.id,line_id:q.id,note:'used without stock in the system'});out.push(q.name)}q.taken=1}
  if(j.kind==='maintenance')for(const i of T.items.filter(i=>i.active&&i.per_tuneup>0).sort(byId))if(move(i.id,'use',i.per_tuneup,j.user_id||0,{user_id:me,job_id:j.id,note:'tune-up supplies'}))out.push(i.name);return out}
function giveBack(jid){T.moves.filter(m=>m.job_id==jid&&m.kind==='use').forEach(m=>addQ(m.item_id,m.place,-m.qty));T.moves=T.moves.filter(m=>!(m.job_id==jid&&m.kind==='use'));T.lines.forEach(q=>{if(q.job_id==jid)q.taken=0})}
function partFields(b){const u={};[['name',120],['sku',60],['supplier',120],['supplier_phone',40]].forEach(([k,n])=>{if(k in b)u[k]=s(b,k,n)||null});if('cat'in b)u.cat=S.parts.cats.includes(b.cat)?b.cat:'Other';if('unit'in b)u.unit=S.parts.units.includes(b.unit)?b.unit:'each';
  [['min_q','Minimum',1e5],['target','Order up to',1e5],['truck_min','Keep on each truck',1e4],['lead','Days to arrive',90],['per_tuneup','Used per tune-up',100]].forEach(([k,l,hi])=>{if(k in b)u[k]=num(b[k],l,0,hi)||0});
  ['cost_cents','price_cents'].forEach(k=>{if(k in b)u[k]=Math.trunc(num(b[k],'Price',0,1e9)||0)||null});return u}
function itemGet(i){const it=get('items',i),names=Object.fromEntries(places().map(p=>[String(p.id),p.name]));
  return{...view(it),moves:T.moves.filter(m=>m.item_id==it.id).sort(desc('date')).slice(0,80).map(m=>{const j=find('jobs',m.job_id);return{...m,who:team(m.user_id)?.name??null,client_id:j?.client_id??null,client:find('clients',j?.client_id)?.name??null}}),place_names:names}}

// ---- texting (app/sms.py) and the assistant's script without AI (app/agent.py)
const STOP=['stop','stopall','unsubscribe','cancel','end','quit','revoke','optout'],START=['start','unstop','yes start'],HELP=['help','info'];
const keyword=t=>{t=(t||'').toLowerCase().split(/\s+/).filter(Boolean).join(' ').replace(/^[.! ]+|[.! ]+$/g,'');return STOP.includes(t)?'stop':START.includes(t)?'start':HELP.includes(t)?'help':null};
function speak(c,direction,text,o={}){const m={id:id(),contact_id:c.id,direction,kind:'text',text,document_id:null,status:direction==='in'?null:'simulated',ts:ts(),...o};T.messages.push(m);
  Object.assign(c,{last_at:m.ts,last_preview:((text||'').trim()||'Photo').slice(0,200),last_direction:direction,updated_at:ts()});if(direction==='in'){c.unread++;c.last_in_at=m.ts}touch(c.client_id);return m}
function contact(phone,name,source='manual'){const k=telKey(phone),l=k?T.clients.filter(x=>x.phone&&telKey(x.phone)===k):[],cl=l.length===1?l[0]:null;
  let c=k?T.contacts.filter(x=>x.phone&&telKey(x.phone)===k).sort((a,b)=>a.archived-b.archived||b.id-a.id)[0]:null;
  if(!c){c={id:id(),client_id:cl?.id??null,phone:tel(phone)||null,name:cl?.name||name||null,stage:cl?'customer':'new',urgency:null,address:null,summary:null,wants:null,next_step:null,source,notes:null,offer:null,bot_enabled:1,bot_paused_until:null,needs_human:0,
    unread:0,last_at:null,last_in_at:null,last_preview:null,last_direction:null,consent_at:null,opted_out:0,archived:0,created_at:ts(),updated_at:ts()};T.contacts.push(c)}
  else{c.archived=0;if(cl&&!c.client_id)Object.assign(c,{client_id:cl.id,stage:['new','lost'].includes(c.stage)?'customer':c.stage});if(name&&!c.name)c.name=name}return c}
function send(c,text,direction='out',marketing=false){if(c.opted_out)fail('This number replied STOP. It will only receive texts again after it texts START.',409);
  if(marketing){const k=find('clients',c.client_id);if(!(c.consent_at||k?.consent_at))fail('This customer has not agreed to receive marketing texts. Check the box on their customer page after they agree.',409);
    const h=new Date().getHours();if(!(h>=8&&h<21))fail('Marketing texts only go out between 8 AM and 9 PM. Try again in the morning.',409);if(!text.toUpperCase().includes('STOP'))text=`${text} Reply STOP to opt out.`}
  speak(c,direction,text);return{status:'simulated'}}
const NO_AIR=['no ac','no a c','ac not working','ac is not working','ac stopped','ac is out','ac out','not cooling','no cool','blowing hot','hot air','no air','no heat','not heating'];
const FRAGILE=['elderly','baby','infant','newborn','pregnant','oxygen','medical','dialysis','disabled','grandma','grandpa','senior','heat stroke','dizzy','fainted','sick'];
const BOOKW=['book','schedule','appointment','come out','send someone','send a tech','available','opening','tune up','tune-up','tuneup','maintenance','check up','checkup','estimate','quote','reschedule','service'];
const STATUS_Q=['on the way','on his way','on her way','where is','eta','what time will','when will','status','update','how is it going','is it done','are you coming','tech coming'];
const YES=/^(yes|y|yeah|yep|confirm|confirmed|ok|okay|sure|sounds good|correct|we ll be there|see you)\b/,NO=/^(no|n|nope|cancel|can t|cannot|reschedule)\b/;
const STAGE={en_route:'your technician is on the way',onsite:'our technician is at your home now',estimate:'the estimate is ready and waiting for your approval',parts:'we are waiting for a part to arrive',working:'the work is in progress',done:'the work is complete'};
const any=(t,l)=>l.some(w=>t.includes(w)),danger=t=>{t=fold(t);return any(t,S.urgent)||(any(t,NO_AIR)&&any(t,FRAGILE))};
function known(c){const k=c.client_id&&c.phone?find('clients',c.client_id):null;if(!k||![telKey(k.phone),telKey(k.phone2)].includes(telKey(c.phone)))return[null,[]];return[k,T.equipment.filter(e=>e.client_id==k.id&&e.status==='active').sort(byId)]}
const nextVisit=(cl,c)=>T.jobs.filter(j=>((cl&&j.client_id==cl.id)||j.contact_id==c.id)&&j.date>=today()&&UPCOMING.includes(j.status)).sort(byTime)[0]||null;
const inProgress=cl=>cl?T.jobs.filter(j=>j.client_id==cl.id&&OPEN.includes(j.status)).sort((a,b)=>cmp(a.date,b.date)||a.id-b.id).map(j=>({...j,tech:team(j.user_id)?.name??null})):[];
const stageLine=j=>{let x=STAGE[j.status]||'the team is on it';if(j.status==='en_route'&&j.tech)x=`${first(j.tech)}, your technician, is on the way`;if(j.status==='estimate'&&j.quote_token)x+=' (the link was sent by text)';return x[0].toUpperCase()+x.slice(1)+'.'};
const emergencyLine=o=>{const n=o.emergency_phone||o.phone;return n?`To reach us right now: ${showTel(n)}.`:''};
export function pick(text,offer){if(!offer)return null;const sl=offer.slots,t=fold(text);let m=/^(?:option |number |the |#)?([1-9])(?:st|nd|rd|th)?(?: one| please)?$/.exec(t);if(m)return+m[1]<=sl.length?sl[m[1]-1]:null;
  for(const [i,w] of ['first','second','third'].entries())if(new RegExp(`\\b${w}\\b`).test(t)&&i<sl.length)return sl[i];
  const h=/\b(\d{1,2})(?:[: ](\d{2}))?\s*(am|pm|a m|p m)?\b/.exec(t.replace(/\b(?:dec|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov)\w* \d+/g,''));
  if(h&&(h[3]||h[2]||/\bat \d/.test(t))){let hh=+h[1]%12+(h[3]&&h[3].startsWith('p')?12:0);if(!h[3]&&+h[1]>=1&&+h[1]<=6)hh=+h[1]+12;const hit=sl.filter(x=>+x.time.slice(0,2)===hh&&(!h[2]||x.time.slice(3)===h[2]));return hit.length===1?hit[0]:null}return null}
const KINDOF=[['maintenance',/tune ?up|maintenance|check ?up|annual|service my|cleaning/],['thermostat',/thermostat/],['iaq',/air quality|purifier|humidi|uv light|allerg|dust|filter system/],['duct',/\bducts?\b|ductwork|vents? (not|aren)/],
  ['estimate',/new (ac|system|unit|furnace|heat pump)|replace|replacement|quote for|how much for a new/],['diagnostic',/not cool|no cool|not cold|warm air|hot air|no heat|not heat|won ?t turn|not turning|frozen|ice|leak|water|noise|loud|smell|short cycl|running|breaker|not working|stopped/]];
const kindOf=(last,offer)=>KINDOF.find(([,p])=>p.test(last))?.[0]||offer?.kind||'diagnostic';
function offering(turn,kind,last,offer){const k=S.me.job_kinds[kind],part=last.includes('afternoon')?'afternoon':last.includes('morning')?'morning':'';let start=last.includes('tomorrow')?add(today(),1):today();
  if(offer?.slots?.length&&any(last,['other','none']))start=add(offer.slots.at(-1).date,1);const sl=nextFree(k.minutes,3,start,part);
  if(!sl.length)return turn("I couldn't find an open time in the next few days. I've asked the team to fit you in.",true);
  return turn(`For a ${k.name.toLowerCase()} visit I have:\n\n${sl.map((x,i)=>`${i+1}. ${say(x.date,x.time)}`).join('\n')}\n\nWhich works best? Reply with the number.`,false,{kind,slots:sl})}
function localTurn(o,c,hist,cl,visit){const inc=hist.filter(m=>m.direction==='in').map(m=>m.text||''),raw=inc.at(-1)||'',last=fold(raw),said=hist.filter(m=>m.direction==='bot').map(m=>m.text||'').join(' ');
  const hello=said.includes('virtual assistant')?'':`Hi${cl?' '+first(cl.name):''}! This is the virtual assistant for ${o.name}. `,offer=c.offer,urgent=any(last,S.urgent),fragile=any(last,NO_AIR)&&any(last,FRAGILE),kind=kindOf(last,offer),address=cl?.address||c.address||'',em=emergencyLine(o);
  const turn=(text,call=false,keep=null,k={})=>[{reply:hello+text,call_team:call,urgency:urgent||fragile?'high':kind==='diagnostic'?'medium':'low',name:'',address,wants:last.length>12?raw.slice(0,160):c.wants||'',summary:inc.slice(-5).join(' / ').slice(0,600),kind:'',book:'',visit:'',...k},keep];
  if(urgent)return turn((any(last,['gas','rotten egg','carbon monoxide','co alarm','co detector','detector'])?`Your safety comes first: get everyone out of the home now and don't flip any switches. From outside, call 911 or your gas company. ${em} I've alerted our team.`
    :`Your safety comes first: if it's safe, turn the system off at the thermostat and at the breaker. If you see fire, leave and call 911. ${em} I've alerted our team.`).replaceAll('  ',' '),true);
  if(fragile)return turn(`I've marked this as a priority and alerted our team. While you wait, keep everyone in the coolest room, use fans and drink water. If anyone feels sick, call 911. ${em}`.replaceAll('  ',' '),true);
  const jobs=inProgress(cl);if(jobs.length&&any(last,STATUS_Q))return turn(jobs.slice(0,3).map(stageLine).join('\n'));
  const slot=pick(raw,offer);
  if(slot)return address?turn('',false,null,{book:`${slot.date} ${slot.time}`,kind:offer.kind}):turn("Got the time. What's the service address?",false,{...offer,chosen:slot});
  if(offer?.chosen&&!address&&/\d+ \w+/.test(raw)){const x=offer.chosen;return turn('',false,null,{address:raw.trim().slice(0,200),book:`${x.date} ${x.time}`,kind:offer.kind})}
  if(visit&&visit.status!=='requested'&&fold(said.slice(-400)).includes('confirm')&&(YES.test(last)||NO.test(last)))return turn('',false,null,{visit:YES.test(last)?'confirm':'cancel'});
  if(any(last,['person','human','real person','representative','owner','manager','technician','price','how much','cost','charge','fee']))return turn("Sure. Pricing and diagnosis come from our team after a technician looks at the system. I've let them know and they'll reply here."+(address?'':" Meanwhile, what's the service address?"),true,offer);
  if(any(last,['what could it be','is it serious','is it bad','is it safe','what s wrong','what is wrong','should i','is that normal','can i run it']))return turn("I can't tell without a technician seeing the system. I've alerted the team; the best next step is a visit. If you notice smoke, a burning smell or a gas smell, turn it off and leave the home.",true,offer);
  if(cl&&any(last,['when is my','next tune','due for','maintenance plan','my plan','last service'])){const l=openMaint().filter(m=>m.client_id==cl.id),plan=cl.plan_until?`\nYour maintenance plan runs through ${mdy(cl.plan_until)}.`:'';
    if(l.length||plan)return turn('From our records:\n\n'+l.slice(0,6).map(m=>`${m.unit}: ${m.name.toLowerCase()} due ${mdy(m.next_due)}`).join('\n')+plan+'\n\nWant to book it? Just say so.')}
  if(visit&&any(last,['what time','when is','my appointment','am i scheduled','booked']))return turn(`Your visit is ${visit.status==='requested'?'requested':'scheduled'} for ${say(visit.date,visit.time)}.`);
  if(any(last,BOOKW)||any(last,NO_AIR)||(offer&&!slot&&any(last,['other','none','later','morning','afternoon','next week'])))return offering(turn,kind,last,offer);
  if(!said)return turn('How can I help? I can book a tune-up or a repair visit, tell you where your job stands, and get our team when you need them.');
  return turn("Got it, I've passed this to our team and they'll reply here. If you'd like to book a visit, just text “book”.",true,offer)}
function act(o,c,t,cl,units,visit){const hello=t.reply.trim();
  if(t.visit&&visit){const ok=t.visit==='confirm',v=get('jobs',visit.id);Object.assign(v,{status:ok?'confirmed':'canceled',updated_at:ts()});note(`resp:${v.id}:${t.visit}`,`${c.name||'Customer'} ${ok?'confirmed':'cancelled'} a visit`,say(v.date,v.time),'#/schedule/'+v.date,ok?'info':'urgent');
    return ok?`Confirmed! See you ${say(v.date,v.time)}.`:'No problem, I cancelled that visit. Whenever you want a new time, just text “book”.'}
  const m=/^(\d{4}-\d\d-\d\d) (\d\d:\d\d)$/.exec(t.book.trim());if(!m)return t.reply;const kind=t.kind||'diagnostic';let j;
  try{j=book({kind,date:m[1],time:m[2],status:'requested',client_id:cl?.id??null,contact_id:c.id,who:c.name||cl?.name||null,address:cl?.address||t.address||c.address,units:units.map(u=>u.id).slice(0,1),priority:t.urgency==='high'?'urgent':'normal',reason:(t.wants||c.wants||'').slice(0,300),source:'sms'})}
  catch{return"That time was just taken. Text “book” and I'll show you the next open ones."}
  note(`req:${j.id}`,`Visit request: ${c.name||'new contact'}`,`${kname(kind)}, ${say(m[1],m[2])}`,'#/schedule/'+m[1],'info');return`${hello?hello+' ':''}I've requested ${say(m[1],m[2])}. We'll text you to confirm.`}
function reply(c){const o=office(),hist=T.messages.filter(m=>m.contact_id==c.id).sort(byTs).slice(-40),lastText=hist.length?fold(hist.at(-1).text):'',dg=any(lastText,S.urgent)||(any(lastText,NO_AIR)&&any(lastText,FRAGILE)),link='#/inbox/'+c.id,who=c.name||'New contact';
  if(c.opted_out)return;
  if(!(o.bot_enabled&&c.bot_enabled)||(c.bot_paused_until||0)>ts()){note(`msg:${c.id}:${Math.trunc(c.last_in_at||0)}`,dg?`${who}: possible emergency`:`${who} texted`,c.last_preview||'',link,dg?'urgent':'info');if(dg)Object.assign(c,{urgency:'high',needs_human:1});return}
  if(!hist.length||hist.at(-1).direction!=='in')return;
  const [cl,units]=known(c),visit=nextVisit(cl,c),[t,offer]=localTurn(o,c,hist,cl,visit);
  if(dg){Object.assign(t,{urgency:'high',call_team:true});if(any(lastText,S.urgent))t.book=''}
  const text=act(o,c,t,cl,units,visit),up={};for(const k of ['urgency','summary','wants','address'])if(t[k])up[k]=t[k].slice(0,1000);
  if(t.call_team){up.needs_human=1;note(`human:${c.id}:${today()}:${t.urgency}`,t.urgency==='high'?`${who}: possible emergency`:`${who} needs you`,t.wants||t.summary,link,t.urgency==='high'?'urgent':'info')}
  Object.assign(c,up,{offer:offer||null,updated_at:ts()});try{send(c,text,'bot')}catch(e){note(`fail:${c.id}:${hist.at(-1).id}`,'Reply not sent',e.message,link,'urgent')}}

// ---- customers
const CLIENT_F=['name','email','address','city','zip','access','notes'];
function clientFields(b){const u={};CLIENT_F.forEach(k=>{if(k in b)u[k]=s(b,k,4000)||null});if('kind'in b)u.kind=b.kind==='business'?'business':'home';if('name'in u&&!u.name)fail('Enter the name.');
  for(const k of ['phone','phone2'])if(k in b){if(b[k]&&!telOk(b[k]))fail('Enter a 10-digit US phone number.');u[k]=tel(b[k])||null}
  if(u.email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(u.email))fail('Email is not valid.');if(u.zip&&!/^\d{5}(-\d{4})?$/.test(u.zip.trim()))fail('ZIP code is not valid.');
  if('state'in b){const st=s(b,'state',2).toUpperCase();u.state=S.me.states.includes(st)?st:null}if('reminders'in b)u.reminders=+!!b.reminders;if('consent'in b)u.consent_at=b.consent?ts():null;return u}
const dupCheck=(u,skip=0)=>{if(!u.phone)return;const d=T.clients.find(c=>c.id!=skip&&c.phone&&telKey(c.phone)===telKey(u.phone));if(d&&fold(d.name)===fold(u.name||''))fail(`${d.name} is already on file with this phone number.`,409)};
function newClient(b){const u=clientFields({name:'',...b});u.state??='TX';dupCheck(u);const c={kind:'home',email:null,phone:null,phone2:null,address:null,city:null,zip:null,access:null,notes:null,reminders:1,consent_at:null,plan_until:null,plan_since:null,portal:false,...u,id:id(),last_contact:ts(),created_at:ts(),updated_at:ts()};
  T.clients.push(c);const k=c.phone&&T.contacts.filter(x=>x.phone&&telKey(x.phone)===telKey(c.phone)).sort((a,b)=>a.archived-b.archived||b.id-a.id)[0];if(k&&!k.client_id)Object.assign(k,{client_id:c.id,name:c.name,stage:'customer'});return c}
function clientGet(i){const c=get('clients',i),ct=T.contacts.filter(x=>x.client_id==c.id&&!x.archived).sort((a,b)=>b.id-a.id)[0];
  return{...c,units:T.equipment.filter(e=>e.client_id==c.id).sort((a,b)=>cmp(a.status,b.status)||a.id-b.id),invoices:T.invoices.filter(x=>x.client_id==c.id).sort(desc('due')),
    jobs:T.jobs.filter(j=>j.client_id==c.id).sort((a,b)=>cmp(b.date,a.date)||cmp(b.time,a.time)).slice(0,40).map(seeJob),member:member(c.id),
    documents:T.documents.filter(d=>d.client_id==c.id&&!d.equipment_id&&d.kind!=='Photo').sort((a,b)=>b.id-a.id).map(d=>pickKeys(d,['id','filename','kind','status','client_visible','created_at'])),contact:ct?{id:ct.id,opted_out:ct.opted_out}:null}}
function contactGet(i){const c=get('contacts',i),[cl,units]=known(c);
  return{...c,client:cl?.name??null,units:units.map(x=>pickKeys(x,['id','name','kind','year','photo_id'])),visit:nextVisit(cl,c),progress:inProgress(cl).map(j=>({id:j.id,line:stageLine(j)})),
    messages:T.messages.filter(m=>m.contact_id==c.id).sort(byTs).slice(-300).map(m=>pickKeys(m,['id','direction','kind','text','document_id','status','ts']))}}

// ---- documents and photos
async function shrink(file,side=1000){const b=await createImageBitmap(file).catch(()=>fail('Send a photo (JPG or PNG).')),f=Math.min(1,side/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*f;c.height=b.height*f;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.78)}
async function addDoc(file,o){const d={id:id(),client_id:null,equipment_id:null,job_id:null,record_id:null,contact_id:null,mark:null,filename:file.name||'photo.jpg',caption:null,taken_on:today(),mime:'image/jpeg',kind:'Other',status:'error',engine:null,text:null,data:null,
  error:'In the demo, reading new files is turned off. Open the data plate in Documents to see how it works.',source:'office',client_visible:0,created_at:ts(),updated_at:ts(),url:await shrink(file),...o};T.documents.unshift(d);return d}
const vis=f=>f.get('visible')==null?1:+!!+f.get('visible');
async function savePhoto(f,o){const file=f.get('file');if(!file?.size)fail('Pick a photo.');if(file.type==='application/pdf')fail('Photos go here. For a PDF, use Documents.',415);
  return addDoc(file,{kind:'Photo',status:'filed',error:null,source:'field',caption:(f.get('caption')||'').trim().slice(0,200)||null,taken_on:f.get('taken_on')?isoD(f.get('taken_on')):today(),mark:(f.get('mark')||'').trim().slice(0,20)||null,client_visible:vis(f),...o})}

// ---- leads (precomputed by app/leads.py; marks applied here)
const leadsView=()=>{const mk=new Set((T.lead_marks||[]).map(x=>x.key)),L=structuredClone(S.leads);
  L.base=L.base.map(c=>{const n=c.people.length,people=c.people.filter(p=>!mk.has(c.key+':'+p.client_id));return{...c,people,value_cents:n?Math.round(c.value_cents*people.length/n):0}}).filter(c=>c.people.length&&!mk.has(c.key));
  L.ideas=L.ideas.filter(i=>!mk.has(i.key));L.season=L.season.filter(x=>!mk.has(x.key));return L};
const sumInv=f=>T.invoices.filter(f).reduce((a,i)=>a+i.amount_cents,0);
const slotsFor=k=>PUBLIC.includes(k)?[...Array(21)].map((_,i)=>add(today(),i)).map(date=>({date,times:free(date,S.me.job_kinds[k].minutes)})).filter(x=>x.times.length).slice(0,10):fail('Unknown service.');
const portalClient=()=>get('clients',S.portal_client);
const ok={ok:true};

const G=[
['/me',()=>({...S.me,today:today()})],['/leads',()=>leadsView()],['/audit',()=>[{id:1,actor:S.me.user.name,action:'opened the demo',entity:'',entity_id:null,at:ts()}]],
['/notifications',()=>({items:[...T.notifications].sort((a,b)=>a.read-b.read||b.created_at-a.created_at||b.id-a.id).slice(0,60),unread:T.notifications.filter(n=>!n.read).length,waiting:T.contacts.filter(c=>!c.archived&&c.unread>0).length,stock:allItems().filter(i=>i.level>=2).length})],
['/search',(m,q)=>{const raw=q.get('q')||'',f=fold(raw),n=dig(raw);if(f.length<2)return[];const out=[...T.equipment.filter(e=>fold(`${e.name} ${e.brand||''} ${e.model||''}`).includes(f)||(raw.length>=5&&(e.serial||'').includes(raw.toUpperCase()))).map(e=>({t:'Equipment',name:e.name,sub:`${e.model||'no model'}, at ${get('clients',e.client_id).name}`,photo_id:e.photo_id,link:'#/equipment/'+e.id})),
  ...T.clients.filter(c=>fold(`${c.name} ${c.address||''} ${c.email||''}`).includes(f)||(n.length>3&&dig(c.phone).includes(n))).map(c=>({t:'Customer',name:c.name,sub:[showTel(c.phone),c.address].filter(Boolean).join(' · '),link:'#/customers/'+c.id})),
  ...T.contacts.filter(c=>!c.client_id&&fold(`${c.name} ${c.phone} ${c.address}`).includes(f)).map(c=>({t:'Text',name:c.name||showTel(c.phone),sub:c.wants,link:'#/inbox/'+c.id}))];
  const j=n&&n.length<=6&&find('jobs',+n);if(j)out.unshift({t:'Job',name:`Job #${j.id}`,sub:find('clients',j.client_id)?.name||j.who,link:'#/jobs/'+j.id});
  return[...out,...allItems().filter(i=>fold(`${i.name} ${i.sku||''}`).includes(f)).map(i=>({t:'Part',name:i.name,sub:`In stock: ${i.total} ${i.unit}`,link:'#/parts/'+i.id}))].slice(0,20)}],
['/today',()=>{const d=today(),b=followBuild(),items=allItems(),tech=S.me.user.role==='tech';return{stock:items.filter(i=>i.level>1).map(i=>pickKeys(i,['id','name','level','ordered_q','total','unit'])),
  jobs:T.jobs.filter(j=>(j.date===d||OPEN.includes(j.status))&&!['canceled','requested'].includes(j.status)&&(!tech||j.user_id==S.me.user.id)).sort(byTime).map(seeJob),asks:T.jobs.filter(j=>j.status==='requested'&&j.date>=d).sort(byTime).map(seeJob),
  back:b.slice(0,6),back_n:b.length,result:followResult(),talks:T.contacts.filter(c=>!c.archived&&c.needs_human).sort((a,b)=>(b.urgency==='high')-(a.urgency==='high')||(b.last_at||0)-(a.last_at||0)).slice(0,5).map(c=>pickKeys(c,['id','name','phone','wants','urgency','last_at'])),
  docs:T.documents.filter(x=>x.status==='review').length,units:T.equipment.filter(e=>e.status==='active').length,members:T.clients.filter(c=>c.plan_until&&c.plan_until>=d).length,month:sumInv(i=>i.paid_at?.slice(0,7)===d.slice(0,7)),due:sumInv(i=>!i.paid_at&&i.due<=d)}}],
['/board',()=>{const t=today(),l=add(t,7);return T.jobs.filter(j=>OPEN.includes(j.status)||(UPCOMING.includes(j.status)&&j.date>=t&&j.date<=l)||(j.status==='closed'&&j.closed_at>ts()-3*DAY)).sort((a,b)=>(a.stage_at||0)-(b.stage_at||0)||byTime(a,b)).map(seeJob)}],
['/route',(m,q)=>{const o=office(),d=q.get('day')?isoD(q.get('day')):today(),origin=[o.address,o.city,o.state,o.zip].filter(Boolean).join(', ')||null,js=T.jobs.filter(j=>j.date===d&&!['canceled','no_show','requested'].includes(j.status)).sort((a,b)=>cmp(a.time,b.time)||a.id-b.id).map(seeJob),out=[];
  for(const t of [...techs().sort((a,b)=>cmp(a.name,b.name)).map(u=>pickKeys(u,['id','name','color'])),{id:null,name:'Not assigned',color:null}]){const mine=js.filter(j=>(j.user_id??null)===t.id);if(mine.length||t.id)out.push({...t,jobs:mine,maps:maps(mine.filter(j=>!['done','closed'].includes(j.status)).map(j=>j.address),origin),hours:roundN(mine.reduce((a,j)=>a+j.minutes,0)/60,1)})}return{day:d,techs:out}}],
['/jobs',(m,q)=>T.jobs.filter(j=>j.date>=isoD(q.get('start'))&&j.date<=isoD(q.get('end'))).sort(byTime).map(seeJob)],['/jobs/(\\d+)',m=>jobGet(m[1])],
['/jobs/(\\d+)/template/(\\w+)',m=>{const j=get('jobs',m[1]);if(!j.client_id)fail('Link this job to a customer on file.');return S.templates[m[1]]?.[m[2]]||fail('In the demo, printed documents exist only for the sample jobs.')}],
['/slots',(m,q)=>free(isoD(q.get('day')),Math.min(Math.max(+q.get('minutes')||60,15),720),+q.get('user_id')||0)],
['/followups',()=>({items:followBuild(),result:followResult()})],
['/equipment',()=>{const t=today(),due={},open={};openMaint().forEach(m=>{if(diff(m.next_due,t)<=NEAR)(due[m.equipment_id]??=[]).push(m.name)});T.jobs.filter(j=>OPEN.includes(j.status)).sort(byId).forEach(j=>j.units.forEach(i=>open[i]={id:j.id,units:j.units,status:j.status}));
  return T.equipment.map(e=>{const c=get('clients',e.client_id),last=T.records.filter(r=>r.equipment_id==e.id).map(r=>r.date).sort().at(-1)??null,age=ageOf(e);return{...e,client:c.name,phone:c.phone,address:c.address,city:c.city,plan_until:c.plan_until,last,open:open[e.id]??null,due:due[e.id]||[],age,old:age!=null&&age>=(S.me.life[e.kind]??15)}})
  .sort((a,b)=>cmp(a.status,b.status)||nocase(a.client,b.client)||a.id-b.id)}],
['/equipment/(\\d+)',m=>unitGet(m[1])],['/equipment/(\\d+)/tag',m=>{get('equipment',m[1]);return S.tags[m[1]]||fail('In the demo, the sticker exists only for the sample equipment.')}],
['/clients',()=>T.clients.map(c=>({...pickKeys(c,['id','kind','name','phone','email','address','city','zip','reminders','plan_until','consent_at','last_contact']),portal:c.portal?1:0,units:T.equipment.filter(e=>e.client_id==c.id&&e.status==='active').map(e=>pickKeys(e,['id','client_id','name','kind','year','photo_id']))})).sort((a,b)=>nocase(a.name,b.name))],
['/clients/(\\d+)',m=>clientGet(m[1])],
['/contacts',()=>T.contacts.filter(c=>!c.archived).sort((a,b)=>b.needs_human-a.needs_human||(b.last_at||0)-(a.last_at||0))],['/contacts/(\\d+)',m=>{const c=get('contacts',m[1]);if(c.unread){c.unread=0;save()}return contactGet(c.id)}],
['/documents',()=>T.documents.filter(d=>!(d.kind==='Photo'&&d.status==='filed')).sort((a,b)=>(['review','error'].includes(a.status)?0:1)-(['review','error'].includes(b.status)?0:1)||b.id-a.id).map(d=>({...pickKeys(d,['id','filename','kind','status','engine','source','client_id','equipment_id','created_at']),client:find('clients',d.client_id)?.name??null,unit:find('equipment',d.equipment_id)?.name??null}))],
['/documents/(\\d+)',m=>{const d=get('documents',m[1]),x=d.data||{},serial=((x.unit||{}).serial||'').toUpperCase(),e=serial&&T.equipment.find(y=>y.serial===serial),ph=telKey((x.owner||{}).phone),c=ph&&T.clients.find(y=>y.phone&&telKey(y.phone)===ph);
  return{...d,match:{client_id:d.client_id||e?.client_id||c?.id||null,equipment_id:d.equipment_id||e?.id||null}}}],
['/invoices',()=>T.invoices.map(i=>({...i,client:find('clients',i.client_id)?.name})).sort((a,b)=>!!a.paid_at-!!b.paid_at||cmp(b.due,a.due))],
['/parts',()=>({items:allItems(),places:places(),cats:S.parts.cats,units:S.parts.units})],['/parts/(\\d+)',m=>itemGet(m[1])],
['/estimate/([^/]+)',m=>publicEstimate(byToken(m[1]))],
['/pay/([^/]+)',m=>{const i=T.invoices.find(x=>x.pay_token===m[1])||fail('Invoice not found. Please call the company.',404),o=office();return{title:i.title,amount_cents:i.amount_cents,paid:!!i.paid_at,paid_at:i.paid_at,customer:first(get('clients',i.client_id).name),card:false,demo:true,office:pickKeys(o,['name','phone','city','state','license'])}}],
['/unit/(.+)',m=>{const e=T.equipment.find(x=>x.tag===m[1]&&x.status==='active')||fail('Sticker not found.',404),o=office(),last=T.records.filter(r=>r.equipment_id==e.id&&r.visible).sort(desc('date'))[0];
  return{unit:e.name,kind:S.me.unit_kinds[e.kind]??null,brand:e.brand,model:e.model,year:e.year,tons:e.tons,refrigerant:e.refrigerant,filter:e.filter,photo:!!e.photo_id,next:openMaint().filter(x=>x.equipment_id==e.id).slice(0,4).map(x=>({name:x.name,date:x.next_due})),
    last:last?{date:last.date,title:last.title}:null,warranty_until:e.warranty_until,office:pickKeys(o,['name','slug','phone','emergency_phone','city','state','license'])}}],
['/public/[^/]+',()=>S.public],['/public/[^/]+/slots',(m,q)=>slotsFor(q.get('kind')||'maintenance')],['/portal/slots',(m,q)=>slotsFor(q.get('kind')||'maintenance')],
['/portal',()=>{const c=portalClient(),o=office(),cur=openMaint(),ct=T.contacts.filter(x=>x.client_id==c.id&&!x.archived).sort((a,b)=>b.id-a.id)[0];
  return{me:c.name,office:pickKeys(o,['name','slug','phone','emergency_phone','labor_warranty_days','plan_price_cents','license']),
    units:T.equipment.filter(e=>e.client_id==c.id&&e.status==='active').sort(byId).map(e=>({...pickKeys(e,['id','name','kind','brand','model','year','tons','refrigerant','filter','location','warranty_until','photo_id','tag']),maint:cur.filter(m=>m.equipment_id==e.id).map(m=>pickKeys(m,['name','date','next_due'])),
      records:T.records.filter(r=>r.equipment_id==e.id&&r.visible).sort(desc('date')).slice(0,30).map(r=>pickKeys(r,['id','date','kind','title','plain','done','warranty_until'])),
      photos:T.documents.filter(d=>d.equipment_id==e.id&&d.kind==='Photo'&&(d.client_visible||d.id==e.photo_id)).sort(desc('taken_on')).slice(0,60).map(d=>pickKeys(d,['id','caption','taken_on','job_id']))})),
    kinds:Object.fromEntries(PUBLIC.map(k=>[k,kname(k)])),progress:T.jobs.filter(j=>j.client_id==c.id&&OPEN.includes(j.status)).sort((a,b)=>cmp(a.date,b.date)||a.id-b.id).map(j=>{const v=seeJob(j);return{...pickKeys(j,['id','kind','date','status','quote_token','reason','units','who']),pending:v.pending,unit_names:v.unit_names,photo_id:v.photo_id}}),
    plan:{plan_until:c.plan_until,plan_since:c.plan_since},visits:T.jobs.filter(j=>j.client_id==c.id&&j.date>=today()&&UPCOMING.includes(j.status)).sort(byTime).map(j=>pickKeys(j,['id','kind','date','time','status','address'])),
    documents:T.documents.filter(d=>d.client_id==c.id&&d.kind!=='Photo'&&(d.client_visible||d.source==='portal')).sort((a,b)=>b.id-a.id).map(d=>pickKeys(d,['id','filename','kind','created_at'])),
    invoices:T.invoices.filter(i=>i.client_id==c.id).sort((a,b)=>!!a.paid_at-!!b.paid_at||cmp(b.due,a.due)).slice(0,20).map(i=>pickKeys(i,['id','title','amount_cents','due','paid_at','pay_token'])),
    messages:ct?T.messages.filter(m=>m.contact_id==ct.id).sort(byTs).slice(-60).map(m=>pickKeys(m,['direction','text','ts'])):[]}}],
];

const W=[
['POST','/(?:login|signup|portal/[^/]+/(?:login|accept))',()=>ok],['POST','/(?:logout|portal/logout)',()=>ok],
['POST','/notifications/read',(m,b)=>{T.notifications.forEach(n=>{if(!b.id||n.id==b.id)n.read=1});return ok}],
['POST','/leads/mark',(m,b)=>{if(!s(b,'key',120)||!['done','later','person'].includes(b.status))fail('Pick what to do with this opportunity.');(T.lead_marks??=[]).push({key:s(b,'key',120),status:b.status,created_at:ts()});return ok}],
['PATCH','/office',(m,b)=>{const u={},o=office();['about','services','city','address','email','bot_instructions','license'].forEach(k=>{if(k in b)u[k]=s(b,k,2000)||null});
  for(const k of ['phone','emergency_phone'])if(k in b){if(b[k]&&!telOk(b[k]))fail('Enter a 10-digit US phone number.');u[k]=tel(b[k])||null}if('name'in b)u.name=s(b,'name')||o.name;
  if('zip'in b){if(b.zip&&!/^\d{5}(-\d{4})?$/.test(String(b.zip).trim()))fail('ZIP code is not valid.');u.zip=s(b,'zip',10)||null}if('state'in b){const st=s(b,'state',2).toUpperCase();u.state=S.me.states.includes(st)?st:null}
  if('labor_warranty_days'in b)u.labor_warranty_days=Math.trunc(num(b.labor_warranty_days,'Labor warranty',30,3650)||365);[['trip_fee_cents','Service call fee'],['plan_price_cents','Plan price']].forEach(([k,l])=>{if(k in b)u[k]=Math.trunc(num(b[k],l,0,1e7)||0)});
  if('tax_rate'in b)u.tax_rate=num(b.tax_rate,'Sales tax',0,15)||0;['bot_enabled','auto_remind'].forEach(k=>{if(k in b)u[k]=+!!b[k]});
  if('hours'in b){const h={};for(const [d,sp] of Object.entries(b.hours||{})){if(!'0123456'.includes(String(d))||!sp)continue;const a=hour(sp[0]),z=hour(sp[1]);if(a>=z)fail('Closing time must be after opening time.');h[String(d)]=[a,z]}u.hours=h}
  if(b.slot_min)u.slot_min=Math.trunc(num(b.slot_min,'Slot',15,120));if('travel_min'in b)u.travel_min=Math.trunc(num(b.travel_min,'Drive time',0,120)||0);if('ai_limit_usd'in b)u.ai_limit_usd=num(b.ai_limit_usd,'Limit',0,5000)||0;
  if(b.sms_sid||b.sms_token||b.stripe_key)fail('In the demo, Twilio and Stripe stay in simulation. Connect them in the full version.');Object.assign(S.me.office,u);T.office={...T.office,...u};return{...S.me,today:today()}}],
['(?:POST|PATCH)','/team.*',()=>fail(NA)],['POST','/clients/import',()=>fail(NA)],['POST','/documents/\\d+/retry',()=>fail(NA)],['POST','/equipment/\\d+/summary',()=>fail('The summary needs the AI turned on. See Settings.',409)],
['POST','/clients',(m,b)=>({id:newClient(b).id})],
['PATCH','/clients/(\\d+)',(m,b)=>{const c=get('clients',m[1]),u=clientFields(b);dupCheck({...u,name:u.name??c.name,phone:u.phone},c.id);Object.assign(c,u,{updated_at:ts()});return clientGet(c.id)}],
['POST','/clients/(\\d+)/plan',m=>{const o=office(),c=get('clients',m[1]),start=c.plan_until&&c.plan_until>today()?c.plan_until:today(),until=add(start,365);Object.assign(c,{plan_until:until,plan_since:c.plan_since||today(),updated_at:ts()});let iid=null;
  if(o.plan_price_cents){iid=id();T.invoices.push({id:iid,client_id:c.id,job_id:null,title:`Maintenance plan through ${mdy(until)}`,amount_cents:o.plan_price_cents,due:today(),paid_at:null,method:null,pay_token:token(),created_at:ts(),updated_at:ts()})}return{plan_until:until,invoice_id:iid}}],
['POST','/clients/(\\d+)/invite',m=>{const c=get('clients',m[1]);if(!(c.email||c.phone))fail('Add the email or phone first: that is how the customer signs in.');return{url:new URL('portal/',base).href}}],
['POST','/equipment',(m,b)=>({id:newUnit(b).id})],
['PATCH','/equipment/(\\d+)',(m,b)=>{const e=get('equipment',m[1]);Object.assign(e,named(eqFields(b),e),{updated_at:ts()});return unitGet(e.id)}],
['POST','/equipment/(\\d+)/photos',async(m,b,f)=>{const e=get('equipment',m[1]),jid=+f.get('job_id')||0;if(jid&&!get('jobs',jid).units.includes(e.id))fail('That job is for other equipment.');
  const d=await savePhoto(f,{equipment_id:e.id,job_id:jid||null,client_id:e.client_id});if(+f.get('main')||!e.photo_id)e.photo_id=d.id;return{id:d.id}}],
['POST','/jobs/(\\d+)/photos',async(m,b,f)=>{const j=get('jobs',m[1]),eid=+f.get('equipment_id')||0;if(eid&&!j.units.includes(eid))fail('That equipment is not on this job.');return{id:(await savePhoto(f,{equipment_id:eid||j.units[0]||null,job_id:j.id,client_id:j.client_id})).id}}],
['POST','/equipment/(\\d+)/records',(m,b)=>{const e=get('equipment',m[1]),u=recFields({title:'',date:today(),kind:'repair',...b});if(b.job_id){const j=get('jobs',b.job_id);if(!j.units.includes(e.id))fail('That job is for other equipment.');u.job_id=j.id}
  const r={job_id:null,complaint:null,found:null,done:null,plain:null,warranty_until:null,visible:1,versions:[],...u,id:id(),equipment_id:e.id,user_id:S.me.user.id,created_at:ts(),updated_at:ts()};T.records.push(r);touch(e.client_id);return{id:r.id}}],
['PATCH','/records/(\\d+)',(m,b)=>{const r=get('records',m[1]),u=recFields(b),was={};Object.keys(u).forEach(k=>{if((r[k]??null)!==(u[k]??null))was[k]=r[k]});if(!Object.keys(was).length)return ok;
  if(Object.keys(was).some(k=>k!=='visible'))r.versions.push({at:ts(),by:S.me.user.name,was});Object.assign(r,u,{updated_at:ts()});return ok}],
['POST','/equipment/(\\d+)/maint',(m,b)=>{const e=get('equipment',m[1]),u=maintFields({kind:'cool',date:today(),...b}),x={part:null,next_due:null,elsewhere:0,...u,id:id(),equipment_id:e.id,user_id:S.me.user.id,created_at:ts()};T.maint.push(x);touch(e.client_id);return{id:x.id}}],
['PATCH','/maint/(\\d+)',(m,b)=>{const x=get('maint',m[1]);Object.assign(x,maintFields({date:x.date,...b}));return ok}],['DELETE','/maint/(\\d+)',m=>{get('maint',m[1]);T.maint=T.maint.filter(x=>x.id!=m[1]);return ok}],
['POST','/jobs',(m,b)=>{let links;if(b.client_id){const c=get('clients',b.client_id);links={client_id:c.id,units:checkUnits(b.units,c.id)};if(!('address'in b))b.address=[c.address,c.city,c.state,c.zip].filter(Boolean).join(', ')}
  else if(b.units?.length){const ids=checkUnits(b.units,null);links={client_id:get('equipment',ids[0]).client_id,units:ids}}
  else if(s(b,'who')){links={who:s(b,'who',120)};if(s(b,'phone')){if(!telOk(b.phone))fail('Enter a 10-digit US phone number.');const ct=contact(s(b,'phone'),s(b,'who',120),'manual');Object.assign(links,{contact_id:ct.id,client_id:ct.client_id})}}else fail('Pick the customer or type a name.');
  if(!s(b,'address'))fail('Where is the job? Enter the service address.');if(b.user_id)links.user_id=(team(b.user_id)||fail('Not found.',404)).id;const now=!!b.now;if(now){if(!('date'in b))b.date=today();if(!('time'in b))b.time=hhmm(nowMin())}
  const j=book({kind:b.kind||'diagnostic',date:isoD(b.date),time:hour(b.time),status:'scheduled',strict:!(b.force||now),minutes:b.minutes,address:s(b,'address',300),reason:s(b,'reason',1000)||null,priority:now||b.priority==='urgent'?'urgent':'normal',source:'office',...links});return{id:j.id}}],
['PATCH','/jobs/(\\d+)',(m,b)=>{const o=office(),j=get('jobs',m[1]),up={};['address','reason','notes'].forEach(k=>{if(k in b)up[k]=s(b,k,1000)||null});if(b.kind in S.me.job_kinds)up.kind=b.kind;if(['normal','urgent'].includes(b.priority))up.priority=b.priority;
  if('user_id'in b)up.user_id=b.user_id?(team(b.user_id)||fail('Not found.',404)).id:null;if('units'in b){const ids=checkUnits(b.units,j.client_id);up.units=ids;if(ids.length&&!j.client_id)up.client_id=get('equipment',ids[0]).client_id}
  if(b.minutes)up.minutes=Math.trunc(num(b.minutes,'Length',15,720));
  if(b.date||b.time){Object.assign(up,{date:isoD(b.date||j.date),time:hour(b.time||j.time)});if(up.date!==j.date||up.time!==j.time){up.reminded_at=null;if(!b.force){const was=j.status;j.status='canceled';const fits=free(up.date,up.minutes||j.minutes).includes(up.time);j.status=was;if(!fits)fail('That time is taken or outside business hours.',409)}}}
  const st=b.status,was=j.status;if(st&&st!==was){if(!STATUS.includes(st))fail('Unknown status.');const miss=INSPECTED.includes(st)?missing({...j,...up}):[];if(miss.length)fail('Finish the arrival inspection first: '+miss.join('; ')+'.',409);
    if(['working','done','closed'].includes(st)&&T.lines.some(q=>q.job_id==j.id)&&!T.lines.some(q=>q.job_id==j.id&&q.approved===1)&&!b.force)fail('The customer has not approved anything on the estimate yet.',409);
    Object.assign(up,{status:st,stage_at:ts()});if(STAMP[st]&&!j[STAMP[st]])up[STAMP[st]]=ts();if(STATUS.slice(0,10).includes(st))for(const x in STAMP)if(STATUS.indexOf(x)>STATUS.indexOf(st))up[STAMP[x]]=null}
  Object.assign(j,up,{updated_at:ts()});const notify='notify'in b?!!b.notify:true;let sent=null,short=[],inv=null;
  if(st==='scheduled'&&was==='requested')sent=clientSend(j.id,n=>`You're booked! ${kname(n.kind)} ${say(n.date,n.time)}. Reply here if you need to change it.`);
  if(st==='en_route'&&notify){const eta=Math.trunc(num(b.eta,'Minutes away',5,240)||o.travel_min);sent=clientSend(j.id,n=>`Hi ${first(n.client||n.who)}, this is ${o.name}. ${n.tech?first(n.tech)+', your technician,':'Your technician'} is on the way and should get there in about ${eta} minutes.`)}
  if(st==='done'&&was!=='done'){short=takeParts(j);closeRecord(j);touch(j.client_id);inv=bill(j);if(notify){const link=inv&&!inv.paid_at?new URL('pay/?t='+inv.pay_token,base).href:'';
    sent=clientSend(j.id,n=>`All done! Thanks for choosing ${o.name}.`+(link?` Your invoice is ${money(inv.amount_cents)}. Pay securely by card here: ${link}`:'')+' Questions? Just reply to this text.')}}
  if(was==='done'&&st&&STATUS.slice(0,8).includes(st))giveBack(j.id);if(st==='closed')touch(j.client_id);return{ok:true,sent,short,invoice:inv?.id??null}}],
['PUT','/jobs/(\\d+)/inspection',(m,b)=>{const j=get('jobs',m[1]),up={};[['thermostat','Thermostat'],['indoor','Indoor'],['outdoor','Outdoor'],['supply','Supply air'],['ret','Return air']].forEach(([k,l])=>{if(k in b)up[k]=num(b[k],l+' temperature',-30,200)});
  if('filter'in b)up.filter=FILTERS.includes(b.filter)?b.filter:null;if('codes'in b)up.codes=s(b,'codes',200)||null;
  if('readings'in b)up.readings=Object.fromEntries(Object.entries(b.readings||{}).filter(([k,v])=>k in S.me.readings&&v!=null&&v!=='').map(([k,v])=>[k,num(v,S.me.readings[k][0],-100,5000)]));
  if('items'in b){const CI=S.me.check_items;up.items=[...b.items.filter(x=>CI.includes(x)),...b.items.filter(x=>!CI.includes(x)).map(x=>String(x).trim().slice(0,60)).slice(0,5)]}
  if('marks'in b)up.marks=cleanMarks(b.marks);if('clean'in b)up.clean=+!!b.clean;if('notes'in b)up.notes=s(b,'notes',2000)||null;
  if('signature'in b){const sig=String(b.signature||'');if(sig&&(!sig.startsWith('data:image/png;base64,')||sig.length>300000))fail('Signature is not valid.');Object.assign(up,{signature:sig||null,signed_name:s(b,'signed_name',120)||null,signed_at:sig?ts():null})}
  if('reason'in b)Object.assign(j,{reason:s(b,'reason',1000)||null,updated_at:ts()});const ins=T.inspections.find(x=>x.job_id==j.id);
  if(ins)Object.assign(ins,up,{updated_at:ts()});else T.inspections.push({thermostat:null,indoor:null,outdoor:null,supply:null,ret:null,filter:null,codes:null,readings:{},items:[],marks:[],clean:0,notes:null,signed_name:null,signature:null,signed_at:null,...up,id:id(),job_id:j.id,user_id:S.me.user.id,date:today(),created_at:ts(),updated_at:ts()});
  if(['scheduled','confirmed','requested','en_route'].includes(j.status)&&j.date<=today())Object.assign(j,{status:'onsite',arrived_at:j.arrived_at||ts(),stage_at:ts()});return jobGet(j.id)}],
['POST','/jobs/(\\d+)/lines',(m,b)=>{const j=get('jobs',m[1]);stillOpen(j);const u=lineFields({kind:'labor',qty:1,...b});if(!u.name)fail('Describe the part or the labor.');const q={kind:'labor',qty:1,price_cents:0,item_id:null,mark:null,urgent:0,approved:null,taken:0,...u,id:id(),job_id:j.id,created_at:ts()};T.lines.push(q);return{id:q.id}}],
['PATCH','/lines/(\\d+)',(m,b)=>{const q=get('lines',m[1]),j=get('jobs',q.job_id);stillOpen(j);const u=lineFields(b);if('approved'in b)u.approved=b.approved==null?null:+!!b.approved;if(q.taken&&('qty'in u||'item_id'in u))fail('This part already left stock. To correct it, record a parts movement.',409);
  if(q.approved!=null&&['price_cents','qty','name'].some(k=>k in u)&&!('approved'in b))u.approved=null;Object.assign(q,u);return ok}],
['DELETE','/lines/(\\d+)',m=>{const q=get('lines',m[1]);stillOpen(get('jobs',q.job_id));if(q.taken)fail('This part already left stock.',409);T.lines=T.lines.filter(x=>x!==q);return ok}],
['POST','/jobs/(\\d+)/estimate/send',m=>{const o=office(),j=get('jobs',m[1]);stillOpen(j);const miss=missing(j);if(miss.length)fail('Before the estimate, finish the arrival inspection: '+miss.join('; ')+'.',409);if(!T.lines.some(q=>q.job_id==j.id))fail('Add at least one line to the estimate.');
  j.quote_token??=token();const url=new URL('estimate/?t='+j.quote_token,base).href;Object.assign(j,{quote_sent_at:ts(),updated_at:ts()});if(['requested','scheduled','confirmed','en_route','onsite'].includes(j.status))Object.assign(j,{status:'estimate',stage_at:ts(),arrived_at:j.arrived_at||ts()});
  const total=totals(j.id,o.tax_rate,false).total;return{url,sent:clientSend(j.id,n=>`Hi ${first(n.client||n.who)}! Your estimate from ${o.name} is ready: ${money(total)}. See the photos and approve each item here: ${url}`),token:j.quote_token}}],
['POST','/jobs/(\\d+)/estimate/answer',(m,b)=>{const j=get('jobs',m[1]);stillOpen(j);for(const [lid,a] of Object.entries(b.answers||{})){const q=T.lines.find(x=>x.id==lid&&x.job_id==j.id);if(q)q.approved=a==null?null:+!!a}return{status:answered(j,'Recorded by '+S.me.user.name)}}],
['POST','/estimate/([^/]+)',(m,b)=>{const j=byToken(m[1]);if(!ANSWERABLE.includes(j.status))fail('This estimate is closed. Please call the company.',409);const a=b.answers||{},ids=new Set(T.lines.filter(q=>q.job_id==j.id).map(q=>q.id));
  if(!Object.keys(a).length||Object.keys(a).some(k=>!ids.has(+k)))fail('Answer the items on the estimate.');for(const [lid,x] of Object.entries(a)){const q=get('lines',lid);if(!q.taken)q.approved=+!!x}
  const st=answered(j,`${s(b,'name',120)||'Customer'}, by link`);return{...publicEstimate(j),status:st}}],
['POST','/followups/send',(m,b)=>{const x=followBuild().find(x=>x.key===b.key)||fail('This follow-up was already handled or the home already has a visit booked.',409);let status='skipped';
  if(!b.skip){const text=s(b,'text',1500);if(!text)fail('Write the message.');if(!x.phone)fail('This customer has no phone number on file.');status=send(contact(x.phone,x.client),text.toUpperCase().includes('STOP')?text:`${text} Reply STOP to opt out.`,'out',true).status}
  T.nudges.push({id:id(),key:x.key,equipment_id:b.skip?null:0,client_id:x.client_id,created_at:ts()});return{status}}],
['POST','/message',(m,b)=>{let c;if(b.contact_id)c=get('contacts',b.contact_id);else{const k=get('clients',b.client_id);if(!k.phone)fail('This customer has no phone number on file.');c=contact(k.phone,k.name)}
  if(b.marketing)return{...send(c,s(b,'text',1500),'out',true),contact_id:c.id};const text=s(b,'text',1500);if(!text)fail('Write the message.');const r=send(c,text);Object.assign(c,{needs_human:0,unread:0,bot_paused_until:ts()+12*3600});return{...r,contact_id:c.id}}],
['POST','/contacts/(\\d+)/send',(m,b)=>{const c=get('contacts',m[1]),text=s(b,'text',1500);if(!text)fail('Write the message.');const r=send(c,text);Object.assign(c,{needs_human:0,unread:0,bot_paused_until:ts()+12*3600});return r}],
['PATCH','/contacts/(\\d+)',(m,b)=>{const c=get('contacts',m[1]);['name','urgency','address','notes'].forEach(k=>{if(k in b)c[k]=s(b,k,3000)||null});if('bot_enabled'in b)Object.assign(c,{bot_enabled:+!!b.bot_enabled,bot_paused_until:null});['archived','needs_human'].forEach(k=>{if(k in b)c[k]=+!!b[k]});c.updated_at=ts();return contactGet(c.id)}],
['POST','/contacts/(\\d+)/convert',(m,b)=>{const c=get('contacts',m[1]),tid=c.client_id||newClient({name:s(b,'name')||c.name||'',phone:c.phone||'',address:s(b,'address')||c.address||'',consent:!!c.consent_at}).id;Object.assign(c,{client_id:tid,name:get('clients',tid).name,stage:'customer'});
  T.documents.forEach(d=>{if(d.contact_id==c.id&&!d.client_id)d.client_id=tid});const eid=b.kind||s(b,'brand')?newUnit({client_id:tid,kind:b.kind||'ac',brand:s(b,'brand'),year:b.year||''}).id:null;
  T.jobs.forEach(j=>{if(j.contact_id==c.id&&!j.client_id){j.client_id=tid;if(!j.units.length&&eid)j.units=[eid]}});return{id:tid,equipment_id:eid}}],
['POST','/simulate',async(m,b,f)=>{const o=office(),text=f.get('text')||'',file=f.get('file'),hasPic=!!file?.size;if(!telOk(f.get('phone'))||!(text.trim()||hasPic))fail('Enter a 10-digit US phone number and a message.');
  const c=contact(f.get('phone'),(f.get('name')||'').slice(0,120)||null,'sms'),d=hasPic?await addDoc(file,{contact_id:c.id,client_id:c.client_id,source:'sms'}):null;speak(c,'in',text.slice(0,1600),{document_id:d?.id??null,kind:d?'image':'text'});
  const word=d?null:keyword(text);
  if(word==='stop'){Object.assign(c,{opted_out:1,consent_at:null,bot_paused_until:null});const k=find('clients',c.client_id);if(k)k.consent_at=null;speak(c,'out',`${o.name}: you're unsubscribed and won't get more texts. Reply START to resubscribe.`);return{id:c.id}}
  if(word==='start'){c.opted_out=0;send(c,`${o.name}: you're resubscribed. Reply STOP to opt out.`,'bot');return{id:c.id}}
  if(word==='help'){const n=o.phone||o.emergency_phone;send(c,n?`${o.name}: for help call ${showTel(n)}. Msg & data rates may apply. Reply STOP to opt out.`:`${o.name}: reply STOP to opt out.`,'bot');return{id:c.id}}
  setTimeout(()=>{reply(c);save()},700);return{id:c.id}}],
['POST','/documents',async(m,b,f)=>{const e=find('equipment',+f.get('equipment_id')),c=e?null:find('clients',+f.get('client_id'));return{id:(await addDoc(f.get('file'),{equipment_id:e?.id??null,client_id:e?.client_id??c?.id??null})).id}}],
['POST','/portal/documents',async(m,b,f)=>{await addDoc(f.get('file'),{client_id:S.portal_client,source:'portal'});return ok}],
['PATCH','/documents/(\\d+)',(m,b)=>{const d=get('documents',m[1]);if(b.kind in S.me.kinds||(Array.isArray(S.me.kinds)&&S.me.kinds.includes(b.kind)))d.kind=b.kind;if('client_visible'in b)d.client_visible=+!!b.client_visible;if('caption'in b)d.caption=s(b,'caption',200)||null;if(b.taken_on)d.taken_on=isoD(b.taken_on);d.updated_at=ts();return ok}],
['POST','/documents/(\\d+)/apply',(m,b)=>{const d=get('documents',m[1]),given=k=>Object.fromEntries(Object.entries(b[k]||{}).filter(([,v])=>String(v??'').trim())),owner=given('client'),unit=given('unit');let cid=+b.client_id||0,eid=+b.equipment_id||0;
  if(eid)cid=get('equipment',eid).client_id;if(cid){const c=get('clients',cid);if(Object.keys(owner).length)Object.assign(c,clientFields(owner),{updated_at:ts()})}else if(owner.name)cid=newClient(owner).id;
  if(eid&&Object.keys(unit).length){const e=get('equipment',eid);Object.assign(e,named(eqFields(unit),e),{updated_at:ts()})}else if(unit.model||unit.brand){if(!cid)fail('Pick or add the customer to create the equipment.');eid=newUnit({...unit,client_id:cid}).id}
  Object.assign(d,{client_id:cid||null,equipment_id:eid||null,status:'filed',updated_at:ts()});if(b.kind)d.kind=b.kind;return{client_id:cid||null,equipment_id:eid||null}}],
['DELETE','/documents/(\\d+)',m=>{const d=get('documents',m[1]);T.documents=T.documents.filter(x=>x!==d);T.messages.forEach(x=>{if(x.document_id==d.id)x.document_id=null});T.equipment.forEach(e=>{if(e.photo_id==d.id)e.photo_id=null});return ok}],
['POST','/invoices',(m,b)=>{let cid=b.client_id,jid=null;if(b.job_id){const j=get('jobs',b.job_id);jid=j.id;cid??=j.client_id}const c=get('clients',cid),a=Math.trunc(+b.amount_cents);if(!(a>0&&a<=1e11))fail('Amount is not valid.');
  const i={id:id(),client_id:c.id,job_id:jid,title:s(b,'title')||'Service',amount_cents:a,due:isoD(b.due||today(),'Due date'),paid_at:null,method:null,pay_token:token(),created_at:ts(),updated_at:ts()};T.invoices.push(i);return{id:i.id}}],
['PATCH','/invoices/(\\d+)',(m,b)=>{const i=get('invoices',m[1]),paid=!!b.paid,method=['card','cash','check','financing','other'].includes(b.method)?b.method:'other';Object.assign(i,{paid_at:paid?today():null,method:paid?method:null,updated_at:ts()});
  const j=paid&&find('jobs',i.job_id);if(j&&j.status==='done')Object.assign(j,{status:'closed',closed_at:ts(),stage_at:ts()});return ok}],
['DELETE','/invoices/(\\d+)',m=>{const i=get('invoices',m[1]);if(i.paid_at)fail("A paid invoice can't be deleted. Reopen it first.",409);T.invoices=T.invoices.filter(x=>x!==i);return ok}],
['POST','/invoices/(\\d+)/send',m=>{const i=get('invoices',m[1]);if(i.paid_at)fail('This invoice is already paid.',409);const c=get('clients',i.client_id);if(!c.phone)fail('This customer has no phone number on file.');const url=new URL('pay/?t='+i.pay_token,base).href;
  return{...send(contact(c.phone,c.name),`Hi ${first(c.name)}, this is ${office().name}. Your invoice for ${i.title.toLowerCase()} is ${money(i.amount_cents)}. Pay securely by card: ${url}`),id:T.messages.at(-1).id,url}}],
['POST','/pay/([^/]+)',m=>{const i=T.invoices.find(x=>x.pay_token===m[1])||fail('Invoice not found. Please call the company.',404);if(i.paid_at)fail('This invoice is already paid. Thank you!',409);Object.assign(i,{paid_at:today(),method:'card (demo)',updated_at:ts()});return{paid:true}}],
['POST','/parts',(m,b)=>{const u=partFields(b);if(!u.name)fail('Name the part.');const it={sku:null,cat:'Other',unit:'each',min_q:0,target:0,truck_min:0,lead:2,supplier:null,supplier_phone:null,cost_cents:null,price_cents:null,per_tuneup:0,ordered_q:0,ordered_at:null,active:1,...u,id:id(),created_at:ts(),updated_at:ts()};T.items.push(it);
  if(b.qty)move(it.id,'in',num(b.qty,'Quantity',0,1e6),+b.place||0,{cost_cents:u.cost_cents??null,note:'starting count'});return{id:it.id}}],
['PATCH','/parts/(\\d+)',(m,b)=>{const it=get('items',m[1]),u=partFields(b);if('active'in b)u.active=+!!b.active;Object.assign(it,u,{updated_at:ts()});return ok}],
['POST','/parts/(\\d+)/move',(m,b)=>{get('items',m[1]);const kind=b.kind;if(!MOVES.includes(kind)||(kind==='use'&&!b.job_id))fail('Pick what happened.');const q=num(b.qty,'Quantity',0,1e6);if(q==null||(q<=0&&kind!=='count'))fail('Enter the quantity.');
  const valid=new Set(places().map(p=>p.id)),place=+b.place||0,to=b.to==null||b.to===''?null:+b.to;if(!valid.has(place)||(to!=null&&!valid.has(to)))fail('Unknown place.');
  return{short:move(m[1],kind,q,place,{to,job_id:b.job_id?+b.job_id:null,cost_cents:Math.trunc(num(b.cost_cents,'Cost',0,1e9)||0)||null,note:s(b,'note',200)||null,day:b.date?isoD(b.date):null})}}],
['POST','/parts/(\\d+)/order',(m,b)=>{const it=get('items',m[1]),q=num(b.qty,'Quantity',0,1e6)||0;Object.assign(it,{ordered_q:q?it.ordered_q+q:0,ordered_at:q?ts():null});return ok}],
['POST','/public/[^/]+/book',(m,b)=>{if(b.site)return ok;const name=s(b,'name',120),address=s(b,'address',300),reason=s(b,'reason',1000);if(!name||!address||!telOk(b.phone))fail('Enter your name, the service address and a 10-digit phone number.');if(!PUBLIC.includes(b.kind))fail('Pick the service.');
  const c=contact(b.phone,name,'web'),day=isoD(b.date),hh=hour(b.time),j=book({kind:b.kind,date:day,time:hh,status:'requested',contact_id:c.id,who:name,address,reason:reason||null,source:'web'}),dg=any(fold(reason),S.urgent);
  speak(c,'in',`Online request: ${kname(b.kind).toLowerCase()} at ${address}, ${say(day,hh)}.`+(reason?`\n${reason}`:''),{kind:'form'});Object.assign(c,{address,wants:reason||null,needs_human:1,urgency:dg?'high':'medium'},b.consent?{consent_at:ts()}:{});
  note(`req:${j.id}`,`${dg?'Possible emergency':'Visit request'}: ${name}`,`${kname(b.kind)}, ${say(day,hh)}. ${reason}`,'#/schedule/'+day,dg?'urgent':'info');return{ok:true,urgent:dg}}],
['POST','/portal/visits',(m,b)=>{const c=portalClient(),e=T.equipment.find(x=>x.id==b.equipment_id&&x.client_id==c.id&&x.status==='active');if(!e||!PUBLIC.includes(b.kind))fail('Pick the equipment and the service.');const day=isoD(b.date),hh=hour(b.time);
  const j=book({kind:b.kind,date:day,time:hh,status:'requested',units:[e.id],client_id:c.id,reason:s(b,'reason',1000)||null,address:[c.address,c.city,c.state,c.zip].filter(Boolean).join(', ')||null,source:'portal'});
  note(`req:${j.id}`,`Visit request: ${c.name}`,`${kname(b.kind)} (${e.name}), ${say(day,hh)}`,'#/schedule/'+day);return ok}],
['PATCH','/portal/visits/(\\d+)',(m,b)=>{const c=portalClient(),j=T.jobs.find(x=>x.id==m[1]&&x.client_id==c.id&&UPCOMING.includes(x.status)),st=b.status;if(!j||!['confirmed','canceled'].includes(st)||(st==='confirmed'&&j.status==='requested'))fail('Please call the company to change this visit.');
  Object.assign(j,{status:st,updated_at:ts()});note(`resp:${j.id}:${st}`,`${c.name} ${st==='confirmed'?'confirmed':'cancelled'} a visit`,say(j.date,j.time),'#/schedule/'+j.date,st==='confirmed'?'info':'urgent');return ok}],
['POST','/portal/message',(m,b)=>{const k=portalClient(),text=s(b,'text',1500);if(!text)fail('Write the message.');let c=T.contacts.filter(x=>x.client_id==k.id&&!x.archived).sort((a,b)=>b.id-a.id)[0];if(!c){c=contact(k.phone,k.name,'portal');c.client_id=k.id}
  speak(c,'in',text,{kind:'portal'});const dg=any(fold(text),S.urgent);Object.assign(c,{needs_human:1},dg?{urgency:'high'}:{});note(`portal:${c.id}:${Math.trunc(ts())}`,dg?`${k.name}: possible emergency`:`${k.name} wrote in the portal`,text.slice(0,200),'#/inbox/'+c.id,dg?'urgent':'info');return{ok:true,urgent:dg}}],
];
export async function api(path,o={}){await ready;if(T.office)Object.assign(S.me.office,T.office);const method=o.method||(o.body||o.form?'POST':'GET'),u=new URL(path,'http://x');
  if(method==='GET'){for(const [p,f] of G){const m=new RegExp(`^${p}$`).exec(u.pathname);if(m)return structuredClone(f(m,u.searchParams))}fail('Not found.',404)}
  for(const [k,p,f] of W){const m=new RegExp(`^${k}$`).test(method)&&new RegExp(`^${p}$`).exec(u.pathname);if(m){const r=await f(m,structuredClone(o.body||{}),o.form);save();return structuredClone(r)}}fail(NA)}
export const _test={set(s,t){S=s;T=t},freeSlots,followBuild,followResult,pick,allItems,danger:t=>danger(t)};
