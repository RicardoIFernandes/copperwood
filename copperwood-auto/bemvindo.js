import {html,$} from './lib.js';
export function welcome(enter){document.title='Copperwood Auto';
$('#app').innerHTML=html`<div class="wel"><header><img src="logo.svg" alt="">Copperwood Auto<span>Demonstração</span></header>
<main><div class="tx"><h1>Cada carro com a sua história.</h1><p class="sub">Triagem com fotos e o desenho do carro, orçamento aprovado pelo celular, quadro da oficina e WhatsApp em um lugar só. E a lista de quem já passou da troca de óleo.</p><button class="btn y go" id="go">Entrar na oficina</button></div>
<img class="mel" src="onix.jpg" alt="Chevrolet Onix vermelho na oficina"><div class="fl f1"><b>Onix em serviço</b>Pastilhas e pivô aprovados pelo link. Entrega hoje.</div><div class="fl f2"><b>Troca de óleo passou</b>“Oi, Roberto! A troca de óleo do Uno venceu. Quer que eu separe um horário?”</div></main>
<nav aria-label="Outros lados da demonstração"><a href="orcamento/"><b>Orçamento pelo link</b>O que o cliente vê para aprovar, com fotos e desenho</a><a href="portal/"><b>Portal do cliente</b>A Ana acompanha o Onix pelo celular</a><a href="agendar/"><b>Marcar horário</b>A página que a oficina divulga</a></nav>
<footer>Pessoas e carros fictícios. O que você digitar fica só no seu navegador.</footer></div>`;
$('#go').onclick=()=>{location.hash='#/hoje';scrollTo(0,0);enter()}}
