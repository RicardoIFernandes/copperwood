// Schedule builder: what a location needs each week, who needs a seat, the proposed week (rooms, teachers, times) and opening the classes.
import {html,raw,$,$$,api,toast,busy,clock,longDay} from './lib.js';
import {me,V,modal,ask,patch,on,submit,opts,empty,WEEK,desk,branch,addDays,mins,hoursRows,readHours} from './core.js';

const KTAG={current:'',waitlist:'a',lead:'v',added:''},KCOUNT={current:'in classes being replaced',waitlist:'on the waitlist',lead:'leads',added:'added by hand'};
const nextMonday=()=>{const d=new Date(me.today+'T12:00'),n=(8-d.getDay())%7||7;return addDays(me.today,n)};
const dayList=ds=>ds.map(d=>WEEK[d].slice(0,3)).join(' & ');
let courses=[],who='';

V.plan=async id=>{if(!desk())return{h:empty('Only the owner and the front desk build schedules.')};courses=await api('/courses');if(!id)return list();return page(+id)};

// ---------- list
async function list(){const l=await api('/plans');
  return{h:html`<p style="margin-bottom:10px"><a href="#/schedule">‹ Schedule</a></p><div class="head"><div><h1>Schedule builder</h1><p class="mut">Say what each location needs every week. The builder picks days, times, rooms and teachers with no clashes and gives each student a seat at a time they can come.</p></div><span class="sp"></span><button class="btn p" id="np">New plan</button></div>
  <section class="card">${l.length?l.map(p=>html`<div class="it"><div class="x"><a href="#/plan/${p.id}">${p.name}</a><div class="sm mut">${p.branch} · starts ${longDay(p.start)}${p.replace?' · new term':' · adds to the current classes'}</div></div>${p.status==='applied'?html`<span class="tag v">On the calendar</span>`:html`<span class="tag">Draft</span>`}</div>`):empty('No plans yet. Start one for a new term, or to fit new classes into the week you have.')}</section>
  <section class="card"><h2>What it looks at</h2><ul class="sm" style="padding-left:18px;line-height:1.7"><li>Opening hours of the location, and the rooms with their seats. Rooms can be made for some subjects (Settings, Locations and rooms).</li><li>Who teaches what and when each teacher can teach (Settings, Team). A teacher is never in two places, here or at another location.</li><li>When each student can come (on the student's page). Kids without times: after school on weekdays, any time on Saturday.</li><li>The waitlist, the students of the classes being replaced, leads who asked for a course, and anyone you add.</li></ul></section>`,
  go(){$('#np').onclick=newPlan}}}
function newPlan(){const d=modal('New schedule plan',html`<form class="grid"><label class="f">Location<select name="branch_id">${opts(me.branches.map(b=>[b.id,b.name]),branch()||me.branches[0]?.id)}</select></label><label class="f">First day<input type="date" name="start" value="${nextMonday()}" min="${me.today}" required></label><label class="f full">Name (optional)<input name="name" placeholder="E.g. Spring term 2027"></label>
  <label class="chk full"><input type="checkbox" name="replace" checked>New term: start from the classes running now and move their students</label><p class="sm mut full">Untick to keep every class as it is and only fit new classes around them.</p><div class="df full"><button class="btn p">Start</button></div></form>`);
  submit($('form',d),async b=>{const r=await api('/plans',{body:b});d.close();location.hash='#/plan/'+r.id})}

// ---------- one plan
async function page(id){const p=await api('/plans/'+id);return{h:view(p),go:m=>wire(m,p)}}
function redraw(p){const y=scrollY;$('#main').innerHTML=view(p);wire($('#main'),p);scrollTo(0,y)}
const course=id=>courses.find(c=>c.id==id)||{name:'?',subject:''};
const br=p=>me.branches.find(b=>b.id===p.branch_id)||{rooms:[],hours:{}};

