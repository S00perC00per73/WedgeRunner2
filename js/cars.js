// The three player cars. Body shells come from the baked meshes; paint, shut lines, lamps, wheels and trim are added here.
import * as THREE from 'three';
import {coarse,caster} from './lean.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import pennine from './cardata-pennine.js';
import regent from './cardata-regent.js';
import falchion from './cardata-falchion.js';
import stanmore from './cardata-stanmore.js';
import skiddaw from './cardata-skiddaw.js';
import belgrave from './cardata-belgrave.js';
import halberd from './cardata-halberd.js';
import {KITS as OWN} from './kits.js';
import {USA,DATA as FAR} from './usa.js';
import {LINES} from './lines.js';
import {canvas,toTex,rng} from './tex.js';
import {makeRoadster} from './roadster.js';
import {sticky,bareness} from './decal.js';
const KITS={...OWN,...USA};
const DATA={pennine,regent,falchion,stanmore,skiddaw,belgrave,halberd};
export const MODELS={
  roadster:{name:'Tamar V8',tag:'Open-top wedge',engine:'3.5 litre V8',bhp:190,kg:1090,top:142,accel:.94,grip:.99,turn:1.06,year:1979},
  pennine:{name:'Pennine GTi',tag:'Hot hatch',engine:'1.6 litre injection',bhp:112,kg:890,top:118,accel:.80,grip:1.0,turn:1.12,year:1985},
  regent:{name:'Regent TX Turbo',tag:'Winged saloon',engine:'2.0 litre turbo',bhp:204,kg:1210,top:149,accel:.95,grip:.94,turn:1.0,year:1987},
  falchion:{name:'Falchion V8',tag:'Mid-engined wedge',engine:'3.5 litre V8',bhp:235,kg:1130,top:158,accel:1.0,grip:.98,turn:.94,year:1983}};
for(const k in KITS)MODELS[k]=KITS[k].model;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
const S=455,OZ=2.25,W=2048,HS=646,HT=432,H=HS*3+HT; // atlas: left, right, top(half), front|rear
function uvFor(x,y,z,f){let u,v;
  if(f===0){u=(OZ-z)*S;v=HS-y*S}else if(f===1){u=(z+OZ)*S;v=2*HS-y*S}else if(f===2){u=(z+OZ)*S;v=2*HS+3+Math.abs(x)*S}
  else if(f===3){u=(x+1)*S;v=3*HS+HT-y*S}else{u=910+(1-x)*S;v=3*HS+HT-y*S}
  return[u/W,1-v/H]}
// unindex by face so each triangle gets the projection that suits it
function partGeo(d,low){
  const lo=low&&d.lo;const p=b64(d.p,Int16Array),n=b64(d.n,Int8Array),ix=b64(lo?d.lo:d.i,Uint16Array);const P=[],N=[],U=[],I=[];const map=new Map();
  const groups=[0,0];
  const run=(from,to,black)=>{for(const m of[1,-1])for(let t=from;t<to;t+=3){const T=[ix[t],ix[t+1],ix[t+2]];if(m<0)T.reverse();
    let ax=0,ay=0,az=0;for(const v of T){ax+=n[v*3]*m;ay+=n[v*3+1];az+=n[v*3+2]}
    const X=Math.abs(ax)*1.0,Y=Math.abs(ay),Z=Math.abs(az)*1.0;const f=X>=Y&&X>=Z?(ax>0?0:1):Y>=Z?2:(az>0?3:4);
    for(const v of T){const key=v*20+f*2+(m<0?1:0)+(black?10:0);let k=map.get(key);if(k===undefined){k=P.length/3;map.set(key,k);const x=p[v*3]*m/1e4,y=p[v*3+1]/1e4,z=p[v*3+2]/1e4;
      P.push(x,y,z);const l=Math.hypot(n[v*3],n[v*3+1],n[v*3+2])||1;N.push(n[v*3]*m/l,n[v*3+1]/l,n[v*3+2]/l);U.push(...uvFor(x,y,z,f))}I.push(k)}}};
  run(0,lo?ix.length:d.split,0);groups[0]=I.length;if(!lo)run(d.split,ix.length,1);groups[1]=I.length-groups[0];
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('rest',new THREE.Float32BufferAttribute(P,3));g.setAttribute('dmg',new THREE.Float32BufferAttribute(new Float32Array(P.length/3),1));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  g.addGroup(0,groups[0],0);if(groups[1])g.addGroup(groups[0],groups[1],1);return g}
// Draw helper: metre space on each face of the atlas
function painter(c){const x=c.getContext('2d');const face=(f,fn)=>{x.save();x.beginPath();
    const R=[[0,0,W,HS],[0,HS,W,HS],[0,2*HS,W,HT],[0,2*HS+HT,910,HS],[910,2*HS+HT,910,HS]][f];x.rect(...R);x.clip();
    if(f===0)x.transform(-S,0,0,-S,OZ*S,HS);else if(f===1)x.transform(S,0,0,-S,OZ*S,2*HS);else if(f===2)x.transform(S,0,0,S,OZ*S,2*HS+3);
    else if(f===3)x.transform(S,0,0,-S,S,3*HS+HT);else x.transform(-S,0,0,-S,910+S,3*HS+HT);
    x.lineJoin=x.lineCap='round';fn(x,f);x.restore()};
  return{x,face,sides:fn=>{face(0,fn);face(1,fn)},ends:fn=>{face(3,fn);face(4,fn)},top:fn=>face(2,fn),front:fn=>face(3,fn),back:fn=>face(4,fn)}}
