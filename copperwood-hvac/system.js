// The system in three views: the house cut open (attic, ducts, rooms, outdoor unit), the outdoor unit and the indoor unit.
// Each mark keeps its view and position (0 to 1) and becomes a number on the drawing.
import {html,raw} from './lib.js';

export const VIEWS=[['house','House'],['outdoor','Outdoor unit'],['indoor','Indoor unit']];
export const KIND={repair:['Needs repair','r'],existing:['Existing damage','s'],watch:['Keep an eye on','a']};
export const COLOR={repair:'#c2410c',existing:'#53657a',watch:'#b77900'};
const SIZE={house:[440,300],outdoor:[360,260],indoor:[360,300]};
const BODY='#ffffff',LINE='#3b5068',SOFT='#eef3f8',DUCT='#d7e4ef',COPPER='#b87333',DARK='#253445';

const ART={
house:`<rect x="0" y="262" width="440" height="38" fill="#e7efe3"/><path d="M0 262H440" stroke="${LINE}" stroke-width="1.4"/>
<path d="M30 100L230 8L390 100Z" fill="${SOFT}" stroke="${LINE}" stroke-width="2.2" stroke-linejoin="round"/>
<rect x="46" y="100" width="328" height="162" fill="${BODY}" stroke="${LINE}" stroke-width="2.2"/>
<path d="M210 100V262" stroke="${LINE}" stroke-width="1.4"/>
<path d="M120 74H172M248 74H324" stroke="${DUCT}" stroke-width="12" stroke-linecap="round"/><path d="M120 74H172M248 74H324" stroke="${LINE}" stroke-width="1" stroke-dasharray="3 3" fill="none"/>
<path d="M126 74V100M318 74V100M286 74V100" stroke="${DUCT}" stroke-width="7"/><path d="M114 100h24M274 100h24M306 100h24" stroke="${LINE}" stroke-width="3" stroke-linecap="round"/>
<rect x="172" y="60" width="76" height="28" rx="3" fill="${BODY}" stroke="${LINE}" stroke-width="1.8"/><path d="M180 82L196 64L212 82L228 64L242 82" stroke="${LINE}" stroke-width="1.2" fill="none"/>
<path d="M168 92H252" stroke="${LINE}" stroke-width="2.4" stroke-linecap="round"/>
<rect x="92" y="146" width="16" height="22" rx="3" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><circle cx="100" cy="155" r="4" fill="none" stroke="${LINE}" stroke-width="1.2"/>
<rect x="292" y="190" width="48" height="30" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><path d="M296 197h40M296 203h40M296 209h40M296 215h40" stroke="${LINE}" stroke-width="1"/>
<rect x="66" y="196" width="40" height="66" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><rect x="236" y="124" width="54" height="40" fill="#e9f2fa" stroke="${LINE}" stroke-width="1.4"/><rect x="130" y="124" width="54" height="40" fill="#e9f2fa" stroke="${LINE}" stroke-width="1.4"/>
<path d="M374 236H392M248 66C300 60 360 56 380 70V236" stroke="${COPPER}" stroke-width="3" fill="none" stroke-linecap="round"/>
<rect x="392" y="222" width="42" height="40" rx="3" fill="${BODY}" stroke="${LINE}" stroke-width="1.8"/><path d="M398 228h30M398 234h30M398 240h30M398 246h30M398 252h30" stroke="${LINE}" stroke-width=".9"/><path d="M392 222h42" stroke="${DARK}" stroke-width="3"/>
<text x="210" y="46" text-anchor="middle" font-size="10" fill="#6b7d90" font-family="Texto,sans-serif">ATTIC</text>`,
outdoor:`<rect x="30" y="236" width="300" height="14" rx="3" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/>
<rect x="60" y="34" width="240" height="202" rx="6" fill="${BODY}" stroke="${LINE}" stroke-width="2.2"/>
<rect x="52" y="20" width="256" height="16" rx="4" fill="${SOFT}" stroke="${LINE}" stroke-width="2"/>
<ellipse cx="180" cy="20" rx="70" ry="9" fill="${BODY}" stroke="${LINE}" stroke-width="1.6"/><path d="M128 20h104M180 13v14M144 14l72 12M144 26l72-12" stroke="${LINE}" stroke-width="1"/><circle cx="180" cy="20" r="7" fill="${DARK}"/>
${[...Array(23)].map((_,i)=>`<path d="M${70+i*10} 44V226" stroke="#c4d1de" stroke-width="1.2"/>`).join('')}
<rect x="88" y="110" width="124" height="114" rx="4" fill="${SOFT}" stroke="${LINE}" stroke-width="1.8" stroke-dasharray="5 3"/>
<rect x="166" y="116" width="28" height="40" rx="12" fill="${BODY}" stroke="${LINE}" stroke-width="1.8"/><path d="M172 116v-5M188 116v-5M180 116v-7" stroke="${LINE}" stroke-width="1.6"/>
<rect x="96" y="182" width="30" height="30" rx="3" fill="${BODY}" stroke="${LINE}" stroke-width="1.8"/><path d="M103 190h16M103 197h16M103 204h16" stroke="${LINE}" stroke-width="1.2"/>
<path d="M126 197C146 197 150 160 166 140" stroke="${LINE}" stroke-width="1" fill="none"/>
<path d="M226 226V184C226 160 276 160 276 184V226Z" fill="${BODY}" stroke="${LINE}" stroke-width="1.6" stroke-dasharray="4 3"/>
<path d="M300 200H330M300 214H340" stroke="${COPPER}" stroke-width="4" stroke-linecap="round"/><rect x="304" y="194" width="12" height="26" rx="2" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/>
<text x="150" y="104" text-anchor="middle" font-size="9.5" fill="#6b7d90" font-family="Texto,sans-serif">SERVICE PANEL</text>`,
indoor:`<rect x="120" y="2" width="120" height="22" fill="${DUCT}" stroke="${LINE}" stroke-width="1.6"/>
<rect x="110" y="24" width="140" height="256" rx="4" fill="${BODY}" stroke="${LINE}" stroke-width="2.2"/>
<path d="M122 88L180 32L238 88" stroke="${LINE}" stroke-width="2" fill="none"/><path d="M130 88L180 40L230 88" stroke="#9fb3c7" stroke-width="1" fill="none"/><path d="M118 92H242" stroke="${LINE}" stroke-width="2.4"/>
<path d="M242 74H318V96" stroke="#7a8da1" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M250 60H300M250 66H300" stroke="${COPPER}" stroke-width="3" stroke-linecap="round"/>
<rect x="104" y="100" width="152" height="12" fill="${SOFT}" stroke="${LINE}" stroke-width="1.6"/><path d="M112 106h136" stroke="${LINE}" stroke-width="1" stroke-dasharray="2 3"/>
<rect x="128" y="122" width="104" height="38" rx="3" fill="${SOFT}" stroke="${LINE}" stroke-width="1.4"/><path d="M140 150c4-14 8-14 12 0s8-14 12 0 8-14 12 0 8-14 12 0 8-14 12 0" stroke="${COPPER}" stroke-width="1.6" fill="none"/>
<path d="M60 140H110" stroke="#c9a227" stroke-width="5" stroke-linecap="round"/>
<circle cx="180" cy="186" r="34" fill="${BODY}" stroke="${LINE}" stroke-width="2"/>${[...Array(12)].map((_,i)=>{const a=i*Math.PI/6;return `<path d="M${(180+Math.cos(a)*14).toFixed(1)} ${(186+Math.sin(a)*14).toFixed(1)}L${(180+Math.cos(a)*30).toFixed(1)} ${(186+Math.sin(a)*30).toFixed(1)}" stroke="#9fb3c7" stroke-width="1.6"/>`}).join('')}<circle cx="180" cy="186" r="12" fill="${DARK}"/>
<rect x="122" y="228" width="50" height="28" rx="2" fill="#e6f0e6" stroke="${LINE}" stroke-width="1.4"/><path d="M128 236h10M128 242h20M128 248h14" stroke="${LINE}" stroke-width="1"/>
<rect x="120" y="280" width="120" height="18" fill="${DUCT}" stroke="${LINE}" stroke-width="1.6"/>`};