function view(p){const B=br(p),done=p.status==='applied',r=p.result,lessons=p.needs.reduce((a,n)=>a+n.sections*n.per_week,0),hrs=p.needs.reduce((a,n)=>a+n.sections*n.per_week*n.minutes,0)/60;
  const rooms=B.rooms.filter(x=>x.active),team=me.team.filter(t=>t.active&&t.role!=='manager');
  const counts=Object.keys(p.kinds).map(k=>[k,p.demands.filter(d=>d.kind===k).length]).filter(x=>x[1]);
  return html`<p style="margin-bottom:10px"><a href="#/plan">‹ Schedule builder</a></p>
  <div class="head"><div><h1>${p.name}</h1><p class="mut">${B.name} · starts ${longDay(p.start)} · ${p.replace?`new term: replaces ${p.replaced.length} class${p.replaced.length===1?'':'es'}`:'adds to the classes running now'}</p></div><span class="sp"></span>${done?'':html`<button class="btn" id="ps">Plan settings</button>`}</div>
  ${done?html`<div class="note v">These classes are on the calendar. Changes now go class by class, on the Classes page.</div>`:''}
  <section class="card scroll"><h2>1. Classes to run every week</h2>
    <table class="need"><thead><tr><th>Course</th><th class="num">Classes</th><th class="num">Times a week</th><th class="num">Minutes</th><th class="num">Seats each</th><th>Teacher</th><th>Room</th><th></th></tr></thead><tbody>
    ${p.needs.map((n,i)=>{const c=course(n.course_id);return html`<tr data-i="${i}"><td><b>${c.name}</b><div class="sm mut">${c.subject}${c.age_max&&c.age_max<18?' · school age':''}</div></td><td class="num"><input type="number" min="1" max="40" name="sections" value="${n.sections}" ${done?raw('disabled'):''} aria-label="Classes"></td><td class="num"><input type="number" min="1" max="6" name="per_week" value="${n.per_week}" ${done?raw('disabled'):''} aria-label="Times a week"></td><td class="num"><input type="number" min="15" max="300" step="15" name="minutes" value="${n.minutes}" ${done?raw('disabled'):''} aria-label="Minutes"></td><td class="num"><input type="number" min="1" max="200" name="capacity" value="${n.capacity}" ${c.kind==='private'||done?raw('disabled'):''} aria-label="Seats"></td>
      <td><select name="teacher_id" ${done?raw('disabled'):''} aria-label="Teacher"><option value="">Anyone who teaches ${c.subject}</option>${opts(team.map(t=>[t.id,t.name]),n.teacher_id)}</select></td><td><select name="room_id" ${done?raw('disabled'):''} aria-label="Room"><option value="">Best room</option>${opts(rooms.map(x=>[x.id,`${x.name} (${x.capacity})`]),n.room_id)}</select></td><td>${done?'':html`<button class="btn s g" data-rmn="${i}" aria-label="Remove ${c.name}">✕</button>`}</td></tr>`})}</tbody></table>
    ${p.needs.length?'':empty('Add the courses this location should run.')}
    ${done?'':html`<div class="row" style="margin-top:12px"><select id="addc" style="width:auto" aria-label="Course to add">${opts(courses.filter(c=>c.active).map(c=>[c.id,c.name]))}</select><button class="btn" id="addn">Add a course</button></div>`}
    <p class="sm mut" style="margin-top:10px">${lessons} lesson${lessons===1?'':'s'} a week, ${Math.round(hrs*10)/10} hours of class. ${p.open_hours?`The ${rooms.filter(x=>!x.online).length} rooms here are open ${p.open_hours} room-hours a week.`:''}</p></section>

  <section class="card"><div class="row" style="margin-bottom:8px"><h2>2. Who needs a seat</h2><span class="sp"></span>${done?'':html`<button class="btn s" id="addp">Add a student</button>`}</div>
    ${counts.length?html`<p class="sm mut" style="margin-bottom:8px">${counts.map(([k,n])=>`${n} ${n===1&&k==='lead'?'lead':KCOUNT[k]}`).join(' · ')}</p>`:''}
    ${p.demands.length?html`<details ${p.demands.length<=12?raw('open'):''}><summary class="sm b">See all ${p.demands.length}</summary>${p.demands.map(d=>html`<div class="it"><div class="x">${d.student_id?html`<a href="#/students/${d.student_id}">${d.name}</a>`:html`<a href="#/inbox/${d.contact_id}">${d.name}</a>`} <span class="tag ${KTAG[d.kind]}">${p.kinds[d.kind]}</span><div class="sm mut">${d.course} · can come: ${d.free}</div></div>${d.student_id&&!done?html`<button class="btn s" data-free="${d.student_id}">Times</button>`:''}${d.kind==='added'&&!done?html`<button class="btn s g" data-rmp="${d.student_id}:${d.course_id}">Remove</button>`:''}</div>`)}</details>`:empty('Nobody is waiting for these courses. The builder still places the classes at good times.')}</section>

  ${done?'':html`<div class="row" style="margin:6px 0 18px"><button class="btn p" id="solve">${r?'Build again':'Build the schedule'}</button><span class="sm mut">Takes a couple of seconds. Nothing changes on the calendar until you open the classes.</span></div>`}
  ${r?result(p):''}`}

