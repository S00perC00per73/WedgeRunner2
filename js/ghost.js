// Your best lap on each circuit, kept between visits and played back as a see-through car to chase.
import * as THREE from 'three';
const HZ=15,KEY='sgp-ghost-',N=5,K=[50,50,1e4,100,1]; // x and z in 2 cm steps, yaw, steering, brake
const enc=a=>{const u=new Uint8Array(a.buffer);let s='';for(let i=0;i<u.length;i+=4096)s+=String.fromCharCode(...u.subarray(i,i+4096));return btoa(s)},dec=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new Int16Array(u.buffer)};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),good=o=>o&&o.v===1&&o.time>5&&o.time<1200&&typeof o.d==='string'&&/^\w+$/.test(o.car);
// browser storage first, and the preview's own per-person storage where the page has it
let cloud;export const store=()=>cloud||(cloud=(async()=>{try{if(!self.claude?.use)return null;const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return null;const id=await user.id();return id?db.collection('data/users/'+id):null}catch{return null}})());
export const readLocal=id=>{try{const o=JSON.parse(localStorage.getItem(KEY+id));return good(o)?o:null}catch{return null}};
export async function readCloud(id){try{const c=await store();if(!c)return null;const s=await c.doc('ghost-'+id).get();const o=s.exists?s.data():null;return good(o)?{...o}:null}catch{return null}}
export async function save(id,o){let ok=false;try{localStorage.setItem(KEY+id,JSON.stringify(o));ok=true}catch{}try{const c=await store();if(c){await c.doc('ghost-'+id).set(o);ok=true}}catch{}return ok}
export class Tape{ // records one lap
  constructor(){this.a=[];this.n=0}
  add(t,c){while(this.n/HZ<=t+1e-6){this.n++;this.a.push(Math.round(c.p.x*K[0]),Math.round(c.p.z*K[1]),Math.round(wrap(c.yaw)*K[2]),Math.round(c.steer*K[3]),c.bl>.5?1:0)}}
  pack(time,car){return{v:1,time,car,d:enc(Int16Array.from(this.a))}}}
export class Ghost{
  constructor(o,T){this.o=o;this.time=o.time;this.a=dec(o.d);this.n=Math.floor(this.a.length/N);
    // when the ghost passed each point of the track, for the running gap
    const w=this.when=new Float32Array(T.N).fill(-1);let i=T.near(this.a[0]/K[0],this.a[1]/K[1]).i,last=i,lt=0;w[i]=0;for(let k=1;k<this.n;k++){const j=T.near(this.a[k*N]/K[0],this.a[k*N+1]/K[1],last,20).i,t=k/HZ;let s=j-last;if(s>T.N/2)s-=T.N;if(s<-T.N/2)s+=T.N;for(let q=1;q<=s;q++){const e=(last+q)%T.N;if(w[e]<0)w[e]=lt+(t-lt)*q/s}if(s>0){last=j;lt=t}}
    let p=0;for(let q=0;q<T.N;q++){const e=(i+q)%T.N;if(w[e]<0)w[e]=p;else p=w[e]}}
  at(t,c){const f=Math.max(0,Math.min(this.n-1.001,t*HZ)),i=Math.floor(f),u=f-i,A=this.a,g=(j,k)=>A[Math.max(0,Math.min(this.n-1,j))*N+k];
    const cr=k=>{const a=g(i-1,k),b=g(i,k),d=g(i+1,k),e=g(i+2,k);return(b+.5*u*(d-a+u*(2*a-5*b+4*d-e+u*(3*(b-d)+e-a))))/K[k]};const x=cr(0),z=cr(1);const y0=g(i,2)/K[2],y1=g(i+1,2)/K[2];
    c.p.x=x;c.p.z=z;c.vx=(g(i+1,0)-g(i,0))/K[0]*HZ;c.vz=(g(i+1,1)-g(i,1))/K[1]*HZ;c.yaw=y0+wrap(y1-y0)*u;c.steer=(g(i,3)*(1-u)+g(i+1,3)*u)/K[3];c.hold=!!g(i,4)}
  gap(i,t){return t-this.when[i]}}
// one cool glassy material for the whole car: brighter at the edges, and it thins out when you drive into it
export function ghostly(car){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{k:{value:1}},vertexShader:'varying vec3 n,p;void main(){n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',fragmentShader:'varying vec3 n,p;uniform float k;void main(){vec3 N=normalize(n),V=normalize(-p);float f=pow(1.-abs(dot(N,V)),2.2),near=smoothstep(2.2,7.,length(p));gl_FragColor=vec4(mix(vec3(.16,.42,.62),vec3(.75,1.25,1.5),f),(.20+.62*f)*near*k);}'});
  const glass=new Set([car.userData.glassOut,car.userData.glassIn]);car.traverse(o=>{if(!o.isMesh)return;const M=[].concat(o.material);if(M.some(q=>q.transparent||q.blending!==THREE.NormalBlending)&&!M.some(q=>glass.has(q))){o.visible=false;o.userData.off=1;return}o.material=m;o.castShadow=o.receiveShadow=false;o.renderOrder=4});return m}
