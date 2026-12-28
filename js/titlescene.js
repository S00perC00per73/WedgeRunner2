// The opening picture, in 3D: the lime convertible on a coast road at sundown, after the first Wedge Runner's title poster.
// The car stays put and the coast streams past it, so the drive never ends. Car space: +z is ahead, +x is the car's left.
import * as THREE from 'three';
import {SKIES,paintSky} from './sky.js';
import {makeCar,LIVERY} from './cars.js';
import {Crew} from './riders.js';
import {photo} from './photo.js';
import {rng,canvas,toTex} from './tex.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),mix=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=t=>1-Math.pow(1-cl(t),3);
// tall: the road behind swings out over the sea, so its bends show behind the car
const BEND=.00085,FAR=-420,NEAR=26,SPEED=21,SEA=-24;
const cx=z=>-BEND*z*z*(z<0?1:.4),dir=z=>Math.atan(-2*BEND*z*(z<0?1:.4));
// seconds the headlamps stay up for a wink, and the other camera shots: from a to b, each [angle round the car, distance, height, sideways aim, aim height]
export const WINK=.9;const SHOTS={low:{fov:40,a:[.20,6.4,.34,-.2,1.15],b:[.40,5.3,.46,-.35,1.12]},side:{fov:38,a:[1.32,7.6,.95,.9,1.35],b:[1.02,6.9,1.15,-.2,1.38]},pair:{fov:34,z:-.35,a:[.62,3.7,1.52,-.15,1.30],b:[.36,3.3,1.42,.05,1.30]},high:{fov:42,a:[.30,10.5,5.6,0,1.9],b:[.52,12.5,3.4,-.8,1.9]}};
const LOW=V(-.335,.078,-.94).normalize(),KEY=V(-.42,.30,-.86).normalize(),HAZE=new THREE.Color(1.0,.42,.25);
SKIES.title={zen:[.035,.030,.20],mid:[.30,.085,.30],hor:[1.15,.34,.16],glow:[1.0,.34,.06],cover:.43,sunlit:[1.5,.52,.34],shade:[.20,.09,.25],sun:['#ffbe86',5]};

