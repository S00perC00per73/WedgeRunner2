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
export const SIZE={hl:2.06,hw:.90};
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
// The headlamp lids are cut out of the bonnet along their own shut lines and tipped up about the rear edge, each on a housing with a round lamp in its face.
// The cut only changes triangle lists, so the closed car keeps its body. A lid remembers where it lies when shut, so its paint, stickers and scrapes still line up.
const LID=[[.320,1.588],[.389,1.578],[.457,1.567],[.532,1.552],[.597,1.542],[.592,1.678],[.588,1.726],[.584,1.772],[.578,1.814],[.571,1.820],[.512,1.832],[.440,1.845],[.375,1.853],[.308,1.859],[.310,1.815],[.312,1.770],[.316,1.678]],UP=30*Math.PI/180;
let POP;
function popups(merge){if(POP)return POP;const g=G.body,p=g.attributes.position.array,I=g.index.array,keep=[],cut={1:[],[-1]:[]};
  const inside=(x,z)=>{let c=false;for(let i=0,j=LID.length-1;i<LID.length;j=i++){const[a,b]=LID[i],[d,e]=LID[j];if(b>z!==e>z&&x<(d-a)*(z-b)/(e-b)+a)c=!c}return c};
  for(let i=0;i<I.length;i+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){const q=I[i+k]*3;x+=p[q]/3;y+=p[q+1]/3;z+=p[q+2]/3}(y>.5&&inside(Math.abs(x),z)?cut[x>0?1:-1]:keep).push(I[i],I[i+1],I[i+2])}
  const body=new THREE.BufferGeometry();for(const k in g.attributes)body.setAttribute(k,g.attributes[k]);body.setIndex(new THREE.BufferAttribute(new Uint32Array(keep),1));
  const A={position:[],rest:[],dmg:[],normal:[],uv:[]},T=[],face=[],well=[],ring=[],lens=[],hinge={},V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const vert=(pos,rest,n,uv)=>{A.position.push(pos.x,pos.y,pos.z);A.rest.push(rest.x,rest.y,rest.z);A.dmg.push(0);A.normal.push(n.x,n.y,n.z);A.uv.push(uv[0],uv[1]);return A.dmg.length-1};
  for(const s of[1,-1]){const at0=V(s*LID[0][0],.662,LID[0][1]),ax=V(s*LID[4][0],.662,LID[4][1]).sub(at0).normalize().multiplyScalar(s),turnUp=new THREE.Quaternion().setFromAxisAngle(ax,-UP),lift=v=>v.clone().sub(at0).applyQuaternion(turnUp).add(at0);hinge[s]={at:at0,ax};
    const n=g.attributes.normal,u=g.attributes.uv,map=new Map(),put=i=>{let k=map.get(i);if(k===undefined){const r=V().fromArray(p,i*3);map.set(i,k=vert(lift(r),r,V().fromArray(n.array,i*3).applyQuaternion(turnUp),[u.getX(i),u.getY(i)]))}return k};
    for(const i of cut[s])T.push(put(i));
    // the housing hangs from the shut line, a touch inside; its height there comes from a smooth curve through the lid
    const Mx=Array.from({length:5},()=>Array(6).fill(0)),row=(x,z)=>[1,x-.45,z-1.7,(x-.45)**2,(z-1.7)**2];for(const i of map.keys()){const R=[...row(Math.abs(p[i*3]),p[i*3+2]),p[i*3+1]];for(let a=0;a<5;a++)for(let b=0;b<6;b++)Mx[a][b]+=R[a]*R[b]}
    for(let a=0;a<5;a++)for(let b=0;b<5;b++)if(b!==a){const f=Mx[b][a]/Mx[a][a];for(let c=a;c<6;c++)Mx[b][c]-=f*Mx[a][c]}const top=(x,z)=>row(x,z).reduce((q,v,a)=>q+v*Mx[a][5]/Mx[a][a],0),rim=LID.map(([x,z])=>V(s*x,top(x,z)-.004,z));
    const mid=V(s*.450,0,1.700),tint=[...map.keys()].reduce((q,i)=>{const d=Math.hypot(p[i*3]-mid.x,p[i*3+2]-mid.z);return d<q[0]?[d,i]:q},[9,0])[1],uv=[u.getX(tint),u.getY(tint)],F=[];
    for(let e=0;e<rim.length;e++){const ra=rim[e],rb_=rim[(e+1)%rim.length],inn=v=>{v.x=mid.x+(v.x-mid.x)*.955;v.z=mid.z+(v.z-mid.z)*.965;return v};const ta=inn(lift(ra)),tb=inn(lift(rb_)),ba=V(ta.x,ra.y-.035,ta.z),bb=V(tb.x,rb_.y-.035,tb.z);
      const nn=V().crossVectors(tb.clone().sub(ta),ba.clone().sub(ta)).normalize().negate();if(nn.x*(ta.x-mid.x)+nn.z*(ta.z-mid.z)<0)nn.negate();
      if(e>8&&e<13){F.push([ta,tb,bb,ba,nn])}else{const q=[vert(ta,ra,nn,uv),vert(tb,rb_,nn,uv),vert(bb,rb_,nn,uv),vert(ba,ra,nn,uv)],w=V().crossVectors(tb.clone().sub(ta),bb.clone().sub(ta)).dot(nn)>0;T.push(...(w?[q[0],q[1],q[2],q[0],q[2],q[3]]:[q[0],q[2],q[1],q[0],q[3],q[2]]))}}
    // a dark tray under the hole, so nothing shows through the gap round the housing
    const tray=new THREE.BufferGeometry(),tp=rim.flatMap((v,e)=>{const w=rim[(e+1)%rim.length],o=q=>[mid.x+(q.x-mid.x)*1.06,q.y-.022,mid.z+(q.z-mid.z)*1.05],c=[mid.x,top(.45,1.7)-.026,mid.z];return s>0?[...c,...o(v),...o(w)]:[...c,...o(w),...o(v)]});
    tray.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tray.computeVertexNormals();tray.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(tp.length/3*2),2));tray.setIndex([...Array(tp.length/3).keys()]);well.push(tray);
    let lo=9,hi=0,zf=0;for(const[ta,tb,bb,ba,nn]of F){const w=V().crossVectors(tb.clone().sub(ta),bb.clone().sub(ta)).dot(nn)>0,Q=w?[ta,tb,bb,ta,bb,ba]:[ta,bb,tb,ta,ba,bb],h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.Float32BufferAttribute(Q.flatMap(v=>[v.x,v.y,v.z]),3));h.setAttribute('normal',new THREE.Float32BufferAttribute(Q.flatMap(()=>[nn.x,nn.y,nn.z]),3));h.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(12),2));h.setIndex([0,1,2,3,4,5]);face.push(h);
      if((ta.x-mid.x)*(tb.x-mid.x)<=0){const k=(mid.x-ta.x)/(tb.x-ta.x);lo=ba.y+(bb.y-ba.y)*k+.035;hi=ta.y+(tb.y-ta.y)*k;zf=ta.z+(tb.z-ta.z)*k}}
    const r=(hi-lo)/2-.010,cx=mid.x,cy=(hi+lo)/2+.002,put3=(h,dz)=>(h.index||h.setIndex([...Array(h.attributes.position.count).keys()]),h.translate(0,0,dz).rotateY(s*.09).translate(cx,cy,zf));
    face.push(put3(new THREE.CylinderGeometry(r+.006,r+.006,.05,40).rotateX(Math.PI/2),-.013));ring.push(put3(new THREE.TorusGeometry(r-.001,.0045,10,44),.012));
    const dome=new THREE.SphereGeometry(r-.004,36,8,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2);dome.scale(1,1,.16);dome.computeVertexNormals();lens.push(put3(dome,.0115))}
  const lid=new THREE.BufferGeometry();for(const[k,q]of[['position',3],['rest',3],['dmg',1],['normal',3],['uv',2]])lid.setAttribute(k,new THREE.Float32BufferAttribute(A[k],q));lid.setIndex(T);return POP={body,lid,face:merge(face),well:merge(well),ring:merge(ring),lens:merge(lens),hinge}}
