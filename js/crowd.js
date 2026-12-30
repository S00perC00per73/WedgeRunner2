// The people: 16 real-looking spectators, instanced and animated on the graphics card. Anyone the action reaches
// (running clear, crossing, knocked over, getting back up) is posed here on the processor instead.
import * as THREE from 'three';
import D from './crowddata.js';
import {rng} from './tex.js';
const NB=D.bones,PAR=D.par,LIVE=72,cl=(v,a,b)=>v<a?a:v>b?b:v,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const bin=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const CLIP=D.clips,CHEER=['cheer_01','cheer_03','cheer_04','cheer_05'],CLAP=['claphands_01','claphands_02'],IDLE=['idle_neutral_01','idle_neutral_02','idle_look_around_01'],TALK=['gestic_talk_excited_01','gestic_talk_neutral_01'];
// people whose top can be recoloured, with that top's own brightness
const TOP={Female_Adult_01:.21,Female_Adult_02:.61,Female_Adult_08:.27,Female_Adult_15:.09,Male_Adult_08:.42,Male_Adult_14:.24};
const DYE=['#b3202c','#1f4f96','#e9e4d6','#2f6b46','#d9a32b','#6d3b78','#7fa9c9','#23262d','#c96a3a','#9a9a96'].map(c=>new THREE.Color(c));
// ---- rotations of every bone relative to the resting body, for each gender's clips
const qm=(o,oi,a,ai,b,bi)=>{const x=a[ai],y=a[ai+1],z=a[ai+2],w=a[ai+3],X=b[bi],Y=b[bi+1],Z=b[bi+2],W=b[bi+3];o[oi]=w*X+x*W+y*Z-z*Y;o[oi+1]=w*Y-x*Z+y*W+z*X;o[oi+2]=w*Z+x*Y-y*X+z*W;o[oi+3]=w*W-x*X-y*Y-z*Z};
const qv=(o,q,i,x,y,z)=>{const a=q[i],b=q[i+1],c=q[i+2],w=q[i+3],u=2*(b*z-c*y),v=2*(c*x-a*z),t=2*(a*y-b*x);o[0]=x+w*u+b*t-c*v;o[1]=y+w*v+c*u-a*t;o[2]=z+w*t+a*v-b*u;return o};
let WHO,tex,atlas,normals,geos,mats;
const tmp=[0,0,0];
// write the 22 joint matrices (3 rows each) for body w, from rotations q and hip position p
function fk(w,q,qo,p,out,oo,J){const jp=w.jp,P=fk.P;for(let b=0;b<NB;b++){const k=b*3,u=PAR[b];if(u<0){P[0]=p[0];P[1]=p[1];P[2]=p[2]}else{qv(tmp,q,qo+u*4,jp[k]-jp[u*3],jp[k+1]-jp[u*3+1],jp[k+2]-jp[u*3+2]);P[k]=P[u*3]+tmp[0];P[k+1]=P[u*3+1]+tmp[1];P[k+2]=P[u*3+2]+tmp[2]}
    if(out){const i=qo+b*4,x=q[i],y=q[i+1],z=q[i+2],s=q[i+3],o=oo+b*12;const a0=1-2*(y*y+z*z),a1=2*(x*y-z*s),a2=2*(x*z+y*s),b0=2*(x*y+z*s),b1=1-2*(x*x+z*z),b2=2*(y*z-x*s),c0=2*(x*z-y*s),c1=2*(y*z+x*s),c2=1-2*(x*x+y*y),X=jp[k],Y=jp[k+1],Z=jp[k+2];
      out[o]=a0;out[o+1]=a1;out[o+2]=a2;out[o+3]=P[k]-a0*X-a1*Y-a2*Z;out[o+4]=b0;out[o+5]=b1;out[o+6]=b2;out[o+7]=P[k+1]-b0*X-b1*Y-b2*Z;out[o+8]=c0;out[o+9]=c1;out[o+10]=c2;out[o+11]=P[k+2]-c0*X-c1*Y-c2*Z}}
  if(J)J.set(P)}