const poly=(x,P,close=true)=>{x.beginPath();P.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));if(close)x.closePath()};
function rpoly(x,P,r){x.beginPath();const n=P.length;for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(!i)x.moveTo(...m);x.arcTo(b[0],b[1],(b[0]+c[0])/2,(b[1]+c[1])/2,r)}x.closePath()}
// text on a face, unflipped. (px,py) centre in face metres
function text(x,f,str,px,py,h,font,col,skew=0){x.save();x.translate(px,py);const flip=f===0||f===4?-1:1;x.scale(flip*h/100,-h/100);x.transform(1,0,-skew,1,0,0);x.font=font.replace('$','100px');x.textAlign='center';x.textBaseline='middle';x.fillStyle=col;x.fillText(str,0,0);x.restore()}
function paintBody(model,o){
  const D=DATA[model]||FAR[model],M=D.meta,L=LINES[model],K=KITS[model];const mk=()=>{const c=canvas(W,H);return[c,painter(c)]};
  const[c,A]=mk(),[b,B]=mk(),[r,Rr]=mk();
  A.x.fillStyle=o.paint;A.x.fillRect(0,0,W,H);B.x.fillStyle='#808080';B.x.fillRect(0,0,W,H);Rr.x.fillStyle='#ffffff';Rr.x.fillRect(0,0,W,H);
  const black='#0b0b0c';
  // liveries
  if(K)K.paint({A,B,Rr,poly,text},o);
  if(o.livery==='gti'){A.sides((x,f)=>{if(o.bare==='art'){x.fillStyle=black;x.fillRect(-1.8,.30,3.55,.225)}});if(o.bare!=='art')A.sides((x,f)=>{x.fillStyle=black;poly(x,[[1.75,.30],[1.75,.525],[-1.8,.525],[-1.8,.30]]);x.fill();
      x.fillStyle=o.accent;x.fillRect(-1.8,.615,3.6,.012);text(x,f,'GTi',-.80,.685,.085,'italic 900 $ "Arial Black",Arial',o.accent,.0)});
    A.top(x=>{x.fillStyle=black;x.fillRect(.0,0,0,0)})}
  if(o.livery==='rs'&&o.bare!=='art'){A.sides((x,f)=>{const C=o.stripes;C.forEach((k,i)=>{x.fillStyle=k;poly(x,[[2.2,.625+i*.040],[2.2,.657+i*.040],[-.55,.657+i*.040],[-1.25,.92+i*.040],[-1.31,.92+i*.040],[-.60,.625+i*.040]]);x.fill()});
      if(!o.bare)text(x,f,'TURBO',.30,.46,.15,'italic 900 $ "Arial Black",Arial',o.accent,.12);text(x,f,'TX',-1.72,.76,.13,'italic 900 $ "Arial Black",Arial',o.accent,.12)});
    A.top(x=>{o.stripes.forEach((k,i)=>{x.fillStyle=k;x.fillRect(.95,.40+i*.045,1.3,.034)})})}
  if(o.livery==='wedge'){A.sides((x,f)=>{x.fillStyle=black;x.fillRect(-2.2,.0,4.5,.262);if(o.bare==='art')return;x.fillStyle=o.accent;x.fillRect(-2.2,.545,4.4,.010);x.fillRect(-2.2,.562,4.4,.004);
      text(x,f,'V8',-1.56,.66,.10,'italic 900 $ "Arial Black",Arial',o.accent,.12)});
    A.back(x=>{x.fillStyle=black;x.fillRect(-1,.57,2,.25)})}
  if(o.number!==undefined&&!o.bare){const R=.185;A.sides((x,f)=>{const cx=K?K.num[0]:model==='falchion'?.12:.14,cy=K?K.num[1]:model==='falchion'?.56:.70;const k=K?K.num[2]:model==='falchion'?.82:.88;x.fillStyle='#f6f4ee';x.beginPath();x.arc(cx,cy,R*k,0,7);x.fill();x.lineWidth=.008;x.strokeStyle='#111';x.stroke();text(x,f,String(o.number),cx,cy-.012,.24*k,'900 $ "Arial Black",Arial','#111')})}
  // black valances and sills
  const V=K?K.val:{pennine:.31,regent:.20,falchion:.24}[model];for(const f of[0,1,3,4])A.face(f,x=>{x.fillStyle=black;x.fillRect(-2.3,0,4.6,V)});
  if(o.livery==='gti')A.sides(x=>{x.fillStyle=black;for(const z of[M.zf,M.zr]){x.beginPath();x.arc(z,M.rw,.395,0,7);x.fill()}});
  // window rubbers and blacked B-pillar
  for(const Q of[A,Rr])Q.sides(x=>{if(M.side[1]){x.fillStyle=black;x.fillRect(M.side[1][0][0]-.02,M.side[0][0][1],M.side[0][2][0]-M.side[1][0][0]+.04,.31)}});
  // cowl vent + wipers shadow
  A.top(x=>{x.fillStyle='#0d0d0e';const z0=M.cab[0][0]-(model==='falchion'?-.02:-.0);x.fillRect(z0-.02,0,.055,.62);
    if(model==='regent'){for(let i=0;i<6;i++){x.fillRect(1.20+i*.045,.13,.022,.17)}}
    if(model==='falchion'){for(let i=0;i<9;i++){x.fillStyle='#08080a';x.fillRect(-.98-i*.085,0,.045,.50)}}
    if(model==='pennine'){x.fillStyle='#101012';x.fillRect(1.12,.18,.16,.20);x.strokeStyle='#333';x.lineWidth=.006;for(let i=0;i<5;i++){x.beginPath();x.moveTo(1.14+i*.03,.19);x.lineTo(1.14+i*.03,.37);x.stroke()}}});
  // shut lines
  const gap=(Q,col,w)=>{Q.sides(x=>{x.strokeStyle=col;x.lineWidth=w;
      if(model!=='falchion'){x.lineWidth=w*.8;x.beginPath();x.moveTo(M.zf-.40,.30);x.lineTo(M.zf-.38,.62);x.stroke()}
      x.lineWidth=w*.8;
      x.beginPath();x.moveTo(M.low[1][0],.545);x.lineTo(M.zf+.38,.545);x.moveTo(M.zr-.38,.56);x.lineTo(-2.2,.56);x.stroke()});
    Q.top(x=>{x.strokeStyle=col;x.lineWidth=w;
      if(model==='falchion'){x.beginPath();x.rect(1.30,.36,.30,.30);x.stroke()}
      x.lineWidth=w*.8;x.beginPath();x.rect(-.55,0,.42,.33);if(model==='regent')x.stroke()});
    Q.back(x=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();if(model==='pennine'){x.moveTo(-.66,.95);x.lineTo(-.49,.84);x.lineTo(-.49,.55);x.lineTo(.49,.55);x.lineTo(.49,.84);x.lineTo(.66,.95)}
      if(model==='regent'){x.moveTo(-.71,.95);x.lineTo(-.71,.87);x.lineTo(.71,.87);x.lineTo(.71,.95)}x.stroke()})};
  gap(A,'rgba(4,4,6,.92)',.0085);gap(B,'#000',.013);gap(Rr,'rgba(0,0,0,.6)',.009);
  // grime under the sills
  A.sides(x=>{const g=x.createLinearGradient(0,.16,0,.42);g.addColorStop(0,'rgba(30,24,18,.45)');g.addColorStop(1,'rgba(30,24,18,0)');x.fillStyle=g;x.fillRect(-2.25,.1,4.5,.4)});
  // badges
  A.back((x,f)=>{const m=MODELS[model].name.split(' ');const y=K?K.badge:model==='pennine'?.885:model==='regent'?.905:.855,bx=K?.badgeX||.46;
    if(!o.plain){text(x,f,m[0].toUpperCase(),bx,y,.036,'700 $ Arial',model==='falchion'?'#ddd':'#c9ccd0');text(x,f,m.slice(1).join(' '),-bx,y,.040,'italic 900 $ Arial',o.accent||'#c9ccd0')}});
  const sm=q=>{const h=canvas(W/2,H/2);h.getContext('2d').drawImage(q,0,0,W/2,H/2);return h};const sh=SH[model]||(SH[model]={bump:toTex(sm(b),{srgb:false,repeat:false}),mask:toTex(sm(r),{srgb:false,repeat:false})});
  return{map:toTex(o.half?sm(c):c,{repeat:false}),...sh}}
const SH={},LC={};
const paintLamps=(m,on)=>LC[m+!!on]||(LC[m+!!on]=lampTex(m,on));
function lampTex(model,on){
  const mk=()=>{const c=canvas(W,H);return[c,painter(c)]};const[c,A]=mk(),[e,E]=mk();
  A.x.fillStyle='#0a0a0b';A.x.fillRect(0,0,W,H);E.x.fillStyle='#000';E.x.fillRect(0,0,W,H);
  const rect=(x,x0,y0,w,h,f)=>{x.fillStyle=f;x.fillRect(x0,y0,w,h)};
  const flutes=(x,x0,y0,w,h,n,a)=>{for(let i=0;i<n;i++){rect(x,x0+w*i/n,y0,w/n*.35,h,`rgba(255,255,255,${a})`);rect(x,x0+w*(i+.6)/n,y0,w/n*.4,h,`rgba(0,0,0,${a})`)}};
  const ribs=(x,x0,y0,w,h,n)=>{for(let i=0;i<n;i++)rect(x,x0,y0+h*i/n,w,h/n*.28,'rgba(0,0,0,.33)')};
  const head=(x,x0,x1,y0,y1)=>{for(const s of[1,-1]){const a=Math.min(s*x0,s*x1),w=x1-x0,h=y1-y0;const g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#6e7780');g.addColorStop(.35,'#dfe6ea');g.addColorStop(.6,'#8d969d');g.addColorStop(1,'#e8eef0');
      rect(x,a,y0,w,h,g);flutes(x,a,y0,w,h,13,.22);x.fillStyle='rgba(30,34,40,.5)';x.beginPath();x.ellipse(a+w/2,y0+h/2,.032,.032,0,0,7);x.fill();x.strokeStyle='#050505';x.lineWidth=.012;x.strokeRect(a,y0,w,h)}};
  const headE=(x,x0,x1,y0,y1)=>{if(!on)return;for(const s of[1,-1]){const a=Math.min(s*x0,s*x1),w=x1-x0,h=y1-y0;const g=x.createRadialGradient(a+w/2,y0+h/2,.005,a+w/2,y0+h/2,w*.55);g.addColorStop(0,'#fff');g.addColorStop(.5,'#cfc49a');g.addColorStop(1,'#4a4430');rect(x,a,y0,w,h,g)}};
  const slats=(x,w,y0,y1,n)=>{rect(x,-w,y0,2*w,y1-y0,'#070708');for(let i=0;i<n;i++)rect(x,-w,y0+(y1-y0)*(i+.3)/n,2*w,(y1-y0)/n*.42,'#1d1e20')};
  const both=(Q,fn)=>Q.back(x=>{fn(x,1);fn(x,-1)});
  if(KITS[model])KITS[model].lamps({A,E,rect,ribs,both,head,headE,on});
  if(model==='pennine'){A.front(x=>{slats(x,.41,.59,.76,6);});E.front(x=>headE(x,.41,.655,.59,.76));
    A.front(x=>{for(const s of[1,-1])rect(x,s>0?.665:-.9,.59,.235,.17,'#e8780c')});
    A.sides(x=>{rect(x,1.40,.5,.325,.3,'#e8780c');ribs(x,1.4,.59,.5,.17,7);rect(x,-1.9,.6,.5,.23,'#a30b10');rect(x,-1.9,.77,.5,.07,'#e0700c');ribs(x,-1.9,.6,.5,.23,9)});
    both(A,(x,s)=>{rect(x,s>0?.5:-.9,.60,.4,.10,'#b10c12');rect(x,s>0?.5:-.62,.70,.12,.07,'#d9d9d6');rect(x,s>0?.62:-.9,.70,.28,.07,'#b10c12');rect(x,s>0?.5:-.9,.77,.4,.07,'#e0700c');ribs(x,s>0?.5:-.9,.60,.4,.23,9)});
    both(E,(x,s)=>rect(x,s>0?.62:-.9,.61,.28,.15,on?'#ff1408':'#300'));E.sides(x=>rect(x,-1.9,.6,.5,.17,on?'#c00c04':'#200'))}
  if(model==='regent'){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.70:-.95,.5,.25,.3,'#e8780c')});E.front(x=>headE(x,.40,.69,.565,.725));
    A.sides(x=>{rect(x,1.6,.5,.445,.3,'#e8780c');ribs(x,1.6,.56,.7,.16,7);rect(x,-2.25,.6,.5,.3,'#a30b10');rect(x,-2.25,.79,.5,.09,'#e0700c');ribs(x,-2.25,.62,.5,.24,8)});
    both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.40,.55,.6,.28,'#b10c12');a(.40,.14,.62,.24,'#dadad6');a(.56,.4,.79,.09,'#e0700c');ribs(x,s>0?.4:-.95,.62,.55,.24,8)});
    both(E,(x,s)=>rect(x,s>0?.56:-.95,.63,.39,.15,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.25,.62,.4,.16,on?'#c00c04':'#200'))}
  if(model==='falchion'){A.front(x=>{head(x,.40,.62,.365,.452);for(const s of[1,-1])rect(x,s>0?.63:-.9,.36,.27,.1,'#e8780c')});E.front(x=>headE(x,.40,.62,.365,.452));
    A.sides(x=>rect(x,1.6,.3,.43,.2,'#e8780c'));
    A.back(x=>{ribs(x,-.8,.6,1.6,.2,10);for(const s of[1,-1])[['#b10c12',.62],['#e0700c',.455]].forEach(([k,p])=>{const g=x.createRadialGradient(s*(p+.075),.70,.01,s*(p+.075),.70,.085);g.addColorStop(0,'#ff7a60');g.addColorStop(.35,k);g.addColorStop(1,k);x.fillStyle=g;x.beginPath();x.arc(s*(p+.075),.70,.072,0,7);x.fill();x.lineWidth=.008;x.strokeStyle='#777';x.stroke()})});
    E.back(x=>{for(const s of[1,-1]){x.fillStyle=on?'#ff1408':'#300';x.beginPath();x.arc(s*.695,.70,.068,0,7);x.fill()}})}
  return{map:toTex(c,{repeat:false}),em:toTex(e,{repeat:false})}}
