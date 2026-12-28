// The two people in the player's car: a driver whose hands stay on the wheel, and a passenger whose hair blows about and who has plenty to say when he crashes.
import * as THREE from 'three';
import D from './riderdata.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),QI=()=>new THREE.Quaternion(),cl=(v,a,b)=>v<a?a:v>b?b:v,damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)),NB=22,PAR=D.par;
const bin=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const [PEL,SP,SP1,SP2,NECK,HEAD]=[0,1,2,3,4,5],ARM={1:[7,8,9],[-1]:[11,12,13]},LEG={1:[14,15,16],[-1]:[18,19,20]}; // side 1 is the left of the body, +x
let TEX,GEO,CLIP,loading;
export const ridersReady=()=>loading||(loading=(async()=>{const L=new THREE.TextureLoader();const[c,n]=await Promise.all([L.loadAsync('tex/riders.webp'),L.loadAsync('tex/riders-n.webp')]);for(const t of[c,n]){t.flipY=false;t.anisotropy=8}c.colorSpace=THREE.SRGBColorSpace;TEX={c,n};
  CLIP=Object.fromEntries(Object.entries(D.clips).map(([k,o])=>[k,{n:o.n,q:Float32Array.from(bin(o.q,Int16Array),v=>v/32767)}]));
  GEO=Object.fromEntries(Object.entries(D.who).map(([k,o])=>{const g=new THREE.BufferGeometry(),A=(n,a,s,norm)=>g.setAttribute(n,new THREE.BufferAttribute(a,s,norm));A('position',Float32Array.from(bin(o.p,Int16Array),v=>v/1e4),3);A('normal',Float32Array.from(bin(o.n,Int8Array),v=>v/127),3);A('uv',bin(o.u,Uint16Array),2,true);A('skinIndex',bin(o.b,Uint8Array),4);A('skinWeight',bin(o.w,Uint8Array),4,true);g.setIndex(new THREE.BufferAttribute(bin(o.i,Uint16Array),1));
    if(o.morph){const ix=bin(o.morph.i,Uint16Array),d=bin(o.morph.d,Int16Array),N=g.attributes.position.count,m=ix.length;g.morphTargetsRelative=true;g.morphAttributes.position=o.morph.names.map((nm,q)=>{const a=new Float32Array(N*3);ix.forEach((v,i)=>{for(let c=0;c<3;c++)a[v*3+c]=d[(q*m+i)*3+c]/1e5});const t=new THREE.BufferAttribute(a,3);t.name=nm;return t})}
    return[k,g]}))})());