fk.P=new Float32Array(NB*3);
export async function crowdReady(){if(WHO)return;const L=new THREE.TextureLoader();[atlas,normals]=await Promise.all([L.loadAsync('tex/crowd.webp'),L.loadAsync('tex/crowd-n.webp')]);for(const t of[atlas,normals]){t.flipY=false;t.anisotropy=4}atlas.colorSpace=THREE.SRGBColorSpace;
  const raw={};for(const g of['m','f']){const n=D[g].n,q=bin(D[g].q,Int16Array),Q=new Float32Array(q.length);for(let i=0;i<q.length;i+=4){const l=1/Math.hypot(q[i],q[i+1],q[i+2],q[i+3]);for(let k=0;k<4;k++)Q[i+k]=q[i+k]*l}raw[g]={n,q:Q,p:bin(D[g].p,Float32Array)}}
  const rows=Math.max(raw.m.n,raw.f.n),W=D.who.length*66,data=new Float32Array(W*rows*4);
  WHO=D.who.map((o,wi)=>{const g=o.fem?'f':'m',R=raw[g],jp=new Float32Array(o.jp.flat()),iq=o.jq.map(q=>[-q[0],-q[1],-q[2],q[3]]),q=new Float32Array(R.n*NB*4),p=R.p.slice(),w={i:wi,name:o.name,g,jp,q,p};
    for(let f=0;f<R.n;f++)for(let b=0;b<NB;b++)qm(q,(f*NB+b)*4,R.q,(f*NB+b)*4,iq[b],0);
    // plant the feet: this body's legs differ from the ones the clips were recorded on
    const f0=CLIP.idle_neutral_01[g][0];fk(w,q,f0*NB*4,[p[f0*3],p[f0*3+1],p[f0*3+2]]);const dy=(jp[16*3+1]+jp[20*3+1]-fk.P[16*3+1]-fk.P[20*3+1])/2;for(let f=0;f<R.n;f++)p[f*3+1]+=dy;
    const m=new Float32Array(NB*12);for(let f=0;f<R.n;f++){fk(w,q,f*NB*4,p.subarray(f*3,f*3+3),m,0);data.set(m,(f*W+wi*66)*4)}return w});
  tex=new THREE.DataTexture(data,W,rows,THREE.RGBAFormat,THREE.FloatType);tex.needsUpdate=true;
  geos=D.who.map(o=>{const P=bin(o.p,Int16Array),N=bin(o.n,Int8Array),U=bin(o.u,Uint16Array),a=(A,n,s,norm)=>new THREE.BufferAttribute(A,n,norm);const p=a(Float32Array.from(P,v=>v/1e4),3),n=a(Float32Array.from(N,v=>v/127),3),u=a(U,2,0,true);u.normalized=true;const b=a(Float32Array.from(bin(o.b,Uint8Array)),3),w=a(Float32Array.from(bin(o.w,Uint8Array),v=>v/255),3);
    return o.i.map(ix=>{const g=new THREE.BufferGeometry();g.setAttribute('position',p);g.setAttribute('normal',n);g.setAttribute('uv',u);g.setAttribute('sb',b);g.setAttribute('sw',w);g.setIndex(new THREE.BufferAttribute(bin(ix,Uint16Array),1));return g})})}