function plateTex(str,rear,state){if(state){const c=canvas(512,256),x=c.getContext('2d');x.fillStyle='#f3f1e8';x.fillRect(0,0,512,256);x.fillStyle='#1d3f98';x.fillRect(0,0,512,62);x.strokeStyle='#1d3f98';x.lineWidth=8;x.strokeRect(4,4,504,248);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='700 46px Arial';x.fillText(state,256,35,440);x.fillStyle='#b3151c';x.font='700 150px "Arial Narrow","Liberation Sans Narrow",Arial';x.fillText(str,256,164,470);return toTex(c,{repeat:false})}
  const c=canvas(1024,220),x=c.getContext('2d');x.fillStyle=rear?'#f2c313':'#f1f0ea';x.fillRect(0,0,1024,220);x.strokeStyle='#15151555';x.lineWidth=5;x.strokeRect(12,12,1000,196);x.fillStyle='#101012';x.font='700 168px "Arial Narrow","Liberation Sans Narrow",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(str,512,120,920);return toTex(c,{repeat:false})}
export function randomPlate(R){const A='ABCDEFGHJKLMNPRSTVWXY';const l=()=>A[R.i(0,A.length-1)];return`${'ABCDEF'[R.i(0,5)]}${R.i(100,989)} ${l()}${l()}${l()}`}
// ---- wheels -------------------------------------------------------------
const rb=(w,h,d,r=.008,s=3)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2.01,h/2.01,d/2.01));
const at=(g,x,y,z,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(1,1,1)));return g};
const strip=g=>{const q=g.index?g.toNonIndexed():g;for(const k of Object.keys(q.attributes))if(!['position','normal','uv'].includes(k))q.deleteAttribute(k);return q};
const merge=A=>mergeGeometries(A.map(strip));
const WC={};
function wheelGeo(style,R,seg){const key=style+R+seg;if(WC[key])return WC[key];
  const lathe=(P,n=seg)=>{const g=new THREE.LatheGeometry(P.map(p=>new THREE.Vector2(p[0],p[1])),n);g.rotateZ(-Math.PI/2);return g}; // axis -> +x outward
  const w=.10,rr=R*.72;
  const tyre=lathe([[rr-.01,-w*.9],[rr+.012,-w],[R-.03,-w*1.04],[R-.008,-w*.86],[R,-w*.7],[R,-.052],[R-.008,-.050],[R-.008,-.040],[R,-.038],[R,-.006],[R-.008,-.004],[R-.008,.004],[R,.006],[R,.038],[R-.008,.040],[R-.008,.050],[R,.052],[R,w*.7],[R-.008,w*.86],[R-.03,w*1.04],[rr+.03,w*1.03],[rr+.012,w],[rr-.004,w*.9]]);
  const dark=[lathe([[rr-.012,-w*.9],[rr-.02,w*.0],[rr*.45,-w*.05],[.0,-w*.05]],24)],alloy=[],bolt=[];
  alloy.push(lathe([[rr-.022,w*.35],[rr-.012,w*.84],[rr+.004,w*.97],[rr+.008,w*.90]]));
  const N=(n,f)=>{for(let i=0;i<n;i++)f(i*Math.PI*2/n)};const spin=(g,a)=>{g.rotateX(a);return g};
  if(style==='pepper'){ // eight-hole pepperpot
    const s=new THREE.Shape();s.absarc(0,0,rr-.015,0,Math.PI*2);N(8,a=>{const h=new THREE.Path();h.absarc(Math.cos(a)*rr*.66,Math.sin(a)*rr*.66,rr*.165,0,Math.PI*2,true);s.holes.push(h)});
    const g=new THREE.ExtrudeGeometry(s,{depth:.018,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:14});g.rotateY(Math.PI/2);g.translate(w*.52,0,0);alloy.push(g);
    alloy.push(lathe([[rr*.42,w*.74],[rr*.36,w*.86],[0,w*.88]],24))}
  else if(style==='lattice'){ // cross-spoke
    N(16,a=>{for(const t of[-.30,.30]){const g=rb(.016,rr*.80,.013,.005,1);g.rotateX(t);g.translate(0,rr*.60,0);g.translate(w*.70,0,0);alloy.push(spin(g,a))}});
    alloy.push(lathe([[rr*.32,w*.45],[rr*.30,w*.86],[rr*.2,w*.98],[0,w*1.0]],24));N(16,a=>bolt.push(spin(at(new THREE.SphereGeometry(.006,6,5),w*.86,rr-.028,0),a)))}
  else if(style==='blade'){ // turbine blades
    N(14,a=>{const g=rb(.030,rr*.60,.022,.006,1);g.rotateY(.55);g.rotateX(.22);g.translate(w*.66,rr*.64,0);alloy.push(spin(g,a))});alloy.push(lathe([[rr*.36,w*.5],[rr*.34,w*.82],[rr*.12,w*.92],[0,w*.92]],24))}
  else if(style==='five'){ // five broad spokes
    N(5,a=>{const g=rb(.034,rr*.74,rr*.30,.010,2);g.translate(w*.60,rr*.60,0);alloy.push(spin(g,a))});alloy.push(lathe([[rr*.34,w*.45],[rr*.32,w*.84],[rr*.12,w*.94],[0,w*.94]],24))}
  else{ // plain steel wheel with hub cap
    alloy.push(lathe([[rr-.02,w*.55],[rr*.8,w*.45],[rr*.62,w*.75],[rr*.5,w*.72],[rr*.42,w*.9],[0,w*.98]],24))}
  N(style==='falc'?5:4,a=>bolt.push(spin(at(new THREE.CylinderGeometry(.010,.010,.02,6),w*.86,rr*.24,0,0,0,Math.PI/2),a)));
  const disc=merge([lathe([[rr*.80,w*.02],[rr*.80,w*.12],[rr*.42,w*.12],[rr*.40,w*.34],[0,w*.34]],48)]);const cal=at(rb(.075,rr*.34,.085,.014),w*.05,0,rr*.70);cal.rotateX(.5);
  return WC[key]={disc,cal,tyre,dark:merge(dark),alloy:merge(alloy),bolt:merge(bolt)}}
