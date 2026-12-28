// Thornby Park: a purpose-built race circuit in the country that crosses over itself twice and runs through two tunnels.
import * as THREE from 'three';
import {B,PF} from './city.js';
import {canvas,toTex,rng} from './tex.js';
import {fieldMat} from './country.js';
import {photo} from './photo.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),cl=(v,a,b)=>v<a?a:v>b?b:v,sm=t=>{t=cl(t,0,1);return t*t*(3-2*t)};
const DECK=1.0,WR=8.5,TH=5.7;
// ---- heights. Where the track crosses itself one stretch is carried up on an embankment and a bridge, and the other may drop between walls
export class Relief{
  constructor(T,G,cross){this.T=T;this.G=G;const N=T.N,ds=T.ds;this.edge=T.hw+T.pv;this.off=new Float32Array(N);this.walled=new Uint8Array(N);this.bridge=new Uint8Array(N);this.X=[];
    // find where the course meets itself
    for(let i=0;i<N;i++)for(let j=i+90;j<N;j++){if(i+N-j<90)break;const d=Math.hypot(T.x[i]-T.x[j],T.z[i]-T.z[j]);if(d<1.2){const o=this.X.find(q=>Math.abs(q.i-i)<30);if(!o)this.X.push({i,j,d});else if(d<o.d)Object.assign(o,{i,j,d})}}
    const add=(c,h,flat)=>{for(let k=0;k<N;k++){let d=Math.abs(k-c);d=Math.min(d,N-d)*ds;this.off[k]+=h*(1-sm((d-flat)/112))}},mark=(A,c,r)=>{for(let q=-Math.ceil(r/ds);q<=r/ds;q++)A[(c+q+N)%N]=1};
    for(const c of this.X){const o=cross(c,T);c.up=o.up;c.lo=c.up===c.i?c.j:c.i;const sn=Math.abs(T.tx[c.i]*T.tz[c.j]-T.tz[c.i]*T.tx[c.j]);c.half=(this.edge+.6)/sn+this.edge*Math.sqrt(1-sn*sn)/sn;add(c.up,o.rise,c.half+5);if(o.crest)for(let k=0;k<N;k++){let d=Math.abs(k-c.up);d=Math.min(d,N-d)*ds;this.off[k]+=o.crest*Math.exp(-d*d/230)}if(o.dip)add(c.lo,-o.dip,this.edge+5);mark(this.walled,c.lo,40);mark(this.bridge,c.up,c.half+9)}
    for(let i=0;i<N;i++)if(this.off[i]<-.2)this.walled[i]=1;
    this.Y=new Float32Array(N);for(let i=0;i<N;i++){let s=0;for(let q=-16;q<=16;q+=2)s+=G(T.x[(i+q+N)%N],T.z[(i+q+N)%N]);this.Y[i]=s/17+this.off[i]}
    this.H=new Map();for(let i=0;i<N;i++){const k=Math.floor(T.x[i]/16)*4096+Math.floor(T.z[i]/16);let L=this.H.get(k);if(!L)this.H.set(k,L=[]);L.push(i)}}
  // the nearest point on each separate stretch within reach
  runs(x,z){const T=this.T,N=T.N,a=Math.floor(x/16),b=Math.floor(z/16),C=[];for(let p=-3;p<=3;p++)for(let q=-3;q<=3;q++){const L=this.H.get((a+p)*4096+b+q);if(L)for(const i of L){const d=Math.hypot(T.x[i]-x,T.z[i]-z);let o=null;for(const c of C){let g=Math.abs(c.i-i);g=Math.min(g,N-g);if(g<80){o=c;break}}if(!o)C.push({i,d});else if(d<o.d){o.d=d;o.i=i}}}return C}
  mix(i,d,g){return this.Y[i]+(g-this.Y[i])*sm((d-this.edge-1)/(11+Math.abs(this.off[i])*1.7))}
  // the open ground, taking no notice of roads that run between walls
  out(x,z){const g=this.G(x,z);let y=g;for(const c of this.runs(x,z))if(!this.walled[c.i])y+=this.mix(c.i,c.d,g)-g;return y}
  h(x,z,i){if(i!==undefined&&i>=0){const n=this.T.near(x,z,i,24),d=Math.abs(n.d);return this.walled[n.i]&&d<this.edge+.4||d<this.edge?this.Y[n.i]:this.out(x,z)}
    let y=null;for(const c of this.runs(x,z))if(c.d<this.edge+.3&&(y===null||this.Y[c.i]<y))y=this.Y[c.i];return y===null?this.out(x,z):y}
}
export const RACEWAY={raceway:{sky:'summer',rural:true,race:true,base:'none',name:'Thornby Park',place:'Race circuit with bridges and tunnels, summer afternoon',night:false,laps:3,scale:1.14,hw:6.4,pv:3.2,
  way:[[0,-350,58],[0,330,46],[165,395,40],[262,262,52],[150,118,46],[-225,86,58],[-318,-120,58],[-170,-196,44],[150,-134,46],[196,-318,50]],
  h0:(x,z)=>2.4*Math.sin(z*.0082+.4)+2.0*Math.cos(x*.0091+1)+4,hump:0,sun:[-.55,.62,-.45],feat:{rail:[],foot:[]},bus:[],phone:[],post:[],zones:[],corners:['none'],zebra:0,
  relief:(T,G)=>new Relief(T,G,(c,T)=>{const main=Math.abs(T.x[c.i])<Math.abs(T.x[c.j])+.5&&Math.abs(T.tx[c.i])<.3?c.i:c.j,over=main===c.i?c.j:c.i;return T.z[c.i]>0?{up:over,rise:6.9,crest:1.35}:{up:main,rise:3.3,dip:3.6}}),
  // tunnels: a point half way along, and half the length
  holes:[[-271.5,-17,56],[173,-226,38]],
  build:x=>build(x)}};
