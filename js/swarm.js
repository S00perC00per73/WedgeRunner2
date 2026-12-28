// Draws thousands of repeated props in a handful of calls. Each frame only what the camera can see, or what can throw a shadow into view, is sent to the graphics card.
import * as THREE from 'three';
const SHADOW=88; // metres: anything nearer may cast into the picture even from behind the camera
export class Swarm{
  // list: [Matrix4,...]. near: {material:geometry}. far: lighter models used beyond `reach`. range: not drawn past this distance
  constructor(scene,mats,list,{near,far=null,away=null,reach=1e9,range=1e9,cast=m=>true}){const n=this.n=list.length;this.base=new Float32Array(n*16);this.r=0;list.forEach((M,i)=>M.toArray(this.base,i*16));this.reach=reach;this.range=range;this.dirty=true;this.sets=[];this.parts=[];
    const mk=(G,band)=>{const s={band,meshes:[]};for(const m in G){const g=G[m];if(!g.boundingSphere)g.computeBoundingSphere();this.r=Math.max(this.r,g.boundingSphere.center.length()+g.boundingSphere.radius);const I=new THREE.InstancedMesh(g,mats[m],n);I.count=0;I.frustumCulled=false;I.instanceMatrix.setUsage(THREE.DynamicDrawUsage);I.castShadow=band!=='away'&&cast(m);I.receiveShadow=band!=='away';scene.add(I);
        // crashed props move or lose a part, so each part can carry its own copy of the matrices
        let p=this.parts.find(q=>q.m===m);if(!p){p={m,own:null};const w=this;p.h={userData:{wide:1},instanceMatrix:{set needsUpdate(v){w.dirty=true}},setMatrixAt(i,M){if(!p.own)p.own=w.base.slice();M.toArray(p.own,i*16);w.dirty=true}};this.parts.push(p)}s.meshes.push([I,p])}this.sets.push(s)};
    mk(near,far?'near':'near');mk(far||near,'cast');mk(away||far||near,'away')}
  handles(i){return this.parts.map(p=>[p.h,i,p.m])}
  // dir: view direction, or null to include everything around p
  update(p,dir,cs){const B=this.base,c=[0,0,0],R=this.r,reach=this.reach+R,range=this.range+R;for(const s of this.sets)for(const e of s.meshes)e[2]=e[0].instanceMatrix.array;
    for(let i=0,o=0;i<this.n;i++,o+=16){const x=B[o+12]-p.x,y=B[o+13]-p.y,z=B[o+14]-p.z,d2=x*x+y*y+z*z;if(d2>range*range)continue;let k;if(d2<reach*reach)k=this.reach>1e8?(d2<(SHADOW+R)**2?1:2):0;else k=d2<(SHADOW+R)**2?1:2;const d=Math.sqrt(d2);
      if(dir&&d>R&&!(d<SHADOW*.72+R)){const a=x*dir.x+y*dir.y+z*dir.z;if(a<-R)continue;const ca=a/d,sr=R/d;/* cone against sphere */if(ca<cs&&Math.acos(Math.max(-1,Math.min(1,ca)))-Math.asin(Math.min(1,sr))>Math.acos(cs))continue}
      const w=c[k]++*16;for(const e of this.sets[k].meshes){const S=e[1].own||B,A=e[2];for(let j=0;j<16;j++)A[w+j]=S[o+j]}}
    this.sets.forEach((s,k)=>{for(const[I]of s.meshes){I.count=c[k];I.visible=c[k]>0;if(c[k]){const a=I.instanceMatrix;a.clearUpdateRanges();a.addUpdateRange(0,c[k]*16);a.needsUpdate=true}}});this.dirty=false}
}
export class Herd{constructor(){this.L=[];this.p=new THREE.Vector3(1e9,0,0);this.d=new THREE.Vector3()}
  // how close a tree has to be before its full model is used
  near(r){for(const s of this.L)if(s.reach<1e8){s.reach=r;s.dirty=true}}
  add(s){this.L.push(s);return s}
  look(p,cam){const f=cam&&cam.getWorldDirection(new THREE.Vector3());let cs=-1;if(cam){const t=Math.tan(cam.fov*Math.PI/360);cs=Math.cos(Math.min(1.5,Math.atan(Math.hypot(t,t*cam.aspect))+.06))}
    const all=this.all!==!cam||p.distanceToSquared(this.p)>2.2||!!f&&f.dot(this.d)<.9997||Math.abs(cs-this.cs)>.01;if(all){this.p.copy(p);if(f)this.d.copy(f);this.cs=cs;this.all=!cam}for(const s of this.L)if(all||s.dirty)s.update(p,cam?f:null,cs)}}
