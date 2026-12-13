import {html,$} from './lib.js';
const B=(c,t,s,x='')=>html`<div class="b ${x}" style="--c:${c}"><b>${t}</b>${s}</div>`;
export function welcome(enter){document.title='Copperwood Teach';
$('#app').innerHTML=html`<div class="wel"><header><img src="logo.svg" alt="">Copperwood Teach<span>Demo</span></header>
<main><div class="tx"><h1>Every class, at every location.</h1><p class="sub">Schedule, attendance and makeup classes, monthly tuition, a family portal and a leads board for small schools: English, computer, coding, math, music. Two locations or ten.</p><button class="btn y go" id="go">Open today's classes</button></div>
<div class="board" aria-hidden="true"><h3><span>Thursday afternoon</span><span>Spring · Tomball</span></h3><div class="cols3"><div><i>4:00 PM</i>${B('#a77f1c','Math Boost','Tomball · 3/8 here')}${B('#3f8a5a','Kids English','Tomball · 5/10')}</div>
<div><i>4:30 PM</i>${B('#b04a7d','Python Coders','Spring · 5/6')}${B('#c2662d','Free trial','Sam, 8 · Scratch Jr.')}</div><div><i>6:30 PM</i>${B('#1f7f86','English Adults 2','Spring · Room A')}${B('#8a99a0','Dec 22','Closed: Winter break','x')}</div></div>
<div class="fl f1"><b>Lily is sick</b>“Marked absent for Saturday. She gets a makeup credit for any Kids English class, at either location.”</div><div class="fl f2"><b>Tuition, January</b>26 invoices ready to send, prorated and with the sibling discount.</div></div></main>
<nav aria-label="Other sides of the demo"><a href="portal/"><b>Family portal</b>Jennifer sees her kids' classes, reports an absence and books a makeup</a><a href="book/"><b>Classes and free trial</b>The page the school shares with new families</a><a href="#/schedule" id="wk"><b>Week schedule</b>Both locations, every room and teacher</a></nav>
<footer>Fictional school, people and data. What you type stays in your browser.</footer></div>`;
$('#go').onclick=()=>{location.hash='#/today';scrollTo(0,0);enter()};$('#wk').onclick=e=>{e.preventDefault();location.hash='#/schedule';enter()}}
