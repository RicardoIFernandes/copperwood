import {html,$} from './lib.js';
export function welcome(enter){document.title='Copperwood Law';
$('#app').innerHTML=html`<div class="wel"><header><img src="logo.svg" alt=""><b>Copperwood Law</b><span>Demonstração</span></header>
<main><section><h1>O escritório em dia, sem correr atrás.</h1><p class="lead">Para advogados autônomos e pequenos escritórios. O cliente escreve no WhatsApp, o documento chega por foto, a publicação sai no diário: o sistema organiza e você decide.</p>
<button class="btn c go" id="go">Entrar no escritório</button>
<p class="alt">Ou veja pelo outro lado: <a href="portal/">portal do cliente</a> e <a href="atendimento/">página de quem procura um advogado</a>.</p></section>
<ol aria-label="Como funciona"><li><h2>O cliente escreve</h2><div class="m">Fui demitido e não recebi a rescisão</div><div class="m bot">Quando isso aconteceu e quem é a outra parte?<small>Assistente virtual</small></div></li>
<li><h2>A publicação vira prazo</h2><div class="pz"><div class="day a"><b>18</b>dez</div><div><b>Juntar documentos</b><br><span>5 dias úteis, conta explicada</span></div><span class="tag a">A confirmar</span></div></li>
<li><h2>Ninguém fica sem notícia</h2><div class="pz"><div><b>Paulo Henrique Martins</b><br><span>71 dias sem contato, com processo em andamento</span></div><span class="tag r">Avisar</span></div></li></ol></main>
<footer>Pessoas e processos fictícios. O que você digitar fica só no seu navegador.</footer></div>`;
$('#go').onclick=()=>{location.hash='#/hoje';enter()}}
