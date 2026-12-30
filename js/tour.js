// The tour as played: countdown and checkpoints on the road, and the results screen. The menus are in menu.js.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CIRCUITS,patch} from './world.js';
import {MODELS} from './cars.js';
import {canvas,toTex} from './tex.js';
import {SLOWER} from './weather.js';
import {TOURS,PARTS,COST,PASS,MEDALS,Book,priceOf,tuned,level,stopOf,parTimes,medalTimes,fineOf} from './tours.js';
const $=q=>document.querySelector(q),has=c=>!!CIRCUITS[c],gbp=n=>'£'+Math.round(n).toLocaleString('en-GB'),ord=n=>n+(['','st','nd','rd'][n]||'th'),clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0');
const LAUNCH=10; // seconds on top of the first stretch, for the grid and pulling away
export class Tour{
  constructor(g){this.g=g;this.book=new Book();this.tour=null;this.gates=null}
  // carry on where the player left off, unless the address asks for a circuit, a ghost or a screenshot
  begin(Q){const b=this.book.d;if(!Q.has('car')&&b.car&&MODELS[b.car])this.g.choice=b.car;const t=TOURS.find(t=>t.id===Q.get('tour'));if(!t&&(Q.has('c')||Q.has('ghost')||Q.has('shot')))return;this.enter(t||[...TOURS].reverse().find(t=>t.stops.some(has)&&this.book.open(t,has)));if(!Q.has('c'))this.g.circuit=this.book.next(this.tour,has)}
  async link(){if(await this.book.sync()&&this.g.state==='menu'){this.g.field(this.g.choice);this.g.hud.sync()}}
  enter(t){this.tour=t;this.g.solo=false}
  // a tour by its id, 'race' for free play or 'ghost' for time attack, on this circuit if it's open
  async play(id){const t=TOURS.find(t=>t.id===id)||null;await this.use(t,id==='ghost',t&&!this.book.can(t,this.g.circuit,has)?this.book.next(t,has):this.g.circuit);this.g.hud.sync()}
  // set the game up for one of them on one circuit
  async use(t,solo,c){const g=this.g;if(t===this.tour&&solo===g.solo&&c===g.circuit)return;this.tour=t;g.solo=solo;if(c!==g.circuit)await g.load(c);else g.field(g.choice)}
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
  allow(a,b){const P=parTimes(this.T,this.par),f=u=>{const q=Math.min(this.T.N,Math.max(0,Math.round(u/this.T.ds)));return P[q]};const d=(f(b)-f(a))*this.slack;return d*(1+(this.g.wx?.extra(this.g.time,d)||0))}
  // the line under the track's name in the helicopter shot
  caption(){const t=this.tour,g=this.g,w=g.wx?.story;return(t?`${t.name}, stop ${t.stops.indexOf(g.circuit)+1} of ${t.stops.length}`:g.solo?'Time attack with ghost':`Free play, ${g.W.C.laps} laps`)+(w?`. ${w.say}`:'')}
  start(){this.slow=this.lapn=0;this.told=null;this.out=false;this.bonus=[];this.won=0;this.hurt=0;const on=!!this.tour;$('#clk').hidden=!on;if(!on)return;this.slack=stopOf(this.tour,this.g.circuit).slack;this.k=0;this.hit=0;this.left=LAUNCH+this.allow(0,this.at[0]);this.tick()}
  tick(){const n=Math.max(0,Math.ceil(this.left)),e=$('#clk');if(n!==this.sec){this.sec=n;$('#clk b').textContent=n;e.classList.toggle('low',n<=10);if(n<=5&&n>0&&this.g.state==='race')this.g.snd.beep(660,.12,.25)}}
  step(dt){const g=this.g,m=g.me;if(g.state==='race'&&!g.solo){this.slow+=SLOWER(g.wx.now)*dt;this.lapn+=dt;this.watch()}if(!this.tour||g.state!=='race')return;this.left-=dt;const n=this.at.length,L=this.T.len,lap=Math.floor(this.k/n),i=this.k%n;
    if(m.prog>=lap*L+this.at[i]){this.k++;this.hit++;const j=this.k%n,add=this.allow(j?this.at[j-1]:0,this.at[j]);this.left+=add;this.pop($('#clk i'),'+'+Math.round(add));g.snd.beep(j?760:990,.18,.3)}
    if(this.left<=0){this.left=0;this.out=true;g.state='done';this.fail()}this.tick()}
  // says so once when the road gets slow, and once when it's good again
  watch(){const w=this.g.wx.now,bad=SLOWER(w)>.02;if(this.told===null)this.told=bad;if(bad!==this.told&&(bad||SLOWER(w)<.009)){this.told=bad;this.toast(bad?(w.wet+w.rain>w.fog?'Slippery road':'Fog ahead')+(this.tour?': extra time at checkpoints':''):'The road is drying out')}}
  // a timed lap. Only time attack, which is always dry, goes in the lap tables. A race lap can still win a medal, with its target eased to suit the weather
  lap(t){const c=this.g.circuit,solo=this.g.solo,ease=1+(solo||!this.lapn?0:this.slow/this.lapn),n=this.book.top(c).length,p=solo?this.book.log(c,t,this.g.choice):0,r=this.book.lap(c,t,this.T,this.par,ease,solo);this.slow=this.lapn=0;if(p)this.g.initials.add(c,t);if(!r&&n&&p)this.toast(p===1?`New top time here: ${clock(t)}`:`${ord(p)} fastest lap here`);if(r){this.bonus.push([`${MEDALS[r.m].name} medal lap, ${clock(t)}`,r.pays]);this.toast(`${MEDALS[r.m].name} medal! ${gbp(r.pays)}`,r.m)}}
  // the player has knocked somebody over. Fines come off the winnings at the end, so chasing the ghost, which pays nothing, has none
  knock(){const g=this.g;if(g.state!=='race'||g.solo)return;const n=++this.hurt;this.toast(`${n>1?n+' people':'Person'} hit: ${gbp(n*fineOf(this.tour,g.circuit))} fine`,'f')}
  toast(s,m){const e=$('#tst');e.className=m?'m'+m:'';this.pop(e,s)}
  pop(e,s){e.textContent=s;e.classList.remove('on');void e.offsetWidth;e.classList.add('on')}
  // ---- results
  sheet(title,note,rows,o){this.g.initials.ask();$('#tst').classList.remove('on');$('#clk').hidden=true;$('#finish').hidden=false;$('#fpos').textContent=title;$('#fb').textContent=note;const d=$('#fr');d.innerHTML='';for(const[a,b,k]of[...rows.map(r=>[r[0],(r[1]<0?'−':'+')+gbp(Math.abs(r[1])),r[1]<0?'fine':'']),...(rows.length?[['You now have',gbp(this.book.d.money),'sum']]:[])]){const p=document.createElement('p'),i=document.createElement('span'),v=document.createElement('b');i.textContent=a;v.textContent=b;p.className=k||'';p.append(i,v);d.append(p)}
    const n=$('#next');n.hidden=!o.next;if(o.next){n.textContent=`Next stop: ${CIRCUITS[o.next].name}`;n.dataset.c=o.next}$('#again').textContent=o.again;$('#again').classList.toggle('main',!o.next);$('#back').textContent=this.tour?'Garage and tour':'Garage, car or circuit'}
  finish(order,m){const g=this.g,t=this.tour,c=g.circuit,pos=order.indexOf(m)+1,first=t&&!this.book.passed(c),was=t&&TOURS.filter(q=>this.book.open(q,has)),rows=[...this.book.settle(t,c,pos,this.left,m.D,this.hurt),...this.bonus];let note=`Best lap ${clock(m.best)}. `;let next=null;
    if(t){const L=t.stops.filter(has),i=L.indexOf(c),ok=pos<=PASS;next=this.book.passed(c)&&L[i+1]||null;if(!ok)note+=next?'':`Finish in the top three to ${L[i+1]?'open '+CIRCUITS[L[i+1]].name:'complete the '+t.name}.`;else if(first&&next)note+=`${CIRCUITS[next].name} is open.`;else if(first&&this.book.done(t,has)){const u=TOURS.find(q=>!was.includes(q)&&q.stops.some(has)&&this.book.open(q,has));note+=`You have completed the ${t.name}!${u?` The ${u.name} is open.`:''}`;if(u)next=null}}
    this.sheet(`You finished ${ord(pos)}`,note,rows,{next,again:'Race again'})}
  fail(){this.sheet('Out of time','Reach each checkpoint before the countdown ends. Upgrades from the garage will help.',[...this.book.comfort(this.hit,this.tour,this.g.circuit,this.hurt),...this.bonus],{again:'Try again'})}
  async onward(){$('#finish').hidden=true;const g=this.g;g.menu();await g.load($('#next').dataset.c);g.hud.sync()}
  listen(){$('#next').addEventListener('click',()=>this.onward());}
}
