// Lighter stand-ins for detailed models: vertices that share a small cell are welded, so detail finer than the cell drops out. Vertex data is shared, only the triangle list is new.
import * as THREE from 'three';
export function coarse(g,cell,byNormal=true){const p=g.attributes.position.array,n=g.attributes.normal?.array,N=g.attributes.position.count,I=g.index?g.index.array:null,c=I?I.length:N,map=new Map(),to=new Int32Array(N).fill(-1),out=[];
  const rep=i=>{if(to[i]>=0)return to[i];const k=i*3;let q=0;if(byNormal&&n){const x=Math.abs(n[k]),y=Math.abs(n[k+1]),z=Math.abs(n[k+2]);q=x>y&&x>z?(n[k]>0?0:1):y>z?(n[k+1]>0?2:3):(n[k+2]>0?4:5)}
    const key=((Math.round(p[k]/cell)+16384)*32768+(Math.round(p[k+2]/cell)+16384))*8192+(Math.round(p[k+1]/cell)+512&1023)*8+q;const m=map.get(key);if(m!==undefined)return to[i]=m;map.set(key,i);return to[i]=i};
  for(let i=0;i<c;i+=3){const a=rep(I?I[i]:i),b=rep(I?I[i+1]:i+1),d=rep(I?I[i+2]:i+2);if(a!==b&&b!==d&&a!==d)out.push(a,b,d)}
  const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(N>65535?new THREE.BufferAttribute(new Uint32Array(out),1):new THREE.BufferAttribute(new Uint16Array(out),1));if(g.groups.length)o.addGroup(0,out.length,g.groups[0].materialIndex);if(g.boundingSphere)o.boundingSphere=g.boundingSphere;return o}
// a body that is only ever seen by the sun: throws the shadow so the detailed one doesn't have to be drawn twice
const ghost=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide});
export function caster(g,cell){const p=new THREE.Mesh(coarse(g,cell,false),ghost);p.castShadow=true;p.receiveShadow=false;p.renderOrder=-20;p.userData.caster=true;return p}

// long single meshes (road, pavements, ground) are cut into tiles so the parts out of sight are skipped
export function split(scene,size=260,over=20000){const L=[];scene.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.geometry.index&&o.geometry.index.count/3>over&&o.frustumCulled&&!/^city/.test(o.name))L.push(o)});
  for(const o of L){const g=o.geometry,p=g.attributes.position.array,I=g.index.array,T=new Map();for(let i=0;i<I.length;i+=3){const a=I[i]*3,k=Math.floor(p[a]/size)+'_'+Math.floor(p[a+2]/size);let q=T.get(k);if(!q)T.set(k,q=[]);q.push(I[i],I[i+1],I[i+2])}
    if(T.size<2)continue;for(const q of T.values()){const h=new THREE.BufferGeometry();for(const k in g.attributes)h.setAttribute(k,g.attributes[k]);h.setIndex(new THREE.BufferAttribute(new Uint32Array(q),1));const b=new THREE.Box3(),v=new THREE.Vector3();for(const i of q)b.expandByPoint(v.fromArray(p,i*3));h.boundingSphere=b.getBoundingSphere(new THREE.Sphere());h.boundingBox=b;
      const m=new THREE.Mesh(h,o.material);m.castShadow=o.castShadow;m.receiveShadow=o.receiveShadow;m.renderOrder=o.renderOrder;m.position.copy(o.position);m.quaternion.copy(o.quaternion);m.scale.copy(o.scale);m.name='tile';o.parent.add(m)}o.parent.remove(o)}}
