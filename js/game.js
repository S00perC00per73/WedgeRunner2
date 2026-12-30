import * as THREE from 'three';
import {buildWorld,CIRCUITS,patch,U} from './world.js';
import {Post} from './post.js';
import {coarse} from './lean.js';
import {makeCar,dent,dentWork,smash,repair,MODELS,LIVERY} from './cars.js';
import {KITS} from './kits.js';
import {GO} from './city.js';
import {USA,DATA,american,americans,usaReady} from './usa.js';
import {ridersReady,Crew} from './riders.js';
import {roadsterReady,SIZE as RD} from './roadster.js';
import {Stickers,stickersReady,lookOf,coatOf} from './stickers.js';
import {Props} from './crash.js';
import {crowdReady} from './crowd.js';
import {Tape,Ghost,ghostly,readLocal,readCloud,save} from './ghost.js';
import {fonts} from './fonts.js';
import {loadPhotos,slant} from './photo.js';
import {rng,canvas,toTex} from './tex.js';
import {Sound} from './sound.js';
import {Music} from './music.js';
import {tuned} from './tours.js';
import {HUD} from './hud.js';
import {Tour} from './tour.js';
import {Keys,Options} from './options.js';
import {VIEWS,Rig,savedView,saveView} from './views.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
import {Meter,tick} from './meter.js';
import {Pads} from './pads.js';
import {Initials} from './initials.js';
import {Grip} from './grip.js';
import {Fly} from './fly.js';
import {Title,wanted} from './title.js';
const Q=new URLSearchParams(location.search);
const RIVALS=[{...LIVERY.regent,paint:'#15161a',stripes:['#e0b23a','#f2e2b0','#e0b23a'],accent:'#e0b23a',plate:'F909 TXR',alloy:'gold',who:'D. Okafor'},{...LIVERY.pennine,paint:'#efeee8',accent:'#d8232a',plate:'D114 GTI',who:'S. Whittle'},{...LIVERY.falchion,paint:'#0d3b26',accent:'#d6b04c',plate:'B77 VEE',alloy:'gold',who:'J. Marlowe'},
  {...LIVERY.pennine,paint:'#12397e',accent:'#f2d21c',plate:'E481 GTI',who:'P. Singh'},{...LIVERY.regent,paint:'#a8141a',stripes:['#f3efe4','#f3efe4','#f3efe4'],accent:'#f3efe4',plate:'E630 TXR',who:'K. Brady'}];
// Three of the five drive the extra cars, a different three on each circuit and never the player's own model.
// They keep the pace of the car they replace (`as`) in a tour, or when the player's car is a cheaper one, so nobody is outclassed.
function rivals(circuit,model,tour){if(american(circuit)&&DATA.boulevard)return americans(circuit,m=>tour||m.tier>(MODELS[model].tier||0));const skip=Object.keys(CIRCUITS).indexOf(circuit)+1,mine=MODELS[model].tier||0,E=Object.keys(KITS).filter(k=>k!==model),pick=E.filter((k,i)=>E.length<4||i!==skip%4);
  return RIVALS.slice(0,5).map((r,i)=>{const k=pick[[1,3,4].indexOf(i)];return k?{...LIVERY[k],...KITS[k].rival,...(tour||MODELS[k].tier>mine?{as:r.model}:{})}:r})}