export const tunnels=(C,T)=>(C.holes||[]).map(([x,z,h])=>{const n=T.near(x*C.scale,z*C.scale),p=T.at(n.i*T.ds);return{a:n.i*T.ds-h,b:n.i*T.ds+h,p}});
// ---- signs
const ADS=[['THORNBY PARK','#0f3d2e','#f4efe0'],['MERIDIAN OIL','#123c8c','#ffffff'],['FIZZ!','#c8102e','#ffffff'],['SKYLARK FM','#a3217e','#ffffff'],['HARGREAVE TYRES','#f2c100','#141414'],['CRUNCHERS','#f2c100','#b3201d'],['TRENT & AVON PLUGS','#141414','#f2c100'],['PIT LANE','#f4efe0','#141414']];
export function raceMaterials(){const c=canvas(1024),x=c.getContext('2d');ADS.forEach(([t,b,f],i)=>{const X=0,Y=i*128;x.fillStyle=b;x.fillRect(X,Y,1024,128);x.fillStyle=f;let s=92;x.textAlign='center';x.textBaseline='middle';do{x.font=`900 ${s}px "Alfa Slab One",Arial Black,sans-serif`;s-=4}while(x.measureText(t).width>940);x.fillText(t,512,Y+68);x.fillRect(0,Y,1024,6);x.fillRect(0,Y+122,1024,6)});
  const n=canvas(64),y=n.getContext('2d');y.clearRect(0,0,64,64);y.strokeStyle='#c4c9cb';y.lineWidth=5;y.strokeRect(0,0,64,64);
  const b=canvas(256),z=b.getContext('2d');['300','200','100','P'].forEach((t,i)=>{const X=i%2*128,Y=(i>>1)*128;z.fillStyle=t==='P'?'#1c4fa0':'#f6f3e8';z.fillRect(X,Y,128,128);z.fillStyle=t==='P'?'#fff':'#111';z.font='900 60px Arial Black,sans-serif';z.textAlign='center';z.textBaseline='middle';z.fillText(t,X+64,Y+68)});
  const S=o=>new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,...o});
  return{racead:S({map:toTex(c,{repeat:false})}),mesh:S({map:toTex(n),alphaTest:.35,side:THREE.DoubleSide,roughness:.5,metalness:.4}),dist:S({map:toTex(b,{repeat:false})}),gravel:S({...photo('shingle',2.2,1),color:'#e6d3ac',roughness:.98}),wallc:S({...photo('concrete',3,1),color:'#cfcabd',roughness:.92}),armco:S({color:'#c3c7c9',roughness:.42,metalness:.55,side:THREE.DoubleSide}),lane:S({...photo('tarmac',1.6,1),color:'#cfccc6',roughness:.9})}}
const adUV=(i,u0=0,u1=1)=>[u0,1-(i+1)/8+.002,u1,1-i/8-.002];
// ---- buildings. Fronts face +z at z=0, as the rest of the kit does
const SHIRT=['#d9d4c7','#c43b36','#2f5fa3','#e2b33c','#efece2','#3f7a4c','#1f2a44','#d98a9d','#7a4a8c','#e07a2c','#8fb4d0'],SKIN=['#d9a98a','#c98f70','#e4b99c','#8a5a40'];
PF.stand=i=>{const b=new B(),R=rng(i*31+5),w=24,n=9;for(let r=0;r<n;r++){const y=1.5+r*.52,z=-r*.86;b.quad('concrete',[V(-w/2,y-.52,z),V(w/2,y-.52,z),V(w/2,y,z),V(-w/2,y,z)],[[0,0],[w,0],[w,.5],[0,.5]],'#d6d2c8').quad('concrete',[V(-w/2,y,z),V(w/2,y,z),V(w/2,y,z-.86),V(-w/2,y,z-.86)],[[0,0],[w,0],[w,.9],[0,.9]],'#cbc7bd');
    b.quad('paint',[V(-w/2,y+.40,z-.35),V(w/2,y+.40,z-.35),V(w/2,y+.40,z-.72),V(-w/2,y+.40,z-.72)],[[0,0],[1,0],[1,1],[0,1]],r%3===i%3?'#b7372f':'#2c5a8e');
    for(let x=-w/2+.5;x<w/2-.4;x+=.62){if(Math.abs(x)<.7||R()<.2)continue;const h=R.r(.50,.62),q=x+R.r(-.06,.06),c=R.pick(SHIRT),Z=z-.42,t=.21;b.quad('matte',[V(q-t,y+.38,Z),V(q+t,y+.38,Z),V(q+t*.8,y+.38+h,Z-.08),V(q-t*.8,y+.38+h,Z-.08)],[[0,0],[1,0],[1,1],[0,1]],c).quad('matte',[V(q-t*.8,y+.38+h,Z-.08),V(q+t*.8,y+.38+h,Z-.08),V(q+t*.8,y+.38+h,Z-.3),V(q-t*.8,y+.38+h,Z-.3)],[[0,0],[1,0],[1,1],[0,1]],c);
      b.quad('matte',[V(q-t,y+.42,Z+.38),V(q+t,y+.42,Z+.38),V(q+t,y+.46,Z),V(q-t,y+.46,Z)],[[0,0],[1,0],[1,1],[0,1]],R.pick(['#2b3a55','#3a3632','#6d6552']));b.sph('matte',q,y+.38+h+.13,Z-.15,.115,R.pick(SKIN),5);b.sph('matte',q,y+.38+h+.17,Z-.18,.118,R.pick(['#2a1c14','#5b3b22','#b98f4e','#8c8880','#c43b36']),4)}}
  const D=n*.86,top=1.5+(n-1)*.52;for(const s of[-1,1])b.quad('concrete',s>0?[V(w/2,-2,0),V(w/2,-2,-D),V(w/2,top+1.1,-D),V(w/2,1.5,0)]:[V(-w/2,-2,-D),V(-w/2,-2,0),V(-w/2,1.5,0),V(-w/2,top+1.1,-D)],[[0,0],[D,0],[D,6],[0,2]],'#c4c0b5');
  b.pane('concrete',-w/2,w/2,-2,1.0,.01,[0,0,w,3],'#d0ccc2');b.quad('rust',[V(w/2,-2,-D),V(-w/2,-2,-D),V(-w/2,9.3,-D),V(w/2,9.3,-D)],[[0,0],[w,0],[w,11],[0,11]],'#7d9488');
  for(const x of[-w/2+.2,-4,4,w/2-.2]){b.box('metal',x,5.2,-D+.15,.22,8.4,.22,'#e8e6de').box('metal',x,9.35,-D/2+1.2,.18,.34,D+2.6,'#e8e6de',-.05)}
  b.quad('rust',[V(-w/2-.4,9.95,2.6),V(w/2+.4,9.95,2.6),V(w/2+.4,9.45,-D-.3),V(-w/2-.4,9.45,-D-.3)],[[0,0],[w,0],[w,10],[0,10]],'#a9b8b0').quad('rust',[V(w/2+.4,9.9,2.6),V(-w/2-.4,9.9,2.6),V(-w/2-.4,9.4,-D-.3),V(w/2+.4,9.4,-D-.3)],[[0,0],[w,0],[w,10],[0,10]],'#93a39b');
  b.box('paint',0,9.75,2.62,w+.8,.95,.1,'#f1eee4').pane('racead',-7.5,7.5,9.36,10.16,2.68,adUV(i%2?1:0));for(const y of[1.1,1.5])b.box('metal',0,y+.35,.05,w,.05,.05,'#e8e6de');return b.build()};