const SKIN=far=>`attribute vec3 sb,sw;attribute vec4 aA,aB;uniform highp sampler2D uB,uL;uniform float uT;
mat4 jm(int b,int f){int x=int(aB.x)*66+b*3;return mat4(texelFetch(uB,ivec2(x,f),0),texelFetch(uB,ivec2(x+1,f),0),texelFetch(uB,ivec2(x+2,f),0),vec4(0.,0.,0.,1.));}
mat4 jl(int b){int f=int(aB.y);return mat4(texelFetch(uL,ivec2(b*3,f),0),texelFetch(uL,ivec2(b*3+1,f),0),texelFetch(uL,ivec2(b*3+2,f),0),vec4(0.,0.,0.,1.));}
mat4 bodyM(){ivec3 b=ivec3(sb+.5);if(aB.y>=0.)return jl(b.x)*sw.x+jl(b.y)*sw.y+jl(b.z)*sw.z;
float t=mod(uT*aA.w+aA.z,aA.y);int a=int(aA.x),i=int(t);${far?'return jm(b.x,a+i);':'int j=i+1>=int(aA.y)?0:i+1;float k=fract(t);mat4 A=jm(b.x,a+i)*sw.x,B=jm(b.x,a+j)*sw.x;if(sw.y>0.){A+=jm(b.y,a+i)*sw.y;B+=jm(b.y,a+j)*sw.y;}if(sw.z>0.){A+=jm(b.z,a+i)*sw.z;B+=jm(b.z,a+j)*sw.z;}return A*(1.-k)+B*k;'}}`;
const hook=(m,u,far,key,colour)=>{m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+SKIN(far)+(colour?'attribute vec4 aC;varying vec4 vC;':'')).replace('#include <begin_vertex>','vec3 transformed=(vec4(position,1.)*bodyM()).xyz;'+(colour?'vC=aC;':'')).replace('#include <beginnormal_vertex>','vec3 objectNormal=(vec4(normal,0.)*bodyM()).xyz;');
    if(colour)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vC;').replace('#include <map_fragment>',`#include <map_fragment>
      {bool body=fract(vMapUv.x*4.)<.5;if(body&&vC.a>0.){float k=smoothstep(.74,.92,diffuseColor.a);float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(diffuseColor.rgb,min(vC.rgb*l/vC.a,vec3(.8)),k);}
      if(body||fract(vMapUv.y*4.)<.6875)diffuseColor.a=1.;}`)};m.customProgramCacheKey=()=>key};
// ---- pose helpers used by people who are on the move
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),qc=new THREE.Quaternion(),v0=V(),v1=V(),v2=V(),v3=V(),M=new THREE.Matrix4();
const slerp=(o,a,b,t)=>{for(let i=0;i<NB*4;i+=4){let d=a[i]*b[i]+a[i+1]*b[i+1]+a[i+2]*b[i+2]+a[i+3]*b[i+3],s=d<0?-t:t,l=0;for(let k=0;k<4;k++){o[i+k]=a[i+k]*(1-t)+b[i+k]*s;l+=o[i+k]**2}l=1/Math.sqrt(l);for(let k=0;k<4;k++)o[i+k]*=l}};
// the body as 15 points: hips, neck, head, arms and legs. Bones are sticks between them
const PT=[0,4,5,7,8,9,11,12,13,14,15,16,18,19,20],RAD=[.13,.11,.115,.09,.06,.05,.09,.06,.05,.10,.07,.06,.10,.07,.06],MASS=[3,2.6,1,1.2,.6,.45,1.2,.6,.45,1.6,1,.7,1.6,1,.7];
const STICK=[[0,1],[1,2],[1,3],[1,6],[3,6],[0,3],[0,6],[0,9],[0,12],[9,12],[1,9],[1,12],[3,9],[6,12],[3,12],[6,9],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14]];
const APART=[[0,2,.60],[3,5,.20],[6,8,.20],[9,11,.36],[12,14,.36],[10,13,.13],[11,14,.11],[2,4,.17],[2,7,.17],[5,0,.16],[8,0,.16],[2,10,.34],[2,13,.34],[1,10,.36],[1,13,.36]];
export class Crowd{
  constructor(T){this.r0=9;this.r1=34;this.r2=280;this.T=T;this.P=[];this.R=rng(909);this.live=new Map();this.free=[...Array(LIVE).keys()];this.t=0;this.hits=0;this.nextX=9}
  add(m,n,look){const T=this.T,R=this.R,e=m.elements,q=T.near(e[12],e[14]);const w=WHO[(n*7+this.P.length*5)%WHO.length],side=Math.abs(q.d)<T.hw+4.6;
    const set=side?(R()<.5?CHEER:R()<.42?CLAP:R()<.25?['wave_01','take_picture']:R()<.5?IDLE:TALK):R()<.6?IDLE:TALK,c=R.pick(set),C=CLIP[c][w.g],top=TOP[w.name];
    const o={k:'person',w,x:e[12],y:e[13],z:e[14],yaw:Math.atan2(e[8],e[0]),sc:Math.hypot(e[0],e[2])*R.r(.95,1.03),clip:c,A:[C[0],C[1],R()*C[1],D.fps*R.r(.88,1.12)],col:top&&R()<.85?[...R.pick(DYE).toArray(),top]:[0,0,0,0],row:-1,st:'watch',side,idx:q.i,lift:e[13]-T.h(e[12],e[14])};
    o.x0=o.x;o.y0=o.y;o.z0=o.z;o.yaw0=o.yaw;this.P.push(o)}
  build(scene,patch,night){this.night=night;const T=this.T;this.cell=5;this.nb=Math.ceil(T.N/5);this.grid=Array.from({length:this.nb},()=>[]);for(const o of this.P)this.grid[Math.floor(o.idx/5)%this.nb].push(o);
    this.LD=new Float32Array(66*LIVE*4);this.LT=new THREE.DataTexture(this.LD,66,LIVE,THREE.RGBAFormat,THREE.FloatType);this.LT.needsUpdate=true;const u=this.u={uB:{value:tex},uL:{value:this.LT},uT:{value:0}};
    const std=()=>new THREE.MeshStandardMaterial({map:atlas,normalMap:normals,normalScale:new THREE.Vector2(.8,-.8),roughness:.82,alphaTest:.5,alphaToCoverage:true,side:THREE.DoubleSide,envMapIntensity:.9}),A=std(),F=std();F.normalMap=null;hook(A,u,false,'crowdA',true);hook(F,u,true,'crowdF',true);patch(A);patch(F);
    const dep=(far)=>{const m=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:atlas,alphaTest:.3,side:THREE.DoubleSide});hook(m,u,far,'crowdD'+far,false);return m},dA=dep(false),dF=dep(true);
    const by=WHO.map((_,i)=>this.P.filter(o=>o.w.i===i));this.sets=by.map((L,wi)=>geos[wi].map((g0,l)=>{const n=L.length+(L.length?0:1),g=new THREE.BufferGeometry();g.index=g0.index;Object.assign(g.attributes,g0.attributes);const at=k=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(THREE.DynamicDrawUsage);g.setAttribute(k,a);return a};const a=at('aA'),b=at('aB'),c=at('aC');
      const I=new THREE.InstancedMesh(g,l===2?F:A,n);I.customDepthMaterial=l===2?dF:dA;I.frustumCulled=false;I.receiveShadow=true;I.castShadow=l<2;I.count=0;I.visible=false;I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(I);return{I,a,b,c}}));this.by=by}
  // choose who is drawn, and how finely, for this camera
  update(p,dir,cs){for(let w=0;w<this.by.length;w++){const S=this.sets[w],n=[0,0,0];for(const o of this.by[w]){const x=o.x-p.x,y=o.y+1-p.y,z=o.z-p.z,d2=x*x+y*y+z*z;if(d2>this.r2*this.r2)continue;const d=Math.sqrt(d2);if(dir&&d>28){const a=(x*dir.x+y*dir.y+z*dir.z)/d;if(a<cs-.12-3/d)continue}
        const l=d<this.r0?0:d<this.r1?1:2,s=S[l],i=n[l]++,m=s.I.instanceMatrix.array,k=i*16,c=Math.cos(o.yaw)*o.sc,q=Math.sin(o.yaw)*o.sc;m[k]=c;m[k+1]=0;m[k+2]=-q;m[k+3]=0;m[k+4]=0;m[k+5]=o.sc;m[k+6]=0;m[k+7]=0;m[k+8]=q;m[k+9]=0;m[k+10]=c;m[k+11]=0;m[k+12]=o.x;m[k+13]=o.y;m[k+14]=o.z;m[k+15]=1;s.a.array.set(o.A,i*4);s.b.array[i*4]=w;s.b.array[i*4+1]=o.row;s.c.array.set(o.col,i*4)}
      S.forEach((s,l)=>{const c=n[l];s.I.count=c;s.I.visible=c>0;if(c)for(const[a,f]of[[s.I.instanceMatrix,16],[s.a,4],[s.b,4],[s.c,4]]){a.clearUpdateRanges();a.addUpdateRange(0,c*f);a.needsUpdate=true}})}}
  // ---- anyone in motion
  wake(o){if(o.row>=0)return true;if(!this.free.length){const old=[...this.live.values()].find(q=>q.st==='down'||q.st==='home');if(!old)return false;this.sleep(old)}o.row=this.free.pop();this.live.set(o.row,o);o.q=o.q||new Float32Array(NB*4);o.p=o.p||[0,0,0];o.fq=o.fq||new Float32Array(NB*4);o.fp=[0,0,0];this.sample(o,o.clip,(this.t*o.A[3]+o.A[2])%o.A[1]);return true}
  sleep(o){this.live.delete(o.row);this.free.push(o.row);o.row=-1;o.st='watch';const C=CLIP[o.clip][o.w.g];o.A[0]=C[0];o.A[1]=C[1]}
  sample(o,clip,f){const C=CLIP[clip][o.w.g],i=Math.min(C[1]-1,Math.floor(f)),j=clip==='crouch_out'?Math.min(C[1]-1,i+1):(i+1)%C[1],k=f-i,w=o.w,a=(C[0]+i)*NB*4,b=(C[0]+j)*NB*4;slerp(o.q,w.q.subarray(a,a+NB*4),w.q.subarray(b,b+NB*4),cl(k,0,1));for(let c=0;c<3;c++)o.p[c]=w.p[(C[0]+i)*3+c]*(1-k)+w.p[(C[0]+j)*3+c]*k}
  go(o,clip,rate=1){if(o.mv===clip)return;o.fq.set(o.q);o.fp=[...o.p];o.fade=.22;o.mv=clip;o.f=0;o.rate=rate}
  play(o,dt){const C=CLIP[o.mv][o.w.g];o.f+=dt*D.fps*o.rate;const end=o.mv==='crouch_out';if(!end)o.f%=C[1];this.sample(o,o.mv,Math.min(o.f,C[1]-1.001));if(o.fade>0){o.fade-=dt;const t=1-Math.max(0,o.fade)/.22;slerp(o.q,o.fq,o.q,t);for(let c=0;c<3;c++)o.p[c]=o.fp[c]*(1-t)+o.p[c]*t}return end&&o.f>=C[1]-1.01}
  write(o){fk(o.w,o.q,0,o.p,this.LD,o.row*66*4);this.LT.needsUpdate=true}
  ground(o){const n=this.T.near(o.x,o.z,o.idx,10);o.idx=n.i;o.d=n.d;return this.T.h(o.x,o.z,n.i)+this.T.kh*cl((Math.abs(n.d)-this.T.hw+.06)/.16,0,1)}
  // people ahead of a car that has left its lane get out of the way, if they are quick enough
  scare(c,props){const T=this.T,s=Math.sin(c.yaw),k=Math.cos(c.yaw),sp=c.speed,far=4+sp*1.05,edge=Math.abs(c.d)>T.hw-2.2;if(sp<2)return;
    const look=o=>{if(o.st==='rag'||o.st==='down'||o.st==='up')return;const x=o.x-c.p.x,z=o.z-c.p.z,f=x*s+z*k,l=-x*k+z*s;if(f<-2.5||f>far)return;
      if(Math.abs(l)<2.0&&o.st!=='run'){if(o.wait===undefined){o.wait=.16+this.R()*.55;o.from=c;this.alert=this.alert||new Set();this.alert.add(o);o.dir=l>0?1:-1;const near=T.at(c.s).i;const w=T.wl[o.dir>0?1:-1][near];if(Math.abs(c.d+o.dir*3)>w-.5)o.dir*=-1;o.dx=-k*o.dir+s*.35;o.dz=s*o.dir+k*.35}}
      if(f>-c.hl-.42&&f<c.hl+.42&&Math.abs(l)<c.hw+.30&&o.y<c.p.y+1.2)this.touch(o,c,f,l,props)};
    if(edge){const b0=Math.floor(c.idx/5),n=Math.ceil(far/(5*T.ds))+1;for(let q=-2;q<=n;q++)for(const o of this.grid[(b0+q+this.nb*2)%this.nb])if(o.row<0)look(o)}for(const o of this.live.values())look(o)}
  touch(o,c,f,l,props){const rv=Math.hypot(c.vx-(o.vx||0),c.vz-(o.vz||0));if(rv<2.2){const g=l>0?1:-1,e=(c.hw+.32)*g-l;o.x+=-Math.cos(c.yaw)*e;o.z+=Math.sin(c.yaw)*e;return}
    if(!this.wake(o))return;this.topple(o,(o.vx||0),(o.vz||0));this.hits++;this.onhit&&this.onhit(o,c,f,l,rv)}
  topple(o,vx,vz){const w=o.w;fk(w,o.q,0,o.p,null,0);const P=fk.P,c=Math.cos(o.yaw),s=Math.sin(o.yaw),n=PT.length,x=o.X=new Float32Array(n*3),v=o.V=new Float32Array(n*3);if(!w.len){const b=w.b0=new Float32Array(n*3);PT.forEach((j,i)=>{for(let a=0;a<3;a++)b[i*3+a]=w.jp[j*3+a]});b[7]+=.12;b[8]+=.02;w.len=STICK.map(([i,j])=>Math.hypot(b[i*3]-b[j*3],b[i*3+1]-b[j*3+1],b[i*3+2]-b[j*3+2]))}
    PT.forEach((j,i)=>{let a=P[j*3],y=P[j*3+1],z=P[j*3+2];if(i===2){qv(tmp,o.q,5*4,0,.12,.02);a+=tmp[0];y+=tmp[1];z+=tmp[2]}x[i*3]=o.x+(a*c+z*s)*o.sc;x[i*3+1]=o.y+y*o.sc;x[i*3+2]=o.z+(-a*s+z*c)*o.sc;v[i*3]=vx+(this.R()-.5)*.8;v[i*3+2]=vz+(this.R()-.5)*.8});o.st='rag';o.calm=0;o.age=0;o.mv=null;o.wait=undefined}
  tumble(o,dt,cars){const T=this.T,x=o.X,v=o.V,n=PT.length,p=o.O||(o.O=new Float32Array(n*3)),sc=o.sc;o.age+=dt;p.set(x);for(let i=0;i<n*3;i+=3){v[i+1]-=9.81*dt;const a=Math.exp(-.12*dt);v[i]*=a;v[i+2]*=a;x[i]+=v[i]*dt;x[i+1]+=v[i+1]*dt;x[i+2]+=v[i+2]*dt}
    const q=T.near(x[0],x[2],o.idx,14);o.idx=q.i;const kerb=j=>{const d=(x[j]-x[0])*-T.tz[q.i]+(x[j+2]-x[2])*T.tx[q.i]+q.d;return T.kh*cl((Math.abs(d)-T.hw+.06)/.16,0,1)};
    const near=cars.filter(c=>Math.hypot(c.p.x-x[0],c.p.z-x[2])<6),wall=T.wl[q.d>0?1:-1][q.i]+.25,off=Math.abs(q.d)-wall;let deep=0;const G=o.G||(o.G=new Float32Array(n));for(let i=0;i<n;i++)G[i]=T.h(x[i*3],x[i*3+2],q.i)+kerb(i*3)+RAD[i]*.8;const its=this.busy>6?3:5;
    for(let it=0;it<its;it++){
      STICK.forEach(([a,b],s)=>{const i=a*3,j=b*3,dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],d=Math.hypot(dx,dy,dz)||1e-4,L=o.w.len[s]*sc,ma=1/MASS[a],mb=1/MASS[b],e=(d-L)/d/(ma+mb);x[i]+=dx*e*ma;x[i+1]+=dy*e*ma;x[i+2]+=dz*e*ma;x[j]-=dx*e*mb;x[j+1]-=dy*e*mb;x[j+2]-=dz*e*mb});
      for(const[a,b,L]of APART){const i=a*3,j=b*3,dx=x[j]-x[i],dy=x[j+1]-x[i+1],dz=x[j+2]-x[i+2],d=Math.hypot(dx,dy,dz)||1e-4;if(d<L){const e=(d-L)/d*.5;x[i]+=dx*e;x[i+1]+=dy*e;x[i+2]+=dz*e;x[j]-=dx*e;x[j+1]-=dy*e;x[j+2]-=dz*e}}
      // knees fold one way only
      v0.set(x[27]-x[36],x[28]-x[37],x[29]-x[38]);v1.set(x[3]-x[0],x[4]-x[1],x[5]-x[2]);v2.crossVectors(v0,v1).normalize();for(const[h,k,a]of[[9,10,11],[12,13,14]]){const m=(c)=>x[k*3+c]-(x[h*3+c]+x[a*3+c])/2,f=m(0)*v2.x+m(1)*v2.y+m(2)*v2.z;if(f<0){x[k*3]-=v2.x*f*.6;x[k*3+1]-=v2.y*f*.6;x[k*3+2]-=v2.z*f*.6;x[a*3]+=v2.x*f*.3;x[a*3+1]+=v2.y*f*.3;x[a*3+2]+=v2.z*f*.3}}
      for(let i=0;i<n;i++){const j=i*3,r=RAD[i];
        // bonnet, windscreen, roof and boot, as one stepped shape
        for(const c of near){const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x[j]-c.p.x,dz=x[j+2]-c.p.z,f=dx*s+dz*k,l=-dx*k+dz*s,y=x[j+1]-c.p.y,open=c.o.model==='roadster';if(Math.abs(f)>c.hl+r||Math.abs(l)>c.hw+r||y<.12)continue;const F=c.hl;const top=(f>F*.38?.74+(F-f)*.17:f>-.05?.98+(F*.38-f)*(open?.30:.44):f>-F*.55?(open?.92:1.34):.95)+r;if(y>top)continue;
          const up=top-y,fr=F+r-f,bk=F+r+f,sd=c.hw+r-Math.abs(l),lo=Math.min(up*.8,fr,bk,sd);if(lo===up*.8){x[j+1]+=up;const m=.10;x[j]+=(c.vx*dt-(x[j]-p[j]))*m;x[j+2]+=(c.vz*dt-(x[j+2]-p[j+2]))*m}else if(lo===fr){x[j]+=s*fr;x[j+2]+=k*fr}else if(lo===bk){x[j]-=s*bk;x[j+2]-=k*bk}else{const g=l>0?sd:-sd;x[j]+=-k*g;x[j+2]+=s*g}}
        if(off>0){const g=Math.sign(q.d);x[j]-=-T.tz[q.i]*g*off/5;x[j+2]-=T.tx[q.i]*g*off/5}
        const g=G[i]-x[j+1];if(g>0){deep++;x[j+1]+=g;const m=.16;x[j]-=(x[j]-p[j])*m;x[j+2]-=(x[j+2]-p[j+2])*m}}}
    let e=0;const lim=26;for(let i=0;i<n*3;i+=3){for(let a=0;a<3;a++)v[i+a]=(x[i+a]-p[i+a])/dt;if(v[i+1]>6.5)v[i+1]=6.5;const l=Math.hypot(v[i],v[i+1],v[i+2]);if(l>lim){v[i]*=lim/l;v[i+1]*=lim/l;v[i+2]*=lim/l}e+=l*l}
    // damp the relative wobble so limbs settle
    const mv=[0,0,0];for(let i=0;i<n*3;i++)mv[i%3]+=v[i]/n;const da=Math.exp(-(deep>6?5:1.1)*dt);for(let i=0;i<n*3;i++)v[i]=mv[i%3]+(v[i]-mv[i%3])*da;
    if(e/n<.12&&deep>3)o.calm+=dt;else o.calm=Math.max(0,o.calm-dt);this.fit(o);if(o.calm>.5||o.age>9){o.st='down';o.lie=2.2+this.R()*2.5}}
  // turn the 15 points back into bone rotations
  fit(o){const x=o.X,b=o.w.b0,q=o.q,sc=o.sc;o.x=x[0];o.z=x[2];o.yaw=0;o.y=this.T.h(x[0],x[2],o.idx);const P=(A,i,v)=>v.set(A[i*3],A[i*3+1],A[i*3+2]);
    const frame=(A,l,r,lo,hi,Q)=>{P(A,l,v0).sub(P(A,r,v3));P(A,hi,v1).sub(P(A,lo,v3)).normalize();v0.addScaledVector(v1,-v0.dot(v1)).normalize();v2.crossVectors(v0,v1);M.makeBasis(v0,v1,v2);return Q.setFromRotationMatrix(M)};
    const full=(l,r,lo,hi)=>{frame(b,l,r,lo,hi,qb).invert();return frame(x,l,r,lo,hi,new THREE.Quaternion()).multiply(qb)};const hip=full(9,12,0,1),ch=full(3,6,0,1);const put=(i,Q)=>Q.toArray(q,i*4);
    const aim=(par,i,j)=>{P(b,j,v0).sub(P(b,i,v3)).normalize().applyQuaternion(par);P(x,j,v1).sub(P(x,i,v3)).normalize();return new THREE.Quaternion().setFromUnitVectors(v0,v1).multiply(par)};
    put(0,hip);put(1,qa.copy(hip).slerp(ch,.3));put(2,qa.copy(hip).slerp(ch,.6));put(3,ch);const hd=aim(ch,1,2);put(4,qa.copy(ch).slerp(hd,.5));put(5,hd);
    for(const[c,a,s]of[[6,3,1],[10,6,-1]]){put(c,aim(ch,1,a));const U=aim(ch,a,a+1);put(c+1,U);const f=aim(U,a+1,a+2);put(c+2,f);put(c+3,f);void s}for(const[t,a]of[[14,9],[18,12]]){const U=aim(hip,a,a+1);put(t,U);const f=aim(U,a+1,a+2);put(t+1,f);put(t+2,f);put(t+3,f)}
    o.p[0]=0;o.p[1]=(x[1]-o.y)/sc;o.p[2]=0}
  rise(o){ // from lying to a crouch: hold the pose we have, turned into a frame that faces where the body will stand
    const T=this.T,n=T.near(o.x,o.z,o.idx,14),a=T.at(n.s),tx=-a.tz*(n.d>0?1:-1),tz=a.tx*(n.d>0?1:-1);const yaw=Math.atan2(tx,tz);qa.setFromAxisAngle(V(0,1,0),-yaw);for(let i=0;i<NB;i++){qb.fromArray(o.q,i*4).premultiply(qa).toArray(o.q,i*4)}o.yaw=yaw;o.y=this.ground(o);o.p[1]=(o.X[1]-o.y)/o.sc;o.fq.set(o.q);o.fp=[...o.p];o.st='up';o.up=0;o.f=0}
  step(dt,cars){const T=this.T;this.t+=dt;this.u.uT.value=this.t;
    if(this.alert)for(const o of this.alert){o.wait-=dt;if(o.wait<=0){o.wait=undefined;this.alert.delete(o);if(!/rag|down|up/.test(o.st)&&this.wake(o)){o.st='run';o.run=1.1;this.go(o,'run_fast_01',1)}}}
    this.busy=0;for(const o of this.live.values())if(o.st==='rag')this.busy++;for(const o of[...this.live.values()]){if(o.st==='rag')this.tumble(o,dt,cars);else if(o.st==='down'){o.lie-=dt;if(cars.some(c=>c.speed>1&&Math.hypot(c.p.x-o.x,c.p.z-o.z)<4)){o.st='rag';o.calm=0;o.age=0}else if(o.lie<=0)this.rise(o)}
      else if(o.st==='up'){if(o.up<1){o.up+=dt/1.15;const t=cl(o.up,0,1),e=t*t*(3-2*t);this.sample(o,'crouch_out',0);slerp(o.q,o.fq,o.q,e);for(let c=0;c<3;c++)o.p[c]=o.fp[c]*(1-e)+o.p[c]*e;if(t>=1){o.mv='crouch_out';o.f=0;o.fade=0;o.rate=1.5}}else if(this.play(o,dt)){o.st='home';this.go(o,'walk_bruised')}}
      else{let vx=0,vz=0;if(o.st==='run'){o.run-=dt;if(o.run<=0){o.st='home';this.go(o,'walk_neutral')}else{const l=Math.hypot(o.dx,o.dz);const a=Math.min(1,.25+(1.1-o.run)*2);vx=o.dx/l*5.4*a;vz=o.dz/l*5.4*a}}
        else if(o.st==='cross'){const X=o.tx-o.x,Z=o.tz-o.z,l=Math.hypot(X,Z);if(l<.4){o.x0=o.x;o.z0=o.z;o.yaw0=o.yaw+Math.PI;o.st='home'}else{vx=X/l*3.05;vz=Z/l*3.05}}
        if(o.st==='home'){const X=o.x0-o.x,Z=o.z0-o.z,l=Math.hypot(X,Z);if(l<.25||o.stuck>2.5){o.vx=o.vz=0;const e=Math.atan2(Math.sin(o.yaw0-o.yaw),Math.cos(o.yaw0-o.yaw));if(Math.abs(e)>.08&&!(o.stuck>5)){o.yaw+=cl(e,-3*dt,3*dt);this.go(o,o.clip)}else{o.yaw=o.yaw0;if(o.stuck>2.5){o.x0=o.x;o.z0=o.z}o.stuck=0;if(o.mv!==o.clip)this.go(o,o.clip);else if(o.fade<=0){o.y=this.ground(o);o.A[2]=((o.f-this.t*o.A[3])%o.A[1]+o.A[1])%o.A[1];o.mv=null;this.sleep(o);continue}}}
          else{const h=CLIP[o.mv||'walk_neutral'][o.w.g][2]||1.2,sp=h<.3?1.2:h;vx=X/l*sp;vz=Z/l*sp}}
        o.vx=vx;o.vz=vz;if(vx||vz){const ox=o.x,oz=o.z;o.x+=vx*dt;o.z+=vz*dt;const n=T.near(o.x,o.z,o.idx,10),w=T.wl[n.d>0?1:-1][n.i]-.35;if(Math.abs(n.d)>w&&Math.abs(n.d)>Math.abs(o.d||0)&&o.st!=='home'){o.x=ox;o.z=oz;if(o.st==='run')o.run=Math.min(o.run,.2)}const e=Math.atan2(vx,vz)-o.yaw;o.yaw+=cl(Math.atan2(Math.sin(e),Math.cos(e)),-9*dt,9*dt)}
        o.y=this.ground(o);if(o.mv)this.play(o,dt)}
      if(o.row>=0)this.write(o)}}
  // now and then somebody decides to dash across
  dare(me,props,dt){const T=this.T;if(me.speed<9)return;this.nextX-=dt;if(this.nextX>0)return;const s=me.s+me.speed*2.1+14,i=T.at(s).i,b=Math.floor(i/5);let L=[];for(let q=-1;q<=1;q++)for(const o of this.grid[(b+q+this.nb)%this.nb])if(o.row<0&&o.side&&o.st==='watch')L.push(o);if(!L.length){this.nextX=.6;return}const o=this.R.pick(L),n=T.near(o.x,o.z,o.idx,8),far=T.at(n.s,-Math.sign(n.d)*(T.hw+1.5));
    // only where nothing stands between them and the road, or on the far kerb
    const X=far.x-o.x,Z=far.z-o.z,l=Math.hypot(X,Z);for(let t=.4;t<l;t+=.4){const x=o.x+X/l*t,z=o.z+Z/l*t;if(props.solid(x,z,.35)){this.nextX=.5;return}}
    if(!this.wake(o))return;o.st='cross';o.tx=far.x;o.tz=far.z;this.go(o,'run_neutral');this.nextX=11+this.R()*12}
  // where a driver should not be, for the computer's cars
  ahead(c,look){const T=this.T;let r=null,b=look;for(const o of this.live.values()){if(o.st==='down'||o.st==='rag'||o.st==='up'||o.st==='cross'||o.st==='home'||o.st==='run'){if(Math.abs(o.d||0)>T.hw+.5)continue;const n=T.near(o.x,o.z,o.idx,10);let ds=n.s-c.s;if(ds<-T.len/2)ds+=T.len;if(ds>1&&ds<b){b=ds;r={ds,d:n.d}}}}return r}
  reset(){for(const o of[...this.live.values()])this.sleep(o);for(const o of this.P){o.x=o.x0=o.X0??(o.X0=o.x0);o.z=o.z0=o.Z0??(o.Z0=o.z0);o.y=o.y0;o.yaw=o.yaw0=o.W0??(o.W0=o.yaw0);o.wait=undefined;o.mv=null;o.stuck=0;o.vx=o.vz=0}this.alert=null;this.hits=0;this.nextX=9}
}