const NUM=[7,11,22,33,44,58];
// the revs to aim for on the start line, as shares of the red line
export const REV=[.52,.80];
const THIN=new WeakMap(),thinned=g=>{let t=THIN.get(g);if(!t)THIN.set(g,t=(g.index||g.attributes.position).count<900?g:coarse(g,.07));return t};
class Racer{
  constructor(o,i,player){this.o=o;this.m=tuned(MODELS[o.as||o.model]);this.i=i;this.player=player;this.car=makeCar({...o,number:NUM[i],driver:true,half:!player,cabin:player,crew:player});if(player)this.crew=new Crew(this.car,{open:o.model==='roadster'});this.hl={pennine:1.87,regent:2.19,falchion:2.12,roadster:RD.hl}[o.model]??(KITS[o.model]||USA[o.model]).hl;this.hw={pennine:.80,regent:.84,falchion:.88,roadster:RD.hw}[o.model]??(KITS[o.model]||USA[o.model]).hw;this.mend();this.p=V();this.vx=this.vz=0;this.yaw=0;this.roll=this.pitch=this.steer=this.spin=0;this.lap=0;this.prog=0;this.slip=0;this.best=0;this.lapT=0;this.skill=.90+.02*((i*7)%5);this.off=((i*37)%7-3)*.28;this.done=0;this.gear=1;this.rpm=.2;this.boost=0;
    const b=canvas(128),x=b.getContext('2d'),g=x.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.55,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const s=new THREE.Mesh(new THREE.PlaneGeometry(2.25,4.9),new THREE.MeshBasicMaterial({map:toTex(b,{repeat:false}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));s.rotation.x=-Math.PI/2;s.position.y=.02;s.renderOrder=2;this.car.add(s);this.blob=s;
    this.car.traverse(q=>{if(q.material)(Array.isArray(q.material)?q.material:[q.material]).forEach(patch)})}
  // well away from the camera: the wheels and fittings of a rival change to lighter copies and the smallest are left out. Bodywork that is or may get bent keeps its own shape
  thin(on,bent=!!(this.dent||this.pend)){if(this.player||!on&&!this.thinned)return;this.thinned=on;const L=this.bits||(this.bits=(()=>{const L=[],sh=this.car.userData.shell;this.car.traverse(o=>{if(!o.isMesh||o.userData.caster||o===this.blob||o.userData.lo2)return;const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();L.push({o,shell:o.parent===sh,r:g.boundingSphere.radius,hi:null})});return L})());
    for(const b of L){const go=on&&!(b.shell&&bent);if(go===!!b.hi)continue;if(go){b.hi=b.o.geometry;b.o.geometry=thinned(b.hi);b.layers=b.o.layers.mask;if(b.r<.2)b.o.layers.mask=0}else{b.o.geometry=b.hi;b.hi=null;b.o.layers.mask=b.layers}}}
  // zones: front, rear, left, right, each 0 to 1
  mend(){this.crew?.calm();if(this.dent)repair(this.car);this.dent=0;this.z={f:0,r:0,l:0,R:0};this.D=0;this.yr=0;this.broke={};this.pend=null;this.stuck=this.back=0;this.rev=.18;this.thr=this.spun=this.hook=0}
  // on the line: the throttle only turns the engine, which bounces off its limiter if held down
  idle(gas,dt){this.thr=gas;this.rev+=(gas>.05?(1.05*gas+.18-this.rev)*1.5:(.18-this.rev)*1.7)*dt;if(this.rev>1)this.rev=.93;this.rpm=this.rev;this.gear=1;this.roll=(this.rev-.18)*.018*(.6+.4*Math.sin(this.rev*40))}
  // off the line: revs in the middle hook up and go, too many just spin the wheels, too few bog down
  get band(){return REV}
  launch(wet){this.thr=0;const r=this.rev,x=cl((r-REV[1])/(1-REV[1]),0,1);this.spun=x>0?(.7+1.5*x)*(wet?1.3:1):0;this.hook=x>0?0:r>REV[0]?1.3:0;return x>0?'spin':this.hook?'good':'slow'}
  // a knock at (f forward, r right) with the push direction (nx,nz) in world space and speed change dv
  hurt(f,r,nx,nz,dv,scr=0){this.thin(this.thinned,true);const s=Math.sin(this.yaw),k=Math.cos(this.yaw),z=this.z,a0=Math.min(.6,dv*.02*this.m.frail),a=a0*(1-.6*Math.max(z.f,z.r,z.l,z.R));const F=f/this.hl,R=r/this.hw,lf=nx*s+nz*k,lr=-nx*k+nz*s;const n=Math.abs(lf)>Math.abs(lr)?(lf<0?'f':'r'):(lr<0?'R':'l');z[n]=Math.min(1,z[n]+a);if(n==='l'||n==='R'){if(F>.6)z.f=Math.min(1,z.f+a*.5);if(F<-.6)z.r=Math.min(1,z.r+a*.5)}else z[R>0?'R':'l']=Math.min(1,z[R>0?'R':'l']+a*.25*Math.abs(R));this.D=Math.min(1,z.f*.55+z.r*.25+(z.l+z.R)*.3);
    // bodywork is rebuilt at most a few times a second, using the hardest knock since last time
    const h={x:-r,z:f,dx:-lr,dz:lf,d:cl((dv-.6)*.021,0,.42),scr:scr||cl(dv*.05,.05,.5),long:scr>0};if(!this.pend||h.d>this.pend.d)this.pend=h;
    if(!this.pcool||this.pcool<=0)this.bend()}
  bend(){const h=this.pend;if(!h)return;this.pend=null;this.pcool=.16;this.dent=1;const e=h.d*1.5;dent(this.car,[h.x,.52,h.z],[h.dx,h.d>.05?-.12:0,h.dz],h.d,h.long?[.35,.38,1.7]:[.5+e,.42+e*.8,.5+e],h.scr,this.player);
    if(this.z.f>.34)for(const q of[1,-1])if(!this.broke[q]&&(this.z.f>.7||h.x*q>-.25)&&h.z>1){this.broke[q]=1;smash(this.car,q)}}
  put(T,s,d){const a=T.at(s,d);this.p.set(a.x,a.y,a.z);this.air=this.vy=this.nose=this.sq=this.sqv=0;this.sl0=undefined;this.yaw=a.yaw;this.vx=this.vz=0;this.idx=a.i;this.s=s;this.d=d;this.last=a.i;this.trackPos(T)}
  trackPos(T){const n=T.near(this.p.x,this.p.z,this.idx,14);this.idx=n.i;this.s=n.s;this.d=n.d;return n}
  think(T,all,W){
    // back out if wedged against something
    if(this.back>0){this.back-=1/60;return{steer:this.d>0?.8:-.8,gas:0,brake:1,hand:0}}if(this.speed<1.2&&this.go)this.stuck+=1/60;else this.stuck=Math.max(0,this.stuck-.05);if(this.stuck>1.1){this.stuck=0;this.back=1.1;this.tries=(this.tries||0)+1;if(this.tries>2){this.tries=0;this.back=0;this.put(T,this.s,T.o[this.idx])}}else if(this.speed>12)this.tries=0;
    const v=Math.max(this.speed,3),look=6+v*.42,k=T.at(this.s+look);const i=k.i;let off=cl(T.o[i]+this.off,-T.hw+1.2,T.hw-1.2);
    for(const o of all){if(o===this)continue;let ds=o.s-this.s;if(ds<-T.len/2)ds+=T.len;if(ds>1&&ds<14&&Math.abs(o.d-this.d)<2.1&&this.speed>o.speed-1)off=cl(off+(o.d>0?-3:3)*(1-ds/16),-T.hw+1.1,T.hw-1.1)}
    const who=!this.player&&W.crowd.ahead(this,12+this.speed*1.3);if(who&&Math.abs(who.d-off)<2)off=cl(who.d+(who.d>0?-2.6:2.6),-T.hw+1.1,T.hw-1.1);
    const t=T.at(this.s+look,off);const want=Math.atan2(t.x-this.p.x,t.z-this.p.z);let e=want-this.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));
    let vt=T.v[T.at(this.s+v*.12).i]*this.skill*(.93+.07*this.m.grip);const gap=W.lead?W.lead.prog-this.prog:0;if(!this.player)vt*=cl(1+gap*.0008,.95,1.08);
    const dv=vt-this.speed;return{steer:cl(-e*2.6,-1,1),gas:dv>0?cl(dv*.5,.15,1):0,brake:dv<-1.2?cl(-dv*.16,0,1):0,hand:0}}
  // over a crest the road can drop away faster than the car falls: then it flies until the road comes back up to it
  // air: height above the road, vy: its speed upwards, nose: extra pitch while flying, sq: how far the springs are squashed after landing
  fly(dt,T){const q=T.at(this.s),v=this.vx*q.tx+this.vz*q.tz,sl=T.slope(this.s),road=sl*v,G=9.81;this.land=0;
    if(!(this.air>0)){this.air=0;const free=(this.sl0??sl)*v-G*dt;if(v>14&&free>road){this.air=1e-6;this.vy=free+G*dt;this.top=0}}
    if(this.air>0){this.vy-=G*dt;this.air+=(this.vy-road)*dt;this.top=Math.max(this.top,this.air);if(this.air<=0){this.air=0;this.land=this.top>.12?road-this.vy:0;this.sqv-=Math.min(1.1,(road-this.vy)*.2)}}
    this.sl0=sl;const lim=(this.air+.02)/1.35,aim=this.air>0?Math.atan(sl)-Math.atan(this.vy/Math.max(v,8)):0;this.nose=cl(damp(this.nose,cl(aim,-.16,.16)*.8,this.air>0?6:14,dt),-lim,lim);
    this.sqv+=(-190*this.sq-15*this.sqv)*dt;this.sq=cl(this.sq+this.sqv*dt,-.075,.03)}
  get speed(){return Math.hypot(this.vx,this.vz)}
  step(I,dt,T){const up=this.air>.05;if(up)I={...I,gas:0,brake:0,hand:0,steer:I.steer*.35};const m=this.m,fx=Math.sin(this.yaw),fz=Math.cos(this.yaw),rx=-fz,rz=fx;let f=this.vx*fx+this.vz*fz,l=this.vx*rx+this.vz*rz;const off=Math.abs(this.d)>T.hw+3.4,top=m.top*.447*(1-.20*this.D)*(off?.55:1),burn=this.spun>0&&I.gas>.1,acc=m.accel*(1-.32*this.D)*(burn?.46:this.hook>0?1.22:1),wet=T.wet?.93:1;
    f+=(I.gas*11.5*acc*Math.max(0,1-Math.pow(Math.max(f,0)/top,1.7))-(I.brake?(f>.4?17*this.m.brake*I.brake:f>-7?6*I.brake:0):0)-Math.sign(f)*Math.min(Math.abs(f),(.5+.0035*f*f+(I.hand?6:0)+(off&&Math.abs(f)>9?5:0))*dt/dt)*(I.gas||up?.25:1))*dt;
    if(!I.gas&&!I.brake&&Math.abs(f)<.3)f=0;
    this.steer=damp(this.steer,I.steer,I.rate||(I.steer?7:11),dt);const lim=19.5*m.grip*wet/Math.max(Math.abs(f),4);const w=this.steer*Math.min(2.35*m.turn,lim*(I.hand?1.55:1),Math.abs(f)*.30)*Math.sign(f||1);
    this.yaw-=(w+(this.z.R-this.z.l)*.05*Math.min(1,Math.abs(f)/20))*dt;this.yaw+=this.yr*dt;this.yr*=Math.exp(-3.4*dt);const nf=[Math.sin(this.yaw),Math.cos(this.yaw)];const gr=(up?.3:I.hand?1.5:Math.abs(l)>3.2?3.6:7.5)*m.grip*wet;const vx=fx*f+rx*l,vz=fz*f+rz*l;let F=vx*nf[0]+vz*nf[1],L=-vx*nf[1]+vz*nf[0];const keep=Math.hypot(F,L);L*=Math.exp(-gr*dt);F=Math.sign(F)*Math.min(Math.abs(F)+(keep-Math.hypot(F,L))*.45,keep);
    this.slip=damp(this.slip,Math.abs(L)+(I.hand&&Math.abs(F)>4?3:0)+(I.gas&&F<7&&F>.5?2.4:0)+(burn?5.5*Math.min(1,this.spun*2):0),12,dt);if(this.spun>0){this.spun-=dt*(I.gas>.35?1:3.5);if(burn){this.whirl=(this.whirl||0)+Math.min(1,this.spun*1.6)*70*dt;this.yaw+=Math.sin(this.spun*9)*.05*dt}}if(this.hook>0)this.hook-=dt;this.vx=F*nf[0]-L*nf[1];this.vz=F*nf[1]+L*nf[0];this.p.x+=this.vx*dt;this.p.z+=this.vz*dt;
    this.trackPos(T);this.hit=0;const sg=Math.sign(this.d)||1,ty=T.at(this.s).yaw,ce=Math.cos(this.yaw-ty),se=Math.sin(this.yaw-ty),M=(this.soft=T.soft[sg][this.idx],T.wl[sg][this.idx])-Math.abs(ce)*this.hw-Math.abs(se)*this.hl;
    if(Math.abs(this.d)>M){const q=T.at(this.s,sg*M),ox=-q.tz*sg,oz=q.tx*sg,vo=this.vx*ox+this.vz*oz;this.p.x=q.x;this.p.z=q.z;this.d=sg*M;if(vo>0&&this.soft){this.vx-=ox*vo;this.vz-=oz*vo;this.vx*=.985;this.vz*=.985}else if(vo>0){this.vx-=ox*vo*1.2;this.vz-=oz*vo*1.2;const sc=cl(1-vo*.02,.6,1);this.vx*=sc;this.vz*=sc;this.hit=vo;let e=(ce>0?q.yaw:q.yaw+Math.PI)-this.yaw;e=Math.atan2(Math.sin(e),Math.cos(e));if(Math.abs(e)<1.4)this.yaw+=e*Math.min(1,5*dt)}
      // which corner touches the wall: se tells how the nose points relative to the road
      const ff=Math.abs(se)<.06?0:(se*ce>0?-sg:sg)*Math.sign(ce)*this.hl,rr=sg*Math.sign(ce)*this.hw;this.wall={f:Math.abs(se)>.8?Math.sign(-se*sg)*this.hl:ff,r:Math.abs(se)>.8?0:rr,ox,oz,vo:Math.max(vo,0)};if(this.soft)this.wall=null}else this.wall=null;
    this.pcool-=dt;if(this.pend&&this.pcool<=0)this.bend();
    let di=this.idx-this.last;if(di>T.N/2)di-=T.N;if(di<-T.N/2)di+=T.N;this.dist=(this.dist||0)+di;this.last=this.idx;
    // looks
    this.ax=damp(this.ax||0,(F-(this.pf||0))/dt,7,dt);this.pf=F;this.roll=damp(this.roll,cl(w*F*.0034,-.05,.05),7,dt);this.pitch=damp(this.pitch,cl(-this.ax*.0038,-.05,.05),7,dt);this.spin+=F/.3*dt;this.w=w;
    const g=[0,.12,.25,.40,.57,.76,1.01],r=Math.abs(F)/top;let ge=1;while(ge<5&&r>g[ge+0]*1.0)ge++;this.gear=F<-.5?'R':ge;this.rpm=cl(.25+.75*(r-g[ge-1]*.62)/(g[ge]-g[ge-1]*.62),.18,1);if(burn)this.rpm=Math.max(this.rpm,.80+.17*Math.min(1,this.spun)+.02*Math.sin(this.spun*60));this.fly(dt,T);if(this.air>.05)this.rpm=Math.min(1,this.rpm+.14*Math.min(1,this.air*4));}
  pose(T){const c=this.car,q=T.at(this.s),L=this.d,h=(x,z)=>{const d=Math.abs((x-this.p.x)*-q.tz+(z-this.p.z)*q.tx+L);return T.h(x,z,this.idx)+T.kh*cl((d-T.hw+.16)/.42,0,1)},fx=Math.sin(this.yaw),fz=Math.cos(this.yaw);const y=(a,b)=>h(this.p.x+fx*a-fz*b,this.p.z+fz*a+fx*b);const f=y(1.2,0),b=y(-1.2,0),r=y(0,.7),l=y(0,-.7);this.p.y=(f+b)/2+(this.air||0);c.position.copy(this.p);c.rotation.order='YXZ';c.rotation.set(Math.atan2(b-f,2.4)+(this.nose||0),this.yaw,Math.atan2(l-r,1.4));
    const S=c.userData.shell;S.rotation.set(this.pitch,0,-this.roll);S.position.y=-Math.abs(this.roll)*.12+(this.sq||0);this.blob.position.y=.02-(this.air||0);const droop=Math.min(.075,(this.air||0)*.4);for(const w of c.userData.wheels){w.piv.position.y=(w.y0??=w.piv.position.y)-droop;if(w.front)w.piv.rotation.y=-this.steer*.42/(1+this.speed*.018)+0;w.spin.rotation.x=this.spin+(!!w.front===(this.o.model==='pennine')?this.whirl||0:0)}const I=this.I||{},fw=this.vx*fx+this.vz*fz;this.bl=damp(this.bl||0,this.hold||(I.brake>.08&&fw>.3)?1:0,this.bl>.5?.35:.6,1);if(c.userData.gauges)c.userData.gauges(this.steer,this.speed*2.237,this.rpm);c.userData.brake(this.bl,!this.hold&&fw<-.4?1:0);c.updateMatrixWorld()}
}
// soft particles for tyre smoke and wet-road spray
class Smoke{constructor(n,night){this.n=n;this.k=0;const g=this.g=new THREE.BufferGeometry();this.P=new Float32Array(n*3).fill(-99);this.A=new Float32Array(n*2);this.v=new Float32Array(n*3);this.life=new Float32Array(n);this.a0=new Float32Array(n);g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('a',new THREE.BufferAttribute(this.A,2));
    this.mesh=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new THREE.Color(...(night?[.22,.15,.10]:[.72,.66,.60]))},h:{value:900}},vertexShader:'attribute vec2 a;varying float al;varying float r;uniform float h;void main(){al=a.x;r=a.y*7.3;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(520.,a.y*h/-p.z);}',fragmentShader:'uniform vec3 c;varying float al;varying float r;void main(){vec2 p=gl_PointCoord-.5;float d=length(p)*2.;float n=.75+.25*sin(p.x*9.+r)*sin(p.y*8.+r*1.7);float a=smoothstep(1.,.0,d)*al*n;if(a<.003)discard;gl_FragColor=vec4(c,a);}'}));this.mesh.frustumCulled=false;this.mesh.renderOrder=5}
  add(x,y,z,vx,vy,vz,s,a){const i=this.k=(this.k+1)%this.n;this.P.set([x,y,z],i*3);this.v.set([vx,vy,vz],i*3);this.A[i*2+1]=s;this.a0[i]=a;this.life[i]=1}
  step(dt){for(let i=0;i<this.n;i++){if(this.life[i]<=0){this.A[i*2]=0;continue}this.life[i]-=dt*.95;for(let c=0;c<3;c++)this.P[i*3+c]+=this.v[i*3+c]*dt;this.v[i*3]*=.97;this.v[i*3+2]*=.97;this.A[i*2+1]+=dt*2.6;this.A[i*2]=this.a0[i]*Math.max(0,this.life[i])*Math.min(1,(1-this.life[i])*9)}this.g.attributes.position.needsUpdate=this.g.attributes.a.needsUpdate=true}}