function result(p){const r=p.result,B=br(p),s=r.stats,done=p.status==='applied';
  const unseated=r.people.filter(d=>!d.section);
  return html`${p.stale&&!done?html`<div class="note a">You changed the plan after it was built. Build again to see the effect.</div>`:''}
  <div class="kpis"><div class="kpi"><b>${s.seated}/${s.people}</b>students with a seat</div><div class="kpi ${s.placed<s.classes?'r':''}"><b>${s.placed}/${s.classes}</b>classes placed</div><div class="kpi"><b>${s.lessons}</b>lessons a week</div>${Object.values(r.rooms).map(x=>html`<div class="kpi"><b>${x.pct}%</b>${x.name} in use</div>`)}</div>
  <section class="card"><div class="row" style="margin-bottom:10px"><h2>3. The proposed week</h2><span class="sp"></span><select id="rv" style="width:auto" aria-label="Teacher"><option value="">Every teacher</option>${opts(me.team.filter(t=>t.active&&t.role!=='manager').map(t=>[t.id,t.name]),who)}</select></div>${grid(p)}
    <p class="sm mut" style="margin-top:10px">One row per room. Colored: new classes, with the teacher and seats taken. Gray: classes that stay as they are. Striped: the location is closed. ${done?'':'Click a new class to move it or pin it; the builder works around pinned classes.'}</p></section>
  ${r.missing.length?html`<section class="card"><h2>Classes that didn't fit</h2>${r.missing.map(x=>html`<div class="it"><div class="x"><b>${x.course}</b><div class="sm mut">${x.why}</div></div></div>`)}</section>`:''}
  ${unseated.length?html`<section class="card"><h2>Without a seat (${unseated.length})</h2>${unseated.map(d=>html`<div class="it"><div class="x">${d.student_id?html`<a href="#/students/${d.student_id}">${d.name}</a>`:html`<a href="#/inbox/${d.contact_id}">${d.name}</a>`} <span class="tag ${KTAG[d.kind]}">${p.kinds[d.kind]}</span><div class="sm mut">${d.course} · ${d.why}</div></div>${d.student_id&&!done?html`<button class="btn s" data-free="${d.student_id}">Times</button>`:''}</div>`)}${p.replace?html`<p class="sm mut" style="margin-top:8px">Current students without a seat go on the waitlist of the new class, and you get a notice.</p>`:''}</section>`:''}
  ${done?'':html`<div class="row" style="margin:6px 0 30px"><button class="btn p" id="apply">Open these ${s.placed} classes</button><span class="sm mut">Classes start ${longDay(p.start)}.${p.replace?` The ${p.replaced.length} current classes end the day before and their students move with them.`:''}</span></div>`}`}

// the week as one timeline per day, one lane per room: hours across, so a 30-minute lesson is still readable
function grid(p){const r=p.result,B=br(p),open=Object.keys(B.hours).map(Number).sort();
  const items=[];r.sections.forEach(x=>x.days.forEach(d=>items.push({...x,d,_new:1})));p.kept.forEach(k=>k.days.forEach(d=>items.push({...k,d})));
  const days=[...new Set([...open,...items.map(o=>o.d)])].sort(),used=new Set(items.map(o=>o.room_id));
  const rooms=B.rooms.filter(x=>x.active&&(!x.online||used.has(x.id))).sort((a,b)=>a.online-b.online);
  const t0=Math.floor(Math.min(...days.map(d=>B.hours[d]?mins(B.hours[d][0]):9*60),...items.map(o=>mins(o.time)))/60)*60;
  const t1=Math.ceil(Math.max(...days.map(d=>B.hours[d]?mins(B.hours[d][1]):18*60),...items.map(o=>mins(o.time)+o.minutes))/60)*60;
  const X=m=>(m-t0)*100/(t1-t0),hours=[];for(let m=t0;m<t1;m+=60)hours.push(m);
  const hr=m=>clock(String(m/60).padStart(2,0)+':00').replace(':00','');
  const blk=o=>{const st=`left:calc(${X(mins(o.time))}% + 1px);width:calc(${o.minutes*100/(t1-t0)}% - 2px)`,dim=who&&o.teacher_id!=who&&o.teacher!==teacherOf(who)?'dim':'';
    return o._new?html`<button class="tb ${o.clash?.length?'clash':''} ${dim}" data-sec="${o.key}" style="${st};--c:${o.color||'#22675d'}" title="${o.course}, ${clock(o.time)}, ${o.teacher}, ${o.students.length} of ${o.capacity} seats"><b>${o.pinned?'📌 ':''}${o.course}</b><span>${o.teacher.split(' ')[0]} · ${o.students.length}/${o.capacity}</span></button>`
      :html`<div class="tb kept ${dim}" style="${st}" title="${o.name}, ${clock(o.time)}: stays as it is"><b>${o.name}</b><span>${(o.teacher||'').split(' ')[0]} · stays</span></div>`};
  const shade=d=>{const o=B.hours[d];if(!o)return raw('<i class="off" style="left:0;right:0"></i>');return raw(`<i class="off" style="left:0;width:${X(mins(o[0]))}%"></i><i class="off" style="left:${X(mins(o[1]))}%;right:0"></i>`)};
  return html`<div class="tl"><div class="tlin"><div class="tlh"><span></span><div>${hours.map(m=>html`<span style="left:${X(m)}%">${hr(m)}</span>`)}</div></div>
    ${days.map(d=>html`<div class="tld"><div class="tlday">${WEEK[d].slice(0,3)}</div><div>${rooms.map(rm=>html`<div class="tlr"><span class="tlrn">${rm.name}</span><div class="tlbar" style="background-size:${100/hours.length}% 100%">${shade(d)}${items.filter(o=>o.d===d&&o.room_id===rm.id).map(blk)}</div></div>`)}</div></div>`)}</div></div>`}
const teacherOf=id=>me.team.find(t=>t.id==id)?.name;

function wire(m,p){const done=p.status==='applied';
  const rv=$('#rv',m);if(rv)rv.onchange=()=>{who=rv.value;redraw(p)};
  const tl=$('.tl',m);if(tl&&tl.scrollWidth>tl.clientWidth){const bs=$$('.tb:not(.kept)',tl).map(b=>b.getBoundingClientRect().left);if(bs.length)tl.scrollLeft=Math.min(...bs)-tl.getBoundingClientRect().left-180}
  if(done)return;
  const save=async body=>{try{p=await patch('/plans/'+p.id,body);redraw(p)}catch(e){toast(e.message,true);redraw(p)}};
  on('.need input,.need select','change',(e,el)=>{const i=+el.closest('tr').dataset.i,n=p.needs[i];n[el.name]=el.value===''?null:+el.value;save({needs:p.needs})},m);
  on('[data-rmn]','click',(e,b)=>{p.needs.splice(+b.dataset.rmn,1);save({needs:p.needs})},m);
  const an=$('#addn',m);if(an)an.onclick=()=>{const c=course(+$('#addc',m).value);p.needs.push({course_id:c.id,sections:1,per_week:c.kind==='private'?1:2,minutes:c.minutes,capacity:c.kind==='private'?1:10,teacher_id:null,room_id:null});save({needs:p.needs})};
  on('[data-rmp]','click',(e,b)=>{const [s,c]=b.dataset.rmp.split(':').map(Number);save({people:p.people.filter(x=>!(x.student_id===s&&x.course_id===c))})},m);
  on('[data-free]','click',(e,b)=>freeTimes(+b.dataset.free,p),m);
  $('#addp',m).onclick=async()=>{const st=(await api('/students')).filter(s=>s.status!=='left'),planned=p.needs.map(n=>course(n.course_id));if(!planned.length)return toast('Add a course first.',true);
    const d=modal('Add a student',html`<form class="grid"><label class="f full">Student<select name="student_id">${opts(st.map(s=>[s.id,`${s.name}${s.family&&s.family!==s.name?` (${s.family})`:''}`]))}</select></label><label class="f full">Needs a seat in<select name="course_id">${opts(planned.map(c=>[c.id,c.name]))}</select></label><div class="df full"><button class="btn p">Add</button></div></form>`);
    submit($('form',d),async b=>{d.close();await save({people:[...p.people,{student_id:+b.student_id,course_id:+b.course_id}]})})};
  $('#ps',m).onclick=()=>{const d=modal('Plan settings',html`<form class="grid"><label class="f full">Name<input name="name" value="${p.name}" required></label><label class="f">First day<input type="date" name="start" value="${p.start}" min="${me.today}" required></label><span></span>
    <label class="chk full"><input type="checkbox" name="replace" ${p.replace?raw('checked'):''}>New term: replace the classes of these courses running now, and move their students</label><label class="chk full"><input type="checkbox" name="after_school" ${p.after_school?raw('checked'):''}>School-age classes only after school on weekdays (from 3:30 PM)</label><label class="chk full"><input type="checkbox" name="leads" ${p.leads?raw('checked'):''}>Include leads who asked for these courses</label>
    <div class="df full"><button type="button" class="btn d" id="pdel">Delete plan</button><span class="sp"></span><button class="btn p">Save</button></div></form>`);
    submit($('form',d),async b=>{d.close();await save(b)});$('#pdel',d).onclick=async()=>{if(await ask('Delete this plan?','Nothing on the calendar changes.','Delete')){await api('/plans/'+p.id,{method:'DELETE'});location.hash='#/plan'}}};
  const sv=$('#solve',m);sv.onclick=()=>busy(sv,async()=>{sv.textContent='Building...';p=await api(`/plans/${p.id}/solve`,{method:'POST'});redraw(p);toast(`${p.result.stats.seated} of ${p.result.stats.people} students have a seat`);$('.kpis')?.scrollIntoView({behavior:'smooth',block:'start'})});
  on('[data-sec]','click',(e,b)=>section(p,p.result.sections.find(x=>x.key===b.dataset.sec),save),m);
  const ap=$('#apply',m);if(ap)ap.onclick=async()=>{const r=p.result,out=r.people.filter(d=>!d.section&&d.kind==='current').length;
    if(!await ask('Open these classes?',`${r.stats.placed} classes start ${longDay(p.start)} and ${r.stats.seated} students get their seat.${p.replace?` The ${p.replaced.length} classes running now end the day before.`:''}${out?` ${out} current student${out>1?'s':''} without a seat go on the waitlist.`:''}${r.missing.length?` ${r.missing.length} class${r.missing.length>1?'es':''} that didn't fit stay out.`:''}`,'Open the classes'))return;
    await busy(ap,async()=>{let x;try{x=await api(`/plans/${p.id}/apply`,{body:{}})}catch(e){if(e.status!==409||!e.message.startsWith('The plan changed')||!await ask('Open anyway?',e.message,'Open anyway'))throw e;x=await api(`/plans/${p.id}/apply`,{body:{force:true}})}
      toast(`${x.classes} classes open, ${x.seated} students placed`);location.hash='#/classes'})}}

function section(p,x,save){const B=br(p),team=me.team.filter(t=>t.active&&t.role!=='manager'),names=x.students.map(k=>p.result.people.find(d=>d.key===k)?.name).filter(Boolean),open=Object.keys(B.hours).map(Number).sort();
  const d=modal(x.course,html`<p class="mut" style="margin-bottom:10px">${dayList(x.days)} at ${clock(x.time)}, ${x.minutes} min · ${x.room} · ${x.teacher}</p>${x.clash?.length?html`<div class="note r">${x.clash.join('. ')}.</div>`:''}
    <p class="sm b">Seats: ${x.students.length} of ${x.capacity}</p><p class="sm" style="margin-bottom:14px">${names.join(', ')||'Nobody yet: open seats for new families.'}</p>
    <form class="grid"><div class="f full"><span>Days</span><div class="chips">${open.map(i=>html`<button type="button" data-d="${i}" aria-pressed="${x.days.includes(i)}">${WEEK[i].slice(0,3)}</button>`)}</div></div>
    <label class="f">Time<input type="time" step="900" name="time" value="${x.time}" required></label><label class="f">Room<select name="room_id">${opts(B.rooms.filter(r=>r.active).map(r=>[r.id,r.name]),x.room_id)}</select></label><label class="f">Teacher<select name="teacher_id">${opts(team.map(t=>[t.id,t.name]),x.teacher_id)}</select></label>
    <p class="sm mut full">Pinned classes stay where you put them; the builder fits the others around them and finds seats again.</p>
    <div class="df full">${x.pinned?html`<button type="button" class="btn" id="unpin">Unpin</button>`:''}<span class="sp"></span><button class="btn p">Pin here and build again</button></div></form>`);
  on('[data-d]','click',(e,b)=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'),d);
  const rebuild=async pins=>{d.close();await patch('/plans/'+p.id,{pins});const q=await api(`/plans/${p.id}/solve`,{method:'POST'});Object.assign(p,q);redraw(p);toast('Built again')};
  submit($('form',d),async b=>{const days=$$('[data-d]',d).filter(c=>c.getAttribute('aria-pressed')==='true').map(c=>+c.dataset.d);if(!days.length)return toast('Pick at least one day.',true);
    await rebuild([...p.pins.filter(q=>!(q.need===x.need&&q.n===x.n)),{need:x.need,n:x.n,days,time:b.time,room_id:+b.room_id,teacher_id:+b.teacher_id}])});
  const u=$('#unpin',d);if(u)u.onclick=()=>busy(u,()=>rebuild(p.pins.filter(q=>!(q.need===x.need&&q.n===x.n))))}

async function freeTimes(sid,p){const s=await api('/students/'+sid);const d=modal(`When ${s.name.split(' ')[0]} can come`,html`<form><p class="sm mut" style="margin-bottom:12px">Nothing ticked: any time${s.adult?'':' (kids: after school on weekdays)'}.</p>${hoursRows(s.free)}<div class="df"><button class="btn p">Save</button></div></form>`);
  submit($('form',d),async()=>{await patch('/students/'+sid,{free:readHours(d)});d.close();const q=await api('/plans/'+p.id);Object.assign(p,q);redraw(p);toast('Saved. Build again to use it.')})}

