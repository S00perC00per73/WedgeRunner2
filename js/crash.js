// Breakable street furniture: finds what a car has hit, knocks it over as a rigid body, throws debris.
import * as THREE from 'three';
import {patch} from './world.js';
import {rng} from './tex.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v;
const GL='#dcebee',RED='#c4141b',ST='#b9ad97',GR='#1d3a2a',IR='#a9adb0';
// hx,hz: half footprint in metres. hy: half height. m: kg. at: closing speed in m/s that breaks it, or 1e9 for immovable. hide: material dropped when broken. bits: [colour, count, size]
const KIND={
  lamp:{hx:.17,hz:.17,hy:3.8,m:260,at:9,hide:'lamp',bits:[['#a8a59c',12,.12],[GL,8,.05]],dim:21,snd:1},
  tree:{hx:.26,hz:.26,hy:2,at:1e9,bits:[['#5f7a30',22,.09],['#5b4632',6,.08]]},
  phone:{hx:.47,hz:.47,hy:1.3,m:330,at:7,hide:'shop',bits:[[GL,46,.07],[RED,16,.11]],snd:2},post:{hx:.26,hz:.26,hy:.8,m:380,at:9,bits:[[RED,6,.06],['#efe9da',22,.10]]},
  beacon:{hx:.09,hz:.09,hy:1.55,m:35,at:0,hide:'lamp',bits:[['#ffb64a',10,.06]]},bollard:{hx:.10,hz:.10,hy:.56,m:18,at:0,bits:[]},bin:{hx:.29,hz:.29,hy:.48,m:20,at:0,bits:[['#d8d2c0',12,.09],['#b5442c',6,.07],['#4a6da8',5,.07]]},
  distboard:{hx:.5,hz:.06,hy:.92,m:14,at:0,bits:[['#f2f0e6',8,.10]]},sign:{hx:.09,hz:.09,hy:1.45,bx:.34,m:22,at:0,bits:[]},chevron:{hx:1.08,hz:.08,hy:.68,m:40,at:0,bits:[['#111',6,.09],['#f2f0e6',6,.09]]},barrier:{hx:1.17,hz:.10,hy:.55,m:30,at:0,bits:[]},banner:{hx:1.17,hz:.05,hy:.52,m:28,at:0,bits:[['#ddd6c4',8,.12]]},
  hay:{hx:1.25,hz:.30,hy:.47,m:90,at:0,burst:'bale',bits:[['#d6b768',60,.09]]},tyres:{hx:1.12,hz:.30,hy:.39,m:130,at:0,burst:'tyre',bits:[]},
  fence:{hx:1.2,hz:.17,hy:.8,m:160,at:5,hide:'stone',bits:[[ST,16,.17]],snd:1},bench:{hx:.85,hz:.30,hy:.45,m:60,at:0,bits:[['#6b4a2a',12,.15]]},vlamp:{hx:.12,hz:.12,hy:1.85,m:90,at:5,hide:'lamp',bits:[[GL,10,.05]],dim:11,snd:1},
  busstop:{hx:2.0,hz:.70,hy:1.25,m:420,at:7,hide:'glass',bits:[[GL,80,.07],['#6b4a2a',8,.16]],snd:2},bed:{hx:1.85,hz:.70,hy:.2,soft:1,bits:[['#d8324a',14,.06],['#f4d83a',14,.06],['#3f6a2c',14,.07]]},
  hedge:{hx:1.2,hz:.42,hy:.75,soft:.94,bits:[['#3f5426',26,.07],['#5b7434',22,.06],['#4a3a28',8,.08]]},railfence:{hx:1.2,hz:.09,hy:.62,m:46,at:0,bits:[['#8a8072',14,.13]]},
  stonewall:{hx:1.2,hz:.24,hy:.55,m:900,at:6,burst:'rock',bits:[['#8d8574',26,.10]],snd:1},fieldgate:{hx:1.75,hz:.08,hy:.7,m:70,at:0,bits:[['#8a8072',12,.12]]},finger:{hx:.09,hz:.09,hy:1.5,bx:.5,m:45,at:0,bits:[]},churns:{hx:.85,hz:.35,hy:.62,m:80,at:0,bits:[['#b9bcbe',8,.09],['#8a7f70',10,.13],['#f4f2ea',14,.05]]},roundbale:{hx:.68,hz:.68,hy:.66,m:220,at:0,bits:[['#d6b768',50,.09]]},
  wall:{at:1e9,hy:4,bits:[[ST,8,.08]]}};