export function makeRoadster(o,{M,rb,at,merge,STD,SCUFF,GIN,glowTex}){
  if(!X)throw new Error('roadsterReady() has not finished');
  G=G||Object.fromEntries(['body','trim','cabin','lamps','glass','steer','wheel','cal'].map(k=>[k,geo(D[k])]));
  const car=new THREE.Group(),shell=new THREE.Group(),ud=car.userData={shell,wheels:[],model:o.model,eye:[-.33,1.03,-.36]};car.add(shell);
  const mesh=(g,m,to=shell,cast=true)=>{const q=new THREE.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;to.add(q);return q};
  const det=detailMat(SCUFF),LU={uBrk:{value:0},uRev:{value:0}};
  const pm=paintMat(SCUFF);pm.userData.spray(o.paint);ud.respray=c=>{pm.userData.spray(c.paint)};ud.restick=sticky(pm,o.stickers);const skin=mesh(o.lights?popups(merge).body:G.body,pm,shell,false);skin.userData.hi=skin.geometry;mesh(G.trim,det,shell,false).userData.hi=G.trim;shell.add(G.cast=G.cast?caster(G.cast.geometry,.001):caster(G.body,.05));mesh(G.lamps,lampMat(LU,o.lights),shell,false);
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
  if(o.lights){const N=popups(merge),L=mesh(N.lid,pm),F=mesh(N.face.clone(),M.blackGloss,shell,false),W=mesh(N.well,M.dark,shell,false),R=mesh(N.ring.clone(),M.chrome,shell,false),E=mesh(N.lens.clone(),new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fff1cc',emissiveIntensity:6}),shell,false);L.userData.hi=N.lid;ud.lit=[E];
    // 0 shut, 1 up: swings each lid and everything hung on it about its hinge (the title screen's wink; an undamaged car only)
    let set=1,wink=null;const q=new THREE.Quaternion(),v=new THREE.Vector3();ud.raise=f=>{if(f===set)return;set=f;const up=f>.004;skin.geometry=up?N.body:G.body;for(const m of[L,F,W,R,E])m.visible=up;if(!up)return;
      if(!wink){L.geometry=N.lid.clone();wink=[L,F,R,E].map(m=>[m.geometry.attributes.position,m.geometry.attributes.normal].map(a=>[a,a.array.slice()]))}
      for(const s of[1,-1]){const h=N.hinge[s];q.setFromAxisAngle(h.ax,UP*(1-f));for(const[[p,p0],[n,n0]]of wink)for(let i=0;i<p0.length;i+=3){if(p0[i]*s<=0)continue;v.fromArray(p0,i).sub(h.at).applyQuaternion(q).add(h.at).toArray(p.array,i);v.fromArray(n0,i).applyQuaternion(q).toArray(n.array,i)}}
      for(const[p,n]of wink)p[0].needsUpdate=n[0].needsUpdate=true}}
  // red light thrown on the road behind
  const gm=new THREE.MeshBasicMaterial({map:glowTex(),color:new THREE.Color(o.lights?1.5:.8,.04,.015),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}),gw=new THREE.Mesh(new THREE.PlaneGeometry(4.4,5),gm);gw.rotation.x=-Math.PI/2;gw.position.set(0,.03,-3.0);gw.renderOrder=3;gw.visible=false;car.add(gw);
  ud.brake=(b,r)=>{LU.uBrk.value=b*(o.lights?5:1.5);LU.uRev.value=r*(o.lights?4:3);gm.opacity=b*(o.lights?.20:.12);gw.visible=b>.02};
  D.axles.forEach(([x,y,z],k)=>{for(const s of[1,-1]){const piv=new THREE.Group(),sp=new THREE.Group();piv.position.set(s*x,y,z);if(s<0)sp.scale.x=-1;piv.add(sp);mesh(G.wheel,det,sp,false);sp.add(G.tread?caster(G.tread.geometry,.001):G.tread=caster(G.wheel,.05));const c=mesh(G.cal,det,piv,false);if(s<0)c.scale.x=-1;car.add(piv);ud.wheels.push({piv,spin:sp,front:!k,side:s,r:y})}});
  return car}