PF.pits=()=>{const b=new B(),w=60,d=10,n=10;for(let i=0;i<n;i++){const x=-w/2+3+i*6;b.box('render',x-3,1.9,-.2,.7,3.8,.5,'#f3f0e6');b.quad('concrete',[V(x-2.7,.02,0),V(x+2.7,.02,0),V(x+2.7,.02,-7),V(x-2.7,.02,-7)],[[0,0],[5,0],[5,7],[0,7]],'#8f8b84').quad('render',[V(x-2.7,0,-7),V(x+2.7,0,-7),V(x+2.7,3.2,-7),V(x-2.7,3.2,-7)],[[0,0],[5,0],[5,3],[0,3]],['#e8e4d8','#d8dfe6'][i%2]);
      for(const s of[-1,1])b.quad('render',s<0?[V(x-2.7,0,0),V(x-2.7,0,-7),V(x-2.7,3.2,-7),V(x-2.7,3.2,0)]:[V(x+2.7,0,-7),V(x+2.7,0,0),V(x+2.7,3.2,0),V(x+2.7,3.2,-7)],[[0,0],[7,0],[7,3],[0,3]],'#dcd8cc');if(i%3===2)for(let q=0;q<9;q++)b.box('metal',x,.2+q*.34,-.15,5.3,.3,.06,q%2?'#b9372f':'#a8302a');else{b.box('tlamp',x,3.1,-3,.2,.06,3,'#fff');b.box('metal',x+1.9,.5,-6.3,1.2,1,.7,'#b3372f').box('boards',x-1.2,.45,-6.4,2,.9,.8,'#6b5a48')}}
  b.box('render',w/2,1.9,-.2,.7,3.8,.5,'#f3f0e6').box('paint',0,3.65,-.05,w+.8,.95,.6,'#123c8c');for(let i=0;i<4;i++)b.pane('racead',-28+i*14.5,-16+i*14.5,3.22,4.08,.27,adUV([0,1,4,6][i]));
  b.box('concrete',0,4.2,-d/2,w+1,.24,d+1.6,'#d6d2c8');b.wall('render',-w/2,w/2,4.3,7.4,Array.from({length:15},(_,i)=>[-w/2+.6+i*4,-w/2+3.6+i*4,5.1,6.8]),-2.4,.2,'#f3f0e6');for(let i=0;i<15;i++)b.pane('shopglass',-w/2+.6+i*4,-w/2+3.6+i*4,5.1,6.8,-2.55,[0,0,1,1],'#5b6e78');
  for(const y of[4.75,5.25])b.box('metal',0,y,.55,w+.8,.05,.05,'#f4f2ea');for(let x=-w/2;x<=w/2;x+=2)b.box('metal',x,4.8,.55,.05,1,.05,'#f4f2ea');b.box('concrete',0,7.5,-d/2-.6,w+1.4,.3,d-1,'#e6e2d6');b.quad('render',[V(w/2,-2,-d),V(-w/2,-2,-d),V(-w/2,7.4,-d),V(w/2,7.4,-d)],[[0,0],[w,0],[w,9],[0,9]],'#e8e4d8');for(const s of[1,-1])b.quad('render',s>0?[V(w/2+.3,-2,0),V(w/2+.3,-2,-d),V(w/2+.3,7.4,-d),V(w/2+.3,7.4,-2.2)]:[V(-w/2-.3,-2,-d),V(-w/2-.3,-2,0),V(-w/2-.3,7.4,-2.2),V(-w/2-.3,7.4,-d)],[[0,0],[d,0],[d,9],[0,9]],'#efece2');
  // race control
  b.box('render',22,9.6,-5.4,9,4,6,'#f3f0e6').box('concrete',22,11.75,-5.4,10,.3,7,'#e6e2d6').box('shopglass',22,10.1,-2.36,8.2,1.7,.12,'#5b6e78');for(const x of[19.4,22,24.6])b.box('render',x,10.1,-2.3,.14,1.8,.14,'#f3f0e6');b.box('paint',22,8.55,-2.3,9.1,.8,.12,'#0f3d2e').pane('racead',17.8,26.2,8.2,8.9,-2.22,adUV(0));
  for(let i=0;i<9;i++){const x=-28+i*7;b.cyl('metal',x,9.4,-1,.04,.04,4,6,'#f0f0ee');b.quad('fabric',[V(x,10.4,-1),V(x+1.6,10.3,-1),V(x+1.6,11.3,-1),V(x,11.4,-1)],[[0,0],[1,0],[1,1],[0,1]],['#c8102e','#f4f1ea','#1c3f94'][i%3])}return b.build()};
