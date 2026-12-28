// The open-top wedge. Unlike the other cars it comes from a Blender model (cardata-roadster.js) with baked textures,
// but it dents, scrapes, cracks and lights up through the same userData hooks. makeCar() passes its toolkit in as `kit`.
import * as THREE from 'three';
import {caster} from './lean.js';
import {sticky,HERE} from './decal.js';
import D from './cardata-roadster.js';
import {canvas,toTex} from './tex.js';
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
function geo(d){const p=b64(d.p,Int16Array),n=b64(d.n,Int8Array),u=b64(d.u,Uint16Array),c=d.count,P=new Float32Array(c*3),N=new Float32Array(c*3),U=new Float32Array(c*2);
  for(let i=0;i<c;i++){const k=i*3,l=Math.hypot(n[k],n[k+1],n[k+2])||1;for(let a=0;a<3;a++){P[k+a]=p[k+a]/1e4;N[k+a]=n[k+a]/l}U[i*2]=u[i*2]/65535;U[i*2+1]=u[i*2+1]/65535}
  const g=new THREE.BufferGeometry(),A=(k,a,s)=>g.setAttribute(k,new THREE.BufferAttribute(a,s));A('position',P,3);A('rest',P.slice(),3);A('dmg',new Float32Array(c),1);A('normal',N,3);A('uv',U,2);g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint32Array),1));return g}
let G,X,loading;
// decode the baked textures once; the game waits for this before the first car is built
export const roadsterReady=()=>loading||(loading=(async()=>{const L=new THREE.TextureLoader(),T={};await Promise.all(Object.entries(D.tex).map(async([k,s])=>{const t=T[k]=await L.loadAsync(s);t.anisotropy=8;if(k==='paint'||k==='det')t.colorSpace=THREE.SRGBColorSpace}));X=T})());
export const SIZE={hl:2.06,hw:.85};
const VERT=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float dmg;varying vec3 vLoc;varying float vDmg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=rest;vDmg=dmg;')};
const orm=t=>({aoMap:t,roughnessMap:t,metalnessMap:t,roughness:1,metalness:1});
// the green is baked into the texture, always the same green in lighter or darker shades, so any other colour takes its shade from there
const LIME='#80d616';
function paintMat(SCUFF){const sp={value:new THREE.Vector4(0,0,0,0)},m=new THREE.MeshPhysicalMaterial({map:X.paint,...orm(X.paintO),clearcoat:1,clearcoatRoughness:.035,envMapIntensity:1.12});m.userData.spray=c=>{const k=new THREE.Color(c);sp.value.set(k.r,k.g,k.b,c===LIME?0:1)};m.customProgramCacheKey=()=>'rdpaint';
  m.onBeforeCompile=s=>{VERT(s);s.uniforms.uSpray=sp;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec4 uSpray;varying vec3 vLoc;varying float vDmg;'+SCUFF).replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uSpray.rgb*min(diffuseColor.g/.68,1.2),uSpray.a);\n'+HERE+'\nvec3 sc_=scuff(vLoc,vDmg);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*sc_.z),mix(vec3(.05,.045,.042),vec3(.42,.42,.43),sc_.y),sc_.x);')
    .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.48,max(sc_.x,sc_.z*.5));').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-sc_.x)*(1.-.6*sc_.z);')};return m}