const ZERO=new THREE.Matrix4().makeScale(0,0,0),q1=new THREE.Quaternion(),v1=V(),v2=V(),v3=V(),m1=new THREE.Matrix4(),one=V(1,1,1);
class Body{
  // com: centre of mass in the prop's own space; he: half extents
  constructor(P,q,he,m,M0,com,parts){this.p=P;this.q=q;this.v=V();this.w=V();this.he=he;this.m=m;const a=he.x*2,b=he.y*2,c=he.z*2,k=12/m;this.ii=V(k/(b*b+c*c+.03),k/(a*a+c*c+.03),k/(a*a+b*b+.03));this.com=com;this.sc=M0?V().setFromMatrixScale(M0):one;this.parts=parts;this.calm=0;this.on=true;this.idx=-1}
  inv(t){q1.copy(this.q).invert();return t.applyQuaternion(q1).multiply(this.ii).applyQuaternion(this.q)}
  hit(J,r){this.v.addScaledVector(J,1/this.m);this.w.add(this.inv(V().crossVectors(r,J)));const l=this.w.length();if(l>14)this.w.multiplyScalar(14/l);this.on=true;this.calm=0}
  step(dt,T){const{p,v,w,q}=this;v.y=Math.min(9,v.y-9.81*dt);p.addScaledVector(v,dt);const a=w.length();if(a>1e-4){q1.setFromAxisAngle(v1.copy(w).multiplyScalar(1/a),a*dt);q.premultiply(q1).normalize()}
    const n=T.near(p.x,p.z,this.idx,this.idx<0?0:8);this.idx=n.i;const lift=Math.abs(n.d)>T.hw?T.kh:.0;let deep=0;
    // buildings stop anything that gets that far
    const L=T.wl[n.d>0?1:-1][n.i]+.2,o=Math.abs(n.d)-L;if(o>0){const s=Math.sign(n.d),ox=-T.tz[n.i]*s,oz=T.tx[n.i]*s;p.x-=ox*o;p.z-=oz*o;const u=v.x*ox+v.z*oz;if(u>0){v.x-=ox*u*1.35;v.z-=oz*u*1.35}}
    for(let i=0;i<8;i++){const r=v2.set(i&1?this.he.x:-this.he.x,i&2?this.he.y:-this.he.y,i&4?this.he.z:-this.he.z).applyQuaternion(q);const y=p.y+r.y;if(y>p.y+.02&&y>T.h(p.x,p.z,n.i)+1)continue;const d=T.h(p.x+r.x,p.z+r.z,n.i)+lift-y;if(d<=0)continue;deep=Math.max(deep,d);
      const u=v3.crossVectors(w,r).add(v);const vy=u.y;if(vy<0){const R=r.clone(),ut=V(u.x,0,u.z),N=V(0,1,0);const k=1/this.m+this.inv(V().crossVectors(R,N)).cross(R).y,j=-(1+(vy<-1.2?.28:0))*vy/k;const J=N.multiplyScalar(j);const l=ut.length();if(l>1e-3){ut.multiplyScalar(1/l);const kt=1/this.m+this.inv(V().crossVectors(R,ut)).cross(R).dot(ut);J.addScaledVector(ut,-Math.min(.55*j,l/kt))}const c=this.calm;this.hit(J,R);this.calm=c}}
    p.y+=deep*.5;if(deep>0){const e=Math.exp(-1.6*dt);v.x*=e;v.z*=e;w.multiplyScalar(Math.exp(-2.2*dt))}
    if(v.lengthSq()+w.lengthSq()*.2<.05&&deep>0){this.calm+=dt;if(this.calm>.35)this.on=false}else this.calm=0;this.write()}
  write(){m1.compose(this.p,this.q,this.sc);const e=m1.elements,c=this.com;e[12]-=e[0]*c.x+e[4]*c.y+e[8]*c.z;e[13]-=e[1]*c.x+e[5]*c.y+e[9]*c.z;e[14]-=e[2]*c.x+e[6]*c.y+e[10]*c.z;for(const[I,i]of this.parts){I.setMatrixAt(i,m1);I.instanceMatrix.needsUpdate=true}}
}
// overlap of a car (oriented box) with a prop footprint: smallest push-out, or null
function overlap(c,o){const dx=c.p.x-o.x,dz=c.p.z-o.z;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),A=[[s,k,c.hl,c.hw],[k,-s,c.hw,c.hl]];const B=[[o.cx,-o.sx,o.hx,o.hz],[o.sx,o.cx,o.hz,o.hx]];let best=1e9,nx=0,nz=0;
  const ext=(ax,az)=>Math.abs(ax*s+az*k)*c.hl+Math.abs(ax*k-az*s)*c.hw+Math.abs(ax*o.cx-az*o.sx)*o.hx+Math.abs(ax*o.sx+az*o.cx)*o.hz;
  for(const[ax,az]of[...A,...B]){const d=dx*ax+dz*az,p=ext(ax,az)-Math.abs(d);if(p<=0)return null;if(p<best){best=p;const g=d<0?-1:1;nx=ax*g;nz=az*g}}
  // contact: the prop's nearest point to the car centre, held inside the car's outline
  let u=cl(dx*o.cx-dz*o.sx,-o.hx,o.hx),w=cl(dx*o.sx+dz*o.cx,-o.hz,o.hz);const px=o.x+u*o.cx+w*o.sx-c.p.x,pz=o.z-u*o.sx+w*o.cx-c.p.z;const f=cl(px*s+pz*k,-c.hl,c.hl),r=cl(-px*k+pz*s,-c.hw,c.hw);
  return{pen:best,nx,nz,f,r}}