const STD=(c,r,m=0,x={})=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,...x});
export const M={rubber:STD('#141416',.88),black:STD('#161719',.62),blackGloss:STD('#0b0b0d',.25),dark:STD('#060607',.95),alloy:STD('#c9ccd0',.28,.9),steel:STD('#9a9da1',.42,.8),gold:STD('#b98a3a',.3,.85),white:STD('#eeeeea',.35),chrome:STD('#e2e5e8',.12,1),
  glass:new THREE.MeshPhysicalMaterial({color:'#0c1210',roughness:.03,metalness:0,transparent:true,opacity:.62,envMapIntensity:1.5,specularIntensity:1,ior:1.6,depthWrite:false}),
  lens:(()=>{const c=canvas(256,8),x=c.getContext('2d');for(let i=0;i<256;i++){const v=128+110*Math.sin(i/256*Math.PI*2*26);x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(i,0,1,8)}return new THREE.MeshPhysicalMaterial({color:'#dfe8ec',roughness:.04,transparent:true,opacity:.26,clearcoat:1,envMapIntensity:1.4,depthWrite:false})})(),
  reflect:STD('#f1f4f6',.13,1),disc:STD('#8b8e92',.35,.9),caliper:STD('#a51c1c',.5),
  cloth:STD('#2c2d33',.95),red:STD('#7c1717',.9),skin:STD('#b98467',.8),helmet:STD('#e9e6dc',.25),visor:STD('#101216',.08),brake:STD('#77797c',.4,.85)};
const geoCache={};
const MR2=STD('#f4f6f8',.10,1,{side:THREE.DoubleSide}),MB=STD('#fff4d8',.1),MFl=STD('#dfe6ea',.2,0,{transparent:true,opacity:.35}),MRl=STD('#c8141a',.4),MA=new THREE.MeshPhysicalMaterial({color:'#e8780c',roughness:.15,clearcoat:1});
// distance to the nearest shut line, matching the grooves cut by the baker
function seamGLSL(model){const L=LINES[model],n=L.door.length,cx=L.door.reduce((a,p)=>a+p[0]/n,0),cy=L.door.reduce((a,p)=>a+p[1]/n,0);let c='';L.door.forEach((p,i)=>{const q=L.door[(i+1)%n];let a=q[1]-p[1],b=p[0]-q[0];const l=Math.hypot(a,b);a/=l;b/=l;let d=-(a*p[0]+b*p[1]);if(a*cx+b*cy+d>0){a=-a;b=-b;d=-d}const t=`dot(vec3(q.z,q.y,1.),vec3(${f4(a)},${f4(b)},${f4(d)}))`;c+=i?`r=smx(r,${t},.06);`:`r=${t};`});
  const[h0,h1]=L.hood;return`float rr2(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
  float seam(vec3 q){float o=1e3,r;if(q.x>.5){${c}o=abs(r);o=min(o,abs(rr2(q.zy-vec2(${f4(L.fuel[0])},${f4(L.fuel[1])}),vec2(.07,.06),.015)));}
  if(q.y>.5&&q.z>.6){float t=(q.z-${f4(h0[0])})/${f4(h1[0]-h0[0])};o=min(o,abs(rr2(vec2(q.z-${f4((h0[0]+h1[0])/2)},q.x*${f4(h0[1])}/(${f4(h0[1])}+${f4(h1[1]-h0[1])}*t)),vec2(${f4((h1[0]-h0[0])/2)},${f4(h0[1])}),.05)));}
  ${L.boot?`if(q.y>.7&&q.z<${f4(L.boot[0]+.05)})o=min(o,abs(rr2(vec2(q.z-${f4((L.boot[0]+L.boot[1])/2)},q.x),vec2(${f4((L.boot[0]-L.boot[1])/2)},${f4(L.boot[2])}),.03)));`:''}return o;}`}
const f4=v=>`(${(+v).toFixed(5)})`;
function openGLSL(m){const poly=(P,u,v,r)=>{let c=`r=dot(vec3(${u},${v},1.),vec3(${f4(P[0])},${f4(P[1])},${f4(P[2])}));`;for(let i=3;i<P.length;i+=3)c+=`r=smx(r,dot(vec3(${u},${v},1.),vec3(${f4(P[i])},${f4(P[i+1])},${f4(P[i+2])})),.05);`;return c};
  return`float smx(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
  float opening(vec3 q){float o=1e3,r;${m.op.s.map(P=>poly(P,'q.z','q.y')+'o=min(o,max(r,.3-q.x));').join('')}${poly(m.op.w,'q.x','q.y')}o=min(o,max(max(r,${f4(m.windZ)}-q.z),${f4(m.windY-.004)}-q.y));${poly(m.op.r,'q.x','q.y')}return min(o,max(max(r,q.z-${f4(m.rearZ)}),${f4(m.rearY-.004)}-q.y));}`}
// bumpers: body colour on the two later cars, black with a red pinstripe on the hatch
const BUMP={pennine:`if((z>1.32||z<-1.34)&&y<.6&&abs(y-.455)<.0065&&x<.9)tc=vec4(uAcc,.0);`,
  regent:`if(y<.6&&((z>1.49&&y>.205&&!(x<.505&&abs(y-.31)<.079&&z>1.8))||(z<-1.49&&y>.305)))tc=vec4(uPa,1.);if(y<.6&&(z>1.49||z<-1.49)&&abs(y-.440)<.008)tc=vec4(vec3(.012),0.);`,
  falchion:`if(y<.6&&((z>1.61&&y>.195&&!(x<.555&&abs(y-.27)<.048&&z>1.8))||(z<-1.59&&y>.275)))tc=vec4(uPa,1.);`};
