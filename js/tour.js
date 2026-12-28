// The tour as played: countdown and checkpoints on the road, and the tour, garage and results screens.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CIRCUITS,patch} from './world.js';
import {MODELS} from './cars.js';
import {canvas,toTex} from './tex.js';
import {TOURS,PARTS,COST,PASS,MEDALS,Book,priceOf,tuned,level,stopOf,parTimes,medalTimes,fineOf} from './tours.js';
const $=q=>document.querySelector(q),has=c=>!!CIRCUITS[c],gbp=n=>'£'+Math.round(n).toLocaleString('en-GB'),ord=n=>n+(['','st','nd','rd'][n]||'th'),clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
const LAUNCH=10; // seconds on top of the first stretch, for the grid and pulling away
export class Tour{
  constructor(g){this.g=g;this.book=new Book();this.tour=null;this.gates=null}
  // carry on where the player left off, unless the address asks for a circuit, a ghost or a screenshot
  begin(Q){const b=this.book.d;if(!Q.has('car')&&b.car&&MODELS[b.car])this.g.choice=b.car;const t=TOURS.find(t=>t.id===Q.get('tour'));if(!t&&(Q.has('c')||Q.has('ghost')||Q.has('shot')))return;this.enter(t||[...TOURS].reverse().find(t=>t.stops.some(has)&&this.book.open(t,has)));if(!Q.has('c'))this.g.circuit=this.book.next(this.tour,has)}
  async link(){if(await this.book.sync()&&this.g.state==='menu'){this.g.field(this.g.choice);this.g.hud.sync()}}
  enter(t){this.tour=t;this.g.solo=false}
  // the mode buttons: a tour, a free race, or the ghost
  async play(id){const g=this.g,t=TOURS.find(t=>t.id===id)||null,solo=id==='ghost';if(t===this.tour&&solo===g.solo)return;this.tour=t;g.solo=solo;const c=t&&!this.book.can(t,g.circuit,has)?this.book.next(t,has):g.circuit;if(c!==g.circuit)await g.load(c);else g.field(g.choice);g.hud.sync()}
  get T(){return this.g.W.T}
  get par(){return CIRCUITS[this.g.circuit].par}
  // new cars on the grid: upgrades on the player's, and rivals matched to the stop
  field(cars){const s=this.tour&&stopOf(this.tour,this.g.circuit);for(const c of cars){const m=MODELS[c.o.as||c.o.model];if(c.player)c.m=tuned(m,this.book.up(c.o.model));else if(s){c.m=tuned(m,{engine:s.tune,tyres:s.tune,brakes:s.tune});c.skill*=s.pace}}this.show()}
  // ---- checkpoints
  build(){const W=this.g.W,T=W.T,n=Math.max(3,Math.round(T.len/650)),ray=new THREE.Raycaster(),up=new THREE.Vector3(0,1,0);W.scene.updateMatrixWorld();ray.camera=this.g.cam;ray.far=9;this.at=[];
    const clear=s=>{for(const d of[-T.hw,0,T.hw]){const p=T.at(s,d);ray.set(new THREE.Vector3(p.x,p.y+1.2,p.z),up);if(ray.intersectObject(W.scene,true).some(h=>h.object.visible&&!h.object.isPoints&&!h.object.isLine))return false}return true};
    for(let k=1;k<n;k++){const u=k*T.len/n;let q=u;for(let i=0;i<14;i++){const v=u+(i%2?-1:1)*Math.ceil(i/2)*9;if(clear(W.startS+v)){q=v;break}}this.at.push(q)}this.at.push(T.len);this.W=W;
    const G=this.gates=new THREE.Group(),box=(w,h,d,x,y)=>new THREE.BoxGeometry(w,h,d).translate(x,y,0),w=T.hw+.75,frame=mergeGeometries([box(.16,5.9,.16,-w,2.95),box(.16,5.9,.16,w,2.95),box(.6,.12,.9,-w,.2),box(.6,.12,.9,w,.2)]);
    const c=canvas(1024,96),x=c.getContext('2d');x.fillStyle='#e4202c';x.fillRect(0,0,1024,96);for(let i=0;i<8;i++)for(let j=0;j<4;j++){x.fillStyle=(i+j)%2?'#101216':'#f7f3e8';x.fillRect(i*24,j*24,24,24);x.fillRect(1000-i*24,j*24,24,24)}x.fillStyle='#f7f3e8';x.font='900 76px SC,"Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('CHECKPOINT',512,52);
    const tex=toTex(c,{repeat:false}),cloth=new THREE.MeshStandardMaterial({map:tex,roughness:.8,emissive:'#fff',emissiveMap:tex,emissiveIntensity:W.night?.5:.12}),steel=new THREE.MeshStandardMaterial({color:'#d8d6cf',roughness:.5});for(const m of[cloth,steel])patch(m);
    const face=new THREE.PlaneGeometry(2*w,1).translate(0,5.35,.05),banner=mergeGeometries([face,face.clone().rotateY(Math.PI)]);
    for(const u of this.at.slice(0,-1)){const p=T.at(W.startS+u),o=new THREE.Group();o.add(new THREE.Mesh(frame,steel),new THREE.Mesh(banner,cloth));o.position.set(p.x,p.y,p.z);o.rotation.y=p.yaw;G.add(o)}W.scene.add(G)}
  show(){if(this.tour&&this.W!==this.g.W)this.build();if(this.gates&&this.W===this.g.W)this.gates.visible=!!this.tour}
  // seconds allowed between two points, in metres from the start line
  allow(a,b){const P=parTimes(this.T,this.par),f=u=>{const q=Math.min(this.T.N,Math.max(0,Math.round(u/this.T.ds)));return P[q]};return(f(b)-f(a))*this.slack}
  start(){this.out=false;this.bonus=[];this.won=0;this.hurt=0;const on=!!this.tour;$('#clk').hidden=!on;if(!on)return;this.slack=stopOf(this.tour,this.g.circuit).slack;this.k=0;this.hit=0;this.left=LAUNCH+this.allow(0,this.at[0]);this.tick()}
  tick(){const n=Math.max(0,Math.ceil(this.left)),e=$('#clk');if(n!==this.sec){this.sec=n;$('#clk b').textContent=n;e.classList.toggle('low',n<=10);if(n<=5&&n>0&&this.g.state==='race')this.g.snd.beep(660,.12,.25)}}
  step(dt){const g=this.g,m=g.me;if(!this.tour||g.state!=='race')return;this.left-=dt;const n=this.at.length,L=this.T.len,lap=Math.floor(this.k/n),i=this.k%n;
    if(m.prog>=lap*L+this.at[i]){this.k++;this.hit++;const j=this.k%n,add=this.allow(j?this.at[j-1]:0,this.at[j]);this.left+=add;this.pop($('#clk i'),'+'+Math.round(add));g.snd.beep(j?760:990,.18,.3)}
    if(this.left<=0){this.left=0;this.out=true;g.state='done';this.fail()}this.tick()}
  // a timed lap, in any mode
  lap(t){const c=this.g.circuit,r=this.book.lap(c,t,this.T,this.par);if(r){this.bonus.push([`${MEDALS[r.m].name} medal lap, ${clock(t)}`,r.pays]);this.toast(`${MEDALS[r.m].name} medal! ${gbp(r.pays)}`,r.m)}}
  // the player has knocked somebody over. Fines come off the winnings at the end, so chasing the ghost, which pays nothing, has none
  knock(){const g=this.g;if(g.state!=='race'||g.solo)return;const n=++this.hurt;this.toast(`${n>1?n+' people':'Person'} hit: ${gbp(n*fineOf(this.tour,g.circuit))} fine`,'f')}
  toast(s,m){const e=$('#tst');e.className=m?'m'+m:'';this.pop(e,s)}
  pop(e,s){e.textContent=s;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
  // ---- results
  sheet(title,note,rows,o){$('#tst').classList.remove('on');$('#clk').hidden=true;$('#finish').hidden=false;$('#fpos').textContent=title;$('#fb').textContent=note;const d=$('#fr');d.innerHTML='';for(const[a,b,k]of[...rows.map(r=>[r[0],(r[1]<0?'−':'+')+gbp(Math.abs(r[1])),r[1]<0?'fine':'']),...(rows.length?[['You now have',gbp(this.book.d.money),'sum']]:[])]){const p=document.createElement('p'),i=document.createElement('span'),v=document.createElement('b');i.textContent=a;v.textContent=b;p.className=k||'';p.append(i,v);d.append(p)}
    const n=$('#next');n.hidden=!o.next;if(o.next){n.textContent=`Next stop: ${CIRCUITS[o.next].name}`;n.dataset.c=o.next}$('#again').textContent=o.again;$('#again').classList.toggle('main',!o.next);$('#back').textContent=this.tour?'Garage and tour':'Garage, car or circuit'}
  finish(order,m){const g=this.g,t=this.tour,c=g.circuit,pos=order.indexOf(m)+1,first=t&&!this.book.passed(c),was=t&&TOURS.filter(q=>this.book.open(q,has)),rows=[...this.book.settle(t,c,pos,this.left,m.D,this.hurt),...this.bonus];let note=`Best lap ${clock(m.best)}. `;let next=null;
    if(t){const L=t.stops.filter(has),i=L.indexOf(c),ok=pos<=PASS;next=this.book.passed(c)&&L[i+1]||null;if(!ok)note+=next?'':`Finish in the top three to ${L[i+1]?'open '+CIRCUITS[L[i+1]].name:'complete the '+t.name}.`;else if(first&&next)note+=`${CIRCUITS[next].name} is open.`;else if(first&&this.book.done(t,has)){const u=TOURS.find(q=>!was.includes(q)&&q.stops.some(has)&&this.book.open(q,has));note+=`You have completed the ${t.name}!${u?` The ${u.name} is open.`:''}`;if(u)next=null}}
    this.sheet(`You finished ${ord(pos)}`,note,rows,{next,again:'Race again'})}
  fail(){this.sheet('Out of time','Reach each checkpoint before the countdown ends. Upgrades from the garage will help.',[...this.book.comfort(this.hit,this.tour,this.g.circuit,this.hurt),...this.bonus],{again:'Try again'})}
  async onward(){$('#finish').hidden=true;const g=this.g;g.menu();await g.load($('#next').dataset.c);g.hud.sync()}
  // ---- the start button does whatever the chosen car needs
  go(){const g=this.g,m=MODELS[g.choice];if(g.state!=='menu'||!$('#load').hidden)return;if(this.tour&&!this.book.owns(g.choice,m)){if(this.book.buyCar(g.choice,m))g.hud.sync();return}this.book.d.car=g.choice;this.book.local();g.start()}
  // ---- menu
  listen(){$('#garage').addEventListener('click',e=>{const b=e.target.closest('[data-part]');if(b&&this.book.upgrade(this.g.choice,b.dataset.part)){this.g.me.m=tuned(MODELS[this.g.choice],this.book.up(this.g.choice));this.g.snd.beep(620,.1,.2);this.g.hud.sync();$(`[data-part=${b.dataset.part}]`)?.focus({focusVisible:false})}});$('#next').addEventListener('click',()=>this.onward());$('#side').addEventListener('click',e=>{if(e.target.closest('#stk'))this.g.stickers?.open(this.g.choice)});
    // a mouse click must not leave a button holding the Enter key
    $('#menu').addEventListener('click',e=>{if(e.detail)document.activeElement?.blur?.()})}
  // redrawing the buttons must not lose the player's place among them
  sync(){const f=document.activeElement,d=f?.closest?.('#menu')&&Object.entries(f.dataset).find(([k])=>/^(mode|track|car|part)$/.test(k));this.paint();if(d&&!f.isConnected)$(`[data-${d[0]}="${d[1]}"]`)?.focus()}
  paint(){const g=this.g,B=this.book,t=this.tour,car=g.choice,m=MODELS[car],up=B.up(car),own=B.owns(car,m)||!t,C=CIRCUITS[g.circuit];
    const mode=t?t.id:g.solo?'ghost':'race';$('#modes').innerHTML=[...TOURS.map(t=>[t.id,t.name,B.open(t,has)&&t.stops.some(has)]),['race','Free race',true],['ghost','Chase your ghost',true]].map(([k,n,ok])=>`<button data-mode="${k}" aria-pressed="${k===mode}"${ok?'':' disabled'}><b>${n}</b></button>`).join('');
    const pip=c=>B.d.medal[c]?`<i class="m${B.d.medal[c]}" role="img" aria-label="${MEDALS[B.d.medal[c]].name} medal"></i>`:'';
    $('#tracks').innerHTML=t?t.stops.map((c,i)=>{const ok=B.can(t,c,has),p=B.d.place[c],s=!has(c)?'Coming soon':!ok?'Locked':p?`${p<=PASS?'Passed':'Best'}, ${ord(p)}`:'Open';return`<button ${ok?`data-track="${c}"`:'disabled'} aria-pressed="${c===g.circuit}"><b>${i+1}. ${has(c)?CIRCUITS[c].name:'Tour final'}</b><small>${pip(c)}${s}</small></button>`}).join(''):Object.entries(CIRCUITS).map(([k,c])=>`<button data-track="${k}" aria-pressed="${k===g.circuit}"><b>${c.name}</b><small>${pip(k)}</small></button>`).join('');
    $('#th').textContent=t?'Tour stop':'Circuit';$('#menu').classList.toggle('tour',!!t);
    $('#cars').innerHTML=Object.entries(MODELS).map(([k,q])=>`<button data-car="${k}" aria-pressed="${k===car}"><b>${q.name}</b><small>${t&&!B.owns(k,q)?gbp(priceOf(q)):'Level '+level(B.up(k))}</small></button>`).join('');
    const M=medalTimes(this.T,this.par),mt=`Gold lap ${clock(M[3])}, silver ${clock(M[2])}, bronze ${clock(M[1])}`+(B.d.best[g.circuit]?`, your best ${clock(B.d.best[g.circuit])}`:'');$('#place').textContent=`${C.place}\n${mt}`;
    if(t){const s=stopOf(t,g.circuit),L=t.stops.filter(has),n=L[L.indexOf(g.circuit)+1];$('#gt').textContent=`Beat the clock over ${C.laps} laps. The top three ${n?'open '+CIRCUITS[n].name:'complete the tour'}. A win pays ${gbp(s.prize)}.`}else if(!TOURS.every(t=>B.open(t,has))&&!g.solo)$('#gt').textContent+=' Every circuit and car is open here.';
    const short=t&&!own&&B.d.money<priceOf(m);$('#go').disabled=!!short;$('#go').textContent=!own?short?`Costs ${gbp(priceOf(m))}, you have ${gbp(B.d.money)}`:`Buy for ${gbp(priceOf(m))}`:g.solo?'Start lapping':'Start race';
    $('#spec').insertAdjacentHTML('afterbegin',`<h2>${m.name}, level ${level(up)}<button id="stk" type="button"${g.stickers?'':' hidden'}>Paint and stickers</button></h2>`);$('#garage').innerHTML=`<h2>Garage <b>${gbp(B.d.money)}</b></h2>`+Object.entries(PARTS).map(([k,p])=>{const n=up?.[k]||0,c=COST[n],can=c&&own&&B.d.money>=c;return`<div><span><b>${p.name}</b><small>${p.does}</small></span><i role="img" aria-label="Stage ${n} of ${COST.length}">${COST.map((_,i)=>`<u${i<n?' class="on"':''}></u>`).join('')}</i><button data-part="${k}"${can?'':' disabled'}>${c?gbp(c):'Full'}</button></div>`}).join('')+(own?'':'<p>Buy this car before upgrading it.</p>')}
}