// leaves and grass are lit the same from both sides, or half of them turn black. sway: they also move in the wind
const WIND={value:0},soft=(m,sway)=>{m.onBeforeCompile=s=>{if(sway){s.uniforms.wind=WIND;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec2 q=position.xz-vec2(1.5,.15);float reach=length(q),ph=float(gl_InstanceID)*1.7+(reach>.05?floor(atan(q.y,q.x)*4.8):0.);transformed.y+=reach*reach*.022*(sin(wind*3.1+ph)+.6*sin(wind*5.3+ph*1.9));transformed.xz+=reach*.05*vec2(sin(wind*2.3+ph),cos(wind*2.9+ph));')}s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal),nonPerturbedNormal=normal;')};m.customProgramCacheKey=()=>'soft'+!!sway;return m};
// a cross-section [[x,y],...] carried along the bend. u runs across in metres, v along in metres
function sweep(P,step=3){const p=[],uv=[],I=[],n=P.length;let m=0;const U=[0];for(let i=1;i<n;i++)U.push(U[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  for(let z=NEAR;z>=FAR;z-=step,m++){const c=cx(z),a=dir(z),s=Math.sin(a),k=Math.cos(a);P.forEach(([x,y],i)=>{p.push(c+x*k,y,z-x*s);uv.push(U[i],z)})}
  for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(I);g.computeVertexNormals();return g}
// a photo smeared along the direction of travel, as a camera riding with the car would see it
function streak(tex,w,h,blur,draw){const c=canvas(w,h),x=c.getContext('2d'),im=tex.image,N=14;for(let i=0;i<N;i++){x.globalAlpha=1/(i+1);const o=(i/N-.5)*blur*h;for(const q of[-1,0,1])x.drawImage(im,0,o+q*h,w,h)}x.globalAlpha=1;draw?.(x,w,h);return toTex(c)}

function palmParts(){const R=rng(8),P=[],N=[],T=[],I=[];const tube=(pts,r0,r1,m=9)=>{const b=P.length/3;pts.forEach((q,i)=>{const f=i/(pts.length-1),r=mix(r0,r1,f)*(1+.07*(i%2));for(let k=0;k<=m;k++){const a=k/m*6.2832;P.push(q.x+Math.cos(a)*r,q.y,q.z+Math.sin(a)*r);N.push(Math.cos(a),.1,Math.sin(a));T.push(k/m*2,q.y*.9)}});for(let i=0;i<pts.length-1;i++)for(let k=0;k<m;k++){const a=b+i*(m+1)+k,c=a+m+1;I.push(a,c,a+1,a+1,c,c+1)}};
  const mk=()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.splice(0),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N.splice(0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(T.splice(0),2));g.setIndex(I.splice(0));return g};
  const H=8.6,L=[];for(let i=0;i<=26;i++){const f=i/26;L.push(V(1.5*f*f,H*f,.25*Math.sin(f*2.5)))}tube(L,.21,.125);const top=L.at(-1),trunk=mk();
  // each frond is a folded strip that arches out and droops
  for(let q=0;q<30;q++){const a=q*2.39996,lift=mix(1.15,-.55,Math.pow(q/29,.8))+R.r(-.1,.1),len=R.r(3.0,3.7)*(q<5?.8:1),dx=Math.cos(a),dz=Math.sin(a),b=P.length/3,M=9;let x=0,y=0,an=lift;
    for(let i=0;i<=M;i++){const f=i/M,w=.62*Math.pow(Math.sin(Math.PI*(.12+.86*f)),.7),fold=.42*w;for(const s of[-1,0,1]){P.push(top.x+dx*x-dz*s*w,top.y+y-(s?fold:0),top.z+dz*x+dx*s*w);N.push(dx*.25-dz*s*.35,.85,dz*.25+dx*s*.35);T.push(.5+s*.49,f)}
      x+=Math.cos(an)*len/M;y+=Math.sin(an)*len/M;an-=(.10+.17*f)*(1+.25*Math.max(0,lift))}
    for(let i=0;i<M;i++)for(const k of[0,1]){const c=b+i*3+k;I.push(c,c+1,c+3,c+1,c+4,c+3)}}
  return{trunk,crown:mk()}}
function frondTex(){const c=canvas(256,1024),x=c.getContext('2d'),R=rng(3);x.lineCap='round';for(let i=0;i<150;i++){const y=1016-i*6.75,l=R.r(108,126);for(const s of[-1,1]){x.strokeStyle=`rgb(${R.i(62,108)},${R.i(92,134)},${R.i(34,52)})`;x.lineWidth=R.r(3.4,5);x.beginPath();x.moveTo(128,y);x.quadraticCurveTo(128+s*l*.6,y-14,128+s*l,y-R.r(34,60));x.stroke()}}x.strokeStyle='#a89a58';x.lineWidth=7;x.beginPath();x.moveTo(128,1020);x.lineTo(128,8);x.stroke();return toTex(c,{repeat:false})}
function tuftTex(){const c=canvas(256,128),x=c.getContext('2d'),R=rng(41);for(let i=0;i<150;i++){const b=R.r(12,244),h=R.r(40,122)*(1-.5*Math.pow(Math.abs(b/128-1),2)),k=R.r(.7,1.2),d=R()<.3;x.strokeStyle=d?`rgb(${186*k|0},${156*k|0},${92*k|0})`:`rgb(${96*k|0},${112*k|0},${46*k|0})`;x.lineWidth=R.r(1.4,3);x.beginPath();x.moveTo(b,128);x.quadraticCurveTo(b,128-h*.6,b+R.r(-26,26),128-h);x.stroke()}return toTex(c,{repeat:false})}

// white cliffs along the horizon, a wave to the Kent coast
function cliffs(){const R=rng(12),P=[],C=[],I=[],n=150,rows=[0,.10,.34,.62,.9,1,1.12,1.3],m=rows.length;const no=(u,s)=>Math.sin(u*3.1+s)*.5+Math.sin(u*7.3+s*2.1)*.27+Math.sin(u*17.9+s*.7)*.15+Math.sin(u*41+s*3)*.08;
  for(let i=0;i<=n;i++){const f=i/n,x=mix(-1500,-330,f),fall=cl((1-f)*2.6)*cl(f*5),h=(46+20*no(f*2.2,1)+30*(1-f))*Math.pow(fall,.55);rows.forEach((r,j)=>{const back=j<6?r*16+no(f*9,2)*22+no(f*30,j)*4:40+(r-1)*620;P.push(x,SEA+h*(j<6?r:1+(r-1)*.75)-1,-1050-back+f*150);
      const chalk=[.93,.86,.80],s=.80+.20*no(f*46,j*.5),t=j>=5?[.30,.34,.17]:j<2?[.60,.55,.48]:chalk;C.push(...t.map(v=>v*s*.92))})}
  for(let i=0;i<n;i++)for(let j=0;j<m-1;j++){const a=i*m+j,b=a+1,c=a+m,d=c+1;I.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,emissive:'#8a4c50',emissiveIntensity:.5}))}