// scraped paint: x bare patch, y primer to metal, z general dirt and dulling
const SCUFF=`float h2_(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn_(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2_(i),h2_(i+vec2(1,0)),f.x),mix(h2_(i+vec2(0,1)),h2_(i+vec2(1,1)),f.x),f.y);}
  vec3 scuff(vec3 p,float d){if(d<.01)return vec3(0.);float a=vn_(vec2(p.z*7.+p.x*5.,p.y*95.+p.x*11.)),b=vn_(vec2(p.x*23.+p.z*19.,p.y*27.));float n=a*.6+b*.4;return vec3(smoothstep(.93-d*.62,1.-d*.62,n),smoothstep(.45,.75,a),d*(.5+.5*b));}
`;
function trimMat(model,paint,acc){const t=new THREE.MeshPhysicalMaterial({color:'#161719',roughness:.62,clearcoat:1,clearcoatRoughness:.04});t.customProgramCacheKey=()=>'trim'+model;
  const pa=t.userData.pa={value:new THREE.Color(paint)};t.onBeforeCompile=s=>{s.uniforms.uPa=pa;s.uniforms.uAcc={value:new THREE.Color(acc)};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float dmg;varying vec3 vLoc;varying float vDmg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=rest;vDmg=dmg;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;uniform vec3 uPa,uAcc;').replace('#include <map_fragment>',`vec4 tc=vec4(diffuseColor.rgb,0.);{float x=abs(vLoc.x),y=vLoc.y,z=vLoc.z;${KITS[model]?KITS[model].bump:BUMP[model]}}float chr=step(1.5,tc.a);tc.a=min(tc.a,1.);diffuseColor.rgb=tc.rgb;`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.3,tc.a),.10,chr);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=max(metalnessFactor,chr);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=tc.a;')};return t}
// from the driver's seat the glass has to be clear, though cracks still show
const GIN=new THREE.MeshPhysicalMaterial({color:'#0c1210',roughness:.03,transparent:true,opacity:.05,envMapIntensity:.35,depthWrite:false,side:THREE.DoubleSide});
// steering wheel that turns, and for the player's own car a trimmed cabin with working dials
function wheelAndDials(car,o,m,sy,cz=0){const S=car.userData.shell,g=new THREE.Group(),b=[at(new THREE.TorusGeometry(.172,.0145,12,40),0,0,0)],spokes=o.model==='falchion'?[0,Math.PI,-Math.PI/2]:o.model==='pennine'?[0,Math.PI,-Math.PI/2]:[.12,Math.PI-.12,-1.1,-2.04];for(const a of spokes)b.push(at(rb(.155,.030,.010,.004).rotateZ(a),Math.cos(a)*.092,Math.sin(a)*.092,.008));b.push(at(rb(.105,.085,.03,.018),0,0,.008));
  const wm=new THREE.Mesh(merge(b),M.black);g.add(wm);g.rotation.order='XYZ';g.position.set(KITS[o.model]?.lhd?.33:-.33,m.cavY+.035+sy*.5,.245+cz);const tilt=.35;g.rotation.set(tilt,0,0);S.add(g);g.updateMatrix();car.userData.wheel={m:g.matrix.clone(),r:.172};if(!o.cabin){car.userData.gauges=st=>{g.rotation.z=-st*1.9*-1};return}
  const hub=new THREE.Mesh(new THREE.CircleGeometry(.021,24),new THREE.MeshStandardMaterial({color:o.model==='pennine'?'#c0141a':'#c9ccd0',roughness:.3,metalness:.6}));hub.rotation.y=Math.PI;hub.position.z=-.009;g.add(hub);
  // gloves
  const hide=STD('#4a2f1c',.7);if(!o.crew)for(const s of[1,-1]){const G=[at(rb(.046,.075,.030,.013),s*.182,.045,-.022,0,0,s*-.28)];for(let i=0;i<4;i++)G.push(at(new THREE.CapsuleGeometry(.0098,.030,4,8),s*(.178+Math.sin(i*1.2)*.002),.076-i*.020,.004,0,0,Math.PI/2+s*(.25-i*.09)));G.push(at(new THREE.CapsuleGeometry(.011,.040,4,8),s*.158,.068,-.022,0,0,s*.75));g.add(new THREE.Mesh(merge(G),hide));}
  const C=new THREE.Group();C.visible=false;C.position.z=cz;S.add(C);car.userData.cabin=C;
  // sleeves reach from a fixed elbow to wherever each hand has turned to
  const arms=(o.crew?[]:[1,-1]).map(s=>{const a=new THREE.Mesh(new THREE.CylinderGeometry(.029,.052,1,16).translate(0,.5,0),M.red);a.userData={s,el:new THREE.Vector3(-.33+s*.30,g.position.y-.21,-.13)};C.add(a);return a}),hv=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);const reach=()=>{g.updateMatrix();for(const a of arms){const{s,el}=a.userData;hv.set(s*.187,.018,-.030).applyMatrix4(g.matrix);hv.z-=cz;hv.sub(el);const l=hv.length();a.position.copy(el);a.scale.set(1,l,1);a.quaternion.setFromUnitVectors(up,hv.multiplyScalar(1/l))}};reach();
 const y=m.cavY+sy*.3,add=(q,mt)=>{const k=new THREE.Mesh(q,mt);k.receiveShadow=true;C.add(k);return k},grain=STD('#1b1c1f',.86),soft=STD('#24252a',.95);
  // binnacle hood, dash top, centre stack, door cappings
  add(merge([at(rb(.46,.02,.19,.009),-.33,y+.165,.47,-.10),at(rb(.018,.12,.17,.008),-.552,y+.105,.475),at(rb(.018,.12,.17,.008),-.108,y+.105,.475),at(rb(1.34,.05,.34,.02),0,y+.055,.66,.05)]),grain);add(merge([at(rb(.27,.30,.10,.02),.02,y-.07,.44,-.28),at(rb(.30,.16,.46,.03),.02,y-.36,.12)]),soft);
  for(const s of[1,-1])add(at(rb(.06,.20,1.15,.02),s*.66,y-.10,-.12),soft);
  add(merge([at(new THREE.CylinderGeometry(.008,.010,.16,12),.02,y-.20,.05,.2),at(new THREE.SphereGeometry(.024,18,12),.02,y-.12,.035)]),M.black);
  // radio cassette and heater sliders
  const rc=canvas(256,128),x=rc.getContext('2d');x.fillStyle='#08090a';x.fillRect(0,0,256,128);x.fillStyle='#15171a';x.fillRect(10,10,236,58);x.fillStyle='#050505';x.fillRect(48,34,160,18);x.fillStyle='#37e08a';x.font='22px "Saira Condensed",Arial';x.fillText('FM  98.4',84,29);for(const a of[28,228]){x.fillStyle='#777';x.beginPath();x.arc(a,42,13,0,7);x.fill()}for(let i=0;i<3;i++){x.fillStyle='#555';x.fillRect(24,82+i*14,208,3);x.fillStyle=i===1?'#d33':'#ddd';x.fillRect(50+i*62,77+i*14,9,12)}
  const face=(w,h,mt,X,Y,Z,rx)=>{const k=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mt);k.rotation.order='YXZ';k.rotation.set(rx,Math.PI,0);k.position.set(X,Y,Z);C.add(k);return k};const rt=toTex(rc,{repeat:false});face(.20,.10,new THREE.MeshStandardMaterial({map:rt,emissive:'#fff',emissiveMap:rt,emissiveIntensity:.5,roughness:.5}),.02,y-.005,.408,.28);
  // instrument face: speedometer and rev counter
  const W=512,H=192,dc=canvas(W,H),d=dc.getContext('2d');d.fillStyle='#0a0b0c';d.fillRect(0,0,W,H);const am='#ff9a3a';const dial=(cx,max,step,sub,red,label,div=1)=>{d.lineWidth=2;d.strokeStyle='#5b5e63';d.beginPath();d.arc(cx,98,84,0,7);d.stroke();for(let v=0;v<=max;v+=step/sub){const a=(135+270*v/max)*Math.PI/180,big=Math.abs(v/step-Math.round(v/step))<1e-6;d.strokeStyle=red&&v>=red?'#ff3a2e':'#f2efe6';d.lineWidth=big?4:2;d.beginPath();d.moveTo(cx+Math.cos(a)*80,98+Math.sin(a)*80);d.lineTo(cx+Math.cos(a)*(big?66:72),98+Math.sin(a)*(big?66:72));d.stroke();if(big){d.fillStyle='#f2efe6';d.font='700 19px "Saira Condensed",Arial';d.textAlign='center';d.textBaseline='middle';d.fillText(String(Math.round(v/div)),cx+Math.cos(a)*52,98+Math.sin(a)*52)}}d.fillStyle=am;d.font='15px "Saira Condensed",Arial';d.fillText(label,cx,140)};
  dial(150,160,20,2,0,'mph');dial(362,7000,1000,2,6000,'rpm × 1000',1000);d.fillStyle='#2bd86a';d.fillRect(248,40,16,6);d.fillStyle='#e8a020';d.fillRect(248,56,16,6);d.fillStyle='#a02018';d.fillRect(248,72,16,6);
  const dt=toTex(dc,{repeat:false}),fw=.42,fh=fw*H/W,dl=face(fw,fh,new THREE.MeshStandardMaterial({map:dt,emissive:'#fff',emissiveMap:dt,emissiveIntensity:o.lights?.9:.35,roughness:.4}),-.33,y+.092,.452,.12);const nm=new THREE.MeshStandardMaterial({color:'#ff5a1e',emissive:'#ff4a10',emissiveIntensity:1.2}),needle=cx=>{const p=new THREE.Group();p.position.set((cx/W-.5)*fw,(.5-98/H)*fh,.004);const n=new THREE.Mesh(rb(.058,.0045,.002,.0008,1).translate(.022,0,0),nm),k=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.005,16).rotateX(Math.PI/2),M.black);p.add(n,k);dl.add(p);return p};const n1=needle(150),n2=needle(362);
  car.userData.gauges=(st,mph,rpm)=>{g.rotation.z=Math.max(-1,Math.min(1,st*1.9));reach();const a=v=>-(135+270*Math.min(1.03,v))*Math.PI/180;n1.rotation.z=a(mph/160);n2.rotation.z=a((.12+rpm*.86)*.97)}}
