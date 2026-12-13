// Desenho do carro em cinco vistas. Cada marcação guarda a vista e a posição (0 a 1) e vira um número no desenho.
// A vista de cima é um raio-x: mostra motor, eixos, suspensão e tanque para marcar consertos que não aparecem por fora.
import {html,raw} from './lib.js';

export const VIEWS=[['top','Por cima'],['left','Lado esquerdo'],['right','Lado direito'],['front','Frente'],['rear','Traseira']];
export const KIND={conserto:['Conserto','r'],avaria:['Avaria que já existia','s'],atencao:['Atenção','a']};
export const COLOR={conserto:'#c2410c',avaria:'#53657a',atencao:'#b77900'};
const SIZE={top:[220,440],left:[420,170],right:[420,170],front:[260,170],rear:[260,170]};
const BODY='#ffffff',LINE='#3b5068',GLASS='#d7e4ef',TIRE='#253445',SOFT='#eef3f8';

const side=`<path d="M20 120L22 98C24 88 34 84 52 80L110 72C130 52 160 34 200 30L285 30C315 30 340 48 362 72L392 80C402 84 404 96 404 108L404 122C404 128 398 132 390 132L356 132A26 26 0 0 0 304 132L121 132A26 26 0 0 0 69 132L30 132C24 132 20 128 20 120Z" fill="${BODY}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M122 74C140 56 162 42 196 40L200 74Z M208 40L282 40C304 40 322 54 338 74L208 74Z" fill="${GLASS}" stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round"/>
<path d="M118 76L116 128M205 76L205 128M300 76L304 120" stroke="${LINE}" stroke-width="1.3" fill="none"/>
<path d="M172 88h16M268 88h16" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
<path d="M24 92C30 88 38 86 46 86L44 98L26 100Z" fill="#fff6d6" stroke="${LINE}" stroke-width="1.3"/>
<path d="M392 82L402 86L403 98L390 96Z" fill="#f6c2b8" stroke="${LINE}" stroke-width="1.3"/>
<path d="M118 70l10-6 2 10z" fill="${LINE}"/>
<path d="M22 112H60M362 112H404" stroke="${LINE}" stroke-width="1.2" opacity=".55"/>
${[95,330].map(x=>`<circle cx="${x}" cy="134" r="24" fill="${TIRE}"/><circle cx="${x}" cy="134" r="12" fill="#b8c4d1" stroke="#fff" stroke-width="1.5"/><circle cx="${x}" cy="134" r="3" fill="${TIRE}"/>`).join('')}`;