export class Props{
  constructor(W){this.W=W;Object.assign(KIND,W.C.kinds);const T=this.T=W.T;this.R=rng(77);this.items=[];this.bodies=[];this.cell=5;const nb=Math.ceil(T.N/this.cell);this.nb=nb;this.grid=Array.from({length:nb},()=>[]);
    const add=(k,x,z,yaw,hx,hz,y,M,parts,sc=1)=>{const n=T.near(x,z);if(n.dist>T.hw+15||y>T.h(x,z)+1.2)return;const o={k,K:KIND[k],x,z,y,sx:Math.sin(yaw),cx:Math.cos(yaw),yaw,hx,hz,M,parts,sc,alive:true};this.items.push(o);this.grid[Math.floor(n.i/this.cell)%nb].push(o)};
    for(const{b,M,parts}of W.inst){const e=M.elements,yaw=Math.atan2(e[8],e[0]),sc=Math.hypot(e[0],e[2]);
      if(b==='gate'){for(const s of[1,-1])add('wall',e[12]+s*2.1*e[0],e[14]+s*2.1*e[2],yaw,.32,.32,e[13],null,[]);continue}
      const K=KIND[b];if(K)add(b,e[12],e[14],yaw,K.hx*sc,K.hz*sc,e[13],M,parts,sc)}
    for(const[x,z,yaw,hx,hz]of W.solids)add('wall',x,z,yaw,hx,hz,T.h(x,z),null,[]);
    // loose pieces are pooled so a crash never has to build geometry
    const pool=(g,mat,n,shadow=true)=>{const I=new THREE.InstancedMesh(g,patch(mat),n);I.frustumCulled=false;I.castShadow=shadow;I.receiveShadow=true;for(let i=0;i<n;i++){I.setMatrixAt(i,ZERO);I.setColorAt(i,new THREE.Color('#fff'))}I.count=0;W.scene.add(I);return{I,n,k:0}};
    const S=(r,x={})=>new THREE.MeshStandardMaterial({roughness:r,...x});
    this.tyre=pool(new THREE.TorusGeometry(.205,.095,8,16),S(.85),176);this.rock=pool(new THREE.DodecahedronGeometry(1,0),new THREE.MeshStandardMaterial({roughness:.95,map:W.mats.rubble.map}),160);this.bale=pool(new THREE.BoxGeometry(1.2,.46,.55),S(1),40);
    this.chip=pool(new THREE.BoxGeometry(1,1,1),S(.45),420);this.chips=[];this.spark=pool(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:new THREE.Color(9,4.2,1.1)}),110,false);this.sparks=[];
    this.halo=W.halo;this.h0=W.halo&&W.halo.attributes.position.array.slice()}
  take(P){const i=P.k;P.k=(i+1)%P.n;P.I.count=Math.max(P.I.count,i+1);return i}
  chipsAt(x,y,z,vx,vz,bits,gain=1){const R=this.R;for(const[col,n,s]of bits)for(let i=0;i<n*gain;i++){const k=this.take(this.chip),a=s*R.r(.4,1.3);this.chip.I.setColorAt(k,new THREE.Color(col));this.chips[k]={p:V(x+R.r(-.4,.4),y+R.r(-.2,.7),z+R.r(-.4,.4)),v:V(vx*R.r(.2,1.0)+R.r(-3,3),R.r(1,5.5),vz*R.r(.2,1.0)+R.r(-3,3)),r:V(R.r(-1,1),R.r(-1,1),R.r(-1,1)).normalize(),a:R.r(0,6),w:R.r(-16,16),s:V(a,a*R.r(.12,.5),a*R.r(.4,1)),on:true}}if(this.chip.I.instanceColor)this.chip.I.instanceColor.needsUpdate=true}
  sparksAt(x,y,z,vx,vz,n){const R=this.R;for(let i=0;i<n;i++){const k=this.take(this.spark);this.sparks[k]={p:V(x,y,z),v:V(vx*R.r(.3,.9)+R.r(-2.6,2.6),R.r(.3,4),vz*R.r(.3,.9)+R.r(-2.6,2.6)),t:R.r(.18,.55)}}}
  loose(o,c,J,r){ // turn a standing prop into a tumbling one
    const K=o.K,R=this.R,s=o.sc;o.alive=false;const vx=c.vx,vz=c.vz,sp=Math.hypot(vx,vz);
    for(const[I,i,m]of o.parts)if(K.burst||m===K.hide){I.setMatrixAt(i,ZERO);I.instanceMatrix.needsUpdate=true}
    if(K.dim)this.W.dim?.(o.x,o.z,K.dim);if(o.k==='lamp'&&this.halo){const a=this.halo.attributes.position;for(let i=0;i<a.count;i++)if(Math.hypot(a.getX(i)-o.x,a.getZ(i)-o.z)<2.2)a.setY(i,-99);a.needsUpdate=true}
    if(K.burst==='rock')this.tumble(o,c,r,sp);else if(K.burst){const P=this[K.burst],ty=K.burst==='tyre';const n=ty?16:4;for(let i=0;i<n;i++){const u=ty?-.9+(i%4)*.6:(i%2?.63:-.63),y=ty?.1+(i>>2)*.19:.24+(i>>1)*.47;const k=this.take(P),q=new THREE.Quaternion().setFromEuler(ty?new THREE.Euler(Math.PI/2,0,0):new THREE.Euler(0,o.yaw,0));P.I.setColorAt(k,new THREE.Color(ty?((i%4)%2?['#c8102e','#1c4fa0','#e8e4d8'][o.parts.length?this.items.indexOf(o)%3:0]:'#19191b'):['#c9a552','#b8923f'][i%2]));P.I.instanceColor.needsUpdate=true;
        const p=V(o.x+u*o.cx,o.y+y+.02,o.z-u*o.sx);const he=ty?V(.24,.24,.095):V(.6,.23,.275);const old=this.bodies.findIndex(b=>b.parts[0]&&b.parts[0][0]===P.I&&b.parts[0][1]===k);if(old>=0)this.bodies.splice(old,1);const b=new Body(p,q,he,ty?9:22,null,V(),[[P.I,k]]);const near=1-Math.min(1,Math.hypot(p.x-c.p.x-r.x,p.z-c.p.z-r.z)/1.9);const g=(.12+.75*near)*R.r(.7,1.15);b.v.set(vx*g+R.r(-1,1),sp*.12*near*R.r(.4,1.4)+.4,vz*g+R.r(-1,1));b.w.set(R.r(-6,6),R.r(-4,4),R.r(-6,6)).multiplyScalar(near+.1);b.write();this.bodies.push(b)}}
    else{const com=V(0,K.hy,0);const b=new Body(V(o.x,o.y+K.hy*s+.03,o.z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),o.yaw),V((K.bx||K.hx)*s,K.hy*s,Math.max(K.hz,.05)*s),K.m,o.M,com,o.parts.filter(p=>p[2]!==K.hide));
      for(const[I]of b.parts)if(!I.userData.wide){I.userData.wide=1;I.boundingSphere.radius+=45}
      const cy=o.y+.48;b.hit(V(J.x,K.m*Math.min(2.2,sp*.09),J.z),V(cl(c.p.x+r.x-o.x,-1,1)*.6,cy-b.p.y,cl(c.p.z+r.z-o.z,-1,1)*.6));b.idx=this.T.near(o.x,o.z).i;this.bodies.push(b)}
    this.chipsAt(o.x,o.y+Math.min(K.hy,1),o.z,vx,vz,K.bits,cl(sp/16,.4,1.2))}
  // a dry stone wall comes apart stone by stone
  tumble(o,c,r,sp){const R=this.R,P=this.rock;for(let i=0;i<20;i++){const u=R.r(-1.1,1.1),y=R.r(.1,1.05),k=this.take(P),he=V(R.r(.10,.19),R.r(.07,.12),R.r(.10,.17)),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(R.r(-.4,.4),R.r(0,6),R.r(-.4,.4)));P.I.setColorAt(k,new THREE.Color().setHSL(R.r(.09,.14),R.r(.04,.14),R.r(.62,.85)));P.I.instanceColor.needsUpdate=true;const p=V(o.x+u*o.cx,o.y+y,o.z-u*o.sx),old=this.bodies.findIndex(b=>b.parts[0]&&b.parts[0][0]===P.I&&b.parts[0][1]===k);if(old>=0)this.bodies.splice(old,1);const b=new Body(p,q,he,22,null,V(),[[P.I,k]]);b.sc=he;const near=1-Math.min(1,Math.hypot(p.x-c.p.x-r.x,p.z-c.p.z-r.z)/1.8),g=(.10+.62*near)*R.r(.6,1.1);b.v.set(c.vx*g+R.r(-1,1),sp*.10*near*R.r(.4,1.4)+.4,c.vz*g+R.r(-1,1));b.w.set(R.r(-5,5),R.r(-5,5),R.r(-5,5));b.write();this.bodies.push(b)}}
  // resolve one car against everything near it. hurt(car,{f,r},{nx,nz},dv,prop) is called for each knock
  car(c,hurt,snd){const T=this.T,b0=Math.floor(c.idx/this.cell);for(let q=-2;q<=2;q++)for(const o of this.grid[(b0+q+this.nb)%this.nb]){if(!o.alive)continue;const dx=c.p.x-o.x,dz=c.p.z-o.z;if(dx*dx+dz*dz>(2.6+Math.max(o.hx,o.hz))**2)continue;const h=overlap(c,o);if(!h)continue;
      const K=o.K;if(K.soft){if(!o.used){o.used=1;this.chipsAt(o.x,o.y+.3,o.z,c.vx*.5,c.vz*.5,K.bits)}const e=typeof K.soft==='number'&&K.soft<1?K.soft:.985;c.vx*=e;c.vz*=e;if(e<.97&&c.speed>8&&this.R()<.25)this.chipsAt(c.p.x,c.p.y+.6,c.p.z,c.vx*.5,c.vz*.5,K.bits,.18);continue}
      const s=Math.sin(c.yaw),k=Math.cos(c.yaw),rx=s*h.f-k*h.r,rz=k*h.f+s*h.r;const vn=-(c.vx*h.nx+c.vz*h.nz);
      const mc=c.m.kg;if(vn>K.at||(K.at===0)){const v=Math.max(vn,0),j=v*mc*K.m/(mc+K.m)*1.12;c.vx+=h.nx*j/mc;c.vz+=h.nz*j/mc;const e=K.at?.9:.985;c.vx*=e;c.vz*=e;c.yr=cl((c.yr||0)+(rz*h.nx-rx*h.nz)*j/mc*.22,-2.4,2.4);this.loose(o,c,{x:-h.nx*j,z:-h.nz*j},{x:rx,z:rz});this.count++;if(c.player)this.mine++;hurt(c,h,j/mc+(K.at?v*.05:.15),o);continue}
      // immovable, or not hit hard enough to give way
      c.p.x+=h.nx*h.pen;c.p.z+=h.nz*h.pen;if(vn>0){const J=vn*1.22;c.vx+=h.nx*J;c.vz+=h.nz*J;c.vx*=.93;c.vz*=.93;c.yr=cl((c.yr||0)+(rz*h.nx-rx*h.nz)*J*.20,-3,3);if(vn>2.5&&o.K.bits)this.chipsAt(c.p.x+rx,c.p.y+.7,c.p.z+rz,c.vx,c.vz,K.bits,cl(vn/14,.15,1));hurt(c,h,J,o)}}
    // shove things already lying about
    const s=Math.sin(c.yaw),k=Math.cos(c.yaw);for(const b of this.bodies){const dx=b.p.x-c.p.x,dz=b.p.z-c.p.z;if(dx*dx+dz*dz>30||c.speed<1||b.p.y>c.p.y+1.7)continue;const L=b.he.y>1?[-.8,-.4,0,.4,.8]:[0];for(const t of L){const r=V(0,b.he.y*t,0).applyQuaternion(b.q),x=dx+r.x,z=dz+r.z,f=x*s+z*k,l=-x*k+z*s;if(Math.abs(f)>c.hl+.15||Math.abs(l)>c.hw+.15||b.p.y+r.y>c.p.y+1.2)continue;const g=l>0?1:-1;const tx=c.vx*1.02+(-k*g)*3.2,tz=c.vz*1.02+s*g*3.2;const e=b.m*.35/L.length;b.hit(V((tx-b.v.x)*e,b.v.y<1.2?b.m*.5/L.length:0,(tz-b.v.z)*e),r);if(b.m>60){c.vx*=.996;c.vz*=.996}}}}
  // is there anything standing at this spot?
  solid(x,z,r){const n=this.T.near(x,z),b0=Math.floor(n.i/this.cell);for(let q=-1;q<=1;q++)for(const o of this.grid[(b0+q+this.nb)%this.nb]){if(!o.alive||o.K.soft)continue;const dx=x-o.x,dz=z-o.z;if(Math.abs(dx*o.cx-dz*o.sx)<o.hx+r&&Math.abs(dx*o.sx+dz*o.cx)<o.hz+r)return true}return false}
  step(dt){const T=this.T;for(const b of this.bodies)if(b.on)b.step(dt,T);if(this.bodies.length>260)this.bodies.splice(0,this.bodies.length-260);
    let any=0;this.chips.forEach((c,i)=>{if(!c||!c.on)return;any=1;c.v.y-=9.81*dt;c.p.addScaledVector(c.v,dt);c.a+=c.w*dt;const g=T.h(c.p.x,c.p.z)+.02;if(c.p.y<g){c.p.y=g;if(Math.abs(c.v.y)<1.1){c.on=false;c.r.set(0,1,0)}c.v.y*=-.32;c.v.x*=.6;c.v.z*=.6;c.w*=.5}m1.compose(c.p,q1.setFromAxisAngle(c.r,c.a),c.s);this.chip.I.setMatrixAt(i,m1)});if(any)this.chip.I.instanceMatrix.needsUpdate=true;
    any=0;this.sparks.forEach((c,i)=>{if(!c)return;any=1;c.t-=dt;if(c.t<=0){this.spark.I.setMatrixAt(i,ZERO);this.sparks[i]=null;return}c.v.y-=9.81*dt;c.p.addScaledVector(c.v,dt);const l=c.v.length();m1.compose(c.p,q1.setFromUnitVectors(V(0,0,1),v2.copy(c.v).multiplyScalar(1/l)),v1.set(.012,.012,.03+l*.018));this.spark.I.setMatrixAt(i,m1)});if(any)this.spark.I.instanceMatrix.needsUpdate=true}
  reset(){this.count=this.mine=0;for(const o of this.items){if(o.alive===false||o.used){for(const[I,i]of o.parts){I.setMatrixAt(i,o.M);I.instanceMatrix.needsUpdate=true}}o.alive=true;o.used=0}this.bodies=[];this.chips=[];this.sparks=[];for(const P of[this.tyre,this.bale,this.rock,this.chip,this.spark]){P.I.count=0;P.k=0}if(this.halo){this.halo.attributes.position.array.set(this.h0);this.halo.attributes.position.needsUpdate=true}this.W.undim?.()}
}
