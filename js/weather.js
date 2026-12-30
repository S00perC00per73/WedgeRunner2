// Weather that changes during a race. Each race draws a story (a shower, mist lifting, a storm building...) and works its whole course out
// at the start, so the sky, the grip, the rivals and the countdown all agree. Time attack is always dry.
import * as THREE from 'three';
import {U} from './world.js';
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,f)=>a+(b-a)*f,sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)};
// [share of the race, cloud, rain, fog]. from: how wet the road is at the start
export const STORIES={
  fine:{say:'Fine, with passing clouds',k:[[0,.1,0,0],[.35,.6,0,0],[.6,.2,0,0],[.8,.5,0,0],[1,.1,0,0]]},
  shower:{say:'A shower on the way',k:[[0,.2,0,0],[.2,.9,0,0],[.29,1,.45,.05],[.42,1,.85,.12],[.54,.95,.2,.05],[.62,.8,0,0],[.78,.3,0,0],[1,.1,0,0]]},
  storm:{say:'Heavy rain moving in',k:[[0,.35,0,0],[.28,1,0,.03],[.42,1,.25,.05],[.62,1,1,.16],[1,1,.9,.18]]},
  clearing:{say:'Rain clearing, then sun',from:.9,k:[[0,1,.65,.12],[.18,1,.4,.08],[.32,.9,0,.03],[.55,.4,0,0],[1,.1,0,0]]},
  showers:{say:'Sunshine and showers',from:.2,k:[[0,.3,0,0],[.13,.95,.3,.03],[.24,1,.7,.08],[.34,.6,0,0],[.5,.2,0,0],[.62,.95,.3,.03],[.74,1,.8,.1],[.84,.6,0,0],[1,.25,0,0]]},
  mist:{say:'Mist, lifting later',from:.25,k:[[0,.9,0,.9],[.28,.85,0,.7],[.55,.5,0,.2],[.75,.2,0,0],[1,.1,0,0]]},
  fog:{say:'Fog rolling in',k:[[0,.25,0,0],[.25,.6,0,.12],[.48,.95,0,.9],[.68,.9,0,.65],[.9,.5,0,.15],[1,.4,0,.1]]}};