function detailMat(SCUFF){const m=new THREE.MeshStandardMaterial({map:X.det,normalMap:X.detN,...orm(X.detO)});m.customProgramCacheKey=()=>'rddet';
  m.onBeforeCompile=s=>{VERT(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;varying float vDmg;'+SCUFF).replace('#include <map_fragment>','#include <map_fragment>\nvec3 sc_=scuff(vLoc,vDmg);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.083,.08),sc_.x*.8);')};return m}
// red parts brake, clear parts reverse, a smashed cluster goes dark
function lampMat(LU,lights){const m=new THREE.MeshPhysicalMaterial({map:X.det,normalMap:X.detN,...orm(X.detO),clearcoat:1,clearcoatRoughness:.03});m.customProgramCacheKey=()=>'rdlamp';
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,LU,{uTail:{value:lights?.9:0}});VERT(s);s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;varying float vDmg;uniform float uBrk,uRev,uTail;')
    .replace('#include <emissivemap_fragment>',`{vec3 c=diffuseColor.rgb;float ok=1.-smoothstep(.45,.62,vDmg),red=smoothstep(.12,.2,c.r)*(1.-smoothstep(.03,.07,c.g)),w=min(c.r,min(c.g,c.b));totalEmissiveRadiance+=(vec3(1.,.004,.002)*red*(uBrk+uTail)*(.45+.9*sqrt(c.r))+vec3(1.,.95,.85)*smoothstep(.3,.45,w)*uRev)*ok;diffuseColor.rgb*=mix(.25,1.,ok);}`)};return m}
const turn=(st,g)=>{g.rotation.x=-st*1.9};
function dials(add,lights){const S=256,made=[];
  const dial=(cx,max,step,div,red,label)=>{const c=canvas(S,S),d=c.getContext('2d');d.fillStyle='#08090a';d.beginPath();d.arc(128,128,127,0,7);d.fill();d.textAlign='center';d.textBaseline='middle';
    for(let v=0;v<=max+1e-6;v+=step/2){const a=(135+270*v/max)*Math.PI/180,big=Math.abs(v/step-Math.round(v/step))<1e-6,r=big?96:106;d.strokeStyle=red&&v>=red?'#ff3a2e':'#f2efe6';d.lineWidth=big?6:3;d.beginPath();d.moveTo(128+Math.cos(a)*118,128+Math.sin(a)*118);d.lineTo(128+Math.cos(a)*r,128+Math.sin(a)*r);d.stroke();if(big){d.fillStyle='#f2efe6';d.font='700 27px "Saira Condensed",Arial';d.fillText(String(Math.round(v/div)),128+Math.cos(a)*76,128+Math.sin(a)*76)}}
    d.fillStyle='#ff9a3a';d.font='22px "Saira Condensed",Arial';d.fillText(label,128,196);const t=toTex(c,{repeat:false}),f=new THREE.Mesh(new THREE.CircleGeometry(.0475,40),new THREE.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:lights?.9:.35,roughness:.4}));
    f.rotation.order='YXZ';f.rotation.set(-.168,Math.PI,0);f.position.set(cx,.850,.3135);add(f);const p=new THREE.Group();p.position.z=.0025;f.add(p);const nm=new THREE.MeshStandardMaterial({color:'#ff5a1e',emissive:'#ff4a10',emissiveIntensity:1.2});p.add(new THREE.Mesh(new THREE.BoxGeometry(.046,.0032,.0012).translate(.015,0,0),nm));const k=new THREE.Mesh(new THREE.CircleGeometry(.006,16),new THREE.MeshStandardMaterial({color:'#111',roughness:.5}));k.position.z=.001;p.add(k);made.push(p)};
  dial(-.24,160,20,1,0,'mph');dial(-.42,7000,1000,1000,6000,'rpm x1000');return made}