const g=(a,b)=>`${a}: ${b}`;
export function zone(v,x,y){
  if(v==='house'){if(x>.88&&y>.7)return'Outdoor unit';if(y<.34)return x>.38&&x<.58&&y>.18?g('Attic','air handler and coil'):g('Attic','ductwork');if(y>.88)return'Yard';
    if(y<.38)return g('Inside','supply vents');if(x<.3&&y<.6)return g('Inside','thermostat');if(x>.64&&y>.6&&y<.76)return g('Inside','return grille');return g('Inside','rooms')}
  if(v==='outdoor'){const o='Outdoor unit';if(y<.17)return g(o,'fan and motor');if(x>.82&&y>.7)return g(o,'service valves and line set');if(y>.9)return g(o,'pad');
    if(x>.24&&x<.6&&y>.4&&y<.88)return g(o,y<.64?'capacitor':'contactor');if(x>.6&&y>.58)return g(o,'compressor');return g(o,'coil fins')}
  const i='Indoor unit';if(y<.08)return g(i,'supply plenum');if(x>.69&&y<.34)return g(i,'drain line');if(y<.32)return g(i,'evaporator coil');if(x<.3&&y<.6)return g(i,'gas line or wiring');
  if(y<.39)return g(i,'filter');if(y<.55)return g(i,'heat section');if(y<.74)return g(i,'blower motor');if(y<.92)return g(i,'control board');return g(i,'return')}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pin=(m,n,past)=>{const [W,H]=SIZE[m.view]||SIZE.house,x=m.x*W,y=m.y*H;
  return past?`<g class="pp"><title>${esc(`${m.date?m.date.slice(5).replace('-','/')+': ':''}${m.zone||''}${m.note?'. '+m.note:''}`)}</title><circle cx="${x}" cy="${y}" r="5.5" fill="${COLOR[m.kind]}" fill-opacity=".45" stroke="#fff" stroke-width="1.5"/></g>`
  :`<g class="pin" data-m="${esc(m.id)}" tabindex="0" role="button" aria-label="${n}. ${esc(m.zone||KIND[m.kind][0])}"><circle cx="${x}" cy="${y}" r="15" fill="transparent"/><circle cx="${x}" cy="${y}" r="10" fill="${COLOR[m.kind]}" stroke="#fff" stroke-width="2.2"/><text x="${x}" y="${y+3.6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff" font-family="Texto,sans-serif">${n}</text></g>`};