function sea(sky){return new THREE.ShaderMaterial({uniforms:{t:{value:0},go:{value:0},sky:{value:sky},sun:{value:LOW},haze:{value:HAZE}},vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 w;uniform float t,go;uniform samplerCube sky;uniform vec3 sun,haze;
  float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),du=6.*f*(1.-f);float a=h(i),b=h(i+vec2(1,0)),c=h(i+vec2(0,1)),d=h(i+vec2(1,1));return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*vec2(b-a+(a-b-c+d)*u.y,c-a+(a-b-c+d)*u.x));}
  void main(){vec3 v=normalize(w-cameraPosition);float d=length(w-cameraPosition);vec2 p=vec2(w.x,w.z+go);vec2 g=vec2(0.);float a=.34,k=.035;mat2 R=mat2(.8,.6,-.6,.8);vec2 q=p;for(int i=0;i<5;i++){float fade=1./(1.+d*k*.012);g+=nd(q*k+vec2(t*.22,t*.31)*(1.+float(i)*.4)).yz*a*fade;q=R*q;k*=2.3;a*=.72;}
    vec3 n=normalize(vec3(-g.x*.30,1.,-g.y*.30));float f=.02+.98*pow(1.-max(dot(n,-v),0.),5.);vec3 r=reflect(v,n);r.y=abs(r.y)+.02;vec3 c=mix(vec3(.030,.085,.125),textureLod(sky,r,2.5).rgb,clamp(f,0.,1.)*.86);
    float s=max(dot(r,sun),0.);c+=vec3(1.,.62,.32)*(pow(s,420.)*9.+pow(s,40.)*.32);
    c=mix(c,haze,1.-exp(-pow(d*.00042,1.5)));gl_FragColor=vec4(c,1.);}`})}
// the big low sun of the first game's poster
function sunDisc(){const m=new THREE.Mesh(new THREE.PlaneGeometry(1300,1300),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0}},vertexShader:'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float t;void main(){float r=length(p),a=atan(p.y,p.x);float disc=1.-smoothstep(.108,.114,r);float ray=.5+.5*sin(a*14.+t*.05)*sin(a*9.-t*.035);vec3 c=mix(vec3(1.,.42,.10),vec3(1.,.80,.36),smoothstep(-.11,.10,p.y))*disc*6.+vec3(1.,.36,.08)*exp(-r*5.)*(.5+.32*ray)*(1.-disc)*1.0;c*=1.-smoothstep(.75,1.,r);gl_FragColor=vec4(c,1.);}`}));m.position.copy(LOW).multiplyScalar(1850);m.lookAt(0,0,0);return m}

