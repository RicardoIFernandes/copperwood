// The demo's front page is the fictional gym's own website. "Enter" opens the management system the gym runs on.
import {renderSite} from './site.js';
export async function welcome(enter){const go=()=>{location.hash='#/today';scrollTo(0,0);document.body.classList.remove('w0');enter()};document.body.classList.add('w0');
  const slug=(await (await fetch(new URL('data.json',import.meta.url))).json()).slug;
  await renderSite(document.getElementById('app'),slug,{enter:go,logo:'logo.svg',img:'img/',portal:'portal/',enterLabel:'Enter the gym system',enterShort:'Enter'})}