export function view(v,marks=[],past=[],label=true,numbers){const [W,H]=SIZE[v],num=numbers||new Map(marks.map((m,i)=>[m.id,i+1]));const name=VIEWS.find(x=>x[0]===v)[1];
  return raw(`<figure class="cv cv-${v}" data-view="${v}"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${name}">${ART[v]}${past.filter(m=>m.view===v).map(m=>pin(m,0,1)).join('')}${marks.filter(m=>m.view===v).map(m=>pin(m,num.get(m.id))).join('')}</svg>${label?`<figcaption>${name}</figcaption>`:''}</figure>`)}

// The three views side by side, like the paper inspection sheet.
export const map=(marks,past=[],cls='')=>{const num=new Map(marks.map((m,i)=>[m.id,i+1]));return html`<div class="sysmap ${cls}">${VIEWS.map(([v])=>view(v,marks,past,true,num))}</div>`};

// Tapping the drawing adds a mark; tapping a number picks it.
export function bind(root,{add,pick}){root.querySelectorAll('.cv svg').forEach(svg=>{const v=svg.closest('.cv').dataset.view,[W,H]=SIZE[v];
  svg.addEventListener('click',e=>{const p=e.target.closest('.pin');if(p)return pick?.(p.dataset.m);if(!add)return;const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const q=pt.matrixTransform(svg.getScreenCTM().inverse()),x=Math.min(1,Math.max(0,q.x/W)),y=Math.min(1,Math.max(0,q.y/H));add({view:v,x:+x.toFixed(4),y:+y.toFixed(4),zone:zone(v,x,y)})});
  svg.addEventListener('keydown',e=>{const p=e.target.closest('.pin');if(p&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pick?.(p.dataset.m)}})})}

export const legend=()=>html`<div class="row sm leg">${Object.entries(KIND).map(([k,[n]])=>html`<span class="row" style="gap:6px"><i style="background:${COLOR[k]}"></i>${n}</span>`)}</div>`;