const _q=QI(),_r=QI(),_a=V(),_b=V(),_c=V(),_d=V(),_e=V(),_m=new THREE.Matrix4(),UP=V(0,1,0);
const mat=()=>Object.assign(new THREE.MeshStandardMaterial({map:TEX.c,normalMap:TEX.n,normalScale:new THREE.Vector2(.8,-.8),roughness:.78,alphaTest:.42,alphaToCoverage:true,side:THREE.DoubleSide,envMapIntensity:.95}),{onBeforeCompile(s){s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(vMapUv.x>.6667)normal=normalize(vNormal);')},customProgramCacheKey:()=>'rider'});
class Body{
  constructor(who){const o=this.o=D.who[who];this.jp=o.jp.map(a=>V(...a));this.jq=o.jq.map(a=>QI().set(...a));this.off=this.jp.map((p,i)=>PAR[i]<0?V():p.clone().sub(this.jp[PAR[i]]).applyQuaternion(this.jq[PAR[i]].clone().invert()));
    this.lq=Array.from({length:NB},QI);this.wq=Array.from({length:NB},QI);this.wp=Array.from({length:NB},()=>V());this.hip=V();
    const inv=this.jp.map((p,i)=>new THREE.Matrix4().compose(p,this.jq[i],V(1,1,1)).invert());this.inv=inv;const bones=this.bones=this.jp.map(()=>new THREE.Bone());bones.forEach((b,i)=>{if(PAR[i]>=0)bones[PAR[i]].add(b)});
    const m=this.mesh=new THREE.SkinnedMesh(GEO[who],mat());m.add(bones[0]);m.bind(new THREE.Skeleton(bones,inv),new THREE.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true}
  sample(c,f,w=1,from=0,to=NB){const n=c.n,L=n-8;f=((f%L)+L)%L;const i=Math.floor(f),k=f-i,a=i*88,b=(i+1)*88;for(let j=from;j<to;j++){_q.fromArray(c.q,a+j*4).slerp(_r.fromArray(c.q,b+j*4),k);
      if(i<8){_r.fromArray(c.q,(L+i)*88+j*4);_q.slerp(_r,1-(i+k)/8)}if(w>=1)this.lq[j].copy(_q);else this.lq[j].slerp(_q,w)}}
  fk(from=0){for(let i=from;i<NB;i++){const p=PAR[i];if(p<0){this.wq[i].copy(this.lq[i]).normalize();this.wp[i].copy(this.hip)}else{this.wq[i].multiplyQuaternions(this.wq[p],this.lq[i]).normalize();this.wp[i].copy(this.off[i]).applyQuaternion(this.wq[p]).add(this.wp[p])}}}
  // turn a bone, and all it carries, by a rotation given in the car's own axes
  turn(i,q){_q.multiplyQuaternions(q,this.wq[i]);this.world(i,_q)}
  world(i,q){const p=PAR[i];if(p<0)this.lq[i].copy(q);else this.lq[i].copy(this.wq[p]).invert().multiply(q);this.fk(i)}
  axis(i,x,y,z,a){this.turn(i,new THREE.Quaternion().setFromAxisAngle(_e.set(x,y,z).normalize(),a))}
  // reach: bend the middle joint so the end lands on t, with the joint pointing towards the pole
  reach([a,b,c],t,pole){const A=this.wp[a].clone(),l1=this.wp[b].distanceTo(A),l2=this.wp[c].distanceTo(this.wp[b]),d=_d.copy(t).sub(A),L=cl(d.length(),Math.abs(l1-l2)+.02,(l1+l2)*.996);d.normalize();const x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),s=_c.copy(pole).addScaledVector(d,-pole.dot(d)).normalize();const el=A.clone().addScaledVector(d,x).addScaledVector(s,h),end=A.clone().addScaledVector(d,L);
    const q=QI().setFromUnitVectors(_a.copy(this.wp[b]).sub(A).normalize(),_b.copy(el).sub(A).normalize());this.turn(a,q);q.setFromUnitVectors(_a.copy(this.wp[c]).sub(this.wp[b]).normalize(),_b.copy(end).sub(this.wp[b]).normalize());this.turn(b,q)}
  // set a hand by where its fingers point (f) and which way the palm faces (n)
  hand(s,f,n){const P=this.o.palm[s>0?'L':'R'],B=(d,m)=>{const x=d.clone().normalize(),y=m.clone().addScaledVector(x,-m.dot(x)).normalize();return new THREE.Matrix4().makeBasis(x,y,V().crossVectors(x,y))};const R=B(f,n).multiply(B(V(...P.d),V(...P.n)).transpose());this.world(ARM[s][2],QI().setFromRotationMatrix(R).multiply(this.jq[ARM[s][2]]))}
  // where a point of the resting model is now
  now(p,i,out){return out.copy(p).applyMatrix4(this.inv[i]).applyQuaternion(this.wq[i]).add(this.wp[i])}
  push(){this.bones.forEach((b,i)=>{b.quaternion.copy(this.lq[i]);b.position.copy(i?this.off[i]:this.hip)})}
}
const SEG=8,LOCK=.050;
class Hair{
  constructor(body){this.b=body;const o=body.o,n=this.n=o.roots.length;this.R=o.roots.map(r=>V(r[0],r[1],r[2]));this.N=o.roots.map(r=>V(r[3],r[4],r[5]));this.c=V(...o.skull);let s=5;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
    this.len=this.R.map(()=>.80+rnd()*.32);this.ph=this.R.map(()=>rnd()*6.28);this.P=new Float32Array(n*SEG*3);this.O=new Float32Array(n*SEG*3);this.fresh=true;
    const g=this.g=new THREE.BufferGeometry(),vn=n*SEG*2;this.vp=new THREE.BufferAttribute(new Float32Array(vn*3),3).setUsage(THREE.DynamicDrawUsage);this.vn=new THREE.BufferAttribute(new Float32Array(vn*3),3).setUsage(THREE.DynamicDrawUsage);const uv=new Float32Array(vn*2),I=[];for(let i=0;i<n;i++){const lock=i%4;for(let j=0;j<SEG;j++){const k=(i*SEG+j)*2,v=j/(SEG-1);for(let e=0;e<2;e++){uv[(k+e)*2]=(2+(lock+.06+e*.88)/4)/3;uv[(k+e)*2+1]=(.004+v*.988)/2}if(j<SEG-1)I.push(k,k+1,k+2,k+1,k+3,k+2)}}
    g.setAttribute('position',this.vp);g.setAttribute('normal',this.vn);g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(I);const m=new THREE.MeshStandardMaterial({map:TEX.c,color:new THREE.Color(1.42,1.26,1.06),roughness:.46,alphaTest:.36,alphaToCoverage:true,side:THREE.DoubleSide,envMapIntensity:.8});
    // both faces of a lock are lit as the same soft mass, or it looks like torn paper
    m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);nonPerturbedNormal=normal;')};m.customProgramCacheKey=()=>'hair';this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.castShadow=true;this.mesh.receiveShadow=false}
  // wind and pull are in the car's own axes
  step(dt,wind,pull,t){const{P,O,b,n}=this,c=b.now(this.c,HEAD,V()),q=b.wq[HEAD].clone().multiply(b.jq[HEAD].clone().invert()),r=V(),nn=V(),d=V(),down=V(0,-1,-.42).applyQuaternion(q).normalize(),iq=q.clone().invert(),h=1/60,N=cl(Math.round(dt/h),1,3),ws=wind.length();const sh=b.wp[SP2],shY=sh.y+.115;
    for(let it=0;it<N;it++){const tt=t-(N-1-it)*h;for(let i=0;i<n;i++){const L=LOCK*this.len[i];b.now(this.R[i],HEAD,r);nn.copy(this.N[i]).applyQuaternion(q);d.copy(down).addScaledVector(nn,.12-down.dot(nn)).normalize();const a=i*SEG*3;P[a]=r.x-nn.x*.004;P[a+1]=r.y-nn.y*.004;P[a+2]=r.z-nn.z*.004;P[a+3]=r.x+d.x*L*.8+nn.x*.004;P[a+4]=r.y+d.y*L*.8+nn.y*.004;P[a+5]=r.z+d.z*L*.8+nn.z*.004;
        if(this.fresh)for(let j=2;j<SEG;j++){P[a+j*3]=P[a+j*3-3]+d.x*L*.4;P[a+j*3+1]=P[a+j*3-2]-L*.9;P[a+j*3+2]=P[a+j*3-1]+d.z*L*.4;for(let k=0;k<3;k++)O[a+j*3+k]=P[a+j*3+k]}
        const p=this.ph[i];
        for(let j=2;j<SEG;j++){const k=a+j*3,f=j/SEG;const vx=(P[k]-O[k])/h,vy=(P[k+1]-O[k+1])/h,vz=(P[k+2]-O[k+2])/h;
          // gusts roll down each lock at their own pace, so it whips rather than sways as one
          const g1=Math.sin(tt*9.1+p-j*.8)+.6*Math.sin(tt*17.3+p*2.1-j*1.3),g2=Math.sin(tt*7.7+p*1.7-j*.7)+.6*Math.sin(tt*21.1+p*.6-j*1.1);const wx=wind.x+ws*.34*g1*f,wy=wind.y+ws*.30*g2*f+ws*.10,wz=wind.z*(.8+.25*Math.sin(tt*5.3+p));const kd=5.2;
          O[k]=P[k];O[k+1]=P[k+1];O[k+2]=P[k+2];P[k]+=cl(vx*.965+(pull.x+(wx-vx)*kd)*h,-9,9)*h;P[k+1]+=cl(vy*.965+(pull.y-9.8+(wy-vy)*kd)*h,-9,9)*h;P[k+2]+=cl(vz*.965+(pull.z+(wz-vz)*kd)*h,-9,9)*h}
        for(let w=0;w<3;w++)for(let j=2;j<SEG;j++){const k=a+j*3,m=k-3;let x=P[k]-P[m],y=P[k+1]-P[m+1],z=P[k+2]-P[m+2],l=Math.hypot(x,y,z)||1e-4,e=(l-L)/l;const s=j===2?1:.72;P[k]-=x*e*s;P[k+1]-=y*e*s;P[k+2]-=z*e*s;if(j>2){P[m]+=x*e*(1-s);P[m+1]+=y*e*(1-s);P[m+2]+=z*e*(1-s)}
          // keep out of the head (an egg), the neck and the shoulders, and tucked back off the face
          d.set(P[k]-c.x,P[k+1]-c.y,P[k+2]-c.z).applyQuaternion(iq);const ex=d.x/.094,ey=(d.y+.02)/.128,ez=(d.z+.028)/.122,q2=ex*ex+ey*ey+ez*ez;const face=d.y<.055&&d.y>-.24&&d.z>-.02;if(q2<1||face){if(q2<1){const u=1/Math.sqrt(q2||1e-4);d.set(ex*u*.094,ey*u*.128-.02,ez*u*.122-.028)}if(face)d.z+=(-.02-d.z)*.22;d.applyQuaternion(q);P[k]=c.x+d.x;P[k+1]=c.y+d.y;P[k+2]=c.z+d.z}
          const dx=P[k]-sh.x,dz=P[k+2]-sh.z,top=shY-Math.abs(dx)*.32;if(P[k+1]<top&&P[k+1]>top-.12&&Math.abs(dx)<.2&&Math.abs(dz)<.13)P[k+1]=top}}this.fresh=false}
    const A=this.vp.array,B=this.vn.array,t0=V(),w=V(),o=V();for(let i=0;i<n;i++)for(let j=0;j<SEG;j++){const k=(i*SEG+j)*3,u=j?k-3:k,v=j<SEG-1?k+3:k;t0.set(P[v]-P[u],P[v+1]-P[u+1],P[v+2]-P[u+2]).normalize();o.set(P[k]-c.x,P[k+1]-c.y,P[k+2]-c.z);w.crossVectors(t0,o).normalize();if(j){const z=((i*SEG+j-1)*2)*3;if(w.x*(A[z+3]-A[z])+w.y*(A[z+4]-A[z+1])+w.z*(A[z+5]-A[z+2])<0)w.negate()}else if(w.x*o.z-w.z*o.x<0)w.negate();
      const W=.0195-.004*j/SEG;const m=(i*SEG+j)*6;o.normalize();nn.crossVectors(w,t0);if(nn.dot(o)<0)nn.negate();nn.multiplyScalar(.35).addScaledVector(o,1).normalize();for(let e=0;e<2;e++){const s=e?W:-W;A[m+e*3]=P[k]+w.x*s;A[m+e*3+1]=P[k+1]+w.y*s;A[m+e*3+2]=P[k+2]+w.z*s;B[m+e*3]=nn.x+w.x*(e?.2:-.2);B[m+e*3+1]=nn.y+w.y*(e?.2:-.2);B[m+e*3+2]=nn.z+w.z*(e?.2:-.2)}}
    this.vp.needsUpdate=this.vn.needsUpdate=true}
}
const MOODS=['head','fist','glare'];
export class Crew{
  // wheel: {m: steering wheel position without its turn, r: rim radius}. open: no roof, so the wind gets in
  constructor(car,{open=false}={}){this.ud=car.userData;this.open=open;this.g=new THREE.Group();this.ud.shell.add(this.g);this.him=new Body('him');this.her=new Body('her');this.hair=new Hair(this.her);this.g.add(this.him.mesh,this.her.mesh,this.hair.mesh);for(const m of[this.him.mesh,this.her.mesh,this.hair.mesh])m.userData.caster=true;
    this.t=0;this.a=0;this.anger=0;this.hot=0;this.wf=this.wh=0;this.mood='glare';this.brace=0;this.quiet=0;this.blinkT=2;this.look=0;this.steer=0;this.vx=0;this.e={...Object.fromEntries(D.who.her.morph.names.map(n=>[n,0]))};const e=this.ud.eye;this.seat(this.him,'drive',V(e[0],e[1]+(open?.03:0),e[2]+(open?.08:0)),.17);this.seat(this.her,'calm',V(-e[0],e[1]+(open?.035:-.035),e[2]+(open?.11:0)),.20);this.ud.crew=this;this.step(1/60,null)}
  seat(b,clip,eye,lean){b.lean=lean;b.hip.set(0,0,0);b.sample(CLIP[clip],0);this.sit(b);const h=b.now(V(...b.o.eye),HEAD,V());b.hip.copy(eye).sub(h)}
  // lean back into the seat, then hold the head level
  sit(b){b.fk();b.axis(PEL,1,0,0,-b.lean);b.axis(NECK,1,0,0,b.lean*.55);b.axis(HEAD,1,0,0,b.lean*.35)}
  legs(b,z,y){for(const s of[1,-1]){const h=b.wp[LEG[s][0]];b.reach(LEG[s],V(h.x+s*.035,h.y+y,h.z+z),V(s*.25,1,.1))}}
  // his own head would fill the view from the driver's seat
  inside(on){this.in=on;this.him.bones[HEAD].scale.setScalar(on?1e-3:1)}
  // v: how hard, kind: 'person' or anything else
  crash(v,person){const big=v>4.5||person;if(v<1.6&&!person)return;this.brace=Math.max(this.brace,cl(v*.09,.25,1));if(this.quiet>0&&!(person&&this.quiet<2.2))return;this.anger++;this.hot=Math.min(9,(big?5.5:3.2)+this.anger*.35);// never the same twice running; a real shunt or a person hit always gets more than a look
    const L=MOODS.filter(k=>k!==this.mood&&!(big&&k==='glare'));this.mood=L[Math.floor(Math.random()*L.length)];this.quiet=3.4}
  calm(){this.anger=this.hot=this.a=this.wf=this.wh=this.quiet=0}
  step(dt,m){dt=Math.min(dt,.1);this.t+=dt;const t=this.t,{him,her,e}=this,sp=m?m.speed:0,fwd=m?m.vx*Math.sin(m.yaw)+m.vz*Math.cos(m.yaw):0,side=m?cl((m.w||0)*fwd,-14,14):0,ax=m?cl(m.ax||0,-18,12):0;
    this.gx=damp(this.gx||0,side,5,dt);this.gz=damp(this.gz||0,ax,5,dt);this.steer=damp(this.steer,m?m.steer:0,16,dt);this.brace=damp(this.brace,0,3.2,dt);this.hot=Math.max(0,this.hot-dt);this.quiet=Math.max(0,this.quiet-dt);if(m&&m.speed>9&&!this.hot)this.anger=Math.max(0,this.anger-dt*.04);
    const act=this.hot>1.4;this.wf=damp(this.wf,act&&this.mood==='fist'?1:0,act?7:3,dt);this.wh=damp(this.wh,act&&this.mood==='head'?1:0,act?6:3,dt);const wf=this.wf,wh=this.wh;
    this.a=damp(this.a,this.hot>1.4?1:this.hot>0?.25:0,this.hot>1.4?6:1.8,dt);const a=this.a;
    // ---- him: eyes on the road, hands on the wheel
    him.sample(CLIP.drive,t*D.fps);this.sit(him);him.axis(SP,0,0,1,this.gx*.0045);him.axis(SP1,1,0,0,-this.gz*.004+this.brace*.16);him.axis(NECK,0,1,0,-this.steer*.28);him.axis(NECK,0,0,1,-this.gx*.006);him.axis(HEAD,0,1,0,-this.steer*.16-a*.10*Math.max(0,Math.sin(t*1.3)));this.legs(him,.80,-.10);
    const W=this.ud.wheel;if(W){const g=cl(this.steer*1.9,-1.05,1.05),M=_m.copy(W.m),X=V(),Y=V(),Z=V(),O=V().setFromMatrixPosition(M);M.extractBasis(X,Y,Z);const c=Math.cos(g),s0=Math.sin(g);for(const s of[1,-1]){const out=X.clone().multiplyScalar(s*c).addScaledVector(Y,s*s0),up=X.clone().multiplyScalar(-s0).addScaledVector(Y,c),rim=O.clone().addScaledVector(out,W.r*.985).addScaledVector(up,W.r*.17);const f=Z.clone().multiplyScalar(.88).addScaledVector(up,.34).addScaledVector(out,-.12).normalize(),wr=rim.clone().addScaledVector(f,-.088).addScaledVector(out,.030);
        him.reach(ARM[s],wr,V(s*.75,-1,-.15));him.hand(s,f,out.clone().negate())}}
    // ---- her
    her.sample(CLIP.calm,t*D.fps*.9);const lk=cl(Math.sin(t*.23)*3-1.9,0,1);if(lk>0)her.sample(CLIP.look,t*D.fps*.8,lk,NECK,HEAD+1);this.sit(her);her.axis(SP,0,0,1,this.gx*.006);her.axis(SP1,1,0,0,-this.gz*.006+this.brace*.34);her.axis(NECK,1,0,0,this.brace*.30);
    // rounds on him: he is on her right
    const T=a*(1-.45*wh);her.axis(SP,0,1,0,-T*.16);her.axis(SP2,0,1,0,-T*.20);her.axis(NECK,0,1,0,-T*.42);her.axis(HEAD,0,1,0,-T*.40+wh*.40*Math.sin(t*9.5));her.axis(HEAD,1,0,0,a*.07+wh*.10+wf*.05*Math.sin(t*20));this.legs(her,.76,-.12);
    for(const s of[1,-1]){const[h,k]=[her.wp[LEG[s][0]],her.wp[LEG[s][1]]],lap=h.clone().lerp(k,.60);lap.y+=.085;lap.x-=s*.02;const hi=s>0?this.wave||0:0,up=s<0?wf*wf*(3-2*wf):hi*hi*(3-2*hi);let p=lap;if(up>.001){const S=her.wp[ARM[s][0]],k=Math.sin(t*(s<0?20:7));p=lap.lerp(s<0?V(S.x-.02,S.y+.23+.04*k,S.z+.20+.05*k):V(S.x+.15+.10*k,S.y+.42,S.z+.10),up)}her.reach(ARM[s],p,V(s*.9,-.6,-.5));if(s<0||hi<.001)her.hand(s,V(-s*.35*(1-up),-.10+1.1*up,1-.75*up).normalize(),V(-up*.35,-1+up,-.05-up).normalize());else her.hand(s,V(-.35*(1-up)+.30*up*Math.sin(t*7),-.10+1.1*up,1-.95*up).normalize(),V(up*.35,-1+up,-.05+up).normalize())}
    // face
    if((this.blinkT-=dt)<0)this.blinkT=1.6+Math.random()*3.4;const f=Math.max(0,1-Math.abs(this.blinkT-.09)/.09);const go=(k,v,r=14)=>e[k]=damp(e[k],v,r,dt);go('cross',Math.min(1,a*1.2));go('open',wf*.22);go('ooh',0);go('fist',wf,10);go('smile',(1-a)*(.35+.25*Math.sin(t*.31)));go('shock',this.brace>.3?1:0,18);e.blink=f*(1-e.shock);
    D.who.her.morph.names.forEach((n,i)=>her.mesh.morphTargetInfluences[i]=e[n]);
    him.push();her.push();const hd=him.bones[HEAD];hd.scale.setScalar(this.in?1e-3:1);
    // air spills over the screen and curls forward behind it, so even a steady speed is a gale back here
    const v=Math.max(0,fwd),k=this.open?1:.10;this.hair.step(dt,_a.set(this.gx*.05+Math.sin(t*2.3)*v*.03*k,v*.05*k,-v*.21*k).clone(),V(this.gx*.5,0,-ax*.55-this.brace*0),t)}
}
