import {html,$} from './lib.js';
export function welcome(enter){document.title='Copperwood Pet';
$('#app').innerHTML=html`<div class="wel"><header><img src="logo.svg" alt="">Copperwood Pet<span>Demonstração</span></header>
<main><div class="tx"><h1>Cada bicho com a sua história.</h1><p class="sub">Agenda, prontuário com fotos, vacinas e WhatsApp da clínica em um lugar só. E a lista de quem já deveria ter voltado.</p><button class="btn y go" id="go">Entrar na clínica</button></div>
<img class="mel" src="mel.jpg" alt="Mel, uma golden retriever, olhando para a câmera"><div class="fl f1"><b>Mel chegou</b>Vacina às 9h. Alergia: dipirona.</div><div class="fl f2"><b>V10 vence em 12 dias</b>“Oi, Ana! Quer que eu separe um horário para a Mel?”</div></main>
<nav aria-label="Outros lados da demonstração"><a href="portal/"><b>Portal do tutor</b>O que a Ana vê da Mel no celular</a><a href="agendar/"><b>Marcar horário</b>A página que a clínica divulga</a><a href="achei/?t=demo-mel"><b>Plaquinha com QR</b>Quando alguém encontra a Mel na rua</a></nav>
<footer>Pessoas e pets fictícios. O que você digitar fica só no seu navegador.</footer></div>`;
$('#go').onclick=()=>{location.hash='#/hoje';scrollTo(0,0);enter()}}