// options: model, paint, livery, accent, stripes, number, plate, wheels, alloy, lights, plain, driver, seg
export function makeCar(o){
  if(o.model==='roadster')return makeRoadster(o,{M,rb,at,merge,STD,SCUFF,GIN,glowTex});
  const D=DATA[o.model]||FAR[o.model],m=D.meta,K=KITS[o.model],mid=o.model==='falchion'||!!K?.mid;const G=geoCache[o.model]||(geoCache[o.model]={body:partGeo(D.body),glass:partGeo(D.glass),trim:partGeo(D.trim),lamps:partGeo(D.lamps),lens:D.lens&&partGeo(D.lens),bodyL:partGeo(D.body,1),trimL:partGeo(D.trim,1)});
  const car=new THREE.Group(),shell=new THREE.Group();car.add(shell);car.userData={shell,wheels:[],model:o.model};
  const add=(g,mat,cast=true)=>{const q=new THREE.Mesh(g,mat);q.castShadow=cast;q.receiveShadow=true;shell.add(q);return q};
  const T=paintBody(o.model,{...o,bare:bareness(o.stickers)});
  const paint=new THREE.MeshPhysicalMaterial({map:T.map,bumpMap:T.bump,bumpScale:1.2,roughness:o.plain?.42:.30,metalness:o.metallic?.45:0,clearcoat:o.plain?.55:1,clearcoatRoughness:o.plain?.14:.035,envMapIntensity:1.12});
  paint.clearcoatMap=T.mask;
  const op=openGLSL(m)+seamGLSL(o.model),rg=[...m.heads,...m.grille].map(q=>`if(vLoc.z>${q.z.toFixed(3)}&&abs(vLoc.x)>${q.x0.toFixed(4)}&&abs(vLoc.x)<${q.x1.toFixed(4)}&&vLoc.y>${q.y0.toFixed(4)}&&vLoc.y<${q.y1.toFixed(4)})well=1.;`).join('');
  paint.customProgramCacheKey=()=>'paint'+o.model;
  paint.onBeforeCompile=s=>{s.uniforms.uAx={value:new THREE.Vector4(m.zf,m.zr,m.rw,m.ra+.004)}; // wheel wells, window rubbers and lamp recesses, cut per pixel so their edges stay crisp
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float dmg;varying vec3 vLoc;varying float vDmg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=rest;vDmg=dmg;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;uniform vec4 uAx;varying float vDmg;'+SCUFF+op).replace('#include <map_fragment>',`#include <map_fragment>
      float well=min(distance(vLoc.zy,uAx.xz),distance(vLoc.zy,uAx.yz));well=1.-smoothstep(uAx.w-.0015,uAx.w+.0015,well);
      {vec3 q=vec3(abs(vLoc.x),vLoc.y,vLoc.z);float d=opening(q);float w=fwidth(d);well=max(well,1.-smoothstep(.017-w,.017+w,d));d=seam(q);w=max(fwidth(d),.0008);if(w<.02)well=max(well,(1.-smoothstep(.0045-w,.0045+w,d))*min(1.,.009/w));${K?.well||''}${o.model==='falchion'?'if(q.x>.7&&abs(q.z+.70+(q.y-.68)*.3)<.105&&abs(q.y-.68)<.078)well=1.;':''}}${rg}
      vec3 sc_=scuff(vLoc,vDmg);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.35*sc_.z),mix(vec3(.05,.045,.042),vec3(.42,.42,.43),sc_.y),sc_.x);
      diffuseColor.rgb*=1.-well*.98;`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.48,max(sc_.x,sc_.z*.5)),.6,well);')
      .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-well)*(1.-sc_.x)*(1.-.6*sc_.z);')};
  let coat={},bare0=bareness(o.stickers);const recoat=()=>{const n=paintBody(o.model,{...o,...coat,bare:bare0});paint.map.dispose();paint.map=n.map};car.userData.restick=sticky(paint,o.stickers,bare=>{bare0=bare;recoat()});
  // a new body colour on a finished car: c holds paint, accent and stripes, as in LIVERY
  car.userData.respray=c=>{if(c.paint===(coat.paint||o.paint))return;coat=c;recoat();tm.material.userData.pa.value.set(c.paint);mats.body.color.set(c.paint)};
  const bm=add(G.body,[paint,M.dark]),tm=add(G.trim,trimMat(o.model,o.paint,K?K.acc:o.model==='pennine'?'#d0141a':'#111'));bm.userData.hi=G.body;bm.userData.lo=G.bodyL;bm.castShadow=tm.castShadow=false;bm.userData.lo2=G.body2||(G.body2=coarse(G.bodyL,.035));tm.userData.lo2=G.trim2||(G.trim2=coarse(G.trimL,.035));{const s=caster(G.cast||(G.cast=coarse(G.bodyL,.05,false)),.001);shell.add(s)}tm.userData.hi=G.trim;tm.userData.lo=G.trimL;const small=[];car.userData.lod=f=>{car.userData.far=f;for(const m of[bm,tm])m.geometry=f>1?m.userData.lo2:f?m.userData.lo:m.userData.hi;for(const m of small)m.visible=!f};if(G.lens){const l=add(G.lens,M.lens,false);l.renderOrder=3}
  const gl=add(G.glass,M.glass,false);gl.renderOrder=3;car.userData.glass=gl;car.userData.glassOut=M.glass;car.userData.glassIn=GIN;
  const Lp=paintLamps(o.model,o.lights);const lm=new THREE.MeshPhysicalMaterial({map:Lp.map,emissiveMap:Lp.em,emissive:'#fff',emissiveIntensity:o.lights?5:.5,roughness:.12,clearcoat:1,clearcoatRoughness:.03});add(G.lamps,lm,false);const LU={uBrk:{value:0},uRev:{value:0}};lampMat(lm,LU);
  // red light thrown on the road behind
  const gm=new THREE.MeshBasicMaterial({map:glowTex(),color:new THREE.Color(o.lights?1.5:.8,.04,.015),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});const gw=new THREE.Mesh(new THREE.PlaneGeometry(4.4,5),gm);gw.rotation.x=-Math.PI/2;gw.position.set(0,.03,-3.1);gw.renderOrder=3;gw.visible=false;car.add(gw);
  car.userData.brake=(b,r)=>{LU.uBrk.value=b*(o.lights?11:7);LU.uRev.value=r*(o.lights?4:3);gm.opacity=b*(o.lights?.20:.12);gw.visible=b>.02};
  const bits={};const put=(k,g)=>(bits[k]||(bits[k]=[])).push(g);
  // interior, right-hand drive
  const y0=m.cavY-.42,sy=K?K.sy:o.model==='falchion'?-.13:0,cz=K?K.cz:0,seat=K?.seat||'cloth';
  for(const s of[1,-1]){put(seat,at(rb(.46,.14,.50,.05),s*.33,y0+.12,-.12+cz));put(seat,at(rb(.44,.56,.13,.05),s*.33,y0+.42+sy*.4,-.42+cz,-.22));put(o.model==='pennine'?'red':seat,at(rb(.24,.16,.08,.03),s*.33,y0+.66+sy*.7,-.51+cz,-.2))}
  if(!mid)put(seat,at(rb(1.1,.46,.14,.05),0,y0+.36+sy,-1.12+cz*.5,-.25));
  put('black',at(rb(1.18,.16,.26,.05),0,m.cavY-.0+sy*.3,.52+cz));car.userData.eye=[-.33,m.cavY+.245+sy*.62,-.20+cz];wheelAndDials(car,o,m,sy,cz);
  if(o.driver&&!o.crew){const dx=K?.lhd?.33:-.33;put('dred',at(rb(.42,.50,.24,.09),dx,y0+.34+sy*.4,-.30+cz,-.15));put('helmet',at(new THREE.SphereGeometry(.135,20,16),dx,y0+.68+sy*.75,-.30+cz));put('visor',at(new THREE.SphereGeometry(.137,20,8,-.4,3.94,1.25,.55).rotateY(-Math.PI/2-.0),dx,y0+.68+sy*.75,-.30+cz,0,Math.PI/2+1.57));
    for(const s of[1,-1])put('dred',at(rb(.09,.09,.42,.04),dx+s*.17,m.cavY-.02+sy,.02+cz,-.25,-s*.1))}
  // mirrors, handles, wipers, exhaust, aerial
  const mz=m.side[0][0][0]-.03,my=m.side[0][0][1],mx=K?K.mx:o.model==='falchion'?.80:.76;
  for(const s of[1,-1]){put(o.plain?'black':'black',at(rb(.17,.115,.09,.03,3),s*(mx+.13),my+.065,mz-.02,0,s*-.15));put('black',at(rb(.10,.035,.05,.012),s*(mx+.03),my+.02,mz-.02));put('chrome',at(rb(.145,.09,.004,.002),s*(mx+.13),my+.065,mz-.066,0,s*-.15));
    const h=LINES[o.model].handle,hx=(K?K.hx:o.model==='pennine'?.802:o.model==='regent'?.835:.862);put('black',at(rb(.02,.036,.17,.008),s*(hx-.004),h[1],h[0]))}
  const a=m.cab[0],b=m.cab[1],ang=Math.atan2(b[1]-a[1],a[0]-b[0]);
  for(const[px,l,t]of[[-.05,.50,.12],[-.60+.02,.48,.10]]){const g=rb(l,.012,.010,.004,1);g.translate(l/2,0,0);g.rotateZ(t);g.rotateX(-(Math.PI/2-ang));const q=.13;g.translate(px,a[1]+(b[1]-a[1])*q+.012,a[0]+(b[0]-a[0])*q+.02);put('black',g)}
  const zb=m.low.reduce((q,p)=>Math.min(q,p[0]),0),zfm=m.low.reduce((q,p)=>Math.max(q,p[0]),0);
  const pipe=(x,r)=>{put('chrome',at(new THREE.CylinderGeometry(r,r,.20,18,1,true),x,.215,zb+.05,Math.PI/2));put('dark',at(new THREE.CircleGeometry(r*.92,16),x,.215,zb-.03,0,Math.PI))};
  if(K)for(const[x,r]of K.pipes)pipe(x,r);else if(o.model==='pennine')pipe(.42,.028);else if(o.model==='regent'){pipe(.50,.036);pipe(.42,.036)}else for(const s of[1,-1]){pipe(s*.44,.034);pipe(s*.35,.034)}
  if(o.model==='pennine'||o.model==='regent'){ // driving lamps in the bumper
    const zz=zfm+.055,yy=o.model==='pennine'?.41:.315;for(const s of[1,-1]){const x=s*(o.model==='pennine'?.56:.60);put('chrome',at(rb(.15,.075,.03,.012),x,yy,zz-.035,0,s*.12));put('lens',at(rb(.13,.058,.012,.006),x,yy,zz-.016,0,s*.12))}}
  if(o.model==='falchion'&&o.lights)for(const s of[1,-1]){put('body',at(rb(.29,.13,.22,.02),s*.51,.745,1.42));put('blackGloss',at(rb(.26,.10,.01,.01),s*.51,.745,1.532));put('lit',at(rb(.21,.075,.012,.006),s*.51,.745,1.538))}
  if(K?.popup&&o.lights){const[px,py,pz]=K.popup;for(const s of[1,-1]){put('body',at(rb(.29,.12,.22,.02),s*px,py,pz));put('blackGloss',at(rb(.26,.095,.01,.01),s*px,py,pz+.112));put('lit',at(rb(.21,.07,.012,.006),s*px,py,pz+.118))}}
  K?.parts?.(put,{at,rb,T:THREE});
  const place=(q,gs)=>{for(const s of q.x0<=0?[1]:[1,-1]){const M4=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(q.pitch,s*q.yaw,0,'YXZ')).setPosition(q.x0<=0?0:s*q.cx,q.cy,q.cz);gs(s,(k,g)=>{g.applyMatrix4(M4);put(k,g)})}};
  for(const q of m.heads)place(q,(s,P)=>{const w=q.x1-q.x0-.012,h=q.y1-q.y0-.012,D=.058;
    P('reflect',at(rb(w,h,.004,.001,1),0,0,-D));P('reflect',at(rb(w,.003,D,.001,1),0,h/2,-D/2));P('reflect',at(rb(w,.003,D,.001,1),0,-h/2,-D/2));P('reflect',at(rb(.003,h,D,.001,1),w/2,0,-D/2));P('reflect',at(rb(.003,h,D,.001,1),-w/2,0,-D/2));
    const two=K?!!K.twin:o.model==='regent',r=h*.47;for(const c of two?[-w*.25,w*.25]:[0]){const pts=[];for(let i=0;i<=14;i++){const t=i/14;pts.push(new THREE.Vector2(r*t+.0005,-.050+.046*t*t))}const g=new THREE.LatheGeometry(pts,36);g.rotateX(Math.PI/2);if(!two)g.scale(w/2/r*.97,1,1);g.translate(c,0,0);g.computeVertexNormals();P('reflect2',g);
      P('chrome',at(new THREE.CylinderGeometry(.014,.016,.022,20),c,0,-.026,Math.PI/2));P(o.lights?'lit':'bulb',at(new THREE.SphereGeometry(o.lights?r*.55:.011,18,12).scale(1,1,.3),c,0,-.022));
      if(two)P('chrome',at(new THREE.TorusGeometry(r,.004,8,40),c,0,-.006))}
    for(let i=1;i<16;i++)P('flute',at(rb(.0022,h,.0022,.001,1),-w/2+w*i/16,0,-.004))});
  for(const q of m.grille)place(q,(s,P)=>{const w=2*q.x1-.02,h=q.y1-q.y0;const n=K?K.slats:o.model==='regent'?4:5;for(let i=0;i<n;i++)P('blackGloss',at(rb(w,h/n*.34,.022,.005),0,-h/2+h*(i+.5)/n,-.018,-.25));for(let i=1;i<12;i++)P('dark',at(rb(.006,h,.008,.002,1),-w/2+w*i/12,0,-.034));
    if(o.model==='pennine'){P('redline',at(rb(w,.007,.006,.002),0,h/2-.010,-.004));P('redline',at(rb(w,.007,.006,.002),0,-h/2+.010,-.004))}
    P('chrome',at(new THREE.CylinderGeometry(.032,.032,.008,32),0,0,.002,Math.PI/2));P('blackGloss',at(new THREE.CylinderGeometry(.026,.026,.010,32),0,0,.002,Math.PI/2))});
  if(m.slot){const[sy,sh,sx]=m.slot,z=zfm+.012;for(let i=0;i<4;i++)put('black',at(rb(sx*2-.03,.007,.014,.003),0,sy-sh+sh*2*(i+.5)/4,z));for(let i=0;i<15;i++)put('black',at(rb(.006,sh*2,.010,.002,1),-sx+.03+(sx*2-.06)*i/14,sy,z-.006))}
  // front lip, side repeaters, rear mud flaps, door locks, aerial, tow eye
  const hw2=K?K.hx+.002:o.model==='pennine'?.80:o.model==='regent'?.84:.87;
  for(const s of[1,-1]){put('amber',at(rb(.010,.028,.06,.004),s*(hw2-.002),mid?.60:K?.64:.70,m.zf-.46));put('chrome',at(new THREE.CylinderGeometry(.009,.009,.012,16),s*(hw2-.002),LINES[o.model].handle[1]-.035,LINES[o.model].handle[0]+.0,0,0,Math.PI/2));put('black',at(rb(.17,.15,.012,.005),s*(hw2-.09),.20,m.zr-m.ra-.035,.10))}
  if(!mid){put('black',at(new THREE.CylinderGeometry(.0022,.004,.34,8),.52,m.cab[2][1]+(o.model==='pennine'?.125:.115),K?m.cab[2][0]+.10:-.02+(o.model==='pennine'?.12:.10),-.55));const g=rb(.40,.011,.010,.003,1);g.rotateZ(.06);if(o.model==='pennine'){g.rotateX(-.80);g.translate(.10,1.03,-1.665);put('black',g)}}
  put('dark',at(rb(1.1,.05,1.2,.02),0,.20,-.1));put('steel',at(new THREE.CylinderGeometry(.09,.09,.42,20),.0,.23,zb+.42,0,0,Math.PI/2));
  const wm=(R=>R)(m.rw);
  const mats={...M,...(K?.mats?.({T:THREE,canvas,toTex},o)||{}),dred:M.red,tan:STD('#a98558',.75),lens:o.lights?new THREE.MeshStandardMaterial({color:'#ffd873',emissive:'#ffcf6a',emissiveIntensity:3}):new THREE.MeshPhysicalMaterial({color:'#d8b440',roughness:.1,clearcoat:1}),lit:new THREE.MeshStandardMaterial({color:'#fff',emissive:'#fff1cc',emissiveIntensity:7}),reflect2:MR2,bulb:MB,flute:MFl,redline:MRl,amber:MA,body:new THREE.MeshPhysicalMaterial({color:o.paint,roughness:.3,clearcoat:1,clearcoatRoughness:.04})};
  car.userData.driver=[];for(const k in bits){const q=add(merge(bits[k]),mats[k],/^(dred|helmet|black|dark|body)$/.test(k));if(/^(steel|amber|bulb|flute|redline|reflect2|chrome)$/.test(k))small.push(q);if(/^(dred|helmet|visor)$/.test(k))car.userData.driver.push(q);if(o.lights&&(k==='lit'||k==='lens'))(car.userData.lit||(car.userData.lit=[])).push(q)}
  // plates
  const pg=o.state?new THREE.PlaneGeometry(.305,.152):new THREE.PlaneGeometry(.52,.112);const pl=o.plate||'D204 KRS';
  const fp=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({map:plateTex(pl,false,o.state),roughness:.35}));const F={pennine:[.505,1.868,-.05],regent:[.45,2.232,-.03],falchion:[.255,2.168,-.05]}[o.model]||K.front;fp.position.set(0,F[0],F[1]);fp.rotation.x=F[2];
  const rp=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({map:plateTex(pl,true,o.state),roughness:.35}));const Q={pennine:[.70,-1.835,.06],regent:[.72,-2.212,-.03],falchion:[.375,-2.092,.0]}[o.model]||K.rear;rp.position.set(0,Q[0],Q[1]);rp.rotation.y=Math.PI;rp.rotation.order='YXZ';rp.rotation.x=Q[2];
  shell.add(fp,rp);
  // wheels
  const style=o.wheels||(K?K.wheels:{pennine:'pepper',regent:'lattice',falchion:'blade'}[o.model]),wg=wheelGeo(style,wm,o.seg||(o.half?36:72)),am=M[o.alloy||K?.alloy||(style==='steel'?'steel':'alloy')];
  const tw=K?K.tw:{pennine:.70,regent:.765,falchion:.79}[o.model];
  for(const[z,f]of[[m.zf,1],[m.zr,0]])for(const s of[1,-1]){const piv=new THREE.Group(),sp=new THREE.Group();piv.position.set(s*tw,wm,z);if(s<0)sp.scale.x=-1;piv.add(sp);
    for(const[g,mt]of[[wg.tyre,M.rubber],[wg.dark,M.dark],[wg.alloy,am],[wg.bolt,M.steel],[wg.disc,M.disc]]){const q=new THREE.Mesh(g,mt);q.castShadow=mt===M.rubber;q.receiveShadow=true;sp.add(q);if(mt===M.steel||mt===M.disc||mt===M.dark)small.push(q)}
    const cp=new THREE.Mesh(wg.cal,M.caliper);if(s<0)cp.scale.x=-1;piv.add(cp);
    // mirrored meshes flip winding; three handles that by the matrix determinant
    car.add(piv);car.userData.wheels.push({piv,spin:sp,front:!!f,side:s,r:wm})}
  return car}
// crazed glass where it has been hit
for(const gm of[M.glass,GIN]){gm.customProgramCacheKey=()=>'cglass';gm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float dmg;varying vec3 vLoc;varying float vDmg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=rest;vDmg=dmg;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vLoc;varying float vDmg;vec2 hh_(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
    float crk_(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);float d=length(g+hh_(i+g)-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}`)
  .replace('#include <map_fragment>',`#include <map_fragment>\n if(vDmg>.12){vec2 u=vec2(vLoc.x+vLoc.z*.6,vLoc.y*1.3+vLoc.z*.3);float c=max(1.-smoothstep(0.,.045,crk_(u*9.)),(1.-smoothstep(0.,.09,crk_(u*26.)))*smoothstep(.4,.8,vDmg));c*=smoothstep(.12,.35,vDmg);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.84,.86),c*.85);diffuseColor.a=mix(diffuseColor.a,.95,c*.8);}`)}}