export function makeRoadster(o,{M,rb,at,merge,STD,SCUFF,GIN,glowTex}){
  if(!X)throw new Error('roadsterReady() has not finished');
  G=G||Object.fromEntries(['body','trim','cabin','lamps','glass','steer','wheel','cal'].map(k=>[k,geo(D[k])]));
  const car=new THREE.Group(),shell=new THREE.Group(),ud=car.userData={shell,wheels:[],model:o.model,eye:[-.33,1.03,-.36]};car.add(shell);
  const mesh=(g,m,to=shell,cast=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const det=detailMat(SCUFF),LU={uBrk:{value:0},uRev:{value:0}};
  const pm=paintMat(SCUFF);pm.userData.spray(o.paint);ud.respray=c=>{pm.userData.spray(c.paint);ud.lids?.color.set(c.paint)};ud.restick=sticky(pm,o.stickers);mesh(G.body,pm,shell,false).userData.hi=G.body;mesh(G.trim,det,shell,false).userData.hi=G.trim;shell.add(G.cast=G.cast?caster(G.cast.geometry,.001):caster(G.body,.05));mesh(G.lamps,lampMat(LU,o.lights),shell,false);
  const gl=mesh(G.glass,M.glass,shell,false);gl.renderOrder=3;ud.glass=gl;ud.glassOut=M.glass;ud.glassIn=GIN;ud.lod=f=>{ud.far=f};
  // seats, dash and steering wheel sit in groups, which the denting leaves alone
  const tub=new THREE.Group();shell.add(tub);mesh(G.cabin,det,tub,false);
  const col=new THREE.Group(),sw=new THREE.Group();new THREE.Matrix4().fromArray(D.steerM).decompose(col.position,col.quaternion,col.scale);shell.add(col);col.add(sw);mesh(G.steer,det,sw);
  const need=o.cabin?dials(q=>tub.add(q),o.lights):null;
  ud.gauges=(st,mph,rpm)=>{turn(st,sw);if(need){const a=v=>-(135+270*Math.min(1.03,v))*Math.PI/180;need[0].rotation.z=a(mph/160);need[1].rotation.z=a((.12+rpm*.86)*.97)}};
  col.updateMatrix();ud.wheel={m:col.matrix.clone().multiply(new THREE.Matrix4().makeRotationY(-Math.PI/2)),r:.186};ud.driver=[];
  if(o.driver&&!o.crew){ // body and helmet hide in the driver's-seat view, the hands stay on the wheel
    ud.driver=[];const drv=(g,m)=>ud.driver.push(mesh(g,m));const R=[at(rb(.40,.46,.22,.09),-.33,.66,-.335,-.24)];
    const seg=(a,b,r0,r1)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),g=new THREE.CylinderGeometry(r1,r0,d.length(),14,1);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate((A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2);return g};
    for(const s of[1,-1]){const sh=[-.33+s*.19,.83,-.33],el=[-.33+s*.25,.66,-.12],wr=[-.33+s*.195,.815,.02];R.push(seg(sh,el,.056,.046),seg(el,wr,.046,.030),at(new THREE.SphereGeometry(.058,14,10),...sh),at(new THREE.SphereGeometry(.047,14,10),...el))}
    drv(merge(R),M.red);drv(at(new THREE.SphereGeometry(.130,28,20),-.33,1.055,-.355),M.helmet);drv(at(new THREE.SphereGeometry(.132,28,10,-.4,3.94,1.25,.55).rotateY(-Math.PI/2),-.33,1.055,-.355,0,Math.PI),M.visor);
    const hide=STD('#4a2f1c',.7),H=new THREE.Group();H.rotation.y=-Math.PI/2;sw.add(H);const F=[];for(const s of[1,-1]){F.push(at(rb(.046,.075,.030,.013),s*.188,.045,-.022,0,0,s*-.28));for(let i=0;i<4;i++)F.push(at(new THREE.CapsuleGeometry(.0098,.030,4,8),s*(.184+Math.sin(i*1.2)*.002),.076-i*.020,.004,0,0,Math.PI/2+s*(.25-i*.09)));F.push(at(new THREE.CapsuleGeometry(.011,.040,4,8),s*.164,.068,-.022,0,0,s*.75))}mesh(merge(F),hide,H)}
  // after dark the headlamp lids are up
  if(o.lights){const bits={body:[],face:[],lit:[]};for(const s of[1,-1]){const x=s*.455,b=rb(.262,.125,.225,.018,3),P=b.attributes.position;for(let i=0;i<P.count;i++){const t=(.1125-P.getZ(i))/.225;P.setY(i,P.getY(i)*(1-.62*t)-.030*t)}b.computeVertexNormals();
      bits.body.push(at(b,x,.708,1.608));bits.face.push(at(rb(.236,.098,.012,.008),x,.710,1.718));bits.lit.push(at(rb(.190,.070,.012,.006),x,.710,1.7225))}
    mesh(merge(bits.body),ud.lids=new THREE.MeshPhysicalMaterial({color:o.paint,roughness:.24,clearcoat:1,clearcoatRoughness:.035}));mesh(merge(bits.face),M.blackGloss);ud.lit=[mesh(merge(bits.lit),new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fff1cc',emissiveIntensity:7}),shell,false)]}
  // red light thrown on the road behind
  const gm=new THREE.MeshBasicMaterial({map:glowTex(),color:new THREE.Color(o.lights?1.5:.8,.04,.015),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),gw=new THREE.Mesh(new THREE.PlaneGeometry(4.4,5),gm);gw.rotation.x=-Math.PI/2;gw.position.set(0,.03,-3.0);gw.renderOrder=3;gw.visible=false;car.add(gw);
  ud.brake=(b,r)=>{LU.uBrk.value=b*(o.lights?5:1.5);LU.uRev.value=r*(o.lights?4:3);gm.opacity=b*(o.lights?.20:.12);gw.visible=b>.02};
  D.axles.forEach(([x,y,z],k)=>{for(const s of[1,-1]){const piv=new THREE.Group(),sp=new THREE.Group();piv.position.set(s*x,y,z);if(s<0)sp.scale.x=-1;piv.add(sp);mesh(G.wheel,det,sp,false);sp.add(G.tread?caster(G.tread.geometry,.001):G.tread=caster(G.wheel,.05));const c=mesh(G.cal,det,piv,false);if(s<0)c.scale.x=-1;car.add(piv);ud.wheels.push({piv,spin:sp,front:!k,side:s,r:y})}});
  return car}