function rainFx(){const n=1400,R=rng(4),P=new Float32Array(n*6),b=[];for(let i=0;i<n;i++)b.push([R.r(-14,14),R.r(-1,10),R.r(-14,14),R.r(.22,.5)]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#b79a80',transparent:true,opacity:.17,depthWrite:false}));m.frustumCulled=false;m.renderOrder=6;
  return{m,step(c,t,vx,vz){const w=(v,o,s)=>{const q=(v-o)%s;return(q<0?q+s:q)+o};b.forEach(([x,y,z,l],i)=>{const X=w(x-c.x,-14,28)+c.x,Y=w(y-t*13-c.y,-4,11)+c.y,Z=w(z-c.z,-14,28)+c.z;P.set([X,Y,Z,X+.02-vx*.012,Y+l,Z-vz*.012],i*6)});g.attributes.position.needsUpdate=true}}}
// picture quality steps: share of full resolution, soft shading in corners, edge smoothing samples, how much model detail to shed
// from .75 down, distant trimmings, people and shadows get simpler before the picture gets much softer. The last few do it once more
const LEVELS=[[1,true,4,0],[1,false,4,1],[1,false,2,2],...[.9,.85,.8,.75].map(s=>[s,false,0,3]),...[.75,.7,.65,.6].map(s=>[s,false,0,4]),...[.6,.5,.42,.35].map(s=>[s,false,0,5])],LAST=LEVELS.length-1,EASY=10;
// how far down Automatic may go. A share of a big window is still a lot of dots, so what counts is how many rows are left: never fewer than 500, however slow the machine
const rows=l=>innerHeight*Math.min(devicePixelRatio,1.5)*LEVELS[l][0],floor=()=>{let l=LAST;while(l>EASY+1&&rows(l)<500)l--;return l};
// the choice on the options page: name, level (null: the game finds its own), and what it says about itself
export const QUALITY=[['Automatic',null,'The game picks the best picture this computer can keep smooth.'],['Fastest',-1,'For older or slower computers: a softer picture, simpler shadows and fewer details far away.'],['Balanced',6,'For most laptops: three quarters of full sharpness.'],['Sharp',2,'Full sharpness. Needs a good graphics chip.'],['Best',0,'Everything on. Needs a gaming graphics card.']];
const savedQuality=()=>{try{return Math.max(0,QUALITY.findIndex(q=>q[0]===localStorage.getItem('sgp87.quality')))}catch{return 0}};
// level2 is where older versions kept it, in steps twice as big
const savedLevel=()=>{try{const o=localStorage.getItem('sgp87.level2');return localStorage.getItem('sgp87.level3')??(o===null?null:+o>3?+o*2-3:o)}catch{return null}},saveLevel=v=>{try{localStorage.setItem('sgp87.level3',v)}catch{}};
// Fastest is half sharpness, or less in a very big window
const levelOf=(i,auto)=>{const l=QUALITY[i][1];return l===null?auto:l<0?Math.max(EASY+2,floor()):l};
export class Game{
  constructor(){this.keys={};this.state='boot';this.circuit=Q.get('c')||'mill';this.choice=Q.get('car')||'roadster';this.solo=Q.has('ghost');this.binds=new Keys();this.tour=new Tour(this);this.tour.begin(Q);this.direct=['c','tour','ghost','car'].some(k=>Q.has(k))}
  async boot(){await Promise.all([fonts(),loadPhotos(),roadsterReady(),crowdReady(),ridersReady(),stickersReady()]);const r=this.r=new THREE.WebGLRenderer({canvas:document.getElementById('view'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:Q.has('shot')});r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;this.cam=new THREE.PerspectiveCamera(60,1,.15,2000);this.rig=new Rig(this.cam);this.post=new Post(r,{samples:4});this.stickers=new Stickers(this);this.hud=new HUD(this);this.view=savedView();this.snd=new Sound();this.snd.music=this.music=new Music(this);this.pads=new Pads(this);this.tour.listen();this.initials=new Initials(this);this.options=new Options(this);this.grip=new Grip(this);this.fly=new Fly(this);
    addEventListener('resize',()=>this.resize());this.input();this.meter=new Meter(this.r.getContext());this.hz=Q.has('shot')?0:await tick();this.auto=Math.min(floor(),Math.max(0,+(savedLevel()??(/Intel|Iris|UHD/.test(this.hud.gpu())?3:0))||0));this.quality=savedQuality();this.level=levelOf(this.quality,this.auto);this.resize();if(wanted(Q))await(this.title=new Title(this)).run();await this.load(this.circuit);if(Q.has('shot'))return this.shot();this.menu();this.tour.link();this.t0=performance.now();r.setAnimationLoop(t=>this.frame(t))}
  resize(){const w=innerWidth,h=innerHeight,n=Q.has('shot')?1:Math.min(devicePixelRatio,1.5),d=Q.has('shot')?+(Q.get('res')||1):n*LEVELS[this.level][0];{const[,ao,ms,q]=LEVELS[Q.has('level')?+Q.get('level'):this.level];this.post.ao=ao;this.post.aa(ms);this.post.lean=q;U.uLB.value=Math.max(-.7,(q>3?-.1:-.3)+.6*Math.log2(Q.has('shot')?+(Q.get('res')||1):LEVELS[this.level][0]));this.q=q;this.W?.quality(q);if(this.W)slant(this.r,q>3?6:q>2?10:16)}this.r.setPixelRatio(Q.has('shot')?n:this.q>2?d:n);this.r.setSize(w,h);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();this.post.size(Math.round(w*d),Math.round(h*d))}
  // a picked quality stays put; Automatic carries on from where it last settled
  setQuality(i){this.quality=i;try{localStorage.setItem('sgp87.quality',QUALITY[i][0])}catch{}this.level=levelOf(i,this.auto);this.easy=0;this.beat=0;this.cap=0;this.rose=-1;this.fr=null;this.meter.clear();this.resize()}
  async load(id){this.hud.loading(true);await Promise.all([new Promise(r=>setTimeout(r,40)),american(id)&&usaReady().catch(e=>console.warn('american cars',e))]);if(this.W)this.dispose();this.circuit=id;const W=this.W=buildWorld(this.r,id,{sky:Q.has('sky')?+Q.get('sky'):Q.has('shot')?384:768});W.T.wet=W.night;W.quality(this.q||0);this.smoke=new Smoke(420,W.night);W.scene.add(this.smoke.mesh);this.props=new Props(W);W.crowd.onhit=(o,c,f,l,v)=>this.struck(o,c,f,l,v);if(W.night&&!W.C.dry){this.rain=rainFx();W.scene.add(this.rain.m)}else this.rain=null;
    if(W.night){const l=this.beam=new THREE.SpotLight('#ffe9c0',90,48,.50,.65,1.5);W.scene.add(l,l.target)}
    if(!Q.has('shot')){this.probes=[];for(let i=0;i<14;i++){const p=W.T.at(W.startS-10+i*W.T.len/14);this.probes.push(W.probe(V(p.x,p.y+1.3,p.z)))}}
    this.gOwn=null;this.gBest=null;this.recall(id);{const q=W.T.at(W.startS+30),e=this.probes?this.probes[1]:W.probe(V(q.x,q.y+2.2,q.z));for(const k of['shop','glass'])W.mats[k].envMap=e}this.field(this.choice);slant(this.r,this.q>3?6:this.q>2?10:16);this.hud.map(W.T);this.hud.loading(false)}
  dispose(){this.W.scene.traverse(o=>{o.geometry?.dispose();if(o.isInstancedMesh)o.dispose()});for(const p of this.probes||[])p.dispose();this.geoReset?.()}
  // the saved best lap for this circuit, from this browser at once and from the account when it answers
  recall(id){this.setGhost(readLocal(id));readCloud(id).then(o=>{if(o&&this.circuit===id&&(!this.gBest||o.time<this.gBest.time-.001))this.setGhost(o);else if(this.gBest&&this.circuit===id&&(!o||o.time>this.gBest.time+.001))save(id,this.gBest.o)})}
  setGhost(o){try{this.gBest=o?new Ghost(o,this.W.T):null}catch{this.gBest=null}this.hud.ghost?.(this)}
  // solo running against your own best lap, or a race with five rivals
  haunt(dt=1/60){const g=this.gBest,W=this.W;if(this.gc&&(!g||!this.solo||this.gc.model!==g.o.car||this.gc.W!==W)){this.gc.W.scene.remove(this.gc.r.car);this.gc=null}if(g&&this.solo&&!this.gc&&LIVERY[g.o.car]){const r=new Racer({...LIVERY[g.o.car]},0,false);ghostly(r.car);W.scene.add(r.car);r.put(W.T,W.startS,0);this.gc={r,W,model:g.o.car}}
    if(!this.gc)return;const r=this.gc.r,m=this.me,on=(this.state==='race'||this.state==='done')&&m.lap>0;r.car.visible=on&&m.lapT<g.time+.5;if(!r.car.visible)return;g.at(m.lapT,r);r.trackPos(W.T);r.spin+=r.speed/60/.3;r.fly(Math.min(dt,.05),W.T);r.pose(W.T)}
  field(model){const W=this.W;for(const c of this.cars||[]){c.mend();W.scene.remove(c.car)}this.choice=model;const riv=this.solo?[]:rivals(this.circuit,model,this.tour.tour);this.cars=[new Racer({...LIVERY[model],...coatOf(model),stickers:lookOf(model),who:'You',lights:W.night},0,true),...riv.map((r,i)=>new Racer({...r,lights:W.night},i+1,false))];this.tour.field(this.cars);this.me=this.cars[0];for(const c of this.cars)W.scene.add(c.car);this.grid()}
  grid(){this.props.reset();this.W.crowd.reset();const T=this.W.T,order=[1,3,5,0,2,4];this.cars.forEach((c,i)=>{c.mend();const p=this.solo?0:order.indexOf(i);c.put(T,this.W.startS-9.2-p*7,p%2?2.5:-2.5);c.dist=0;c.base=c.s-this.W.startS;c.lap=0;c.done=0;c.best=0;c.lapT=0;c.pose(T)});this.time=0;this.tape=null;this.rank()}
  rank(){for(const c of this.cars)c.prog=c.base+(c.dist||0)*this.W.T.ds;this.order=[...this.cars].sort((a,b)=>(a.done||1e9)-(b.done||1e9)||b.prog-a.prog);this.W.lead=this.me}
  menu(){if(this.fly.on)this.fly.stop();this.state='menu';this.title?.deaf();this.rig.cabin(this.me.car,false);this.cam.near=.15;this.hud.menu(true);this.spinA=2.5}
  // from the menus the helicopter shot comes first; a restart goes straight to the countdown
  start(fly){if(this.fly.on)this.fly.stop();this.snd.start();this.grid();this.tour.start();this.cd=3.6;this.hud.menu(false);this.cp=null;this.grip.take();if(fly!==true||!this.fly.begin(this.W.C.name,this.tour.caption()))this.count()}
  count(){this.state='count';this.music.race()}
  input(){const K=this.keys,N=this.binds,map=N.map;addEventListener('keydown',e=>{if(map[e.code]){K[map[e.code]]=1;if(this.state!=='menu'||e.altKey)e.preventDefault()}if(this.fly.on&&this.fly.key(e))return;if(this.state!=='menu'){if(N.is(e,'view')&&!e.repeat)this.setView(this.view+(e.shiftKey?-1:1));const d=/^Digit([1-9])$/.exec(e.code);if(d&&+d[1]<=VIEWS.length&&!N.used(e.code))this.setView(d[1]-1);if(N.is(e,'mute')&&!e.repeat)this.snd.mute();if(N.is(e,'tune')&&!e.repeat){this.music.toggle();this.hud.flash('Music '+this.music.name)}if(e.code==='Escape')this.menu();if(N.is(e,'again')&&!e.repeat)this.start()}else if(e.code==='Escape')this.hud.pages.back();else if(e.code==='Enter'&&!e.target.closest?.('button'))this.hud.pages.enter()});addEventListener('keyup',e=>{if(map[e.code])K[map[e.code]]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});}
  read(){const K=this.keys,I={steer:(K.r?1:0)-(K.l?1:0),gas:K.u?1:0,brake:K.d?1:0,hand:K.h?1:0};return this.pads.read(I)}
  step(dt,auto){const W=this.W,T=W.T,go=this.state==='race'||this.state==='done';this.time+=go?dt:0;for(const c of this.cars){const I=this.script&&c.player?this.script:c.player&&!auto&&!c.done&&!this.tour.out?this.read():c.think(T,this.cars,W);if(!go){if(this.state==='count')c.idle(c.player?(auto?0:I.gas):0,dt);I.gas=0;I.brake=0;c.vx=c.vz=0}c.go=go;c.hold=!go&&this.state!=='menu';if(c.done){I.gas=Math.min(I.gas,.35)}if(c.player&&this.tour.out){I.gas=0;I.brake=c.speed>1?.6:0}c.I=I;if(go){c.step(I,dt,T);if(c.land)this.touch(c);this.knock(c,dt)}
      const lp=Math.floor((c.base+(c.dist||0)*T.ds)/T.len)+1;if(go&&!c.done&&this.solo){this.lone(c,lp,dt)}else if(go&&!c.done){c.lapT+=dt;if(lp>c.lap){if(c.lap>0){if(!c.best||c.lapT<c.best)c.best=c.lapT;if(c.player)this.tour.lap(c.lapT);if(c.player)this.hud.flash(lp>W.C.laps?'Finish':lp===W.C.laps?'Final lap':'Lap '+lp,c.lapT)}c.lapT=0;c.lap=lp;if(lp>W.C.laps){c.done=this.time;if(c.player){this.state='done';this.rank();this.hud.finish(this.order,this.me)}}}}
      const sp=c.speed;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const em=W.night?sp*.055:0,n=(c.slip>2.6?c.spun>0?.4:.9:0)+em*.5;if(go&&!(c.air>.05)&&Math.random()<n)for(const s of[1,-1]){const x=c.p.x-fx*1.5-fz*s*.7,z=c.p.z-fz*1.5+fx*s*.7;this.smoke.add(x,c.p.y+.15,z,c.vx*.35+(Math.random()-.5)*1.4,.7+Math.random()*.6,c.vz*.35+(Math.random()-.5)*1.4,W.night?.55:.8,(W.night?.17:.22)*(c.spun>0?.7:1))}}
    // car-to-car contact, two circles each
    for(let i=0;i<this.cars.length;i++)for(let j=i+1;j<this.cars.length;j++){const a=this.cars[i],b=this.cars[j];if(Math.abs(a.p.x-b.p.x)+Math.abs(a.p.z-b.p.z)>7||Math.abs(a.p.y-b.p.y)>2.5)continue;for(const u of[1,-1])for(const w of[1,-1]){const ax=a.p.x+Math.sin(a.yaw)*u,az=a.p.z+Math.cos(a.yaw)*u,bx=b.p.x+Math.sin(b.yaw)*w,bz=b.p.z+Math.cos(b.yaw)*w;let dx=bx-ax,dz=bz-az;const d=Math.hypot(dx,dz)||.01,o=1.92-d;if(o>0){dx/=d;dz/=d;a.p.x-=dx*o*.5;a.p.z-=dz*o*.5;b.p.x+=dx*o*.5;b.p.z+=dz*o*.5;const v=(a.vx-b.vx)*dx+(a.vz-b.vz)*dz;if(v>0){a.vx-=dx*v*.6;a.vz-=dz*v*.6;b.vx+=dx*v*.6;b.vz+=dz*v*.6;if(a.player||b.player){this.snd.bump(v);this.pads.rumble(v*1.5);(a.crew||b.crew)?.crash(v*.8)}if(v>2.8){const e=v*.35;a.hurt(cl((bx-a.p.x)*Math.sin(a.yaw)+(bz-a.p.z)*Math.cos(a.yaw),-a.hl,a.hl),cl(-(bx-a.p.x)*Math.cos(a.yaw)+(bz-a.p.z)*Math.sin(a.yaw),-a.hw,a.hw),-dx,-dz,e);b.hurt(cl((ax-b.p.x)*Math.sin(b.yaw)+(az-b.p.z)*Math.cos(b.yaw),-b.hl,b.hl),cl(-(ax-b.p.x)*Math.cos(b.yaw)+(az-b.p.z)*Math.sin(b.yaw),-b.hw,b.hw),dx,dz,e);this.props.sparksAt((ax+bx)/2,a.p.y+.5,(az+bz)/2,a.vx,a.vz,Math.min(14,v*2))}}}}}
    this.props.step(dt);const K=W.crowd;if(go){for(const c of this.cars)K.scare(c,this.props);if(!this.solo)K.dare(this.me,this.props,dt)}K.step(dt,this.cars);this.smoke.step(dt);this.rank();this.tour.step(dt)}
  // laps on your own: every one is timed and taped, and a quicker one becomes the new ghost
  lone(c,lp,dt){c.lapT+=dt;if(lp>c.lap){const first=c.lap<1;if(!first){const t=c.lapT,old=this.gBest?.time;if(!c.best||t<c.best)c.best=t;this.tour.lap(t);if(!old||t<old){const o=this.tape.pack(t,c.o.model);this.setGhost(o);save(this.circuit,o);this.hud.flash(old?'New best':'Ghost set',t)}else this.hud.flash('+'+(t-old).toFixed(2),t)}
      c.lapT=0;c.lap=lp;this.tape=new Tape();if(c.dent)c.mend()}
    if(this.tape&&c.lap>0)this.tape.add(c.lapT,c);this.gapT=this.gBest&&c.lap>0?this.gBest.gap(c.idx,c.lapT):null}
  // all four wheels back on the road after a jump
  touch(c){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),v=c.land;for(const e of[1,-1])for(let i=0;i<3;i++)this.smoke.add(c.p.x-s*1.4-k*e*.7,c.p.y-.0+.12,c.p.z-k*1.4+s*e*.7,c.vx*.4+(Math.random()-.5)*2,.6,c.vz*.4+(Math.random()-.5)*2,.5,.16);
    if(c.player){this.snd.thud?.(v*1.5);this.pads.rumble(v*1.2);this.rig.shake=Math.min(.3,this.rig.shake+v*.03)}}
  // somebody has been hit: the car loses a little pace, the nose creases, and the camera feels it
  // whoever is hit cries out, quieter and to one side as they are further off
  cry(o){const c=this.cam.position,x=o.x-c.x,z=o.z-c.z,d=Math.hypot(x,z),e=this.cam.matrixWorld.elements;if(d<70)this.snd.cry(o.w.g==='f',1/(1+Math.max(0,d-8)/14),d>1?(x*e[0]+z*e[2])/d*.6:0)}
  struck(o,c,f,l,v){this.cry(o);if(c.player){c.crew?.crash(v,true);this.tour.knock()}const e=1-Math.min(.10,.035+v*.002);c.vx*=e;c.vz*=e;c.yr=cl((c.yr||0)+l*.12*Math.sign(f||1),-1,1);if(v>5){const s=Math.sin(c.yaw),k=Math.cos(c.yaw);c.hurt(cl(f,-c.hl,c.hl),cl(l,-c.hw,c.hw),-s*Math.sign(f||1),-k*Math.sign(f||1),Math.min(4.2,.8+v*.11))}if(c.player){this.rig.shake=Math.min(.4,this.rig.shake+.05+v*.006);this.snd.thud?.(v);this.pads.rumble(v)}}
  // roadside contact for one car: walls first, then street furniture
  knock(c,dt){const w=c.wall,P=this.props;if(w){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),x=c.p.x+s*w.f-k*w.r,z=c.p.z+k*w.f+s*w.r;c.scr=(c.scr||0)-dt;if(w.vo>2.2){c.hurt(w.f,w.r,-w.ox,-w.oz,w.vo*1.2);P.sparksAt(x,c.p.y+.5,z,c.vx,c.vz,Math.min(26,4+w.vo*2));P.chipsAt(x,c.p.y+.5,z,c.vx*.5,c.vz*.5,[[c.o.paint,8,.06],['#a08a74',8,.07]],cl(w.vo/10,.2,1.2));this.jolt(c,w.vo)}else if(c.speed>5&&c.scr<=0){c.scr=.16;c.hurt(0,w.r,-w.ox,-w.oz,.25,.09);P.sparksAt(x,c.p.y+.45,z,c.vx,c.vz,4);if(c.player)this.snd.scrape?.()}}
    P.car(c,(c,h,dv,o)=>{if(dv<.12)return;c.hurt(h.f,h.r,h.nx,h.nz,dv);const s=Math.sin(c.yaw),k=Math.cos(c.yaw);if(dv>1.4||o.k==='lamp')P.sparksAt(c.p.x+s*h.f-k*h.r,c.p.y+.5,c.p.z+k*h.f+s*h.r,c.vx,c.vz,Math.min(20,dv*2.2));if(dv>5)P.chipsAt(c.p.x+s*h.f-k*h.r,c.p.y+.5,c.p.z+k*h.f+s*h.r,c.vx*.4,c.vz*.4,[[c.o.paint,12,.07],['#111214',8,.09],['#dfeaec',14,.04]],cl(dv/16,.3,1));this.jolt(c,dv,o)});
    if(c.z.f>.5&&Math.random()<(c.z.f-.4)*.35){const s=Math.sin(c.yaw),k=Math.cos(c.yaw);this.smoke.add(c.p.x+s*1.4,c.p.y+.9,c.p.z+k*1.4,c.vx*.55+(Math.random()-.5)*.6,1.3,c.vz*.55+(Math.random()-.5)*.6,.45,.16+.16*c.z.f)}
    if(Math.abs(c.d)>this.W.T.hw+3.4&&c.speed>4&&Math.random()<.5){const s=Math.sin(c.yaw),k=Math.cos(c.yaw);P.chipsAt(c.p.x-s*1.4,c.p.y+.05,c.p.z-k*1.4,c.vx*.3,c.vz*.3,[['#4d5a26',1,.05],['#4a3725',1,.05]])}}
  jolt(c,v,o){if(c.player){this.pads.rumble(v);c.crew?.crash(v);this.rig.shake=Math.min(.55,this.rig.shake+v*.03);this.snd.crash?.(Math.max(v,o&&o.K.snd?5:1),o&&o.K.snd===2)}}
  chase(dt,snap){const m=this.me,v=this.view||0;if(this.seen!==v){this.seen=v;this.post.first=true}const b=!!this.keys.b||this.padBack;if(this.wasBack!==b){this.wasBack=b;this.post.first=true}this.rig.update(m,this.W.T,v,b,dt,snap);if(this.rig.post!==this.cut){this.cut=this.rig.post;this.post.first=true}}
  // step to another camera, remember it, and say which one it is
  setView(i){const n=VIEWS.length;this.view=((i%n)+n)%n;saveView(this.view)}
  light(){const W=this.W,m=this.me;if(this.beam){const f=[Math.sin(m.yaw),Math.cos(m.yaw)];this.beam.position.set(m.p.x+f[0]*1.9,m.p.y+.75,m.p.z+f[1]*1.9);this.beam.target.position.set(m.p.x+f[0]*22,m.p.y-.2,m.p.z+f[1]*22);this.beam.target.updateMatrixWorld();this.beam.intensity=90*(1-.42*((m.broke[1]||0)+(m.broke[-1]||0)))}
    W.aim(V(m.p.x+Math.sin(m.yaw)*(this.q>4?26:35),m.p.y,m.p.z+Math.cos(m.yaw)*(this.q>4?26:35)),this.q>4?48:70);if(this.probes)for(const c of this.cars){const i=((Math.round((c.s-W.startS+10)/W.T.len*14)%14)+14)%14;if(c.pi!==i){c.pi=i;this.env(c,this.probes[i])}}}
  env(c,t){c.car.traverse(o=>{for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])if(m.isMeshStandardMaterial){m.envMap=t;if(m.userData.ei===undefined)m.userData.ei=m.envMapIntensity;m.envMapIntensity=m.userData.ei*1.15}})}
  draw(dt,t){GO.value=this.state==='race'||this.state==='done'?1:0;dentWork(Q.has('shot')?1e9:this.q>3?2:5);for(const c of this.cars)c.pose(this.W.T);this.haunt(dt);this.light();if(this.rain)this.rain.m.visible=!this.W.T.tuns.some(t=>this.me.s>t.a&&this.me.s<t.b);for(const c of this.cars){const e=c.p.distanceToSquared(this.cam.position),f=c===this.me?0:e>(this.q>3?64:this.q>1?196:900)?2:e>(this.q>1?0:this.q?64:144)?1:0;if(c.far!==f){c.far=f;c.car.userData.lod(f);this.shade(c,f<2)}const w=e>(this.q>4?150:this.q>3?480:1e9);if(!!c.thinned!==w||w)c.thin(w)}if(this.rain)this.rain.step(this.cam.position,t,this.me.vx,this.me.vz);this.smoke.mesh.material.uniforms.h.value=this.post.h/2/Math.tan(this.cam.fov*Math.PI/360);this.post.render(this.W,this.cam,{shutter:Math.min(1.1,.0062/Math.max(dt,.004)),cars:[...this.cars,...(this.gc&&this.gc.r.car.visible?[this.gc.r]:[])].map(c=>c.car),time:t})}
  // further off, a car's shadow is thrown by one plain copy of its body, not by every wheel and seat as well
  shade(c,on){const L=c.shades||(c.shades=(()=>{const L=[];c.car.traverse(o=>{if(o.isMesh&&o.castShadow&&!o.userData.caster)L.push(o)});return L})());for(const o of L)o.castShadow=on}
  // uneven frame times are averaged out, or the car seems to twitch against the road
  frame(t){const got=Math.max(0,Math.min(.1,(t-this.t0)/1000));this.owe=(this.owe||0)+got;this.sm=this.sm?this.sm+(got-this.sm)*.2:got;const raw=Math.max(.001,Math.min(.1,this.sm+(this.owe-this.sm)*.15));this.owe=Math.max(-.1,Math.min(.1,this.owe-raw));this.t0=t;if(!this.W)return;
    this.pads.poll();if(this.grip.away()){this.snd.update(this.me,false);this.music.tick(false,true);this.draw(raw,t/1000);return}if(!this.fly.on)this.pace(got);this.meter.begin();
    if(this.state==='menu'&&this.stickers.on)this.stickers.cam(raw,this.cam,this.me);
    else if(this.state==='menu'){this.spinA+=raw*.18;const c=this.me,a=this.spinA+c.yaw;this.cam.up.set(0,1,0);this.cam.fov=38;this.cam.position.set(c.p.x+Math.sin(a)*6,c.p.y+1.35,c.p.z+Math.cos(a)*6);const o=innerWidth>800?1.25:0;this.cam.lookAt(c.p.x-Math.cos(a)*o,c.p.y+.7,c.p.z+Math.sin(a)*o);this.cam.updateProjectionMatrix()}
    else{if(this.state==='count'){const p=Math.ceil(this.cd);this.cd-=raw;const n=Math.ceil(this.cd);if(n!==p){if(n<=0){this.state='race';const l=this.me.launch(this.W.night);this.hud.flash(l==='spin'?'Wheelspin!':l==='good'?'Great start':'Go');this.snd.beep(880)}else if(n<=3){this.hud.flash(String(n));this.snd.beep(440)}}}
      const n=Math.max(1,Math.ceil(raw/.0085));for(let i=0;i<n;i++)this.step(raw/n);if(this.fly.on)this.fly.step(raw);else this.chase(raw)}
    if(this.me.crew)this.me.crew.step(raw,this.me)
    this.snd.update(this.me,this.state!=='menu'&&!this.fly.on);this.music.tick();this.draw(raw,t/1000);if(this.state!=='menu'&&!this.fly.on&&(this.q<4||(this.odd=!this.odd)))this.hud.update(this);this.meter.end()}
  // keep it smooth on slower machines: soft shading goes first, then a little resolution, and both come back when there is room
  pace(raw){const R=this.fr||(this.fr=[]);R.push(raw);if(R.length<90)return;const m=R.sort((a,b)=>a-b)[45];R.length=0;if(document.hidden)return;
    // work: what a frame takes. held: frames come much slower than that, so something outside the game is spacing them out and a rougher picture would not help
    const M=this.meter,g=M.gpu,work=g?Math.max(g,M.cpu):0,slow=this.hz>.028,held=slow?m<this.hz*1.2:m>.027&&work>0&&work<m*.45;if(this.state==='race')this.hud.pace(1/m,LEVELS[this.level][0],g,M.cpu,held,this.post);
    if(this.quality)return;const goal=held?m:1/60;let to=0;if(!held&&m>.0205&&this.level<floor()&&!(this.beat>2&&this.level>=EASY)){if(this.rose===this.level)this.cap=this.level+1;to=m>.026&&this.rose!==this.level&&this.level>2?2:1}else if((held||m<.0175)&&this.level>(this.cap||0)&&work<goal*.72){if(++this.easy>=4)to=-1}else this.easy=0;
    // as far down as it goes and still slow: a rough picture isn't buying anything, so it goes back up a little and stays there
    if(this.level>EASY&&this.level===floor()&&m>.026&&!held){this.beat=(this.beat||0)+1;if(this.beat>2)to=EASY-this.level}else if(this.level>EASY)this.beat=0;
    if(to){this.level=Math.min(floor(),this.level+to);this.easy=0;if(to<0)this.rose=this.level;this.auto=this.level;this.resize();M.clear();saveLevel(this.level)}}
  // deterministic frame for screenshots: autopilot drives everybody for t seconds
  async shot(){const g=(k,d)=>Q.has(k)?+Q.get(k):d;Math.random=rng(12);const T=this.W.T;this.state='race';this.setView(g('view',0));const dt=1/60,n=g('t',12)*60;if(Q.has('gap'))this.me.skill=g('gap',.95);for(let i=0;i<n;i++)this.step(dt,true);
    if(Q.has('at')){const c=this.me,q=this.W.startS+g('at',0),i=T.at(q).i;c.put(T,q,T.o[i]*g('ol',.8)+g('od',0));const v=Math.min(T.v[i],g('mph',85)/2.237);c.vx=Math.sin(c.yaw)*v;c.vz=Math.cos(c.yaw)*v;c.dist=(q-c.base-this.W.startS)/T.ds;c.lap=1;c.lapT=g('t',9);c.rpm=.72;c.gear=4}
    if(Q.has('car0')){const m=this.me;this.cars.slice(1).forEach((c,i)=>{const gp=[13,-9,24,-17,36][i];const v=c.speed;c.put(T,m.s+gp,cl((i%2?1.9:-1.9)+T.o[m.idx]*.3,-4,4));c.vx=Math.sin(c.yaw)*v;c.vz=Math.cos(c.yaw)*v;c.dist=(m.dist||0)+(gp+m.base-c.base)/T.ds});this.rank()}
    // staged knock-down: stand a few people in the road ahead
    if(Q.has('hit')){const K=this.W.crowd,m=this.me;K.P.filter(o=>o.side).slice(g('hn',0),g('hn',0)+g('hit',1)).forEach((o,i)=>{const q=T.at(m.s+g('hd',14)+i*3,m.d+(i%2?.5:-.35));o.x=q.x;o.z=q.z;o.yaw=m.yaw+Math.PI/2+i*2;o.idx=q.i;K.wake(o);o.y=K.ground(o);o.st='home';o.wait=99})}
    // staged crash: point the car somewhere, hold the controls, let it run
    if(Q.has('sim')){const m=this.me;if(Q.has('tgt')){const o=this.props.items.filter(o=>o.k===Q.get('tgt'))[g('n',0)],n=T.near(o.x,o.z),dd=g('from',14);m.put(T,n.s-dd,cl(n.d,-1,1)*g('fd',3.4));m.yaw=Math.atan2(o.x-m.p.x+Math.cos(m.yaw)*g('aim',0),o.z-m.p.z-Math.sin(m.yaw)*g('aim',0))}m.yaw+=g('yo',0);const v=g('v',22);m.vx=Math.sin(m.yaw)*v;m.vz=Math.cos(m.yaw)*v;this.anchor=m.p.clone();this.anchorYaw=m.yaw;this.script={steer:g('st',0),gas:g('gas',1),brake:g('brk',0),hand:0};for(let i=0;i<g('sim',1)*60;i++)this.step(dt,true);this.rig.shake=0}
    if(Q.has('grid'))this.grid();
    if(Q.has('lineup')){for(const c of this.cars)this.W.scene.remove(c.car);this.cars=['falchion','regent','pennine'].map((k,i)=>{const c=new Racer({...LIVERY[k],lights:this.W.night},[3,0,1][i],true);c.put(T,this.W.startS+g('s',-20)+[0,1.5,0][i],[-3.1,0,2.9][i]);c.yaw+=g('ya',.35);this.W.scene.add(c.car);return c});this.me=this.cars[1];this.me.yaw-=g('ya',.35);this.order=this.cars}
    if(Q.has('hb'))for(const c of this.cars){c.hold=true;c.bl=1}
    // staged damage for a close look: front, side scrape, rear
    if(Q.has('bash')){const k=g('bash',14);for(const c of this.cars){const s=Math.sin(c.yaw),q=Math.cos(c.yaw);c.pcool=0;c.hurt(c.hl,c.hw*.5,-s,-q,k*1.5);c.pcool=0;for(let i=0;i<5;i++){c.pcool=0;c.hurt(.6-i*.4,-c.hw,-q,s,.25,.12)}c.pcool=0;c.hurt(-.3,-c.hw,-q,s,k*.7);c.pcool=0;c.hurt(-c.hl,-c.hw*.7,s,q,k)}}
    const m=this.me;if(m.crew){if(Q.has('cross'))m.crew.crash(g('cross',8));for(let i=0;i<g('mood',1.4)*30;i++)m.crew.step(1/30,m)}if(Q.has('steer'))m.steer=g('steer',0);for(const c of this.cars)c.pose(T);
    const e=this.W.probe(V(m.p.x+1,m.p.y+1.3,m.p.z));for(const c of this.cars)this.env(c,e);
    const mode=Q.get('cam')||'chase';const place=(p,l,f)=>{this.cam.position.copy(p);this.cam.lookAt(l);this.cam.fov=f;this.cam.updateProjectionMatrix()};const fx=mode==='fix'&&this.anchor,ay=fx?this.anchorYaw:m.yaw,F=V(Math.sin(ay),0,Math.cos(ay)),R=V(-F.z,0,F.x);const at=(a,b,h)=>{const p=(fx?this.anchor:m.p).clone().addScaledVector(F,a).addScaledVector(R,b);p.y=T.h(p.x,p.z)+h;return p};
    const set=()=>mode==='chase'?this.chase(dt,true):mode==='body'?(b=>place(V(b.x-F.x*1.5-R.x*4,b.y+1.5,b.z-F.z*1.5-R.z*4),V(b.x,b.y+.7,b.z),50))([...this.W.crowd.live.values()].find(o=>o.X)||m.p):place(at(g('a',5),g('b',2.5),g('h',1)),at(g('la',0),g('lb',0),g('lh',.7)),g('fov',40));
    // one step back in time gives the motion blur a real previous frame
    const mv=Q.has('grid')||Q.has('lineup')?0:1;for(const c of this.cars){c.p.x-=c.vx*dt*mv;c.p.z-=c.vz*dt*mv;c.pose(T)}set();this.cam.updateMatrixWorld();const pv=new THREE.Matrix4().multiplyMatrices(this.cam.projectionMatrix,this.cam.matrixWorldInverse);for(const c of this.cars){c.p.x+=c.vx*dt*mv;c.p.z+=c.vz*dt*mv;c.pose(T)}set();this.post.pVP.copy(pv);this.post.first=!mv;this.cd=0;
    if(Q.has('focus'))this.light=()=>this.W.aim(m.p,g('focus',30));else{this.light()}document.body.classList.toggle('clean',!Q.has('hud'));if(Q.has('menu')){this.hud.menu(true)}else{this.hud.menu(false);this.hud.update(this)}this.snap=()=>{set();this.post.first=true;this.light();this.draw(dt,g('t',12))};this.draw(dt,g('t',12));document.title='ready'}
}