// a tyre-shaped footbridge, the sort of landmark every circuit had
PF.tyrebridge=()=>{const b=new B(),R=10.4;const ring=(k,r0,r1,z0,z1,c)=>{const s=new THREE.Shape();s.absarc(0,0,r1,0,Math.PI,false);s.absarc(0,0,r0,Math.PI,0,true);const g=new THREE.ExtrudeGeometry(s,{depth:z1-z0,bevelEnabled:false,curveSegments:32});g.translate(0,0,z0);b.geo(k,g,c)};
  ring('matte',R-.2,R+1.5,-1.7,1.7,'#17181a');ring('paint',R+.1,R+.35,-1.78,1.78,'#f2c100');for(let i=0;i<46;i++){const a=(i+.5)/46*Math.PI;b.box('matte',Math.cos(a)*(R+1.55),Math.sin(a)*(R+1.55),0,.22,.36,3.3,'#0f1011',0,0,a)}
  b.box('paint',0,5.95,0,2*R-1.2,.3,2.6,'#2b2d30');for(const f of[1,-1]){b.box('paint',0,6.75,f*1.32,2*R-1.6,1.35,.1,'#f2c100');const P=[V(-7.4,6.15,f*1.39),V(7.4,6.15,f*1.39),V(7.4,7.35,f*1.39),V(-7.4,7.35,f*1.39)],u=adUV(4),U=[[u[0],u[1]],[u[2],u[1]],[u[2],u[3]],[u[0],u[3]]];b.quad('racead',f>0?P:[P[1],P[0],P[3],P[2]],U)}
  for(const s of[1,-1])b.box('concrete',s*(R+.65),-.4,0,2.4,1.5,4,'#cbc7bd');return b.build()};
