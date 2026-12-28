// Photo textures, loaded once before the first circuit is built.
import * as THREE from 'three';
const SETS={tarmac:1,brickR:1,brickD:1,brickY:1,rubble:1,ragstone:1,flint:1,setts:1,ashlar:1,slate:1,pegtile:1,paving:1,plaster:1,concrete:1,boards:1,grass:1,soil:1,shingle:1,bark_oak:1,bark_birch:1,leaves:0,shops_back:0,shops_front:0},T={};
export async function loadPhotos(){const L=new THREE.TextureLoader(),get=async(f,srgb)=>{const t=await L.loadAsync('tex/'+f+'.webp');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=16;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
  await Promise.all(Object.entries(SETS).flatMap(([k,n])=>[get(k,true).then(t=>T[k]=t),...(n?[get(k+'_n',false).then(t=>T[k+'_n']=t)]:[])]))}
// a repeat every `tile` metres; copies share the image, so each photo is uploaded once
export const photo=(k,tile=1,normal=1)=>{const f=t=>{const q=t.clone();q.repeat.set(1/tile,1/tile);q.needsUpdate=true;return q};return{map:f(T[k]),...(T[k+'_n']?{normalMap:f(T[k+'_n']),normalScale:new THREE.Vector2(normal,normal)}:{})}};