// Brake and reversing lamps light the red and clear parts of the rear cluster; a smashed cluster goes dark
function lampMat(lm,U){lm.customProgramCacheKey=()=>'rlamp';lm.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rest;attribute float dmg;varying vec3 vLoc;varying float vDmg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=rest;vDmg=dmg;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;varying float vDmg;uniform float uBrk,uRev;').replace('#include <emissivemap_fragment>',`vec3 eb_=texture2D(emissiveMap,vEmissiveMapUv).rgb;
    #include <emissivemap_fragment>
    {float ok=1.-smoothstep(.45,.62,vDmg);if(vLoc.z<0.){float k=.45+.9*sqrt(diffuseColor.r);totalEmissiveRadiance+=vec3(1.,.045,.02)*smoothstep(.008,.022,eb_.r)*uBrk*k;float w=min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b));totalEmissiveRadiance+=vec3(1.,.95,.85)*smoothstep(.35,.6,w)*uRev;}totalEmissiveRadiance*=ok;diffuseColor.rgb*=mix(.25,1.,ok);}`)}}
const glowTex=(()=>{let t;return()=>{if(t)return t;const c=canvas(128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.35,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return t=toTex(c,{repeat:false})}})();
// Bend everything near a knock. c and dir are in car space, depth in metres, r the reach along each axis. Works on private copies so other cars of the same model stay straight.
// Work is queued and spread over frames so a heavy knock never makes the game stutter.
let JOBS=[];
export function dentWork(ms){const t=performance.now();while(JOBS.length){const j=JOBS[0];if(j.run(t,ms))JOBS.shift();if(performance.now()-t>ms)return}}
export function dent(car,c,dir,depth,r,scrape=0,first=false){const mine=[];const ud=car.userData;const fold=(x,y,z)=>{const t=Math.sin(x*9.1+y*5.3+1.3)+Math.sin(z*10.7-y*7.9+2.1)+.7*Math.sin(x*17.3-z*15.1+y*12.7);return 1-.52*Math.abs(t)};
  const S=(x,y,z)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],e=(z-c[2])/r[2],d=a*a+b*b+e*e;if(d>=1)return 0;const w=(1-d)*(1-d);if(w<.012)return 0;return w*(.42+.58*fold(x,y,z))};
  // sheet metal buckles upwards as it is shortened
  const U=(x,y,z)=>{const s=S(x,y,z);if(!s||y<.5)return 0;const u=Math.min(1,(y-.5)/.15),q=Math.abs(dir[2])>.6?z*11+Math.sin(x*4.3+c[0]*7)*1.6:x*12+Math.sin(z*3.7)*1.6;return s*u*(.62-1.15*Math.abs(Math.sin(q))+.25*Math.sin(x*21+z*13))};
  const fix=(g,from,t0,ms)=>{const P=g.attributes.position,N=g.attributes.normal,Q=g.attributes.rest,D=g.attributes.dmg,p=P.array,n=N.array,q=Q.array,h=.012,fine=depth>.012;for(let i=from;i<P.count;i++){if((i&511)===511&&performance.now()-t0>ms)return i;const k=i*3,x=q[k],y=q[k+1],z=q[k+2];if(Math.abs(z-c[2])>r[2]||Math.abs(x-c[0])>r[0]||Math.abs(y-c[1])>r[1])continue;const s=S(x,y,z);if(s<=0)continue;
      let dd=depth;if(y>.95)dd*=.4;const a=dd*s,up=fine?dd*.55:0,ub=up?up*U(x,y,z):0;let X=p[k]+dir[0]*a,Y=p[k+1]+dir[1]*a+ub,Z=p[k+2]+dir[2]*a;const l=Math.hypot(X-x,Y-y,Z-z);if(l>.46){const f=.46/l;X=x+(X-x)*f;Y=y+(Y-y)*f;Z=z+(Z-z)*f}p[k]=X;p[k+1]=Y;p[k+2]=Z;
      if(fine&&l<.46){const gx=(S(x+h,y,z)-s)/h*dd,gy=(S(x,y+h,z)-s)/h*dd,gz=(S(x,y,z+h)-s)/h*dd,dn=dir[0]*n[k]+dir[1]*n[k+1]+dir[2]*n[k+2];const uu=up?ub/up:0,ny=n[k+1]*up,ux=(U(x+h,y,z)-uu)/h*ny,uy=(U(x,y+h,z)-uu)/h*ny,uz=(U(x,y,z+h)-uu)/h*ny;let A=n[k]-gx*dn-ux,B=n[k+1]-gy*dn-uy,C=n[k+2]-gz*dn-uz;const m=Math.hypot(A,B,C)||1;n[k]=A/m;n[k+1]=B/m;n[k+2]=C/m}
      if(D)D.array[i]=Math.min(1,D.array[i]+s*(scrape+depth*4.2))}P.needsUpdate=N.needsUpdate=true;if(D)D.needsUpdate=true;return-1};
  for(const m of ud.shell.children){if(!m.isMesh||m.userData.caster)continue;const u=m.userData;if(!u.hi)u.hi=m.geometry;if(m.position.lengthSq()>0){if(!u.p)u.p=m.position.clone();const s=S(u.p.x,u.p.y,u.p.z)*depth;m.position.x+=dir[0]*s;m.position.y+=dir[1]*s;m.position.z+=dir[2]*s;const o=m.position.clone().sub(u.p);if(o.length()>.36)m.position.copy(u.p).addScaledVector(o,.36/o.length())}else for(const lv of ud.far?['lo','hi']:first?['hi']:['hi','lo']){if(!u[lv])continue;let at=0;mine.push({car,run:(t,ms)=>{if(!u.o)u.o={};if(!u.o[lv]){u.o[lv]=u[lv];const k=u[lv].clone();if(!k.attributes.rest)k.setAttribute('rest',k.attributes.position.clone());u[lv]=k;m.geometry=ud.far&&u.lo?u.lo:u.hi}at=fix(u[lv],at,t,ms);return at<0}})}}
  JOBS=first?[...mine,...JOBS]:[...JOBS,...mine];
  // wheels knocked out of true
  for(const w of ud.wheels){const s=S(w.piv.position.x,w.piv.position.y+.2,w.piv.position.z);w.bent=Math.max(-.14,Math.min(.14,(w.bent||0)+w.side*s*depth*.55));w.piv.rotation.z=w.bent}}
// a broken headlamp stops shining: its glowing parts are folded away inside the bodywork
export function smash(car,side){JOBS.push({car,run:()=>{fold(car,side);return true}})}
function fold(car,side){const L=car.userData.lit;for(const m of L||[]){if(!m.userData.o)continue;const g=m.geometry,P=g.attributes.position,q=(g.attributes.rest||P).array;for(let i=0;i<P.count;i++)if(q[i*3]*side>0){P.setXYZ(i,side*.3,.5,.9)}P.needsUpdate=true}}
export function repair(car){JOBS=JOBS.filter(j=>j.car!==car);for(const m of car.userData.shell.children){const u=m.userData;if(u.p)m.position.copy(u.p);if(!u.o)continue;for(const k in u.o){u[k].dispose();u[k]=u.o[k]}u.o=null;m.geometry=car.userData.far&&u.lo?u.lo:u.hi}for(const w of car.userData.wheels){w.bent=0;w.piv.rotation.z=0}}
export const LIVERY={
  roadster:{model:'roadster',paint:'#80d616',accent:'#111111',plate:'TR7 V8'},
  pennine:{model:'pennine',paint:'#c4100f',livery:'gti',accent:'#f2f2ee',plate:'C162 GTI'},
  regent:{model:'regent',paint:'#eceae3',livery:'rs',accent:'#1b3f94',stripes:['#1b3f94','#5aa0d8','#d8232a'],plate:'E205 TXR'},
  falchion:{model:'falchion',paint:'#f0a800',livery:'wedge',accent:'#161616',plate:'A350 VEE',alloy:'alloy'}};
for(const k in KITS)LIVERY[k]=KITS[k].livery;