PF.distboard=i=>{const b=new B();for(const x of[-.32,.32])b.box('metal',x,.5,-.03,.05,1.3,.05,'#777');const X=i%2*.5,Y=.5-(i>>1)*.5;b.box('paint',0,1.35,-.02,1.0,1.0,.05,'#ddd').pane('dist',-.48,.48,.87,1.83,.012,[X+.01,Y+.01,X+.49,Y+.49]);return b.build()};
PF.marshal=()=>{const b=new B();b.box('paint',0,.5,-.8,2.2,1.6,1.6,'#e8722a').box('paint',0,1.9,-.8,2.5,.12,2,'#f4f1ea');for(const x of[-1.05,1.05])b.box('paint',x,1.5,0,.08,.9,.08,'#e8722a');b.cyl('metal',1.4,1.6,0,.03,.03,3.2,6,'#eee');b.quad('fabric',[V(1.4,2.4,0),V(2.4,2.35,0),V(2.4,3.1,0),V(1.4,3.15,0)],[[0,0],[1,0],[1,1],[0,1]],'#f2c100');return b.build()};
for(const k of['stand','pits','tyrebridge'])PF[k].solid=true;
// ---- the circuit
function build(x){const{T,C,place,solids,mats,scene,wl,hw,edge,R,face,clear,startS,wind,mx,Mx,mz,Mz,cx,cz}=x,Z=T.relief,N=T.N,ds=T.ds,ix=s=>((Math.round(s/ds)%N)+N)%N,at=u=>startS+u,L=T.len;
  const fields=fieldMat({wind}),tun=T.tuns,inT=(s,m=0)=>tun.some(t=>{const q=((s-t.a+m)%L+L)%L;return q<t.b-t.a+2*m});
  const other=(px,pz,i,r)=>Z.runs(px,pz).some(c=>{let g=Math.abs(c.i-i);g=Math.min(g,N-g);return g>=80&&c.d<r});
  // ribbons laid along the track in short lengths, so what is out of sight is skipped. row(s) gives [x,y,z,u,v,colour?] points across
  const ribbon=(m,s0,s1,step,row,{hard=false,skip,cast=false}={})=>{const n=Math.max(1,Math.round((s1-s0)/step)),per=Math.max(1,Math.round(150/step));for(let a=0;a<n;a+=per){const P=[],U=[],K=[],I=[],e=Math.min(n,a+per);let w=0;
      for(let q=a;q<e;q++){const A=row(s0+(s1-s0)*q/n,q),Bb=row(s0+(s1-s0)*(q+1)/n,hard?q:q+1);if(!A||!Bb)continue;w=A.length;for(let c=0;c<w-1;c++){const Q=[A[c],A[c+1],Bb[c+1],Bb[c]];if(skip&&skip(Q,s0+(s1-s0)*(q+.5)/n))continue;const k=P.length/3;for(const p of Q){P.push(p[0],p[1],p[2]);U.push(p[3],p[4]);K.push(...(p[5]||[1,1,1]))}I.push(k,k+1,k+3,k+1,k+2,k+3)}}
      if(!I.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(K,3));g.setIndex(I);g.computeVertexNormals();
      if(m===fields){// soften the joins, which are separate quads
        const nn=g.attributes.normal;for(let i=0;i<nn.count;i++)nn.setXYZ(i,nn.getX(i)*.35,Math.abs(nn.getY(i)),nn.getZ(i)*.35);g.setAttribute('fd',new THREE.BufferAttribute(new Float32Array(P.length/3),1))}
      const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.castShadow=cast;scene.add(o)}};
  const pt=(s,d,dy=0)=>{const p=T.at(s,d);return[p.x,p.y+dy,p.z]};
  // ---- how far a car can run off, before the barrier. Corners get room on the outside, bridges and tunnels none
  const pitA=at(-104),pitB=at(52),pit=s=>{const u=((s-pitA)%L+L)%L;return u<pitB-pitA};
  for(const sd of[1,-1]){const w=wl[sd];for(let i=0;i<N;i++){const s=i*ds;let k=0;for(let q=-24;q<=44;q+=4){const c=T.k[(i-q+N*2)%N]*-sd;k=Math.max(k,c)}let v=edge+.2+10*sm((k-.006)/.009);
      if(v>edge+.3)for(let d=edge+1;d<=v+5;d+=1){const p=T.at(s,sd*d);if(other(p.x,p.z,i,edge+7)){v=Math.max(edge+.2,d-5);break}}
      if(Z.walled[i])v=edge+.15;if(Z.bridge[i])v=edge-.35;if(inT(s,1))v=WR-.1;if(sd>0&&pit(s))v=edge-.1;w[i]=v}
    for(let q=0;q<2;q++){for(let i=0;i<2*N;i++)w[i%N]=Math.min(w[i%N],w[(i-1+N)%N]+.4);for(let i=2*N;i>0;i--)w[i%N]=Math.min(w[i%N],w[(i+1)%N]+.4)}T.soft[sd].fill(0)}
  // ---- ground: a coarse sheet that stays under everything, and finer banks beside the track
  {const S=2600,n=236,G=new THREE.PlaneGeometry(S,S,n,n);G.rotateX(-Math.PI/2);G.translate(cx,0,cz);const p=G.attributes.position,u=G.attributes.uv,f=new Float32Array(p.count);for(let i=0;i<p.count;i++){const X=p.getX(i),Q=p.getZ(i);let y=C.h(X,Q),near=X>mx-60&&X<Mx+60&&Q>mz-60&&Q<Mz+60;if(near){for(const c of Z.runs(X,Q))if(c.d<26)y=Math.min(y,Z.Y[c.i]-(Z.walled[c.i]?1:.25))}p.setY(i,y-.35);u.setXY(i,X,Q);const e=Math.max(mx-X,X-Mx,mz-Q,Q-Mz);f[i]=cl((e-25)/40,0,1)}G.computeVertexNormals();G.setAttribute('fd',new THREE.BufferAttribute(f,1));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(p.count*3).fill(1),3));const o=new THREE.Mesh(G,fields);o.receiveShadow=true;scene.add(o)}
  const bank=[0,.7,1.9,3.2,7,11,16,22,29,37];
  for(const sd of[1,-1])ribbon(fields,0,L,3,s=>{const i=ix(s),lim=inT(s,.5)?WR:Z.walled[i]?edge+.35:1e9;const r=bank.map((b,c)=>{const d=Math.min(hw-.05+b,lim),q=pt(s,sd*d,c===0?-.02:c===bank.length-1?-1.6:.03);return[q[0],q[1],q[2],q[0],q[2],c<2?[1.12,1.02,.9]:[1,1,1],d]});return sd>0?r:r.reverse()},{skip:(Q,s)=>{const i=ix(s),d=Math.max(...Q.map(q=>q[6]));if(Math.abs(Q[0][6]-Q[1][6])<.01)return true;if(d<=edge+.4)return false;const X=(Q[0][0]+Q[2][0])/2,Y=(Q[0][2]+Q[2][2])/2;return Z.runs(X,Y).some(c=>{let g=Math.abs(c.i-i);g=Math.min(g,N-g);return g>=80&&(c.d<edge+1.4||c.d<d-3&&!Z.walled[c.i])})||Q.some(q=>Z.runs(q[0],q[2]).some(c=>{let g=Math.abs(c.i-i);g=Math.min(g,N-g);return g>=80&&Z.walled[c.i]&&c.d<edge+.3}))}});
  // ---- kerbs, white lines and gravel
  const hot=(i,r)=>{let m=0;for(let q=-r;q<=r;q+=3)m=Math.max(m,Math.abs(T.k[(i+q+N)%N]));return m};
  const km=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),line=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  for(const sd of[1,-1]){const o=r=>sd>0?r:r.reverse();ribbon(km,0,L,2,(s,q)=>{const i=ix(s);if(hot(i,15)<.011||inT(s,3))return null;const c=q%2?[.78,.05,.05]:[.90,.89,.85];return o([[hw-.12,.012],[hw+.35,.05],[hw+.95,.075],[hw+1.12,.02]].map(([d,y])=>[...pt(s,sd*d,y),d,s,c]))},{hard:true});
    ribbon(line,0,L,3,s=>o([[hw-.32],[hw-.18]].map(([d])=>[...pt(s,sd*d,.012),0,0,[.80,.79,.75]])));
    ribbon(mats.gravel,0,L,3,s=>{const i=ix(s),w=wl[sd][i];if(w<edge+4)return null;const a=hw+3.4,b=w-.6;return o([a,a+.4,(a+b)/2,b].map((d,c)=>{const p=pt(s,sd*d,c?.075:.03);return[...p,p[0],p[2],[1.9,1.75,1.45]]}))})}
  // ---- barriers
  const plain=(s,sd)=>{const i=ix(s);return!(Z.walled[i]&&wallTop(s,sd)>.3||Z.bridge[i]||inT(s,.5)||sd>0&&pit(s))};
  const wallTop=(s,sd)=>{const p=T.at(s,sd*(edge+.5));return Z.out(p.x,p.z)-Z.Y[ix(s)]};const posts=[];
  for(const sd of[1,-1]){ribbon(mats.armco,0,L,3,s=>{if(!plain(s,sd))return null;const d=wl[sd][ix(s)]+.22,p=T.at(s,sd*d);return[[.0,.34],[.07,.42],[.0,.52],[.07,.62],[.07,.70],[.0,.80],[.07,.90],[.0,.98]].map(([o,y],c)=>{const q=T.at(s,sd*(d-o));return[q.x,p.y+y,q.z,0,0,c===2||c===5?[.55,.56,.57]:[1,1,1]]})},{cast:true});
    for(let s=0;s<L;s+=4)if(plain(s,sd)){const p=T.at(s,sd*(wl[sd][ix(s)]+.36));posts.push([p.x,p.y+.3,p.z,p.yaw])}
    // tyre stacks soften the outside of the tight bends
    for(let s=0,n=0;s<L;s+=2.42,n++){const i=ix(s);if(T.k[i]*-sd>.015&&wl[sd][i]>edge+4){const p=T.at(s,sd*(wl[sd][i]-.45));place('tyres'+Math.floor(n/5)%3,p.x,p.y+.05,p.z,face(p,sd))}}}
  const b=new B();for(const[a,y,c,w]of posts)b.box('metal',a,y,c,.1,1.3,.12,'#8d9193',0,w);
  // ---- retaining walls, bridge decks and parapets
  for(const sd of[1,-1]){ribbon(mats.wallc,0,L,2,s=>{const i=ix(s);if(!Z.walled[i])return null;const h=wallTop(s,sd);if(h<.12)return null;const p=T.at(s,sd*(edge+.35)),under=Z.X.some(c=>{const n=T.near(p.x,p.z,c.up,60);return c.lo&&Math.abs(((i-c.lo+N*1.5)%N)-N/2)<60&&Math.abs(n.d)<edge+.5}),t=Z.Y[i]+h+(under?-.5:.32);const r=[[edge+.35,Z.Y[i]-.6],[edge+.35,t],[edge+.8,t],[edge+.8,t-.7]].map(([d,y],c)=>{const q=T.at(s,sd*d);return[q.x,y,q.z,s,y+(c>1?.5:0),under&&c>0?[.55,.55,.55]:[1,1,1]]});return sd>0?r:r.reverse()},{cast:true});
    // turf up to the back of the wall
    ribbon(fields,0,L,1.5,s=>{const i=ix(s);if(!Z.walled[i]||wallTop(s,sd)<.12)return null;const r=[.7,2,4,7].map(o=>{const q=T.at(s,sd*(edge+o));return[q.x,Z.out(q.x,q.z)+.06,q.z,q.x,q.z]});return sd>0?r:r.reverse()},{skip:(Q,s)=>{const i=ix(s),X=(Q[0][0]+Q[2][0])/2,Y=(Q[0][2]+Q[2][2])/2;return Z.runs(X,Y).some(c=>{let g=Math.abs(c.i-i);g=Math.min(g,N-g);return g>=80&&c.d<edge+.2})}});
    // handrail along the top
    ribbon(mats.armco,0,L,3,s=>{const i=ix(s);if(!Z.walled[i]||wallTop(s,sd)<1.2)return null;const q=T.at(s,sd*(edge+.6));if(other(q.x,q.z,i,edge+.6))return null;const y=Z.Y[i]+wallTop(s,sd)+.32;return[[q.x,y+.92,q.z,0,0],[q.x,y+1.0,q.z,0,0]]});
    for(let s=0;s<L;s+=3){const i=ix(s),h=Z.walled[i]?wallTop(s,sd):0;if(h<1.2)continue;const q=T.at(s,sd*(edge+.6));if(!other(q.x,q.z,i,edge+.6))b.box('metal',q.x,Z.Y[i]+h+.78,q.z,.06,.95,.06,'#c3c7c9',0,q.yaw).box('metal',q.x,Z.Y[i]+h+.80,q.z,.04,.04,3.05,'#c3c7c9',0,q.yaw)}}
  Z.X.forEach((c,n)=>{const sc=c.up*ds,h=c.half,W=edge+.35;const y0=Z.Y[c.up];
    ribbon(mats.wallc,sc-h-9,sc+h+9,1.5,s=>[[W,-.9],[W,.95],[W-.32,.95],[W-.32,-.05]].map(([d,y],q)=>[...pt(s,d,0).map((v,k)=>k===1?Z.Y[ix(s)]+y:v),s,y+q*.3]),{cast:true});ribbon(mats.wallc,sc-h-9,sc+h+9,1.5,s=>[[W-.32,-.05],[W-.32,.95],[W,.95],[W,-.9]].map(([d,y],q)=>[...pt(s,-d,0).map((v,k)=>k===1?Z.Y[ix(s)]+y:v),s,y+q*.3]),{cast:true});
    ribbon(mats.wallc,sc-h-1.5,sc+h+1.5,2,s=>[[W,-DECK],[W/3,-DECK],[-W/3,-DECK],[-W,-DECK]].map(([d,y])=>{const p=T.at(s,d);return[p.x,Z.Y[ix(s)]+y,p.z,d,s,[.62,.62,.62]]}),{cast:true});
    for(let q=-4;q<=4;q++)for(const e of[.55]){const d=q*W/4.3,p=T.at(sc,d);b.box('metal',p.x,Z.Y[c.up]-DECK-e/2,p.z,.34,e,2*h+1,'#5d7a86',0,p.yaw)}
    for(const f of[1,-1]){const p=T.at(sc,f*(W+.06)),yaw=Math.atan2(-p.tz*f,p.tx*f),w=Math.min(15,2*h-3);const M=new THREE.Matrix4().makeRotationY(yaw).setPosition(p.x,y0+.05,p.z);const g=new THREE.PlaneGeometry(w,1.35),u=adUV(n?1:0),U=g.attributes.uv;for(let i=0;i<4;i++)U.setXY(i,U.getX(i)?u[2]:u[0],U.getY(i)?u[3]:u[1]);b.geo('racead',g,'#fff',M);
      for(let s=sc-h-8;s<=sc+h+8;s+=3){const t=T.at(s,f*(W-.16));b.box('metal',t.x,Z.Y[ix(s)]+1.4,t.z,.06,.95,.06,'#e6e8e8',0,t.yaw)}}
    for(const f of[1,-1])ribbon(mats.mesh,sc-h-8,sc+h+8,2,s=>{const p=T.at(s,f*(W-.16)),y=Z.Y[ix(s)];return[[p.x,y+.95,p.z,s/.11,0],[p.x,y+1.85,p.z,s/.11,8]]})});
  // ---- tunnels: concrete box, grassed over, with a broad face at each end
  for(const t of tun){const a=t.a,e=t.b,Y=s=>Z.Y[ix(s)],top=TH+1.6,W2=WR+7;const sec=[[WR,-.1],[WR,1.5],[WR,1.501],[WR,1.72],[WR,1.721],[WR,TH-.9],[WR-1.1,TH],[0,TH+.05],[-WR+1.1,TH],[-WR,TH-.9],[-WR,1.721],[-WR,1.72],[-WR,1.501],[-WR,1.5],[-WR,-.1]];let l=0;const Lg=[0];for(let i=1;i<sec.length;i++){l+=Math.hypot(sec[i][0]-sec[i-1][0],sec[i][1]-sec[i-1][1]);Lg.push(l)}
    ribbon(mats.wallc,a,e,3,s=>sec.map(([d,y],i)=>{const p=T.at(s,d);const e_=sec.length-1-i,c=i===2||i===3||e_===2||e_===3?[.95,.42,.08]:i<2||e_<2?[1.15,1.15,1.12]:[.78,.77,.74];return[p.x,Y(s)+y,p.z,Lg[i],s,c]}),{cast:true});
    for(const f of[1,-1])ribbon(mats.wallc,a-.5,e+.5,3,s=>{const r=[hw+.02,WR+.05].map(d=>{const p=T.at(s,f*d);return[p.x,Y(s)+.05,p.z,d,s,[.8,.8,.78]]});return f>0?r:r.reverse()});
    for(let s=a+4;s<e-2;s+=8)for(const f of[1,-1]){const p=T.at(s,f*3.2);b.box('metal',p.x,Y(s)+TH-.07,p.z,.4,.12,2.1,'#777',0,p.yaw).box('tlamp',p.x,Y(s)+TH-.16,p.z,.26,.07,1.9,'#fff',0,p.yaw)}
    const D=[-40,-30,-W2-2.5,-W2+2,0,W2-2,W2+2.5,30,40],yy=(s,d)=>{const q=Math.abs(d),p=T.at(s,d),g=Z.out(p.x,p.z);return q>39?g-1.4:g+(Y(s)+top-g)*(1-sm((q-W2+2.5)/(31-W2)))};
    ribbon(fields,a,e,4,s=>D.map(d=>{const p=T.at(s,d);return[p.x,yy(s,d),p.z,p.x,p.z]}).reverse().reverse(),{cast:true});
    for(const[s,dir]of[[a,-1],[e,1]]){const p=T.at(s),S=new THREE.Shape(),n=28;S.moveTo(-38,-3);for(let i=0;i<=n;i++){const d=-38+76*i/n;S.lineTo(d,yy(s,d)-Y(s)+.35)}S.lineTo(38,-3);S.lineTo(WR,-3);S.lineTo(WR,TH-.9);S.lineTo(WR-1.1,TH);S.lineTo(-WR+1.1,TH);S.lineTo(-WR,TH-.9);S.lineTo(-WR,-3);S.lineTo(-38,-3);
      const g=new THREE.ExtrudeGeometry(S,{depth:.7,bevelEnabled:false});g.translate(0,0,-.35);g.applyMatrix4(new THREE.Matrix4().makeBasis(V(-p.tz,0,p.tx),V(0,1,0),V(-p.tx,0,-p.tz)).setPosition(p.x,Y(s),p.z));b.geo('wallc',g,'#fff');
      const M=new THREE.Matrix4().makeRotationY(Math.atan2(p.tx*dir,p.tz*dir)).setPosition(p.x+p.tx*dir*.42,Y(s)+TH+.95,p.z+p.tz*dir*.42),q=new THREE.PlaneGeometry(11,1.1),u=adUV(0),U=q.attributes.uv;for(let i=0;i<4;i++)U.setXY(i,U.getX(i)?u[2]:u[0],U.getY(i)?u[3]:u[1]);b.geo('racead',q,'#fff',M)}
    for(let s=a+5;s<e-4;s+=7)for(const f of[1,-1])if(R()<.8){const d=f*R.r(3,26),p=T.at(s,d);place('tree'+R.pick([4,5,7,9,10]),p.x,yy(s,d)-.2,p.z,R.r(0,6),R.r(.6,.95))}}
  // ---- pits, start line stands and landmarks
  const site=(k,s,sd,d,r=0)=>{const p=T.at(s,sd*d);place(k,p.x,p.y,p.z,face(p,sd)+r);return p};
  ribbon(mats.lane,pitA-6,pitB+6,4,s=>[edge+.9,edge+5,edge+10.6].map(d=>[...pt(s,d,.10),d,s]));for(const s of[at(-60),at(2)])site('pits',s,1,edge+10.8);
  ribbon(mats.wallc,pitA,pitB,3,s=>[[edge+.15,-.2],[edge+.15,1.0],[edge+.5,1.0],[edge+.5,-.2]].map(([d,y],q)=>{const p=T.at(s,d);return[p.x,p.y+y,p.z,s,y+q*.2]}),{cast:true});
  ribbon(line,pitA,pitB,3,s=>[[edge+3.6],[edge+3.75]].map(([d])=>[...pt(s,d,.125),0,0,[.8,.79,.75]]));for(let s=pitA+8;s<pitB-4;s+=12){const p=T.at(s,edge+.32);b.box('paint',p.x,p.y+1.3,p.z,.06,.6,1.5,R.pick(['#c8102e','#1c3f94','#f2c100']),0,p.yaw)}
  for(let s=pitA+6;s<pitB-3;s+=R.r(5,11)){const p=T.at(s,edge+R.r(1.6,9));place('person'+R.i(0,19),p.x,p.y+.1,p.z,R.r(0,6.28))}
  let nS=0;const stand=(s,sd,d)=>{const p=T.at(s,sd*d),q=T.at(s,sd*(d+9));if(!clear(q.x,q.z,edge+11)||!clear(p.x,p.z,d-3))return;place('stand'+nS++%3,p.x,Math.min(p.y,q.y)-.2,p.z,face(p,sd))};
  for(let i=0;i<5;i++)stand(at(-78+i*25),-1,edge+6.5);
  // more stands where a bend gives a view, on its outside
  const bends=[];{let r=null;for(let i=0;i<=N;i++){const k=T.k[i%N];if(Math.abs(k)>.008&&i<N){if(!r)r=[i,k]}else if(r){if((i-r[0])*ds>18)bends.push([r[0]*ds,i*ds,r[1]>0?-1:1]);r=null}}}
  T.bends=bends;for(const[q,a]of[[1,.5],[4,.5],[6,.5]]){const e=bends[q];if(e)stand(e[0]+(e[1]-e[0])*a,e[2],wl[e[2]][ix(e[0]+(e[1]-e[0])*a)]+6)}
  {let best=null;for(let s=0;s<L;s+=5){let m=0;for(let q=-20;q<=20;q+=5)m=Math.max(m,Math.abs(T.at(s+q).k));const u=((s-startS)%L+L)%L;if(m<.002&&u>L*.42&&u<L*.62&&!inT(s,30)&&!Z.walled[ix(s)]&&!Z.bridge[ix(s)]&&Math.abs(Z.off[ix(s)])<.6){best=s;break}}if(best!==null){const p=T.at(best);place('tyrebridge',p.x,p.y,p.z,p.yaw)}}
  // braking boards, marshals and a few hoardings
  for(const[a,e,sd]of bends){if((e-a)<30)continue;[0,1,2].forEach(i=>{const s=a-90+i*30;if(plain(s,sd)&&hot(ix(s),6)<.006){const p=T.at(s,sd*(hw+1.9));place('distboard'+i,p.x,p.y,p.z,face(p,sd)+ -sd*.9)}});const m=e+16,i=ix(m);if(plain(m,sd))site('marshal',m,sd,wl[sd][i]+2.4)}
  // a short run of boards half way down each long straight
  for(const[u,sd]of[[1130,-1],[1700,1],[2120,1]])for(let i=0;i<4;i++){const s=at(u)+i*9.4,q=ix(s);if(!plain(s,sd))continue;const p=T.at(s,sd*(wl[sd][q]+1.5)),M=new THREE.Matrix4().makeRotationY(face(p,sd)).setPosition(p.x,p.y+1.05,p.z),g=new THREE.PlaneGeometry(9,1.12),u_=adUV([1,6,3,5][(i+(u>1500))%4]),U=g.attributes.uv;for(let k=0;k<4;k++)U.setXY(k,U.getX(k)?u_[2]:u_[0],U.getY(k)?u_[3]:u_[1]);b.geo('racead',g,'#fff',M).box('metal',p.x,p.y+.9,p.z,9,.08,.05,'#777',0,face(p,sd))}
  // spectators on the banks behind a low fence, thickest near the start
  const crowdAt=(s0,s1,sd,g)=>{for(let s=s0;s<s1;s+=g){const i=ix(s);if(!plain(s,sd))continue;const d=wl[sd][i]+R.r(2.6,6),p=T.at(s,sd*d);if(clear(p.x,p.z,edge+2))place('person'+R.i(0,19),p.x,p.y,p.z,face(p,sd)+R.r(-.4,.4))}};
  crowdAt(at(-84),at(56),-1,2.1);for(const[a,e,sd]of bends)crowdAt(a,e,sd,4.4);
  // trees: scattered clumps outside, and a wood behind the far side
  for(let q=0;q<3400;q++){const X=R.r(mx-150,Mx+150),Y=R.r(mz-150,Mz+150),c=Math.sin(X*.021+2)*Math.sin(Y*.018+1)+.35*Math.sin(X*.06)*Math.sin(Y*.05);if(c<.20)continue;const n=T.near(X,Y);if(n.dist<edge+17||tun.some(t=>Math.hypot(X-t.p.x,Y-t.p.z)<(t.b-t.a)/2+26)||T.near(X,Y).dist<44&&pit(n.s)||Math.abs(n.s-startS)<130&&n.dist<56)continue;place('tree'+R.pick([1,2,3,4,5,6,7,8]),X,Z.h(X,Y)-.2,Y,R.r(0,6.28),R.r(.8,1.3))}
  const G=b.build();for(const k in G){const o=new THREE.Mesh(G[k],mats[k]);o.castShadow=!/tlamp|racead/.test(k);o.receiveShadow=true;scene.add(o)}}