const ART={
top:`<path d="M110 8C150 8 182 14 192 40L198 90C204 120 204 330 198 380L192 410C185 430 150 434 110 434C70 434 35 430 28 410L22 380C16 330 16 120 22 90L28 40C38 14 70 8 110 8Z" fill="${BODY}" fill-opacity=".9" stroke="${LINE}" stroke-width="2.2"/>
${[[10,85],[192,85],[10,318],[192,318]].map(([x,y])=>`<rect x="${x}" y="${y}" width="18" height="52" rx="6" fill="${TIRE}"/>`).join('')}

<path d="M48 150Q110 128 172 150L162 196Q110 184 58 196Z M58 316Q110 328 162 316L170 350Q110 362 50 350Z" fill="${GLASS}" fill-opacity=".75" stroke="${LINE}" stroke-width="1.5"/>
<rect x="58" y="198" width="104" height="116" rx="12" fill="${SOFT}" fill-opacity=".55" stroke="${LINE}" stroke-width="1.2"/>
<g fill="none" stroke="#6a7d92" stroke-width="1.4" stroke-dasharray="4 3">
<rect x="68" y="40" width="84" height="70" rx="9"/><path d="M58 30H162"/><path d="M28 111H192M28 344H192"/><rect x="72" y="292" width="76" height="36" rx="6"/><path d="M128 110V300M128 330V424"/><rect x="152" y="46" width="22" height="16" rx="3"/>
${[[42,111],[178,111],[42,344],[178,344]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7"/>`).join('')}<rect x="92" y="112" width="36" height="26" rx="5"/></g>
<g font-size="9.5" fill="#6a7d92" font-family="Texto,sans-serif" text-anchor="middle"><text x="110" y="80">motor</text><text x="110" y="128">câmbio</text><text x="110" y="314">tanque</text><text x="163" y="58" font-size="7.5">bat.</text></g>
<ellipse cx="17" cy="168" rx="7" ry="5" fill="${LINE}"/><ellipse cx="203" cy="168" rx="7" ry="5" fill="${LINE}"/>
<path d="M38 20L72 14L70 26L40 30Z M182 20L148 14L150 26L180 30Z" fill="#fff6d6" stroke="${LINE}" stroke-width="1.2"/><path d="M36 420L68 428L66 418L38 410Z M184 420L152 428L154 418L182 410Z" fill="#f6c2b8" stroke="${LINE}" stroke-width="1.2"/>`,
left:side,
right:`<g transform="translate(420 0) scale(-1 1)">${side}</g>`,
front:`<path d="M30 150L26 100C26 86 34 78 46 74L66 70L84 34C88 28 94 26 102 26L158 26C166 26 172 28 176 34L194 70L214 74C226 78 234 86 234 100L230 150Z" fill="${BODY}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M90 36L170 36L186 70L74 70Z" fill="${GLASS}" stroke="${LINE}" stroke-width="1.6"/>
<path d="M38 86L80 84L82 100L40 102Z M222 86L180 84L178 100L220 102Z" fill="#fff6d6" stroke="${LINE}" stroke-width="1.4"/>
<rect x="96" y="86" width="68" height="20" rx="6" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><path d="M100 93H160M100 99H160" stroke="${LINE}" stroke-width="1" opacity=".6"/>
<rect x="30" y="116" width="200" height="22" rx="9" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><rect x="108" y="120" width="44" height="13" rx="2" fill="#fff" stroke="${LINE}"/>
<rect x="34" y="146" width="30" height="18" rx="4" fill="${TIRE}"/><rect x="196" y="146" width="30" height="18" rx="4" fill="${TIRE}"/>
<path d="M58 64l-14-4 0 10z M202 64l14-4 0 10z" fill="${LINE}"/>`,
rear:`<path d="M30 150L26 100C26 86 34 78 46 74L68 70L86 34C90 28 96 26 104 26L156 26C164 26 170 28 174 34L192 70L214 74C226 78 234 86 234 100L230 150Z" fill="${BODY}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
<path d="M94 36L166 36L180 68L80 68Z" fill="${GLASS}" stroke="${LINE}" stroke-width="1.6"/>
<path d="M36 82L74 80L76 98L38 100Z M224 82L186 80L184 98L222 100Z" fill="#f6c2b8" stroke="${LINE}" stroke-width="1.4"/>
<path d="M78 76H182V108H78Z" fill="none" stroke="${LINE}" stroke-width="1.2" opacity=".55"/><rect x="108" y="88" width="44" height="13" rx="2" fill="#fff" stroke="${LINE}"/>
<rect x="30" y="116" width="200" height="22" rx="9" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><path d="M60 140h16" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
<rect x="34" y="146" width="30" height="18" rx="4" fill="${TIRE}"/><rect x="196" y="146" width="30" height="18" rx="4" fill="${TIRE}"/>`};

// Nome da região a partir do ponto tocado. A pessoa pode corrigir o texto depois.
const g=(w,f,m,lado)=>`${w} ${f?{e:'esquerda',d:'direita'}[lado]:{e:'esquerdo',d:'direito'}[lado]}`;
export function zone(view,x,y){
  if(view==='top'){const l=x<.5?'e':'d',edge=x<.24||x>.76;
    if(y<.07)return'Para-choque dianteiro';if(y<.31)return edge?g('Suspensão e roda dianteira',1,0,l):y<.25?'Motor':'Câmbio e embreagem';
    if(y<.45)return edge?g('Porta dianteira',1,0,l):'Para-brisa e painel';if(y<.66)return edge?g('Porta traseira',1,0,l):'Teto e assoalho';
    if(y<.84)return edge?g('Suspensão e roda traseira',1,0,l):y<.76?'Tanque e escapamento':'Vidro traseiro';return y<.93&&edge?g('Lanterna traseira',1,0,l):'Para-choque traseiro'}
  if(view==='left'||view==='right'){const l=view==='left'?'e':'d',f=view==='left'?x:1-x;
    if(y>.6&&Math.abs(f-.226)<.085)return g('Roda e freio dianteiro',0,1,l);if(y>.6&&Math.abs(f-.786)<.085)return g('Roda e freio traseiro',0,1,l);
    if(f<.1)return'Para-choque dianteiro, lado '+{e:'esquerdo',d:'direito'}[l];if(f>.92)return'Para-choque traseiro, lado '+{e:'esquerdo',d:'direito'}[l];
    if(y<.3&&f>.3&&f<.78)return'Teto';if(y>.86&&f>.3&&f<.7)return g('Soleira',1,0,l);
    if(f<.29)return y<.48?'Capô':g('Para-lama dianteiro',0,1,l);if(f<.49)return y<.44?g('Vidro da porta dianteira',1,0,l):g('Porta dianteira',1,0,l);
    if(f<.72)return y<.44?g('Vidro da porta traseira',1,0,l):g('Porta traseira',1,0,l);return g('Para-lama traseiro',0,1,l)}
  if(view==='front'){const l=x<.5?'d':'e';if(y>.84&&(x<.27||x>.73))return g('Pneu dianteiro',0,1,l);if(y>.66)return'Para-choque dianteiro'+(x<.3||x>.7?', lado '+{e:'esquerdo',d:'direito'}[l]:'');
    if(y>.46)return x<.33||x>.67?g('Farol',0,1,l):'Grade e radiador';if(y>.38&&(x<.25||x>.75))return g('Retrovisor',0,1,l);return y>.32?'Capô':'Para-brisa'}
  const l=x<.5?'e':'d';if(y>.84&&(x<.27||x>.73))return g('Pneu traseiro',0,1,l);if(y>.66)return'Para-choque traseiro';if(y>.44)return x<.31||x>.69?g('Lanterna',1,0,l):'Tampa traseira e placa';return y>.36?'Tampa traseira':'Vidro traseiro'}

const pin=(m,n,past)=>{const [W,H]=SIZE[m.view],x=m.x*W,y=m.y*H;
  return past?`<g class="pp" data-past="${m.visit_id||''}"><title>${esc(`${m.date?m.date.split('-').reverse().join('/')+': ':''}${m.zone||''}${m.note?'. '+m.note:''}`)}</title><circle cx="${x}" cy="${y}" r="5.5" fill="${COLOR[m.kind]}" fill-opacity=".45" stroke="#fff" stroke-width="1.5"/></g>`
  :`<g class="pin" data-m="${esc(m.id)}" tabindex="0" role="button" aria-label="${n}. ${esc(m.zone||KIND[m.kind][0])}"><circle cx="${x}" cy="${y}" r="15" fill="transparent"/><circle cx="${x}" cy="${y}" r="10" fill="${COLOR[m.kind]}" stroke="#fff" stroke-width="2.2"/><text x="${x}" y="${y+3.6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff" font-family="Texto,sans-serif">${n}</text></g>`};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function view(v,marks=[],past=[],label=true){const [W,H]=SIZE[v],num=new Map(marks.map((m,i)=>[m.id,i+1]));
  return raw(`<figure class="cv cv-${v}" data-view="${v}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${VIEWS.find(x=>x[0]===v)[1]}">${ART[v]}${past.filter(m=>m.view===v).map(m=>pin(m,0,1)).join('')}${marks.filter(m=>m.view===v).map(m=>pin(m,num.get(m.id))).join('')}</svg>${label?`<figcaption>${VIEWS.find(x=>x[0]===v)[1]}</figcaption>`:''}</figure>`)}

// As cinco vistas juntas, como na ficha de vistoria em papel.
export const map=(marks,past=[],cls='')=>html`<div class="carmap ${cls}">${VIEWS.map(([v])=>view(v,marks,past))}</div>`;

// Liga os toques no desenho: tocar no carro cria marcação, tocar no número escolhe.
export function bind(root,{add,pick}){root.querySelectorAll('.cv svg').forEach(svg=>{const v=svg.closest('.cv').dataset.view,[W,H]=SIZE[v];
  svg.addEventListener('click',e=>{const p=e.target.closest('.pin');if(p)return pick?.(p.dataset.m);if(!add)return;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse()),x=Math.min(1,Math.max(0,q.x/W)),y=Math.min(1,Math.max(0,q.y/H));add({view:v,x:+x.toFixed(4),y:+y.toFixed(4),zone:zone(v,x,y)})});
  svg.addEventListener('keydown',e=>{const p=e.target.closest('.pin');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick?.(p.dataset.m)}})})}

export const legend=()=>html`<div class="row sm leg">${Object.entries(KIND).map(([k,[n]])=>html`<span class="row" style="gap:6px"><i style="background:${COLOR[k]}"></i>${n}</span>`)}</div>`;