export class TitleScene{
  constructor(r,sky=768){this.r=r;this.t=0;this.go=0;this.lift=0;this.wink=0;this.hello=false;const S=this.scene=new THREE.Scene(),K=this.sky=paintSky(r,{sky:'title',sun:LOW.toArray()},sky);S.fog=new THREE.FogExp2(HAZE,.00072);
    // what Post needs to know about a place
    this.night=false;this.T={sunDir:LOW};
    const dome=new THREE.Mesh(new THREE.SphereGeometry(1900,32,16),K.mat);dome.frustumCulled=false;dome.renderOrder=-10;K.mat.uniforms.day.value=0;S.add(dome,this.sun=sunDisc());
    const water=new THREE.Mesh(new THREE.PlaneGeometry(5200,3600),this.sea=sea(K.rt.texture));water.rotation.x=-Math.PI/2;water.position.set(0,SEA,-1500);S.add(water,cliffs());
    const key=this.key=new THREE.DirectionalLight(K.S.sun[0],K.S.sun[1]),fill=new THREE.DirectionalLight('#ffdcca',2.6);key.position.copy(KEY).multiplyScalar(60);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-20,right:20,top:8,bottom:-8,near:1,far:130});key.shadow.bias=-.0005;key.shadow.normalBias=.04;key.shadow.radius=3;fill.position.set(6,5,9);S.add(key,fill);
    this.ground();this.plants();this.drive();this.reflect();this.birds();this.ferry();this.traffic()}
  std(o){return new THREE.MeshStandardMaterial({roughness:.95,envMapIntensity:.8,...o})}
  ground(){const S=this.scene,L=this.rolls=[],add=(g,m,len)=>{const o=new THREE.Mesh(g,m);o.receiveShadow=true;S.add(o);if(len)for(const t of[m.map,m.normalMap])if(t){t.repeat.y=1/len;L.push([t,len])}return o};
    // road: one 9.4 m wide, 9 m long tile with its lines painted in
    const RW=9.4,road=streak(photo('tarmac').map,1024,1024,.16,(x,w,h)=>{const m=w/RW,line=(a,b,y0,y1,c)=>{x.fillStyle=c;x.fillRect(a*m,y0*h,(b-a)*m,(y1-y0)*h)};x.fillStyle='rgba(20,14,22,.16)';for(const u of[1.55,3.25,6.0,7.7]){const g=x.createLinearGradient((u-.45)*m,0,(u+.45)*m,0);g.addColorStop(0,'rgba(14,10,16,0)');g.addColorStop(.5,'rgba(14,10,16,.30)');g.addColorStop(1,'rgba(14,10,16,0)');x.fillStyle=g;x.fillRect((u-.45)*m,0,.9*m,h)}
      line(.42,.54,0,1,'rgba(240,234,220,.86)');line(RW-.54,RW-.42,0,1,'rgba(240,234,220,.86)');const y=x.createLinearGradient(0,.10*h,0,.62*h);y.addColorStop(0,'rgba(244,238,224,0)');y.addColorStop(.1,'rgba(244,238,224,.92)');y.addColorStop(.9,'rgba(244,238,224,.92)');y.addColorStop(1,'rgba(244,238,224,0)');x.fillStyle=y;x.fillRect((RW/2-.075)*m,.10*h,.15*m,.52*h)});
    road.repeat.x=1/RW;add(sweep([[-6.7,0],[2.7,0]]),this.std({map:road,roughness:.62,envMapIntensity:1}),9);
    const grass=(w,blur=.2)=>{const t=streak(photo('grass').map,1024,1024,blur);t.repeat.x=1/w;return t},dry='#e0c08a';
    add(sweep([[2.7,0],[3.4,.03],[5.2,.10],[8,.7],[13,3.2],[22,8.5],[40,17],[75,27]]),this.std({map:grass(5),color:dry}),5);
    add(sweep([[-10.8,-.55],[-9.4,-.1],[-7.6,.05],[-6.7,0]]),this.std({map:grass(5),color:dry}),5);
    const rock=photo('ragstone');const rk=add(sweep([[-34,SEA-2],[-27,SEA+3],[-21,-13],[-16,-7],[-12.5,-2],[-10.8,-.55]]),this.std({map:rock.map,normalMap:rock.normalMap,color:'#f2d8bc'}),7);for(const t of[rock.map,rock.normalMap])t.repeat.x=1/7;
    // guard rail between the road and the drop
    const X=-7.7,rail=this.std({color:'#d9d2c6',roughness:.42,metalness:.55,side:THREE.DoubleSide,envMapIntensity:1.1});const o=add(sweep([[X-.02,.50],[X+.05,.545],[X+.05,.60],[X-.01,.645],[X+.05,.69],[X+.05,.745],[X-.02,.79]],2.5),rail);o.castShadow=true;
    this.line(new THREE.BoxGeometry(.12,.9,.10).translate(0,.40,0),this.std({color:'#8d857c',roughness:.6,metalness:.3}),4,X-.09,()=>1,true)}
  // copies of one thing set along the road every `gap` metres, streaming by
  line(g,m,gap,x,size,shadow,spin){const n=Math.floor((NEAR-FAR)/gap),o=new THREE.InstancedMesh(g,m,n);o.frustumCulled=false;o.castShadow=!!shadow;this.scene.add(o);(this.rows||(this.rows=[])).push({o,n,gap,x,size,spin});return o}
  plants(){const{trunk,crown}=palmParts(),R=rng(77),A=Array.from({length:997},()=>R()),a=(i,k)=>A[((i*7+k*131)%997+997)%997];
    const bark=this.std({...photo('bark_oak'),color:'#d8b48c'}),leaf=soft(this.std({map:frondTex(),alphaTest:.4,side:THREE.DoubleSide,roughness:.95,envMapIntensity:.45,color:'#8fa35f',emissive:'#4a5a10',emissiveIntensity:.35,alphaToCoverage:true}),true);leaf.emissiveMap=leaf.map;
    const tall=i=>.82+.42*a(i,1),turn=i=>a(i,2)*6.28;for(const[x,gap]of[[i=>-9.3-1.1*a(i,3),26],[i=>7.6+3*a(i,4),31]])for(const[g,m]of[[trunk,bark],[crown,leaf]])this.line(g,m,gap,x,tall,true,turn);
    const tuft=new THREE.BufferGeometry(),p=[],uv=[],N=[],I=[];for(let k=0;k<3;k++){const q=k*1.047,c=Math.cos(q)*.5,s=Math.sin(q)*.5;p.push(-c,0,-s,c,0,s,c,.62,s,-c,.62,-s);uv.push(0,0,1,0,1,1,0,1);for(let j=0;j<4;j++)N.push(0,1,0);I.push(k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3)}tuft.setAttribute('position',new THREE.Float32BufferAttribute(p,3));tuft.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));tuft.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));tuft.setIndex(I);
    const gm=soft(this.std({map:tuftTex(),alphaTest:.35,side:THREE.DoubleSide,alphaToCoverage:true,color:'#c9b98c',envMapIntensity:.5}));for(const[x,gap,k]of[[i=>-8.3-2.2*a(i,5),1.7,.62],[i=>3.3+2.6*a(i,6),.8,.5],[i=>5+7*a(i,7),.9,.9]])this.line(tuft,gm,gap,x,i=>k*(.6+.9*a(i,8)),false,turn)}
  drive(){const car=this.car=makeCar({...LIVERY.roadster,number:7,driver:true,cabin:true,crew:true,lights:true}),u=car.userData;this.scene.add(car);this.crew=new Crew(car,{open:true});this.crew.wave=0;u.brake(0,0);
    // the headlamp pods come as three pieces in the raised position; here they start shut and rise when the game does
    const lit=u.lit[0],face=u.shell.children[u.shell.children.indexOf(lit)-1],pod=u.shell.children.find(o=>o.material===u.lids);this.pods=[pod,face,lit];this.lamp=lit.material;
    this.under(car);
    this.shades();this.m={speed:SPEED,vx:0,vz:SPEED,yaw:0,w:0,ax:0,steer:0}}
  // the dark patch beneath a car
  under(car){if(!this.dark){const g=canvas(128),x=g.getContext('2d'),q=x.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,'rgba(0,0,0,.95)');q.addColorStop(.6,'rgba(0,0,0,.72)');q.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=q;x.fillRect(0,0,128,128);this.dark=[new THREE.PlaneGeometry(2.3,4.9),new THREE.MeshBasicMaterial({map:toTex(g,{repeat:false}),transparent:true,depthWrite:false})]}const b=new THREE.Mesh(...this.dark);b.rotation.x=-Math.PI/2;b.position.y=.02;b.renderOrder=2;car.add(b)}
  // gulls riding the air off the cliff. The wings beat in the vertex shader
  birds(){const p=[],c=[],q=(a,b,d,e,k)=>{for(const v of[a,b,d,b,e,d]){p.push(...v);c.push(k,k,k*.98)}};for(const s of[1,-1]){q([0,0,.16],[s*.42,.10,.13],[0,0,-.12],[s*.42,.10,-.07],.92);q([s*.42,.10,.13],[s*.98,.02,-.10],[s*.42,.10,-.07],[s*.94,.02,-.17],s>0?.62:.66)}q([-.07,.0,.05],[0,.05,.36],[0,-.07,.05],[.07,0,.05],1);q([-.07,0,.05],[0,.04,-.34],[0,.06,.05],[.07,0,.05],.9);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));const m=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,color:'#e9c9c2'});
    m.onBeforeCompile=s=>{s.uniforms.wind=WIND;s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat q=float(gl_InstanceID)*2.1,on=smoothstep(-.3,.5,sin(wind*.55+q)),fl=.10+on*.42*sin(wind*(7.5+.5*q)+q);transformed.y+=abs(position.x)*fl+max(0.,abs(position.x)-.42)*on*.35*sin(wind*(7.5+.5*q)+q-1.1);')};m.customProgramCacheKey=()=>'gull';
    this.gulls=new THREE.InstancedMesh(g,m,9);this.gulls.frustumCulled=false;this.scene.add(this.gulls)}
  fly(t){const M=new THREE.Matrix4(),E=new THREE.Euler(),Q=new THREE.Quaternion(),S=V(1.05,1.05,1.05);for(let i=0;i<this.gulls.count;i++){const z=-26-9*i-14*Math.sin(t*.13+i*1.9),x=cx(z)-15-3.1*((i*5)%9)-4*Math.sin(t*.21+i*2.4),y=1.5+1.15*((i*7)%9)+1.6*Math.sin(t*.37+i*1.3),turn=.35*Math.cos(t*.21+i*2.4);Q.setFromEuler(E.set(-.08*Math.cos(t*.37+i),turn+dir(z),-turn));this.gulls.setMatrixAt(i,M.compose(V(x,y,z),Q,S))}this.gulls.instanceMatrix.needsUpdate=true}
  // a cross-Channel ferry, a long way out, with its lamps lit
  ferry(){const P=[],C=[],I=[],box=(x,y,z,w,h,d,c,rake=0)=>{const g=new THREE.BoxGeometry(w,h,d),a=g.attributes.position,b=P.length/3;for(let i=0;i<a.count;i++){P.push(a.getX(i)+x+(a.getX(i)>0&&a.getY(i)>0?rake:0),a.getY(i)+y,a.getZ(i)+z);C.push(...c)}for(const i of g.index.array)I.push(i+b);g.dispose()};const W=[.86,.78,.76],N=[.10,.11,.20],L=[3.2,1.7,.7];
    box(0,3,0,112,9,18,N,7);box(-2,11,0,104,8,17,W,3);box(-4,18,0,84,6,15,W,-3);box(22,23.5,0,22,5,15,W,-3);box(-26,27,0,11,13,8,[.75,.16,.10],-2);box(28,33,0,1,14,1,W);for(let i=0;i<22;i++){box(-46+i*4.1,12,8.7,1.9,1.3,.4,L);if(i<17)box(-40+i*4.1,18.6,7.7,1.9,1.2,.4,L)}box(33.4,24.4,0,.4,1.6,13,L);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);this.ship=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,color:'#b98a92'}));this.scene.add(this.ship)}
  // the other cars on the road. Every third one overtakes, the rest come the other way
  traffic(){this.cars=['falchion','pennine','regent'].map(k=>{const car=makeCar({...LIVERY[k],number:0,driver:true,lights:true});car.visible=false;this.under(car);this.scene.add(car);return car});this.runs=[];this.sent=0;this.due=5}
  pass(dt,on){if(!on&&this.t>this.due){const c=this.cars.find(c=>!c.visible);if(c){const w=++this.sent%3===0;c.visible=true;this.runs.push({c,w,z:w?-230:75,v:w?15:-46});this.due=this.t+(w?15:4+5*((this.sent*.618)%1))}}
    this.runs=this.runs.filter(r=>{r.z+=(r.v-(on?8:0))*dt;const c=r.c,u=c.userData;if(r.z>NEAR+50||r.z<-330){c.visible=false;return false}const X=-4.35,a=dir(r.z);c.position.set(cx(r.z)+X*Math.cos(a),0,r.z-X*Math.sin(a));c.rotation.y=a+(r.w?0:Math.PI);const f=Math.abs(r.z)<34?1:2;if(c.far!==f){c.far=f;u.lod?.(f)}for(const w of u.wheels||[])w.spin.rotation.x+=60*dt;return true})}
  // they both wear sunglasses, as they did the first time round
  shades(){const dark=new THREE.MeshPhysicalMaterial({color:'#0a0708',roughness:.06,clearcoat:1,envMapIntensity:1.6}),L=new THREE.Shape();L.moveTo(-.027,.015);L.quadraticCurveTo(0,.021,.027,.016);L.quadraticCurveTo(.031,-.006,.016,-.019);L.quadraticCurveTo(-.004,-.026,-.021,-.013);L.quadraticCurveTo(-.030,0,-.027,.015);const lens=new THREE.ExtrudeGeometry(L,{depth:.004,bevelEnabled:true,bevelSize:.002,bevelThickness:.0015,bevelSegments:2,curveSegments:10});
    this.specs=[this.crew.him,this.crew.her].map(b=>{const g=new THREE.Group();for(const s of[1,-1]){const l=new THREE.Mesh(lens,dark);l.position.set(s*.033,-.001,.020);l.rotation.y=s*.16;l.scale.x=s;const arm=new THREE.Mesh(new THREE.BoxGeometry(.003,.006,.105),dark);arm.position.set(s*.0655,.009,-.036);g.add(l,arm)}const br=new THREE.Mesh(new THREE.BoxGeometry(.018,.005,.004),dark);br.position.set(0,.009,.024);g.add(br);g.matrixAutoUpdate=false;this.crew.g.add(g);return{g,b,eye:V(...b.o.eye),inv:b.jq[5].clone().invert()}})}
  reflect(){this.car.visible=false;this.place();const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),c=new THREE.CubeCamera(.3,2500,rt),pm=new THREE.PMREMGenerator(this.r);this.pm=pm;this.scene.environment=this.env0=pm.fromCubemap(this.sky.rt.texture).texture;c.position.set(0,1.1,0);c.update(this.r,this.scene);this.scene.environment=this.env=pm.fromCubemap(rt.texture).texture;this.scene.environmentIntensity=1.15;rt.dispose();this.car.visible=true}
  place(){const M=new THREE.Matrix4(),q=new THREE.Quaternion(),p=V(),s=V(),UP=V(0,1,0);for(const w of this.rows){const k=Math.floor(this.go/w.gap),f=this.go-k*w.gap;for(let j=0;j<w.n;j++){const id=j-k,z=NEAR-w.gap*.5-(w.n-1-j)*w.gap-f+0,x=typeof w.x==='function'?w.x(id):w.x,a=dir(z),sc=w.size(id);p.set(cx(z)+x*Math.cos(a),x>5?hill(x):x<-9.4?-.25:0,z-x*Math.sin(a));q.setFromAxisAngle(UP,a+(w.spin?w.spin(id):0));w.o.setMatrixAt(j,M.compose(p,q,s.setScalar(sc)))}w.o.instanceMatrix.needsUpdate=true}
    for(const[t,len]of this.rolls)t.offset.y=(this.go/len)%1}
  // dt seconds on. start: seconds since the player pressed start, or -1
  step(dt,start=-1){this.t+=dt;const t=this.t,on=start>=0,v=SPEED;this.go+=v*dt;this.sea.uniforms.t.value=t;this.sea.uniforms.go.value=this.go*.9;this.sun.material.uniforms.t.value=t;WIND.value=t;this.place();this.fly(t);this.pass(dt,on);this.ship.position.set(-640+t*2.2,SEA+1.2*Math.sin(t*.4),-900);this.ship.rotation.z=.008*Math.sin(t*.5);
    const c=this.car,u=c.userData,m=this.m,k=cl((start-.45)/.9),away=on?16*k*k:0;m.speed=m.vz=13+(on?14*k:0);m.ax=on&&start>.4?9:Math.sin(t*.7)*.8;m.w=.05*Math.sin(t*.43);m.steer=.05*Math.sin(t*.43+.4)+.015*Math.sin(t*2.1);
    c.position.set(.10*Math.sin(t*.43),0,away);c.rotation.y=.012*Math.cos(t*.43);u.shell.position.y=.004*Math.sin(t*9.1)+.003*Math.sin(t*14.7);u.shell.rotation.set(-(on?.03*cl((start-.4)*4):0)+.0016*Math.sin(t*7.3),0,.006*Math.sin(t*.43+1));
    for(const w of u.wheels){w.spin.rotation.x+=19*dt;if(w.front)w.piv.rotation.y=-m.steer*.35}u.gauges(m.steer,58,.55);
    this.wink=Math.max(0,this.wink-dt);this.lift=on?ease(start/.32):cl(Math.min((WINK-this.wink)/.22,this.wink/.22));this.crew.wave=on?0:cl(this.crew.wave+(this.hello?dt:-dt)*2.6);for(const o of this.pods){o.position.y=-.135*(1-this.lift);o.visible=this.lift>.02}this.lamp.emissiveIntensity=9*this.lift;
    this.crew.step(dt,m);for(const s of this.specs){const q=s.b.wq[5].clone().multiply(s.inv);s.g.matrix.compose(s.b.now(s.eye,5,V()),q,V(1,1,1))}}
  // which shot the music has reached: the poster view for the opening four bars, then a round of five shots, four bars each
  static shot(bar){if(bar<4)return['poster',bar/4];const b=(bar-4)%20,i=b>>2;return[['low','side','pair','poster','high'][i],(b-i*4)/4]}
  // the poster view is front three-quarter, as on the first game's title. inn: 0 to 1, how far the opening move has got. u: how far through its shot
  look(cam,inn,still,shot='poster',u=0){const t=still?0:this.t,A=cam.aspect,wide=cl((A-.6)/1.0),far=mix(1.42,1,wide),S=SHOTS[shot];cam.up.set(0,1,0);cam.near=.15;
    if(S){const k=S.a.map((v,i)=>mix(v,S.b[i],mix(u,u*u*(3-2*u),.35))),z=S.z||0,[a,d,h,side,up]=k;cam.fov=mix(S.fov+10,S.fov,wide);cam.position.set(Math.sin(a)*d*far,h+.012*Math.sin(t*1.3)+.005*Math.sin(t*5.1),Math.cos(a)*d*far+z);cam.lookAt(side*wide*Math.cos(a),up,-side*wide*Math.sin(a)+z)}
    else{const e=1-Math.pow(1-cl(inn),4),a=mix(.95,.56,e)+.05*Math.sin(t*.16),d=mix(mix(9.6,6.5,wide),mix(10.2,7.0,wide),e),h=mix(.55,1.32,e)+.05*Math.sin(t*.21),side=mix(0,-.55,wide),up=mix(1.15,1.42,wide);cam.fov=mix(mix(58,44,wide),mix(52,40,wide),e);cam.position.set(Math.sin(a)*d,h,Math.cos(a)*d);cam.lookAt(side*Math.cos(a),up,-side*Math.sin(a))}
    cam.updateProjectionMatrix()}
  // materials shared with the game are compiled afresh for the circuit; everything made here goes
  dispose(){const own=new Set();this.car.traverse(o=>{for(const m of[].concat(o.material||[]))m.needsUpdate=true});for(const c of this.cars)c.traverse(o=>{for(const m of[].concat(o.material||[]))m.needsUpdate=true});this.scene.remove(this.car,...this.cars);this.dark[0].dispose();this.dark[1].map.dispose();this.dark[1].dispose();this.scene.traverse(o=>{if(o.geometry){o.geometry.dispose();own.add(o.material)}if(o.isInstancedMesh)o.dispose()});for(const m of own){for(const k of['map','normalMap'])m[k]?.dispose();m.dispose()}this.key.shadow.map?.dispose();this.env.dispose();this.env0.dispose();this.pm.dispose();this.sky.rt.dispose()}
}
// height of the bank on the landward side, matching its cross-section
const HILL=[[5.2,.10],[8,.7],[13,3.2],[22,8.5]];
function hill(x){for(let i=1;i<HILL.length;i++)if(x<=HILL[i][0]){const[a,b]=[HILL[i-1],HILL[i]];return mix(a[1],b[1],(x-a[0])/(b[0]-a[0]))-.05}return HILL.at(-1)[1]}