// how likely each story is, by circuit; anywhere not named has British weather
const ODDS={uk:{fine:2,shower:4,storm:2,clearing:3,showers:3,mist:2,fog:1},south:{fine:4,shower:3,storm:1,clearing:2,showers:2,mist:2,fog:0},alps:{fine:2,shower:2,storm:2,clearing:2,showers:2,mist:3,fog:3},desert:{fine:5,shower:2,storm:1,clearing:1,showers:1,mist:0,fog:0},bay:{fine:2,shower:1,storm:1,clearing:1,showers:1,mist:4,fog:5}};
const WHERE={burgundy:'south',monaco:'south',annecy:'alps',galibier:'alps',route66:'desert',monument:'desert',vegas:'desert',sanfran:'bay'};
export const DRY={cloud:0,rain:0,fog:0,wet:0};
// how much slower a lap is, as a share, for the medal times. Measured on autopilot with bake/weathertest.mjs
export const SLOWER=w=>.06*w.wet+.01*w.rain+.045*w.fog;
// the countdown is more generous, as people lose more than the autopilot does when it's slippery or they can't see
const KIND=2;
const STEP=.5;
export class Weather{
  constructor(g){this.g=g;this.now={...DRY};this.story=null;this.A=null;
    const q=new URLSearchParams(location.search).get('wx');if(q)STORIES[q]?this.force=q:this.fix=(([cloud,rain=0,fog=0,wet=rain])=>({cloud,rain,fog,wet}))(q.split(',').map(Number))}
  // called with each new circuit, before anything is drawn in it
  world(W){this.W=W;this.sun=W.sun.intensity;this.fog={a:U.uFogA.value.clone(),b:U.uFogB.value.clone(),d:U.uFogD.value};this.fx?.free();this.fx=new RainFx(W);this.story=null;this.A=null;this.set(DRY)}
  // a new race: pick a story, never the same one twice running, and work it out for the length of the race
  roll(secs){const g=this.g;if(this.fix)return this.set(this.fix);if(g.solo){this.story=null;this.A=null;return this.set(DRY)}
    const O=ODDS[WHERE[g.circuit]||'uk'],L=Object.keys(O).filter(k=>k!==this.last);let n=Math.random()*L.reduce((a,k)=>a+O[k],0);const id=this.force||L.find(k=>(n-=O[k])<0)||'shower';this.last=id;this.plan(id,secs);this.at(0)}
  plan(id,secs){const S=this.story=STORIES[id],K=S.k;let wet=S.from||0;const A=this.A=[];for(let i=0;i<=900/STEP;i++){const u=Math.min(1,i*STEP/secs);let j=1;while(K[j][0]<u)j++;const a=K[j-1],b=K[j],f=sm(a[0],b[0],u),o={cloud:mix(a[1],b[1],f),rain:mix(a[2],b[2],f),fog:mix(a[3],b[3],f)};
      // a good soaking takes half a minute of real rain; drying takes a minute or so, quicker in the sun
      wet=cl(wet+STEP*(o.rain>.02?(.012+.06*o.rain)*(Math.min(1,.45+o.rain)-wet>0?1:-.2):-(.010+.012*(1-o.cloud))));o.wet=wet;A.push(o)}}
  peek(t){const A=this.A;if(!A)return this.now;const q=cl(t/STEP,0,A.length-1.001),i=q|0,f=q-i,a=A[i],b=A[i+1];return{cloud:mix(a.cloud,b.cloud,f),rain:mix(a.rain,b.rain,f),fog:mix(a.fog,b.fog,f),wet:mix(a.wet,b.wet,f)}}
  // the extra time a stretch of road deserves, from race time t for d seconds
  extra(t,d){if(this.g.solo)return 0;let s=0;for(let i=0;i<5;i++)s+=SLOWER(this.peek(t+d*(i+.5)/5));return s/5*KIND}
  clear(){this.story=null;this.A=null;this.set(DRY)}
  sound(){const m=this.g.me;return this.W.T.tuns.some(a=>m.s>a.a&&m.s<a.b)?0:this.now.rain}
  at(t){if(this.A)this.set(this.peek(t))}
  // the words on the dashboard
  words(){const w=this.now,n=this.W.night;return[w.rain>.6?'Heavy rain':w.rain>.2?'Rain':w.rain>.04?'Light rain':w.fog>.45?'Fog':w.fog>.15?'Mist':n?'Dry night':w.cloud>.8?'Overcast':w.cloud>.4?'Cloudy':'Sunny',w.wet>.55?'Wet road':w.wet>.12?'Damp road':'Dry road',w.rain>.04?'rain':w.fog>.15?'fog':n?'moon':w.cloud>.4?'cloud':'sun']}
  set(o){const w=Object.assign(this.now,o),W=this.W;if(!W)return;W.T.wet=w.wet;W.wx=w;const day=!W.night,c=day?w.cloud:0,x=U.uWx.value;
    // cloud takes the sun away altogether, and with it the cost of drawing its shadows
    const s=1-sm(.12,.92,c);if(day)W.sun.intensity=this.sun*s;W.sunny=day?s:0;
    x.set(c,w.rain,w.wet,day?mix(1,1.12,c)*(1-.22*w.rain):1);
    const F=this.fog,k=Math.max(c*.85,sm(0,.35,w.fog));U.uFogD.value=F.d+(W.night?.0065:.0125)*w.fog+.0016*w.rain;U.uFogA.value.copy(F.a);U.uFogB.value.copy(F.b);if(day){const l=1-.34*w.rain;GREY.setRGB(.47*l,.50*l,.54*l);U.uFogA.value.lerp(GREY,k);U.uFogB.value.lerp(GREY,Math.min(1,k*1.1))}
    else if(k){GREY.setRGB(.062,.048,.042);U.uFogA.value.lerp(GREY,k);U.uFogB.value.lerp(GREY,k)}
    const d=W.dome.material.uniforms;d.k.value=c;d.dim.value=1-.34*w.rain;d.mist.value=w.fog;d.haze.value.copy(U.uFogA.value)}
  // once a frame: the falling rain
  draw(t){this.fx.step(this.g,this.now,t)}
}
const GREY=new THREE.Color();
// Rain worked out entirely by the graphics chip: streaks that wrap round the camera, and splashes on the road
class RainFx{
  constructor(W){this.W=W;const n=this.n=2400,m=this.m=260,r=()=>Math.random(),p=new Float32Array(n*6),e=new Float32Array(n*4);for(let i=0;i<n;i++){const a=[r(),r(),r()],l=.22+.34*r();p.set(a,i*6);p.set(a,i*6+3);e.set([0,l,1,l],i*4)}
    const night=W.night,u=this.u={cam:{value:new THREE.Vector3()},vel:{value:new THREE.Vector2()},t:{value:0},car:{value:new THREE.Vector4()},cy:{value:0},sl:{value:0},in_:{value:0},tint:{value:new THREE.Vector4(...(night?[.62,.48,.38,.16]:[.80,.84,.88,.42]))},road:{value:new THREE.Vector4()},h:{value:900}};
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('e',new THREE.BufferAttribute(e,2));
    this.a=new THREE.LineSegments(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`attribute vec2 e;uniform vec3 cam;uniform vec2 vel;uniform float t,cy,in_;uniform vec4 car;varying float a;
      void main(){vec3 S=vec3(28.,15.,28.),o=cam-vec3(14.,4.5,14.);vec3 p=position*S;p.y-=t*(12.+position.x*3.);p.x+=t*.9;p=mod(p-o,S)+o;
        // no rain inside the car
        vec2 q=p.xz-car.xy;float f=q.x*car.z+q.y*car.w,r=-q.x*car.w+q.y*car.z;a=in_>.5&&abs(f)<2.1&&abs(r)<.9&&p.y-cy<1.5?0.:1.;
        a*=smoothstep(14.,9.,length(p.xz-cam.xz));p.y+=e.x*e.y;p.xz-=vel*.012*e.x;a*=mix(1.,.35,e.x);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:'uniform vec4 tint;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(tint.rgb,tint.a*a);}'}));
    const s=new Float32Array(m*3);for(let i=0;i<s.length;i++)s[i]=r();const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(s,3));
    this.b=new THREE.Points(h,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,vertexShader:`uniform vec4 road,car;uniform float t,cy,sl,h;varying float a,k;
      float r1(float n){return fract(sin(n)*43758.5453);}
      void main(){float T=t*3.2+position.z*7.,n=floor(T);k=T-n;float W=2.*road.w;vec2 g=vec2(r1(n*1.7+position.x*91.),r1(n*2.3+position.y*57.));
        // f metres ahead of the car, r across the road
        float f=g.x*26.-3.,r=(g.y-.5)*W-road.z;vec2 p=car.xy+vec2(road.x,road.y)*f+vec2(-road.y,road.x)*r;vec4 v=viewMatrix*vec4(p.x,cy+f*sl+.035+k*.05,p.y,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(40.,(.05+.17*k)*h/-v.z);a=(1.-k)*smoothstep(26.,10.,-v.z);}`,fragmentShader:'uniform vec4 tint;varying float a,k;void main(){vec2 p=(gl_PointCoord-.5)*vec2(2.,4.6);float d=length(p),r=smoothstep(.35,.0,abs(d-.62));if(r*a<.02)discard;gl_FragColor=vec4(tint.rgb,r*a*tint.a*1.6);}'}));
    for(const o of[this.a,this.b]){o.frustumCulled=false;o.renderOrder=6;o.visible=false;W.scene.add(o)}}
  free(){for(const o of[this.a,this.b]){o.geometry.dispose();o.material.dispose()}}
  step(g,w,t){const m=g.me,T=this.W.T,u=this.u,q=g.q||0,on=w.rain>.03&&!T.tuns.some(a=>m.s>a.a&&m.s<a.b);this.a.visible=on;
    if(!on){this.b.visible=false;return}const f=T.at(m.s),share=[1,1,1,.7,.5,.4][q];u.t.value=t%1000;u.cam.value.copy(g.cam.position);u.vel.value.set(m.vx,m.vz);u.car.value.set(m.p.x,m.p.z,Math.sin(m.yaw),Math.cos(m.yaw));u.cy.value=m.p.y-(m.air||0);u.in_.value=g.view===2&&m.o.model!=='roadster'?1:0;u.sl.value=T.slope(m.s);u.road.value.set(f.tx,f.tz,m.d,T.hw);u.h.value=g.post.h/2/Math.tan(g.cam.fov*Math.PI/360);
    this.a.geometry.setDrawRange(0,2*Math.round(this.n*share*mix(.18,1,w.rain)));
    this.b.visible=g.state!=='fly'&&g.state!=='menu'&&w.wet>.2;this.b.geometry.setDrawRange(0,Math.round(this.m*share*mix(.15,1,w.rain)))}
}
