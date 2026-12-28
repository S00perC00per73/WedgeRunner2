import {VIEWS} from './views.js';
import {Menu} from './menu.js';
const $=q=>document.querySelector(q),fmt=t=>{if(!t)return'-:--.--';const m=Math.floor(t/60);return m+':'+(t%60).toFixed(2).padStart(5,'0')};const ord=n=>['','st','nd','rd'][n]||'th';
export class HUD{
  constructor(g){this.g=g;const seg=[];for(let i=0;i<34;i++){const a=(-210+i*240/33)*Math.PI/180;seg.push(`<line x1="${100+78*Math.cos(a)}" y1="${100+78*Math.sin(a)}" x2="${100+93*Math.cos(a)}" y2="${100+93*Math.sin(a)}"/>`)}$('#rev').innerHTML=seg.join('');this.seg=[...$('#rev').children];
    this.pages=new Menu(g);
    $('#vw').addEventListener('click',e=>{g.setView(g.view+1);e.currentTarget.blur()});
    $('#again').addEventListener('click',()=>{$('#finish').hidden=true;g.start()});$('#back').addEventListener('click',()=>{$('#finish').hidden=true;g.menu()})}
  sync(){this.pages.sync()}
  ghost(g){if(g.state==='menu')this.pages.sync()}
  // name the camera on its button, and briefly in the middle when it changes mid-race
  view(n,quiet){$('#vn').textContent=n;if(!quiet){const v=$('#vw');v.classList.remove('on');void v.offsetWidth;v.classList.add('on')}}
  pace(fps,res,g,c,held){const n=Math.round(fps);$('#pace').textContent=`Last drive: ${n} frames a second, picture at ${Math.round(res*100)}% sharpness${this.gpu()}. A frame takes ${g?`the graphics chip ${(g*1e3).toFixed(1)} ms and `:''}the game ${(c*1e3).toFixed(1)} ms.`+(held?` Your browser or computer is limiting the game to ${n}. Plug in the charger, or turn off Energy saver in the browser’s settings.`:'')}
  // which graphics chip the browser is using, so a slow one can be spotted
  gpu(){if(this.chip===undefined){this.chip='';try{const gl=this.g.r.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info'),s=String(gl.getParameter(e?e.UNMASKED_RENDERER_WEBGL:gl.RENDERER)),m=s.match(/ANGLE \([^,]*, (.*?)(?: \(0x| Direct3D| OpenGL| vs_|,|$)/);this.chip=`, on ${(m?m[1]:s).trim().slice(0,48)}`}catch{}}return this.chip}
  menu(on){$('#menu').hidden=!on;$('#hud').hidden=on;$('#finish').hidden=true;if(on)this.pages.arrive(this.g.direct)}
  loading(on){$('#load').hidden=!on}
  map(T){const[a,b,c,d]=T.bounds,k=150/Math.max(b-a,d-c);this.mp=(x,z)=>[(b-x)*k+10+(150-(b-a)*k)/2,(d-z)*k+10+(150-(d-c)*k)/2];let p='';for(let i=0;i<T.N;i+=6)p+=(i?'L':'M')+this.mp(T.x[i],T.z[i]).map(v=>v.toFixed(1));const s=this.mp(T.x[T.at(T.start).i],T.z[T.at(T.start).i]);$('#map').innerHTML=`<path d="${p}Z" class="o"/><path d="${p}Z" class="i"/><circle cx="${s[0]}" cy="${s[1]}" r="2.6" fill="#111" stroke="#fff"/>`+'<circle r="3.4" class="g" id="dg" style="display:none"/>'+[5,4,3,2,1,0].map(i=>`<circle r="${i?3.4:5}" class="${i?'r':'me'}" id="d${i}"/>`).join('')}
  flash(t,l){const f=$('#flash');f.innerHTML='';const b=document.createElement('b');b.textContent=t;f.append(b);if(l){const s=document.createElement('span');s.textContent=fmt(l);f.append(s)}f.classList.remove('on');void f.offsetWidth;f.classList.add('on')}
  update(g){const m=g.me,pos=g.order.indexOf(m)+1,C=g.W.C;$('#hud').classList.toggle('solo',g.solo);if(g.solo){$('#pos').textContent='';$('#lap').textContent=Math.max(m.lap,1);const d=g.gapT,e=$('#gap');e.hidden=d==null||g.state==='count';if(!e.hidden){e.textContent=(d<0?'\u2212':'+')+Math.abs(d).toFixed(2);e.className=d<=0?'up':'down'}}else{$('#gap').hidden=true;$('#pos').innerHTML=`${pos}<sup>${ord(pos)}</sup>`;$('#lap').textContent=`${Math.min(Math.max(m.lap,1),C.laps)}/${C.laps}`}$('#mph').textContent=Math.round(m.speed*2.237);$('#gear').textContent=m.gear;for(const k of['f','r','l','R']){const v=m.z[k],e=$('#z'+k);e.style.fill=v<.02?'':`hsl(${Math.round(48-48*Math.min(1,v*1.3))} 95% ${Math.round(56-8*v)}%)`}$('#dp').textContent=Math.round(m.D*100)+'%';const n=Math.round(m.rpm*34),ct=g.state==='count',lo=Math.ceil(m.band[0]*34),hi=Math.floor(m.band[1]*34)-1;this.seg.forEach((s,i)=>s.setAttribute('class',i<n?(i>27?'red':'on')+(ct&&i>=lo&&i<=hi?' good':''):ct&&i>=lo&&i<=hi?'aim':''));$('#hint').hidden=!ct;$('#tl').textContent=fmt(m.lapT);$('#tb').textContent=fmt(g.solo&&g.gBest?g.gBest.time:m.best);{const e=$('#dg'),r=g.gc&&g.gc.r;e.style.display=r&&r.car.visible?'':'none';if(r&&r.car.visible){const[x,y]=this.mp(r.p.x,r.p.z);e.setAttribute('cx',x);e.setAttribute('cy',y)}}for(let i=g.cars.length;i<6;i++)$('#d'+i).style.display='none';g.cars.forEach((c,i)=>$('#d'+i).style.display='');
    const T=g.W.T;g.cars.forEach((c,i)=>{const[x,y]=this.mp(c.p.x,c.p.z),e=$('#d'+i);e.setAttribute('cx',x);e.setAttribute('cy',y)});
    $('#order').innerHTML=g.order.map((c,i)=>{const d=(c.prog-m.prog)/Math.max(m.speed,12);return`<li class="${c.player?'me':''}"><i>${i+1}</i><b>${c.o.who}</b><span>${c.player?'':(d>0?'+':'\u2212')+Math.abs(d).toFixed(1)}</span></li>`}).join('')}
  finish(o,m){this.g.tour.finish(o,m)}
}
