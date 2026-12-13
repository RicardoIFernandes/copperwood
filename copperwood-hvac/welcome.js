import {html,$} from './lib.js';
export function welcome(enter){document.title='Copperwood HVAC';
$('#app').innerHTML=html`<div class="wel"><header><img src="logo.svg" alt="">Copperwood HVAC<span>Demo</span></header>
<main><div class="tx"><h1>Every system with its own history.</h1><p class="sub">Arrival inspection with photos and a diagram of the system, estimates approved by text, a live dispatch board and two-way texting in one place. Plus the list of who is due for a tune-up.</p><button class="btn y go" id="go">Open the dispatch board</button></div>
<img class="mel" src="welcome.jpg" alt="Two outdoor AC condensers beside a house"><div class="fl f1"><b>Job #2, James Carter</b>Supply air only 14°F cooler than return. Estimate sent with photos.</div><div class="fl f2"><b>Tune-up due</b>“Hi Susan, this is Oakline Air &amp; Heat. It's time for the cooling tune-up. Want me to save you a spot?”</div></main>
<nav aria-label="Other sides of the demo"><a href="estimate/"><b>Estimate by text</b>What the homeowner sees: temperatures, the diagram and photos</a><a href="portal/"><b>Customer portal</b>Maria follows her job from her phone</a><a href="book/"><b>Online booking</b>The page the company shares</a></nav>
<footer>Fictional people, homes and equipment. What you type stays in your browser.</footer></div>`;
$('#go').onclick=()=>{location.hash='#/today';scrollTo(0,0);enter()}}
