// Procedural textures. Everything is painted at load time, so the game ships no image files.
import * as THREE from 'three';
export function rng(seed){let a=seed>>>0;const f=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  f.r=(a,b)=>a+(b-a)*f();f.i=(a,b)=>Math.floor(f.r(a,b+1));f.pick=A=>A[Math.floor(f()*A.length)];return f}
export const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
export function toTex(c,{srgb=true,repeat=true,aniso=16}={}){const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=aniso;return t}
// tileable value noise, fbm
export function noise(n,cells,oct,seed){
  const o=new Float32Array(n*n);let amp=1,tot=0;const R=rng(seed);
  for(let q=0;q<oct;q++){const c=cells<<q;if(c>n)break;const g=new Float32Array(c*c);for(let i=0;i<g.length;i++)g[i]=R();
    for(let y=0;y<n;y++){const v=y*c/n,j=v|0,b=v-j,sb=b*b*(3-2*b),j1=(j+1)%c;for(let x=0;x<n;x++){const u=x*c/n,i=u|0,a=u-i,sa=a*a*(3-2*a),i1=(i+1)%c;
      o[y*n+x]+=amp*((g[j*c+i]*(1-sa)+g[j*c+i1]*sa)*(1-sb)+(g[j1*c+i]*(1-sa)+g[j1*c+i1]*sa)*sb)}}
    tot+=amp;amp*=.5}
  for(let i=0;i<o.length;i++)o[i]/=tot;return o}
export function normalFrom(h,n,m,strength){const c=canvas(n,m),x=c.getContext('2d'),d=x.createImageData(n,m);
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=h[j*n+(i+1)%n]-h[j*n+(i+n-1)%n],b=h[((j+1)%m)*n+i]-h[((j+m-1)%m)*n+i];
    const X=-a*strength,Y=b*strength,l=1/Math.hypot(X,Y,1),k=(j*n+i)*4;d.data[k]=(X*l*.5+.5)*255;d.data[k+1]=(Y*l*.5+.5)*255;d.data[k+2]=(l*.5+.5)*255;d.data[k+3]=255}
  x.putImageData(d,0,0);return toTex(c,{srgb:false})}
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
// generic: fn(x,y,i)->[r,g,b,height,rough] over an n*m tile
export function surface(n,m,fn,strength){
  const c=canvas(n,m),x=c.getContext('2d'),d=x.createImageData(n,m),r=canvas(n,m),rx=r.getContext('2d'),rd=rx.createImageData(n,m),h=new Float32Array(n*m);
  for(let j=0,i=0;j<m;j++)for(let k=0;k<n;k++,i++){const o=fn(k,j,i);h[i]=o[3];const q=i*4;d.data[q]=o[0];d.data[q+1]=o[1];d.data[q+2]=o[2];d.data[q+3]=255;
    const R=clamp(o[4])*255;rd.data[q]=o[5]===undefined?255:o[5]*255;rd.data[q+1]=R;rd.data[q+2]=0;rd.data[q+3]=255}
  x.putImageData(d,0,0);rx.putImageData(rd,0,0);
  return{map:toTex(c),roughnessMap:toTex(r,{srgb:false}),normalMap:normalFrom(h,n,m,strength),canvas:c}}
export function brick(seed,cols,mortar,n=1024){ // tile 1.8 x 1.8 m : 8 bricks x 24 courses
  const f=noise(n,8,6,seed),g=noise(n,64,4,seed+1),R=rng(seed+2),bx=8,by=24,tint=[];
  for(let i=0;i<(bx+1)*by*2;i++){const c=R.pick(cols),l=R.r(.82,1.13);tint.push([c[0]*l,c[1]*l,c[2]*l,R.r(-.12,.12)])}
  return surface(n,n,(x,y,i)=>{const row=Math.floor(y*by/n),off=row%2?.5:0;let u=x*bx/n+off,v=y*by/n-row;const col=Math.floor(u);u-=col;
    const w=n/bx,hh=n/by,wob=(g[i]-.5)*3;const ex=Math.min(u,1-u)*w+wob,ey=Math.min(v,1-v)*hh+wob;const e=clamp((Math.min(ex-2.3,ey-2.6))/2.4);
    const t=tint[row*(bx+1)*2+(col%bx)*1],s=.78+f[i]*.44+(g[i]-.5)*.36;const soot=.72+.5*f[i];
    return[0,1,2].map(q=>(t[q]*s*e+mortar[q]*(.8+g[i]*.4)*(1-e))*soot).concat([e*(.8+t[3]+g[i]*.35),.93-.1*e])},2.2)}
export function asphalt(seed,wet,n=1024){
  const a=noise(n,256,2,seed),b=noise(n,4,6,seed+3),c=noise(n,32,3,seed+5),R=rng(seed);const sp=new Float32Array(n*n);
  for(let k=0;k<26000;k++){const x=R.i(0,n-1),y=R.i(0,n-1),v=R.r(-.5,1);sp[y*n+x]=v;sp[y*n+(x+1)%n]=v*.8;sp[((y+1)%n)*n+x]=v*.7}
  return surface(n,n,(x,y,i)=>{const v=(wet?34:74)+(a[i]-.5)*34+(b[i]-.5)*34+sp[i]*26+(c[i]-.5)*10;return[v*1.0,v*.985,v*.97,a[i]*.55+sp[i]*.45,wet?clamp(.62-b[i]*.35):.86+a[i]*.1]},1.7)}
export function slabs(seed,wet,n=1024){ // 2.4 m tile, staggered 600x600/900 paving
  const f=noise(n,8,6,seed),g=noise(n,128,3,seed+1),R=rng(seed+4);const L=[];for(let i=0;i<64;i++)L.push(R.r(.86,1.1));
  return surface(n,n,(x,y,i)=>{const row=Math.floor(y*4/n);let u=x*3/n+(row%2?.5:0),v=y*4/n-row;const col=Math.floor(u);u-=col;const e=clamp((Math.min(Math.min(u,1-u)*n/3,Math.min(v,1-v)*n/4)-2)/3);
    const s=L[row*8+col%3]*(.8+f[i]*.36+(g[i]-.5)*.22)*(.55+.45*e)*(wet?.5:1);return[150*s,145*s,134*s,e+g[i]*.22+L[row*8+col%3]*.2,wet?.42+f[i]*.3:.9]},1.6)}
export function slates(seed,col,n=512){ // 2.4 m tile
  const f=noise(n,8,5,seed),g=noise(n,64,3,seed+1),R=rng(seed);const L=[];for(let i=0;i<200;i++)L.push(R.r(.75,1.2));
  return surface(n,n,(x,y,i)=>{const row=Math.floor(y*12/n);let u=x*8/n+(row%2?.5:0),v=y*12/n-row;const c=Math.floor(u);u-=c;const e=clamp(Math.min(u,1-u)*n/8-.8);
    const s=L[row*9+c%8]*(.72+f[i]*.5+(g[i]-.5)*.3)*(.45+.55*e)*(v<.08?.6:1);return[col[0]*s,col[1]*s,col[2]*s,(v)*.9*e+g[i]*.2,.55+g[i]*.3]},2.4)}
export function plaster(seed,col,str=1.4,n=512,rough=.9){const f=noise(n,4,7,seed),g=noise(n,64,4,seed+1);
  return surface(n,n,(x,y,i)=>{const s=.80+f[i]*.3+(g[i]-.5)*.22;return[col[0]*s,col[1]*s,col[2]*s,g[i]*.8+f[i]*.3,rough-.1*f[i]]},str)}
