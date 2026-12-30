import * as THREE from 'three';
import {coarse,split} from './lean.js';
import {Track} from './track.js';
import {B,PF,NS,materials} from './city.js';
import {rng,canvas,toTex,noise} from './tex.js';
import {photo} from './photo.js';
import {Swarm,Herd} from './swarm.js';
import {Crowd} from './crowd.js';
import {SKIES,paintSky} from './sky.js';
import {fieldMat,fieldAt,fieldGrid,unwarp,fingerTex} from './country.js';
import {natureMaterials,treeGeo,treeSize,SUN,WIND} from './nature.js';
import {placeMaterials} from './places.js';
import {KENT,kentMaterials} from './kent.js';
import {EUROPE} from './europe.js';
import {TRACKS as USTRACKS} from './usatracks.js';
import {RACEWAY,raceMaterials,tunnels} from './raceway.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// Distances are metres from the start line. zones: [side (1 right, -1 left, 0 both), from, to, type]. corners: what fills the outside of each bend, in lap order.
export const CIRCUITS={
  mill:{sky:'late',name:'Ashworth Hill',place:'Lancashire mill town, late afternoon',night:false,laps:3,scale:1.2,
    way:[[0,-200,30],[0,210,32],[130,262,30],[250,215,34],[285,330,30],[420,345,34],[470,200,40],[400,80,36],[450,-60,34],[330,-150,30],[215,-70,30],[160,-215,34]],
    h0:(x,z)=>6.5*Math.sin(z*.0105+.5)+3.5*Math.cos(x*.0125)+3,hump:1.5,sun:[-.50,.60,-.62],
    feat:{viaduct:315,canal:745,tunnel:[1046,1132],rail:[[1432,0]],foot:[1762]},bus:[[150,1],[455,-1],[885,1],[1230,-1],[1590,1],[1925,-1]],phone:[[182,-1],[1215,1]],post:[[610,1],[1890,1]],
    zones:[[0,-150,215,'shop'],[1,395,520,'park'],[-1,560,660,'semi'],[0,840,990,'mill'],[-1,1180,1325,'park'],[1,1190,1320,'semi'],[1,1372,1392,'petrol'],[-1,1535,1645,'semi'],[1,1548,1575,'kirk'],[0,1860,2010,'shop']],
    corners:['pub','park','park','crescent','plaza','crescent','park','ad','park','crescent','plaza','crescent']},
  lantern:{name:'Lantern Street',place:'London, Saturday night',night:true,laps:3,scale:1.15,
    way:[[0,-190,28],[0,200,28],[170,225,30],[185,90,32],[310,60,30],[330,215,30],[470,190,32],[455,-20,36],[330,-95,34],[350,-230,30],[150,-250,36]],h0:()=>0,hump:1.4,sun:[.3,.6,.4],
    feat:{canal:755,tunnel:[1052,1152],rail:[[292,1],[1455,0]],foot:[1842]},bus:[[130,-1],[345,1],[590,-1],[900,1],[1300,1],[1650,-1]],phone:[[13,-1],[14.2,-1],[1270,-1]],post:[[600,1],[1680,-1]],
    zones:[[0,405,520,'park'],[1,560,640,'terrace'],[0,700,810,'terrace'],[-1,1235,1370,'park'],[1,1555,1750,'park'],[-1,1600,1626,'kirk'],[1,1885,1905,'petrol']],
    corners:['crescent','plaza','park','crescent','park','crescent','plaza','crescent','park','ad','crescent']},
  downs:{sky:'summer',rural:true,base:'field',name:'Bramley Downs',place:'Rolling English countryside, early summer',night:false,laps:3,scale:1.25,
    way:[[0,-210,48],[0,190,55],[95,330,60],[260,300,50],[330,420,48],[500,440,60],[560,270,55],[440,170,45],[520,20,50],[600,-120,60],[480,-270,55],[320,-190,45],[200,-290,50],[70,-330,48]],
    h0:(x,z)=>8*Math.sin(z*.0093+.6)+6.5*Math.cos(x*.0082)+5*Math.sin((x+z)*.0061+1)+10,hump:1.5,sun:[-.62,.62,.42],
    feat:{viaduct:1085,canal:1700,rail:[],foot:[]},bus:[],phone:[[96,1]],post:[[60,-1]],
    zones:[[1,6,150,'cottage'],[-1,-60,-10,'cottage'],[-1,40,150,'green'],[0,560,700,'wood'],[1,2230,2380,'wood'],[-1,2230,2380,'wood']],corners:['field'],
    edges:[[0,0,340,'wall'],[-1,340,560,'hedge'],[1,340,560,'rail'],[1,700,980,'hedge'],[-1,700,980,'wall'],[0,980,1300,'hedge'],[1,1300,1680,'rail'],[-1,1300,1680,'hedge'],[0,1730,2100,'wall'],[1,2100,2230,'hedge'],[-1,2100,2230,'rail'],[0,2380,2900,'hedge']],
    sites:[['kirk',1,176,10],['pub',-1,8,8.3],['farmhouse',1,1395,38,.2],['barn',1,1440,34,-.1],['dutchbarn',1,1480,44,.2],['tractor',1,1420,22,1.2],['oast',-1,860,42,.1],['windmill',1,1905,62,.4],['barn',-1,2140,46,.2],['oast',1,470,60,-.3],['farmhouse',-1,2500,52,.1]]}};
Object.assign(KENT,EUROPE,USTRACKS);Object.assign(CIRCUITS,KENT,RACEWAY);
// ---- shared shader hooks: street-light map and directional haze ------------
// 256 by 256 random values: the soot, patches and oil are all built from them, one look-up in place of a page of sums for every dot on the road
const grain=(()=>{const n=256,d=new Uint8Array(n*n),R=rng(256);for(let i=0;i<d.length;i++)d[i]=R()*256;const t=new THREE.DataTexture(d,n,n,THREE.RedFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})();
export const U={uNz:{value:grain},uLM:{value:null},uLR:{value:new THREE.Vector4(0,0,1,0)},uSunD:{value:V(0,1,0)},uFogA:{value:new THREE.Color()},uFogB:{value:new THREE.Color()},uFogD:{value:.003},uMir:{value:null},uRes:{value:new THREE.Vector2(1,1)},uMirOn:{value:0},uHis:{value:null},uHisOn:{value:0},uVP:{value:new THREE.Matrix4()},uLo:{value:0},uWx:{value:new THREE.Vector4(0,0,0,1)},uLB:{value:-.3},uTn:{value:[new THREE.Vector4(0,0,0,1),new THREE.Vector4(0,0,0,1)]},uTm:{value:[new THREE.Vector4(1,1,0,0),new THREE.Vector4(1,1,0,0)]}};
const NOISE=`
  uniform sampler2D uNz;
  float h21(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
  float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return textureLod(uNz,(i+f+.5)/256.,0.).r;}
  float fb2(vec2 p){return vn2(p)*.55+vn2(p*2.3+7.)*.28+vn2(p*5.1+3.)*.17;}`;
// soot, rain streaks and damp, so no two stretches of wall look alike
const WEATHER=`#include <color_fragment>
  {vec2 w=vec2(vWP.x*.8+vWP.z*.6,vWP.y);float a=fb2(w*vec2(.22,.30)),b=fb2(w*vec2(2.6,.16)+9.);diffuseColor.rgb*=mix(vec3(.66,.64,.62),vec3(1.10,1.09,1.07),smoothstep(.18,.72,a))*mix(.80,1.05,smoothstep(.22,.62,b));}`;
// paint that has been out in the weather: faded, streaked under the sills, dull where it is dirty
const GRIME=`#include <color_fragment>
  float gr_=0.;{vec2 w=vec2(vWP.x*.8+vWP.z*.6,vWP.y);float a=fb2(w*vec2(.7,.5)+3.),b=fb2(w*vec2(5.2,.35)+9.),c=uLo>.5?.5:fb2(w*9.);float dirt=smoothstep(.42,.80,b*.6+a*.4)*.55+smoothstep(.62,.9,c)*.22;float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.80)*mix(1.06,.86,a);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.053,.045)+diffuseColor.rgb*.45,dirt*.62);gr_=dirt*.30+(c-.5)*.10;}`;
// uv is (metres across, metres along)/3.2: repaired patches, sealed cracks, oil, covers, and a second scale of grit to hide tiling
const TARMAC=`#include <color_fragment>
  float tr_=0.,L_=0.;{vec2 q=vMapUv*3.2;float L=fb2(q*vec2(.55,.13)),S=fb2(q*1.7+4.);L_=1.35-1.1*L;diffuseColor.rgb*=mix(texture2D(map,vMapUv*.37+.31).rgb/.105,vec3(1.),.62)*mix(.78,1.20,smoothstep(.2,.8,L))*(.90+.2*S);
   float px=max(fwidth(q.x),fwidth(q.y));
   {float c=floor(q.y/23.),r=h21(vec2(c,3.));if(r<.62){vec2 h=vec2(.7+1.1*h21(vec2(c,5.)),1.1+5.*h21(vec2(c,8.))),o=vec2((h21(vec2(c,2.))-.5)*7.,(c+.5)*23.+(r-.3)*18.);vec2 e=abs(q-o)-h+.03*(vn2(q*3.)-.5);float d=max(e.x,e.y);float in_=1.-smoothstep(-px,px,d);diffuseColor.rgb*=mix(1.,.66+.5*h21(vec2(c,9.)),in_);tr_-=in_*.06;float seam=1.-smoothstep(.012,.022+px,abs(d));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018),seam*.8/(1.+px*30.));tr_-=seam*.10;}}
   {float k=q.x-2.62+(vn2(vec2(q.y*.35,1.))-.5)*.5+(vn2(vec2(q.y*2.3,5.))-.5)*.12,l=q.x+.9+(vn2(vec2(q.y*.21,8.))-.5)*2.6+(vn2(vec2(q.y*1.9,2.))-.5)*.2;float g=smoothstep(.46,.6,vn2(vec2(q.y*.09,4.))),h=smoothstep(.55,.66,vn2(vec2(q.y*.06,14.)));float w=.010+.012*vn2(q*7.);float c=max(g*(1.-smoothstep(w,w+.012+px,abs(k))),h*(1.-smoothstep(w,w+.012+px,abs(l))));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016),c*.85/(1.+px*26.));tr_-=c*.10;}
   {float c=floor(q.y/37.);vec2 o=vec2((h21(vec2(c,21.))-.5)*5.6,(c+.2+.6*h21(vec2(c,23.)))*37.);float d=length(q-o);float in_=1.-smoothstep(.33-px,.33+px,d);vec2 t=abs(fract((q-o)*9.)-.5);float g=smoothstep(.30,.42,max(t.x,t.y));vec3 iron=mix(vec3(.10,.092,.085),vec3(.032),g);diffuseColor.rgb=mix(diffuseColor.rgb,iron,in_);diffuseColor.rgb*=1.-.6*(1.-smoothstep(.0,.03+px,abs(d-.36)));tr_-=in_*.25;}
   float oil=smoothstep(.62,.86,fb2(q*vec2(1.3,.45)+31.))*(1.-smoothstep(.5,1.3,abs(abs(q.x)-2.4)));diffuseColor.rgb*=1.-.35*oil;tr_-=oil*.22;}`;
// a race track has the patches and the grit, but no drain covers or cracks
const RACETAR=TARMAC.split('\n').filter(l=>!/q\.y\/37\.|float k=q\.x-2\.62/.test(l)).join('\n');
const WALLS=/^(brick|render|stone$|concrete|rubble|ragstone|flint|boards|pegtile|slate|caen|chalk)/;
export function patch(m){if(m.userData.px||m.isShaderMaterial||m.isPointsMaterial)return m;m.userData.px=1;const prev=m.onBeforeCompile,road=m.userData.road,tar=m.userData.tar,wall=m.userData.wall,crisp=m.userData.crisp,grime=m.userData.grime,car=m.userData.car,lit=m.isMeshStandardMaterial;
  m.onBeforeCompile=(s,r)=>{prev&&prev.call(m,s,r);Object.assign(s.uniforms,U);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      vWP=(modelMatrix*q).xyz;}`);
    let f=s.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vWP;uniform sampler2D uLM,uMir,uHis;uniform mat4 uVP;uniform float uHisOn;uniform vec4 uLR;uniform vec3 uSunD,uFogA,uFogB;uniform vec4 uWx;uniform float uFogD,uMirOn,uLo,uLB;uniform vec2 uRes;uniform vec4 uTn[2],uTm[2];${tar||wall||grime?NOISE:''}`);
    // road and brick read a slightly finer copy of the photo than the hardware would pick. the road photo covers 2.4 m, its uv 3.2 m
    if(tar||crisp)f=f.replace('#include <map_fragment>',`#ifdef USE_MAP
      diffuseColor*=texture2D(map,vMapUv${tar?'*1.3333333':''},uLB);
      #endif`);
    if(grime)f=f.replace('#include <color_fragment>',GRIME).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+gr_,.05,1.);');
    if(wall)f=f.replace('#include <color_fragment>',WEATHER);if(tar)f=f.replace('#include <color_fragment>',(tar===3?RACETAR:TARMAC)+(tar===2?'{vec2 q=vMapUv*3.2;tr_+=mix(.17,-.30,smoothstep(.36,.66,fb2(q*vec2(.62,.17)+17.)));}':'')).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+tr_,.05,1.);');
    if(lit){
      // uWx: cloud, rain, how wet the ground is, and how bright the light from the sky is
      f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
      #ifdef USE_ENVMAP
      if(uWx.w!=1.||uWx.x>0.){float g=uWx.x*.8;iblIrradiance=mix(iblIrradiance,vec3(.94,1.,1.06)*dot(iblIrradiance,vec3(.3,.59,.11)),g)*uWx.w;radiance=mix(radiance,vec3(.94,1.,1.06)*dot(radiance,vec3(.3,.59,.11)),g)*uWx.w;}
      ${road===2?`radiance*=mix(1.+${m.userData.open?.15:1.2}*uWx.z,.4,uMirOn);`:''}
      #endif`);
      // the road goes darker and shinier, with puddles in the low patches; under a tunnel it stays dry. A night road was painted wet, so there it is the dry one that changes
      const nt=road===true,WET=`float wt_=uWx.z;for(int i=0;i<2;i++)if(uTm[i].w>.5){vec2 q=vWP.xz-uTn[i].xy;float l=dot(q,uTn[i].zw),t=dot(q,vec2(-uTn[i].w,uTn[i].z));wt_*=1.-smoothstep(uTm[i].x+1.,uTm[i].x-9.,abs(l))*step(abs(t),uTm[i].y+.4)*step(vWP.y,uTm[i].z+uTm[i].w);}`;
      if(tar&&!nt)f=f.replace('#include <roughnessmap_fragment>',`${WET}float pd_=smoothstep(.98,.60,L_+.55*(1.-wt_))*smoothstep(.25,.8,wt_);diffuseColor.rgb*=mix(1.,.50-.12*pd_,wt_);\n#include <roughnessmap_fragment>`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\nroughnessFactor=mix(roughnessFactor,mix(.40+tr_*.6,.07,pd_),smoothstep(0.,.55,wt_));normal=normalize(mix(normal,nonPerturbedNormal,wt_*(.45+.5*pd_)));`);
      else if(tar)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${WET}{float d=1.-smoothstep(0.,.5,wt_);diffuseColor.rgb*=1.+1.3*d;roughnessFactor=mix(roughnessFactor,.88,d);}`);
      else if(!car)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${nt?'{float d=1.-smoothstep(0.,.5,uWx.z);diffuseColor.rgb*=1.+.7*d;roughnessFactor=mix(roughnessFactor,.88,d);}':road?`${WET}diffuseColor.rgb*=1.-.36*wt_;roughnessFactor*=1.-.52*wt_;`:'diffuseColor.rgb*=1.-.20*uWx.z;roughnessFactor*=1.-.28*uWx.z;'}`);}
    if(lit)f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if(uLR.w>.5){vec2 q=(vWP.xz-uLR.xy)*uLR.z;vec3 L=texture2D(uLM,q).rgb;L*=L;vec3 wn=inverseTransformDirection(normal,viewMatrix);
        // sample a little way out along the normal so walls catch the pool in front of them
        vec3 L2=texture2D(uLM,q+wn.xz*2.2*uLR.z).rgb;L2*=L2;float h=smoothstep(11.,3.,vWP.y)*.92+.08;
        vec3 I=mix(L2,L,abs(wn.y))*h*(wn.y>0.?1.:.75+.25*wn.y)*30.;
        // roll off under the lamps so pale paint and render keep their detail
        reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*I/(1.+max(I.r,max(I.g,I.b))/8.);}
      for(int i=0;i<2;i++)if(uTm[i].w>.5){vec4 uN=uTn[i],uM=uTm[i];vec2 q=vWP.xz-uN.xy;float l=dot(q,uN.zw),t=dot(q,vec2(-uN.w,uN.z));float in_=smoothstep(uM.x+1.5,uM.x-13.,abs(l))*step(abs(t),uM.y+.4)*step(vWP.y,uM.z+uM.w);
        if(in_>0.){vec3 wn=inverseTransformDirection(normal,viewMatrix);reflectedLight.indirectDiffuse*=1.-in_*.90;reflectedLight.indirectSpecular*=1.-in_*.72;
          float pool=.42+.58*pow(.5+.5*cos(l/8.*6.28318),2.);float hh=clamp((vWP.y-uM.z)/6.,0.,1.);reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*vec3(1.,.60,.26)*pool*in_*(.65+.6*hh)*(.7+.3*wn.y)*5.2;}}`);
    if(road)f=f.replace('#include <opaque_fragment>',`
      if(uMirOn>.01){vec2 sp=vec2(gl_FragCoord.x/uRes.x,1.-gl_FragCoord.y/uRes.y);vec3 wn=inverseTransformDirection(normal,viewMatrix);float d=length(vViewPosition);
        float pud=smoothstep(.52,.22,roughnessFactor);float nv=saturate(dot(normalize(vViewPosition),normalize(vNormal)));float F=mix(.035,.92,pow(1.-nv,3.6))*uMirOn;
        vec2 j=wn.xz*mix(.16,.02,pud)/(1.+d*.03);vec3 R=vec3(0.);float W=0.;float sp2=mix(.17,.022,pud)*(.3+nv*1.6);
        for(int i=0;i<11;i++){float t=(float(i)-3.5)/6.;float w=exp(-t*t*2.4);R+=min(textureLod(uMir,sp+j+vec2((fract(float(i)*.618)-.5)*sp2*.18,t*sp2),mix(3.,.6,pud)).rgb,vec3(9.))*w;W+=w;}
        outgoingLight=outgoingLight*(1.-F*.7)+R/W*F*mix(.85,1.15,pud);}
      // the lighter settings find the reflection in the last picture instead of drawing the street twice: follow the bounced line of sight until it passes behind something
      else if(uHisOn>.01){float wq_=${road===2||tar?'wt_':'uWx.z'};if(wq_>.02){vec3 V=normalize(vWP-cameraPosition),gn=inverseTransformDirection(normalize(vNormal),viewMatrix);float pud=smoothstep(.52,.12,roughnessFactor),nv=saturate(-dot(V,gn));
        vec3 wn=normalize(mix(gn,inverseTransformDirection(normal,viewMatrix),mix(.10,.04,pud))),D=reflect(V,wn);D.y=max(D.y,.015);vec4 A=uVP*vec4(vWP,1.),B=uVP*vec4(D,0.);
        float t=.25,t0=0.,hit=0.;vec2 u=vec2(0.);float z=0.;
        for(int i=0;i<13;i++){vec4 p=A+B*t;if(p.w<.3)break;u=p.xy/p.w*.5+.5;if(u.x<0.||u.x>1.||u.y>1.)break;z=textureLod(uHis,u,0.).a;float dz=p.w-z;
          if(dz>.02&&dz<.6+(t-t0)*1.3){float a=t0,b=t;for(int k=0;k<4;k++){float m=(a+b)*.5;p=A+B*m;vec2 q=p.xy/p.w*.5+.5;if(p.w>textureLod(uHis,q,0.).a){b=m;u=q;}else a=m;}hit=1.;break;}
          t0=t;t*=1.62;}
        if(hit<.5&&z>900.&&u.y<1.)hit=1.;
        hit*=smoothstep(0.,.06,u.x)*smoothstep(1.,.94,u.x)*smoothstep(1.,.86,u.y);
        if(hit>0.){float F=mix(.05,.95,pow(1.-nv,3.))*uHisOn*smoothstep(0.,.3,wq_)*hit,l=mix(2.6,.4,pud),b=mix(.020,.004,pud);
          vec3 R=(textureLod(uHis,u,l).rgb*2.+textureLod(uHis,u+vec2(0.,b),l).rgb+textureLod(uHis,u-vec2(0.,b),l).rgb)*.25;
          outgoingLight=outgoingLight*(1.-F*.8)+min(R,vec3(9.))*F*mix(.9,1.1,pud);}}}
      #include <opaque_fragment>`);
    f=f.replace('#include <opaque_fragment>',`#include <opaque_fragment>
      {vec3 vd=vWP-cameraPosition;float d=length(vd);float a=1.-exp(-d*uFogD*(.55+.75*exp(-max(vWP.y,0.)*.035)));float sc=pow(saturate(dot(vd/d,uSunD)*.5+.5),6.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(uFogA,uFogB,sc),a);}`);
    s.fragmentShader=f};
  const k=m.customProgramCacheKey?.()||'';m.customProgramCacheKey=()=>k+(prev?prev.toString().length:0)+'px'+(road===true?1:road||0)+(car?'v':'')+(m.userData.open?'o':'')+(tar||'')+(wall?'w':'')+(grime?'g':'')+(crisp?'c':'');return m}
const cl01=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function buildWorld(renderer,id,opt={}){
  const C=CIRCUITS[id];let hh=C.h0;C.h=(x,z)=>hh(x,z);const far_=C.rural&&!C.land?(x,z,X,Z,r0)=>{const d=Math.hypot(x-X,z-Z),t=Math.max(0,Math.min(1,(d-r0)/620)),a=Math.atan2(x-X,z-Z);return t*t*(3-2*t)*(46+30*Math.sin(a*3+1)+18*Math.sin(a*7+2)+14*Math.sin(d*.011+a*2))}:null;const R=rng(id==='mill'?1985:1987),night=C.night;const scene=new THREE.Scene();const T=new Track(C.way,{height:C.h,scale:C.scale,...(C.hw?{hw:C.hw,pv:C.pv}:{})}),race=!!C.race;if(C.land)hh=C.h0=C.land(T);const hw=T.hw,pv=T.pv,edge=hw+pv;
  const mats={...materials(night),...placeMaterials(night),...natureMaterials(night),...(C.mats?C.mats(night):KENT[id]?kentMaterials():{}),...(C.race?raceMaterials():{})};for(const k of['brickR','brickD','brickY'])mats[k].userData.crisp=1;for(const k in mats)if(WALLS.test(k))mats[k].userData.wall=1;mats.water.userData.water=1;mats.finger=new THREE.MeshStandardMaterial({vertexColors:true,map:fingerTex(canvas,toTex),roughness:.5});const put={};const place=(k,x,y,z,yaw,sc=1,tint)=>{(put[k]||(put[k]=[])).push([new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),yaw),V(sc,sc,sc)),tint])};
  const near=(s,a,b)=>{if(a<-9e5||s<-9e5)return false;const L=T.len;s=((s%L)+L)%L;a=((a%L)+L)%L;b=((b%L)+L)%L;return a<=b?s>=a&&s<=b:s>=a||s<=b};
  // find circuit features. start line sits part-way down the first straight
  const F=C.feat,rural=!!C.rural,startS=T.start=T.near(0,0).s+25,at=u=>startS+u;T.kh=rural?0:.14;const U2=s=>((s-startS)%T.len+T.len)%T.len;
  const vs=F.viaduct?at(F.viaduct):-1e6,cs=F.canal?at(F.canal):-1e6,ta=F.tunnel?at(F.tunnel[0]):-1e6,tb=F.tunnel?at(F.tunnel[1]):-1e6;
  const cp=T.at(cs),tp=T.at((ta+tb)/2);
  let mx=1e9,Mx=-1e9,mz=1e9,Mz=-1e9;for(let i=0;i<T.N;i++){mx=Math.min(mx,T.x[i]);Mx=Math.max(Mx,T.x[i]);mz=Math.min(mz,T.z[i]);Mz=Math.max(Mz,T.z[i])}
  const cx=(mx+Mx)/2,cz=(mz+Mz)/2;T.bounds=[mx,Mx,mz,Mz];
  if(F.canal){const y0=C.h0(cp.x,cp.z),sm=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};hh=(x,z)=>{const dx=x-cp.x,dz=z-cp.z,lo=Math.abs(dx*cp.tx+dz*cp.tz),la=Math.abs(-dx*cp.tz+dz*cp.tx);const h=C.h0(x,z);if(lo>75||la>190)return h;const w=sm((75-lo)/50)*sm((190-la)/60);return h+(y0-h)*w+C.hump*Math.exp(-lo*lo/170)*sm((26-la)/14)}}
  // extra humps in the road, for a jump: [distance after the start, height]
  for(const[u,H]of C.bumps||[]){const h1=hh,p=T.at(at(u));hh=(x,z)=>{const dx=x-p.x,dz=z-p.z,lo=dx*p.tx+dz*p.tz,la=Math.abs(-dx*p.tz+dz*p.tx);return Math.abs(lo)>60||la>26?h1(x,z):h1(x,z)+H*Math.exp(-lo*lo/170)*cl01((26-la)/14)}}
  if(far_){const h2=hh,r0=Math.hypot(Mx-mx,Mz-mz)/2+40;hh=(x,z)=>h2(x,z)+far_(x,z,cx,cz,r0)}
  // where the course crosses itself, height depends on which stretch you are on
  if(C.relief){T.relief=C.relief(T,C.h);T.h=(x,z,i)=>T.relief.h(x,z,i)}
  // tunnels, two at most: the shader darkens the box each one fills. {a,b}: from, to. p: the middle
  T.tuns=C.holes?tunnels(C,T):F.tunnel?[{a:ta,b:tb,p:tp}]:[];for(let i=0;i<2;i++){const t=T.tuns[i],p=t&&(C.relief?T.at((t.a+t.b)/2):t.p);U.uTn.value[i].set(p?p.x:0,p?p.z:0,p?p.tx:0,p?p.tz:1);U.uTm.value[i].set(t?(t.b-t.a)/2:1,C.race?8.6:hw+1.7,p?p.y:0,t?C.race?5.8:7.2:0)}T.tun=T.tuns[0]?[T.tuns[0].a,T.tuns[0].b]:[ta,tb];
  const curv=(s,r=0)=>{let m=0;for(let q=-r;q<=r;q+=3){const k=T.at(s+q).k;if(Math.abs(k)>Math.abs(m))m=k}return m};
  // ---- ground, road, pavements
  const N=T.N,tarA=photo('tarmac',1,1);tarA.normalMap.repeat.set(4/3,4/3);
  const strip=(cols,lift,uvS,colf,hard)=>{const P=[],Uv=[],I=[],Co=[],n=cols.length;for(let i=0;i<=N;i++){const j=i%N;for(let c=0;c<n;c++){const D0=cols[c][0],d=Math.abs(D0)>edge+.4&&near(j*T.ds,cs-14,cs+14)?Math.sign(D0)*(edge+.4):D0,x=T.x[j]-T.tz[j]*d,z=T.z[j]+T.tx[j]*d;P.push(x,(race?T.h(x,z,j):C.h(x,z))+lift+(cols[c][1]||0),z);Uv.push((cols[c][2]??d)/uvS,i*T.ds/uvS);const k=colf?colf(j,d,c):[1,1,1];Co.push(...k)}
      if(i<N)for(let c=0;c<n-1;c++){const a=i*n+c;I.push(a,a+1,a+n,a+1,a+n+1,a+n)}}
    let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));g.setIndex(I);g.computeVertexNormals();
    if(hard){g=g.toNonIndexed();const c=g.attributes.color,q=(n-1)*6;for(let i=0;i<c.count;i++){const k=colf(Math.floor(i/q));c.setXYZ(i,...k)}}return g};
  const std=(o)=>{const{canvas:_,...r}=o;void _;return new THREE.MeshStandardMaterial({vertexColors:true,...r})};
  const roadM=std({...tarA,color:night?'#6e6e72':'#e2dfda',roughness:night?.42:.9,normalScale:new THREE.Vector2(night?.3:.9,night?.3:.9)});roadM.userData.road=night||2;roadM.userData.open=!!(C.rural||C.land||race);roadM.userData.tar=night?2:race?3:1;
  const blot=noise(256,6,5,77);roadM.envMapIntensity=night?.4:1;
  const cols=[];for(let c=0;c<=14;c++)cols.push([-hw+2*hw*c/14]);
  const road=new THREE.Mesh(strip(cols,0,3.2,(i,d)=>{const e=(d-T.o[i])/1.5,l=1-.34*Math.exp(-e*e)-.18*Math.exp(-Math.pow((Math.abs(d)-hw)/.5,2));const b=.86+.28*blot[(i%256)*256+((d*7+128)|0)];return[l*b,l*b,l*b]}),roadM);road.receiveShadow=true;scene.add(road);
  const pavM=std({...photo('paving',1,.8),color:night?'#77777a':'#ffffff',roughness:night?.5:.88});pavM.userData.wall=1;pavM.userData.road=night||2;if(night)pavM.envMapIntensity=.5;
  const kerbM=std({roughness:night?.4:.8});
  const fields=rural?fieldMat({wind:WIND}):null;
  if(!rural)for(const s of[1,-1]){const o=a=>s>0?a:a.reverse().map(q=>[-q[0],q[1],q[2]]);const a=new THREE.Mesh(strip(o([[hw+.28,.13],[hw+1.2,.14],[edge+.02,.15],[edge+3,.16]]),0,2.4),pavM);a.receiveShadow=true;scene.add(a);
    const kg=strip(o([[hw-.02,-.02],[hw+.02,.105],[hw+.05,.13],[hw+.29,.132]]),0,1,(i)=>{const k=T.k[(i+N)%N];let near=0;for(let q=-8;q<=8;q+=4)if(Math.abs(T.k[(i+q+N)%N])>.014)near=1;if(!near)return[.42,.41,.38];return(Math.floor(i/2)%2)?[.72,.05,.06]:[.88,.87,.83]},true);const b=new THREE.Mesh(kg,kerbM);b.receiveShadow=true;scene.add(b)}
  if(C.ground)C.ground({T,C,land:C.h0,strip,scene,mats,hw,edge,cx,cz,mx,Mx,mz,Mz,startS,at,wind:WIND});
  else if(race);else if(rural){ // verges follow the lane closely, then sink into the open ground, which carries the patchwork of fields
    const ground=(g,fd)=>{const p=g.attributes.position,u=g.attributes.uv,n=p.count,f=new Float32Array(n);for(let i=0;i<n;i++){u.setXY(i,p.getX(i),p.getZ(i));f[i]=fd(i)}g.setAttribute('fd',new THREE.BufferAttribute(f,1));if(!g.attributes.color)g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));const m=new THREE.Mesh(g,fields);m.receiveShadow=true;scene.add(m)};
    for(const s of[1,-1]){const L=[[hw-.25,-.10],[hw,-.015],[hw+.12,.035],[hw+.7,.06],[hw+1.7,.10],[edge,.13],[edge+1.2,.10],[edge+3,.05],[edge+5.5,.0],[edge+8.5,-.55]],c=s>0?L:[...L].reverse().map(q=>[-q[0],q[1]]);const g=strip(c,0,1,(i,d)=>{const q=Math.max(0,1-(Math.abs(d)-hw+.2)/.85);return[1+.9*q,1-.12*q,1-.0*q]});const e=c.map(q=>Math.max(0,Math.min(1,(Math.abs(q[0])-edge-.6)/.8)));ground(g,i=>e[i%c.length])}
    const S=2600,G=new THREE.PlaneGeometry(S,S,260,260);G.rotateX(-Math.PI/2);G.translate(cx,0,cz);const p=G.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const lo=Math.abs((x-cp.x)*cp.tx+(z-cp.z)*cp.tz),la=Math.abs(-(x-cp.x)*cp.tz+(z-cp.z)*cp.tx);p.setY(i,C.h(x,z)-.35-(cs>0&&lo<16.5&&la<135?8:0))}G.computeVertexNormals();ground(G,()=>1)}
  else{const G=new THREE.PlaneGeometry(2200,2200,220,220);G.rotateX(-Math.PI/2);G.translate(cx,0,cz);const p=G.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);const lo=Math.abs((x-cp.x)*cp.tx+(z-cp.z)*cp.tz),la=Math.abs(-(x-cp.x)*cp.tz+(z-cp.z)*cp.tx);p.setY(i,C.h(x,z)-.35-(cs>0&&lo<16.5&&la<135?8:0))}G.computeVertexNormals();const u=G.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)/6,p.getZ(i)/6);const m=new THREE.MeshStandardMaterial({...photo('paving',1),color:night?'#3a3833':'#9a927e',roughness:.95});const g=new THREE.Mesh(G,m);g.receiveShadow=true;scene.add(g)}
  if(C.setts){const g=strip(cols,.008,1,(i,d)=>{const e=(d-T.o[i])/1.5,l=1.1-.22*Math.exp(-e*e);return[l,l,l]}),I=[],n=14*6,src=g.index.array;for(let i=0;i<N;i++)if(near(i*T.ds,at(C.setts[0]),at(C.setts[1])))for(let q=0;q<n;q++)I.push(src[i*n+q]);g.setIndex(I);const m=std({...photo('setts',2,1.1),roughness:.62});const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o)}
  // ---- painted markings
  {const has0=s=>near(s,at(C.setts[0]),at(C.setts[1]));const P=[],I=[],Co=[],Uv=[];const q=(s0,s1,d0,d1,c,sk=0)=>{if(C.setts&&s1-s0<60&&has0(s0))return;const n=Math.max(1,Math.ceil((s1-s0)/2));for(let i=0;i<n;i++){const a=s0+(s1-s0)*i/n,b=s0+(s1-s0)*(i+1)/n,k=P.length/3;for(const[s,d]of[[a,d0],[a,d1],[b,d1],[b,d0]]){const p=T.at(s+sk*d,d);P.push(p.x,p.y+.012,p.z);Co.push(...c);Uv.push(d/2.1,s/2.1)}I.push(k,k+1,k+2,k,k+2,k+3)}};
    const w=[.80,.79,.74],y=[.82,.56,.08];const zebra=rural||C.zebra===0?-1e6:startS+(C.zebra||100);T.zebra=zebra;if(!race)for(let s=0;s<T.len-5;s+=6)if(!near(s,zebra-6,zebra+10)&&!near(s,startS-4,startS+6))q(s,s+3.2,-.06,.06,w);
    if(race);else if(rural||C.euro)for(const s of[1,-1])for(let u=0;u<T.len-3;u+=4.5)q(u,u+2.6,s*(hw-.42)-.05,s*(hw-.42)+.05,w);else for(const s of[1,-1])for(const d of[.32,.55])if(C.setts)for(let u=0;u<T.len;u+=2)q(u,Math.min(T.len,u+2),s*(hw-d)-.045,s*(hw-d)+.045,y);else q(0,T.len,s*(hw-d)-.045,s*(hw-d)+.045,y);
    for(const[u,sd]of C.bus){const s0=at(u)-7;for(let i=0;i<9;i++)q(s0+i*1.6,s0+i*1.6+1,sd*(hw-2.75)-.05,sd*(hw-2.75)+.05,y);for(const e of[0,14.2])q(s0+e,s0+e+.1,Math.min(sd*(hw-2.75),sd*(hw-.6)),Math.max(sd*(hw-2.75),sd*(hw-.6)),y)}
    if(zebra>0)for(let i=0;i<8;i++)q(zebra,zebra+4,-hw+.35+i*1.26,-hw+.98+i*1.26,w);if(zebra>0)for(let i=0;i<9;i++)for(const e of[-3,7])q(zebra+e-.1,zebra+e+.5,-hw+.6+i*1.15,-hw+1.2+i*1.15,w);
    for(let i=0;i<20;i++)for(let j=0;j<3;j++)q(startS+j*.52,startS+(j+1)*.52,-hw+i*2*hw/20,-hw+(i+1)*2*hw/20,(i+j)%2?w:[.03,.03,.03]);
    for(let i=0;i<8;i++){const s=startS-7-i*7,d=i%2?2.5:-2.5;q(s,s+.13,d-1.15,d+1.15,w);q(s-1.4,s,d-1.15,d-1.03,w);q(s-1.4,s,d+1.03,d+1.15,w)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uv,2));g.setIndex(I);g.computeVertexNormals();
    const c=canvas(512),x=c.getContext('2d'),im=x.createImageData(512,512),f=noise(512,8,6,9),h=noise(512,128,2,10);for(let i=0;i<f.length;i++){const a=Math.max(0,Math.min(1,(f[i]*.7+h[i]*.5-.40)*5));im.data[i*4]=im.data[i*4+1]=im.data[i*4+2]=a*225;im.data[i*4+3]=255}x.putImageData(im,0,0);
    const m=std({roughness:night?.35:.7,alphaMap:toTex(c,{srgb:false}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});m.userData.road=night||2;const o=new THREE.Mesh(g,m);o.receiveShadow=true;o.renderOrder=1;scene.add(o)}
  // ---- buildings
  const clear=(x,z,m)=>T.near(x,z).dist>m;const face=(p,s)=>Math.atan2(s*p.tz,-s*p.tx); // front looks back at the road
  const lim=(s,side,max)=>{let L=edge+2;for(;L<max;L+=1.5){const p=T.at(s,side*(L+1.5));if(T.near(p.x,p.z).dist<L+.6)break}return L};
  // decide what lines each metre of each side
  const mode={1:new Array(N),[-1]:new Array(N)},ix=s=>((Math.round(s/T.ds)%N)+N)%N;const has=(u,a,b)=>near(at(u),at(a),at(b));
  for(const sd of[1,-1])for(let i=0;i<N;i++){const u=U2(i*T.ds);let m=C.base||(night?((u>520&&u<560)||(u>850&&u<1000)?'terrace':'shop'):'terrace');for(const z of C.zones)if((z[0]===0||z[0]===sd)&&has(u,z[1],z[2]))m=z[3];mode[sd][i]=m}
  {let run=null,n=0;for(let i=0;i<=N;i++){const s=startS+i*T.ds,k=T.k[ix(s)],c=Math.abs(k)>.008&&i<N;if(c&&!run)run=[s,k];if(!c&&run){const sd=run[1]>0?-1:1,m=C.corners[n++%C.corners.length];if(s-run[0]>10)for(let q=run[0]-10;q<s+10;q++)if(m!=='crescent')mode[sd][ix(q)]=m;run=null}}}
  const blockS=(a,b)=>near(vs,a-9,b+9)||F.rail.some(([u])=>near(at(u),a-6,b+6))||near(cs,a-20,b+20)||(near(a,ta-1,tb+1)||near(b,ta-1,tb+1));
  const lon=(x,z)=>[Math.abs((x-cp.x)*cp.tx+(z-cp.z)*cp.tz),Math.abs(-(x-cp.x)*cp.tz+(z-cp.z)*cp.tx)];const inTun=(x,z,m=0)=>{const dx=x-tp.x,dz=z-tp.z;return Math.abs(dx*tp.tx+dz*tp.tz)<(tb-ta)/2+m&&Math.abs(-dx*tp.tz+dz*tp.tx)<36+m};
  const xs=[[vs,52,8],...F.rail.map(([u])=>[at(u),46,7])].filter(e=>e[0]>0).map(([s,l,w])=>[T.at(s),l,w]).concat((C.block||[]).map(([u,l,w])=>[T.at(at(u)),l,w]));
  const blocked=(x,z)=>{if(C.wet?.(x,z))return true;const[a,b]=lon(x,z);if(cs>0&&a<13&&b<125)return true;if(ta>0&&inTun(x,z,6))return true;return xs.some(([p,l,w])=>{const dx=x-p.x,dz=z-p.z;return Math.abs(dx*p.tx+dz*p.tz)<w&&Math.abs(-dx*p.tz+dz*p.tx)<l})};
  const W={terrace:4.7,shop:6.2,mill:24,garage:13,cinema:16,pub:12,semi:13.2,petrol:19,kirk:26,cottage:14.5,...C.wide},DEP={cottage:14,...C.deep,mill:16,cinema:22,semi:13,petrol:13,kirk:27};let shopN=0,semiN=0;const once={};
  for(const side of[1,-1]){let s=startS-60,end=startS+T.len-60.5;while(s<end){let k=mode[side][ix(s+1)];if(k==='old')k=(C.on=(C.on||0)+1)%7<4?'timber':'georgian';if(/^(park|plaza|field|wood|green|none|quay)$/.test(k)){s+=1;continue}
      if(k==='ad'){const p=T.at(s+5,side*(edge+5));if(clear(p.x,p.z,edge+3))place('ad'+[7,4][night?1:0],p.x,p.y+2.6,p.z,face(p,side));const t=T.at(s+11,side*(edge+4));if(clear(t.x,t.z,edge+2))place('tree'+R.i(0,3),t.x,t.y,t.z,0);s+=13;while(mode[side][ix(s)]==='ad'){const q=T.at(s,side*(edge+R.r(4,9)));if(clear(q.x,q.z,edge+2))place('tree'+R.i(0,3),q.x,q.y,q.z,R.r(0,6),R.r(.9,1.2));s+=6}continue}
      if(night&&side<0&&k==='shop'&&!once.cin&&near(s,startS+18,startS+40)){k='cinema';once.cin=1}if(!night&&side<0&&k==='shop'&&!once.pub&&near(s,startS+30,startS+60)){k='pub';once.pub=1}
      if(k==='pub'&&once[Math.floor(s/60)]){k=night?'shop':'terrace'}else if(k==='pub')once[Math.floor(s/60)]=1;
      if((k==='petrol'||k==='kirk')&&once[k+side]){s+=2;if(!once[k+side+'x'])k='terrace';else k='terrace';s-=2}else if(k==='petrol'||k==='kirk')once[k+side]=1;
      if(night&&k==='shop'&&U2(s)>1240&&U2(s)<1300&&side>0&&!once.pub2){k='pub';once.pub2=1}
      const w=W[k],a=T.at(s,side*edge);let s2=s+w*.5;for(let q=0;q<600;q++){const b=T.at(s2,side*edge);if(Math.hypot(b.x-a.x,b.z-a.z)>=w)break;s2+=.1}const b=T.at(s2,side*edge);
      if(s2>end+1)break;if(blockS(s,s2)){s+=1.5;continue}
      const x=(a.x+b.x)/2,z=(a.z+b.z)/2;let nx=-(b.z-a.z),nz=b.x-a.x;const l=Math.hypot(nx,nz);nx=nx/l*side;nz=nz/l*side;const dep=DEP[k]||9;const yaw=Math.atan2(-nx,-nz);
      if(!clear(x+nx*dep,z+nz*dep,edge+1.5)||!clear(x+nx*dep*.5,z+nz*dep*.5,edge+1.5)||blocked(x+nx*dep*.6,z+nz*dep*.6)){if(k!=='terrace'&&k!=='shop'&&!KENT[id]){mode[side][ix(s+1)]=night?'shop':'terrace';continue}if(KENT[id]){s+=1.5;continue}s=s2;continue}
      const y=Math.min(a.y,b.y)+(rural?0:.1),tint=k==='terrace'||k==='shop'?new THREE.Color().setHSL(.07,.12,R.r(.76,.98)):undefined;
      place(k==='terrace'?'terrace'+R.i(0,11):k==='shop'?'shop'+(()=>{let i=(shopN+++(side>0?0:11))%NS;if(i===8||i===17||i===20)i=(i+1)%NS;return i})():k==='mill'?'mill'+R.i(1,2):k==='semi'?'semi'+semiN++%4:C.vary?.[k]?k+(C.vn=((C.vn||0)+1))%C.vary[k]:k==='cottage'?'cottage'+(semiN++%12):k,x,y,z,yaw,1,tint);s=s2}}
  // how far a car can stray from the centre line on each side: to the building line, further into parks, less in the tunnel
  const wl=T.wl={1:new Float32Array(N).fill(edge-.02),[-1]:new Float32Array(N).fill(edge-.02)},solids=[];for(let i=0;i<N;i++)if(near(i*T.ds,ta-.5,tb+.5))wl[1][i]=wl[-1][i]=hw+1.62;for(const[a,b,h]of C.narrow||[]){for(let u=a;u<b;u++)wl[1][ix(at(u))]=wl[-1][ix(at(u))]=h;for(const e of[a,b])for(const f of[1,-1]){const p=T.at(at(e),f*(h+1.9));solids.push([p.x,p.z,p.yaw,1.6,.7])}}T.soft={1:new Uint8Array(N),[-1]:new Uint8Array(N)};if(rural)for(const q of[1,-1])for(let i=0;i<N;i++)if(/^(field|wood|green)$/.test(mode[q][i])&&!near(i*T.ds,cs-17,cs+17)&&!near(i*T.ds,vs-9,vs+9)){wl[q][i]=edge+(mode[q][i]==='wood'?4.5:9);T.soft[q][i]=1}
  if(F.tunnel)for(const u of[ta,tb])for(const f of[1,-1]){const p=T.at(u,f*(hw+1.75+1.3));solids.push([p.x,p.z,p.yaw,1.3,.65])}
  // ---- parks and squares
  {const grassP=[],pathP=[];let nf=0;const quadStrip=(out,rows)=>{for(let i=1;i<rows.length;i++)for(let c=0;c<rows[i].length-1;c++){const a=rows[i-1],b=rows[i];out.push([a[c],a[c+1],b[c+1],b[c]])}};
   for(const side of[1,-1]){let i0=-1;const M=mode[side],from=ix(startS-60);for(let j=0;j<=N;j++){const i=(from+j)%N,m=j<N?M[i]:'';const on=(m==='park'||m==='plaza')&&!blockS(i*T.ds,i*T.ds);if(on&&i0<0)i0=j;if((!on||j===N)&&i0>=0){const a=(from+i0)*T.ds,b=(from+j-1)*T.ds,plaza=M[(from+i0+3)%N]==='plaza';i0=-1;if(b-a<8)continue;
      const e0=edge+.4,lat=[];let rows=[],pr=[];const Ls=[];for(let s=a;s<=b;s+=2)Ls.push(lim(s,side,plaza?26:44));for(let q=0;q<Ls.length;q++){let m=1e9;for(let o=-3;o<=3;o++)m=Math.min(m,Ls[Math.max(0,Math.min(Ls.length-1,q+o))]);lat.push(m)}
      const y=(p,o)=>V(p.x,C.h(p.x,p.z)+o,p.z);for(let q=0;q<Ls.length;q++){const s=a+q*2,r=[];for(let c=0;c<=6;c++)r.push(y(T.at(s,side*(edge+.3+(lat[q]-edge-.3)*c/6)),.19));rows.push(r);if(lat[q]>edge+12)pr.push([y(T.at(s,side*(e0+6.4)),.225),y(T.at(s,side*(e0+8.8)),.225)]);else{if(pr.length>1)quadStrip(pathP,pr);pr=[]}}
      quadStrip(plaza?pathP:grassP,rows);if(pr.length>1&&!plaza)quadStrip(pathP,pr);for(let q=0;q<Ls.length*2;q++){const s=a+q;if(s>b)break;wl[side][ix(s)]=Math.max(edge,Math.min(edge+6,lat[q>>1]-1))}for(const s of[a-.6,b+.6]){const p=T.at(s,side*(edge+4));solids.push([p.x,p.z,p.yaw,4,.35])}const La=s=>lat[Math.max(0,Math.min(lat.length-1,Math.round((s-a)/2)))];
      const put1=(k,s,d,rot=0,sc=1)=>{if(d>La(s)-1.5||s<a||s>b)return false;const p=T.at(s,side*d);place(k,p.x,p.y+.19,p.z,face(p,side)+rot,sc);return true};
      if(!plaza)for(let s=a+1.2,n=0;s<b-1;s+=2.4,n++){if(n%15===7){put1('gate',s+1,edge+.35);s+=2.2;continue}put1('fence',s,edge+.35)}
      for(let s=a+3;s<b;s+=plaza?9:7.5){put1('tree'+R.i(0,3),s+R.r(-1,1),e0+3+R.r(-.6,.6),R.r(0,6),R.r(.95,1.3));if(!plaza)for(let q=0;q<2;q++)put1('tree'+R.i(0,3),s+R.r(-3,3),e0+R.r(12,34),R.r(0,6),R.r(.9,1.5))}
      for(let s=a+6;s<b;s+=11){put1('bench',s,e0+9.4);put1('bed'+R.i(0,3),s+4.5,e0+(plaza?1.6:4.6));put1('vlamp',s+2.5,e0+6);if(R()<.8)put1('person'+R.i(0,19),s+R.r(0,8),e0+R.r(6.6,8.6),R.r(0,6))}
      const mid=(a+b)/2;if(plaza)put1('memorial',mid,e0+10);else{const L=C.park||['bandstand','pond','swings'];put1(L[nf%L.length],mid,e0+17);if(b-a>70){put1(L[(nf+1)%L.length],a+18,e0+16);put1('goal',b-22,e0+30,Math.PI/2)}nf++}}}}
   const mesh=(Q,m,tile,side)=>{const g=new THREE.BufferGeometry(),P=[],Uu=[],Co=[];for(const q of Q){const[a,b,c,d]=q;const up=(b.x-a.x)*(d.z-a.z)-(b.z-a.z)*(d.x-a.x)<0;for(const p of up?[a,b,c,a,c,d]:[a,c,b,a,d,c]){P.push(p.x,p.y,p.z);Uu.push(p.x/tile,p.z/tile);Co.push(1,1,1)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uu,2));g.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o)};
   T.mesh=mesh;if(grassP.length)mesh(grassP,mats.grass,3.2);if(pathP.length)mesh(pathP,pavM,2.4)}
  // ---- canal: sunk channel, towpaths, moored boats, stone bridge
  if(F.canal){const w=(X,Z,y)=>{const x=cp.x-cp.tz*X+cp.tx*Z,z=cp.z+cp.tx*X+cp.tz*Z;return V(x,y===undefined?C.h(x,z)-.05:y,z)};const y0=C.h0(cp.x,cp.z),wy=y0-2.6,b=new B(),L=120;const gr=[];
   for(let X=-L;X<L;X+=6){const X1=X+6;b.quad('water',[w(X,-4.4,wy),w(X1,-4.4,wy),w(X1,4.4,wy),w(X,4.4,wy)],[[X/6,0],[X1/6,0],[X1/6,1.5],[X/6,1.5]]);for(const f of[1,-1]){const q=(k,A,D,uv)=>b.quad(k,f<0?A:[A[1],A[0],A[3],A[2]],uv||[[X,0],[X1,0],[X1,D],[X,D]]);
      q('stone',[w(X1,f*4.4,wy-.6),w(X,f*4.4,wy-.6),w(X,f*4.4,wy+.45),w(X1,f*4.4,wy+.45)],1);q(rural?'soil':'concrete',[w(X1,f*4.4,wy+.45),w(X,f*4.4,wy+.45),w(X,f*7.4,wy+.45),w(X1,f*7.4,wy+.45)],3);const u=w(X,f*7.4),v=w(X1,f*7.4);q(rural?'grass':'brickD',[w(X1,f*7.4,wy+.4),w(X,f*7.4,wy+.4),u,v],3);if(!rural&&Math.abs(X+3)>edge+3)b.box('stone',(u.x+v.x)/2,(u.y+v.y)/2+.1,(u.z+v.z)/2,6.05,.22,.5,'#fff',0,Math.atan2(-(v.z-u.z),v.x-u.x));if(Math.abs(X+3)>edge+1.5)gr.push([w(X,f*7.4),w(X1,f*7.4),w(X1,f*21),w(X,f*21)])}}
   T.mesh(gr,mats.grass,3.2);
   const S=new THREE.Shape(),bw=edge+.45;S.moveTo(-9,wy-1);S.lineTo(-7.2,wy-1);S.lineTo(-7.2,wy+.9);S.absellipse(0,wy+.9,7.2,Math.min(2.7,y0+C.hump-.55-wy-.9),Math.PI,0,true);S.lineTo(7.2,wy-1);S.lineTo(9,wy-1);for(let q=9;q>=-9;q-=1){const p=w(0,q);S.lineTo(q,p.y+.0)}const g=new THREE.ExtrudeGeometry(S,{depth:bw*2,bevelEnabled:false,curveSegments:24});g.translate(0,0,-bw);
   // shape (Z,y) extruded along X
   const m=new THREE.Matrix4().makeBasis(V(cp.tx,0,cp.tz),V(0,1,0),V(-cp.tz,0,cp.tx)).setPosition(cp.x,0,cp.z);g.applyMatrix4(m);b.geo('stone',g);
   for(const f of[1,-1])for(let q=-15;q<15;q+=1.5){const u=w(f*bw,q),v=w(f*bw,q+1.5),my=(u.y+v.y)/2,yw=Math.atan2(cp.tx,cp.tz),rx=-Math.atan2(v.y-u.y,1.5);b.box('stone',(u.x+v.x)/2,my+.40,(u.z+v.z)/2,.42,1.5,1.53,'#fff',0,yw).box('stone',(u.x+v.x)/2,my+1.2,(u.z+v.z)/2,.58,.16,1.56,'#e8e2d4',0,yw);void rx}
   const G=b.build();for(const k in G){const o=new THREE.Mesh(G[k],mats[k]);o.castShadow=k!=='water';o.receiveShadow=true;scene.add(o)}
   for(const f of[1,-1])for(const q of[-10,10]){const p=w(f*bw,q);place('vlamp',p.x,p.y+1.2,p.z,0,.8)}
   [[34,-3.1,0],[-30,-3.1,1],[52,3.1,2],[-58,3.1,0]].forEach(([X,Z,i])=>{const p=w(X,Z);place((C.boats||'narrow')+i,p.x,wy+.12,p.z,Math.atan2(-cp.tx,-cp.tz))});
   for(let X=-100;X<=100;X+=13)for(const f of[1,-1])if(Math.abs(X)>edge+8){const p=w(X+R.r(-3,3),f*R.r(11,17));if(clear(p.x,p.z,edge+5))place('tree'+R.i(0,3),p.x,p.y,p.z,R.r(0,6),R.r(.9,1.3))}}
  // ---- tunnel under a wooded embankment
  if(F.tunnel&&!C.bore){const b=new B(),n=Math.ceil((tb-ta)/2),wr=hw+1.7,prof=[[wr,-.1],[wr,2.3],[wr,3.5]];for(let i=1;i<=10;i++){const a=i/10*Math.PI/2;prof.push([wr*Math.cos(a),3.5+2.7*Math.sin(a)])}const full=[...prof,...prof.slice(0,-1).reverse().map(p=>[-p[0],p[1]])];
   const W3=(s,d,y)=>{const p=T.at(s,d);return V(p.x,p.y+y,p.z)};const base=s=>T.at(s,0).y;const pt=(s,d,y)=>{const p=T.at(s,d);return V(p.x,base(s)+y,p.z)};void W3;let len=0;const dl=[0];for(let i=1;i<full.length;i++){len+=Math.hypot(full[i][0]-full[i-1][0],full[i][1]-full[i-1][1]);dl.push(len)}
   for(let j=0;j<n;j++){const s=ta+(tb-ta)*j/n,e=ta+(tb-ta)*(j+1)/n;for(let i=0;i<full.length-1;i++){const A=full[i],D=full[i+1],low=A[1]<2.31&&D[1]<2.31;b.quad(low?'tile':'brickY',[pt(e,A[0],A[1]),pt(s,A[0],A[1]),pt(s,D[0],D[1]),pt(e,D[0],D[1])],[[e/2,dl[i]/2],[s/2,dl[i]/2],[s/2,dl[i+1]/2],[e/2,dl[i+1]/2]].map(q=>low?q:q.map(v=>v*2)),low?'#fff':'#9a8c80')}
     for(const f of[1,-1])b.quad('paint',f<0?[pt(s,f*(wr-.02),2.25),pt(e,f*(wr-.02),2.25),pt(e,f*(wr-.02),2.45),pt(s,f*(wr-.02),2.45)]:[pt(e,f*(wr-.02),2.25),pt(s,f*(wr-.02),2.25),pt(s,f*(wr-.02),2.45),pt(e,f*(wr-.02),2.45)],[[0,0],[1,0],[1,1],[0,1]],'#1f5a48')}
   for(let l=Math.ceil(-(tb-ta)/2/8+.2)*8;l<(tb-ta)/2-2;l+=8)for(const f of[1,-1]){const s=(ta+tb)/2+l,p=pt(s,f*2.6,5.72);b.box('metal',p.x,p.y+.07,p.z,.34,.1,1.5,'#777',0,T.at(s).yaw).box('tlamp',p.x,p.y,p.z,.22,.07,1.3,'#fff',0,T.at(s).yaw)}
   const top=9.2,sides={};for(const f of[1,-1]){sides[f]=[];for(let j=0;j<=n;j++)sides[f].push(Math.min(34,lim(ta+(tb-ta)*j/n,f,34)));for(let q=0;q<4;q++)sides[f]=sides[f].map((v,j,a)=>Math.min(v,(a[Math.max(0,j-1)]+v+a[Math.min(n,j+1)])/3))}
   const gq=[];for(let j=0;j<n;j++){const s=ta+(tb-ta)*j/n,e=ta+(tb-ta)*(j+1)/n;for(const f of[1,-1]){const a=f*sides[f][j],d=f*sides[f][j+1];gq.push([pt(s,0,top-.2),pt(s,a,top-.2),pt(e,d,top-.2),pt(e,0,top-.2)]);const Q=[pt(s,a,-4),pt(e,d,-4),pt(e,d,top+.6),pt(s,a,top+.6)];b.quad('brickD',f>0?[Q[1],Q[0],Q[3],Q[2]]:Q,[[0,0],[2,0],[2,13],[0,13]])}}T.mesh(gq,mats.grass,3.2);
   for(const[s,dir,j]of[[ta,-1,0],[tb,1,n]]){const p=T.at(s),sR=sides[1][j],sL=sides[-1][j],S=new THREE.Shape();S.moveTo(-sL,-4);S.lineTo(-sL,top+.6);S.lineTo(sR,top+.6);S.lineTo(sR,-4);S.lineTo(wr,-4);S.lineTo(wr,3.5);for(let i=1;i<=20;i++){const a=i/20*Math.PI;S.lineTo(wr*Math.cos(a),3.5+2.7*Math.sin(a))}S.lineTo(-wr,-4);S.lineTo(-sL,-4);
     const M=new THREE.Matrix4().makeBasis(V(-p.tz,0,p.tx),V(0,1,0),V(p.tx,0,p.tz).negate()).setPosition(p.x,p.y,p.z);const add=(k,g,o,c)=>{const q=g.clone();q.translate(0,0,o);q.applyMatrix4(M);b.geo(k,q,c)};
     add('brickD',new THREE.ExtrudeGeometry(S,{depth:.8,bevelEnabled:false}),dir<0?-.4:-.4);
     const r=new THREE.Shape();r.absellipse(0,3.5,wr+.75,3.45,0,Math.PI,false);r.lineTo(-wr-.75,0);r.lineTo(-wr,0);r.lineTo(-wr,3.5);const ho=[];for(let i=0;i<=20;i++){const a=Math.PI-i/20*Math.PI;ho.push([wr*Math.cos(a),3.5+2.7*Math.sin(a)])}ho.forEach(q=>r.lineTo(...q));r.lineTo(wr,0);r.lineTo(wr+.75,0);r.lineTo(wr+.75,3.5);
     add('stone',new THREE.ExtrudeGeometry(r,{depth:1.2,bevelEnabled:false,curveSegments:20}),-.6);const bx=(k,x,y,w,h,d,c)=>{const q=new THREE.BoxGeometry(w,h,d);const u=q.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*w,u.getY(i)*h);q.translate(x,y,0);add(k,q,0,c)};bx('stone',(sR-sL)/2,top+.65,sR+sL,.3,1.3);bx('stone',(sR-sL)/2,top-.6,sR+sL,.25,1.1);bx('stone',0,7.55,2.6,1.1,1.25);for(let x=-Math.floor(sL/7)*7;x<=sR;x+=7)if(Math.abs(x)>wr+.9)bx('brickD',x,3,.9,12,1.2)}
   const G=b.build();for(const k in G){const o=new THREE.Mesh(G[k],mats[k]);o.castShadow=k!=='tlamp';o.receiveShadow=true;scene.add(o)}
   for(let s=ta+4;s<tb-3;s+=4.5)for(const f of[1,-1])for(let q=0;q<2;q++){const d=R.r(1,sides[f][Math.round((s-ta)/(tb-ta)*n)]-2.5),p=pt(s+R.r(-1.5,1.5),f*d,top-.3);place('tree'+R.i(0,3),p.x,p.y,p.z,R.r(0,6),R.r(.8,1.35))}}
  // back streets fill the skyline
  if(!rural&&!C.noBack)for(const side of[1,-1])for(const off of[27,51,78]){for(let s=0;s<T.len;s+=4.7){const p=T.at(s,side*(edge+off));const m=mode[side][ix(s)];if(Math.abs(p.k)>.008||blocked(p.x,p.z)||(off<50&&/park|kirk|petrol|mill|plaza/.test(m))||!clear(p.x,p.z,edge+17)||R()<.03)continue;const q=T.at(s,side*(edge+off+8));if(!clear(q.x,q.z,edge+15)||blocked(q.x,q.z))continue;place('terrace'+R.i(0,11),p.x,p.y,p.z,face(p,side),1,new THREE.Color().setHSL(.06,.1,.8))}}
  const sky=(k,x,z,yaw=0,s=1)=>place(k,x,C.h(x,z)-1,z,yaw,s);
  if(id==='mill'){sky('stack',cx-60,cz+60);sky('stack',Mx+75,cz+30,0,.85);sky('stack',mx-95,cz+150);sky('gas',mx-80,Mz+40);sky('cooling',mx-260,Mz+330);sky('cooling',mx-190,Mz+390);sky('cooling',mx-330,Mz+420);sky('tower',Mx+130,Mz+60,.4);sky('tower',Mx+170,Mz-10,.4);sky('tower',mx-130,mz-60,-.5);sky('mill1',cx-75,cz-20,1.2)}
  else if(id==='lantern'){for(const[x,z,a]of[[mx-90,Mz+90,.3],[mx-140,cz,.9],[Mx+90,Mz+60,-.4],[Mx+130,cz-60,-.9],[cx,Mz+170,0],[cx+60,mz-150,.2]])sky('tower',x,z,a);sky('gas',Mx+110,mz-70)}
  if(vs>0){const p=T.at(vs);place('viaduct',p.x,p.y-.2,p.z,p.yaw)}
  for(const[u,i]of F.rail){const p=T.at(at(u));place('rail'+i,p.x,p.y-.1,p.z,p.yaw)}for(const u of F.foot){const p=T.at(at(u));place('foot',p.x,p.y+.1,p.z,p.yaw)}
  {const p=T.at(startS+.8);place('gantry',p.x,p.y,p.z,p.yaw+Math.PI);for(const f of[1,-1]){const g=T.at(startS+.8,f*7.7);solids.push([g.x,g.z,g.yaw,.55,.55])}}
  // ---- open country: field boundaries along the lane, verges, hedgerows, trees, copses, farms and animals
  const siteFoot={...C.foot,kirk:[13,14],pub:[6,5],farmhouse:[6.5,4],barn:[11,5],tractor:[1,2]};
  const ctx=()=>({T,C,at,U2,place,solids,mats,scene,mode,wl,hw,pv,edge,R,near,face,clear,put,cx,cz,mx,Mx,mz,Mz,B,V,kerb,busy,lamps,ix,startS,canvas,toTex,strip,std,roadM,wind:WIND,pavM,blocked,seen:{}});
  for(const[k,side,u,d,r=0,sc=1]of C.sites||[]){const p=T.at(at(u),side*d),yaw=face(p,side)+r;place(/\d$/.test(k)||!KENT[id]?k:k+(PF[k].length?0:''),p.x,T.h(p.x,p.z)-.05,p.z,yaw,sc);const f=siteFoot[k];if(f&&d<edge+22)solids.push([p.x-Math.sin(yaw)*f[1],p.z-Math.cos(yaw)*f[1],yaw,f[0],f[1]])}
  const countryside=()=>{const E=(side,s)=>{const u=U2(s);for(const[q,a,b,k]of C.edges)if((!q||q===side)&&u>=a&&u<b)return k;return'hedge'};const block=s=>near(s,cs-17,cs+17)||near(s,vs-8,vs+8);const site=(x,z,r)=>(C.sites||[]).some(([k,sd,u,d])=>{const p=T.at(at(u),sd*d);return Math.hypot(p.x-x,p.z-z)<r+(k==='tractor'?-6:0)});
    // boundary, laid chord by chord so it closes up round the bends
    for(const side of[1,-1]){const d=edge+.75;let s=startS-30,end=s+T.len-2.4,n=0;while(s<end){const a=T.at(s,side*d);let s2=s+1.5;for(let q=0;q<40;q++){const b=T.at(s2,side*d);if(Math.hypot(b.x-a.x,b.z-a.z)>=2.36)break;s2+=.08}const b=T.at(s2,side*d),m=mode[side][ix((s+s2)/2)];n++;if(!block(s)&&/^(field|wood)$/.test(m)&&!site((a.x+b.x)/2,(a.z+b.z)/2,k0(m))){const x=(a.x+b.x)/2,z=(a.z+b.z)/2,yaw=Math.atan2(-(b.z-a.z),b.x-a.x),k=m==='wood'?'':E(side,s),y=(a.y+b.y)/2+.08,pitch=Math.atan2(b.y-a.y,2.4);const add=(k,sc=1)=>{const Mx=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,yaw,pitch,'YZX')),V(1,sc,1));(put[k]||(put[k]=[])).push([Mx])};
          if(n%62===31&&k){add('fieldgate');s=T.at(s2,side*d)&&s2+.9;continue}if(k==='wall')add('stonewall'+n%4);else if(k==='rail')add('railfence'+n%2);else if(k==='hedge')add('hedge'+(n*7)%5,R.r(.9,1.12))}s=s2}}
    // grass, flowers and cow parsley
    for(const side of[1,-1])for(let s=0;s<T.len;s+=2.3){const m=mode[side][ix(s)];if(block(s))continue;const g=(k,d,sc)=>{const p=T.at(s+R.r(-.4,.4),side*d);place(k,p.x,p.y+.07,p.z,p.yaw+Math.PI/2+R.r(-.15,.15),sc)};g('turf'+R.i(0,5),hw+1.0+R.r(-.15,.2),R.r(.55,.85));if(m==='cottage')continue;g('turf'+R.i(0,5),hw+2.0+R.r(-.2,.2),R.r(.8,1.15));if(m==='green')continue;if(R()<.55)g('weeds'+R.i(0,3),edge-.05,R.r(.7,1.05));if(m!=='wood'&&R()<.8)g('turf'+R.i(0,5),edge+2+R.r(0,1.5),R.r(.9,1.4));if(m==='wood')for(let q=0;q<2;q++)g('weeds'+R.i(0,3),edge+R.r(.6,4),R.r(.7,1.2))}
    // lane-side trees
    const tree=(k,x,z,sc)=>place('tree'+k,x,T.h(x,z)-.12,z,R.r(0,6.28),sc);
    for(const side of[1,-1])for(let s=20;s<T.len;s+=R.r(17,46)){const m=mode[side][ix(s)];if(m!=='field'||block(s)||Math.abs(curv(s,20))>.012&&R()<.5)continue;const p=T.at(s,side*(edge+R.r(2.2,5.5)));if(!clear(p.x,p.z,edge+1.8)||site(p.x,p.z,18))continue;tree(R.pick([4,5,7,8,1,3]),p.x,p.z,R.r(.8,1.15))}
    for(const side of[1,-1])for(let s=0;s<T.len;s+=1.9){if(mode[side][ix(s)]!=='wood'||block(s))continue;const d=edge+1.6+Math.pow(R(),1.4)*46,p=T.at(s,side*d);if(!clear(p.x,p.z,edge+1.4))continue;tree(R.pick([4,5,6,7,8,1,2,3]),p.x,p.z,R.r(.8,1.2));if(R()<.5){const q=T.at(s,side*(edge+R.r(2,16)));if(clear(q.x,q.z,edge+1.4))tree(R.i(9,10),q.x,q.z,R.r(.7,1.3))}}
    // village green
    for(const side of[1,-1]){let n=0;for(let s=0;s<T.len;s+=1){if(mode[side][ix(s)]!=='green')continue;n++;const g=(k,d,r=0,sc=1)=>{const p=T.at(s,side*d);if(clear(p.x,p.z,d-2))place(k,p.x,T.h(p.x,p.z),p.z,face(p,side)+r,sc)};if(n%22===8)g('tree'+R.pick([1,3,8]),edge+R.r(5,9),0,R.r(.8,1));if(n%26===14)g('bench',edge+2.4);if(n===55)g('memorial',edge+13);if(n===80)g('pond',edge+22);if(n%9===3)g('person'+R.i(0,19),edge+R.r(1.5,6),R.r(-1,1))}}
    // hedgerows on the field edges, thinning into the distance, with standard oaks
    const reach=Math.max(Mx-mx,Mz-mz)/2+330;const G=fieldGrid;const seg=(u0,v0,u1,v1)=>{const L=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(L/9.4));for(let i=0;i<n;i++){const A=unwarp(u0+(u1-u0)*i/n,v0+(v1-v0)*i/n),D=unwarp(u0+(u1-u0)*(i+1)/n,v0+(v1-v0)*(i+1)/n),x=(A[0]+D[0])/2,z=(A[1]+D[1])/2;if(Math.max(Math.abs(x-cx)-(Mx-mx)/2,Math.abs(z-cz)-(Mz-mz)/2)>330)continue;if(!clear(x,z,edge+9)||blocked(x,z)||site(x,z,24))continue;const ya=T.h(A[0],A[1]),yb=T.h(D[0],D[1]),l=Math.hypot(D[0]-A[0],D[1]-A[1]);if(R()<.93){const Mm=new THREE.Matrix4().compose(V(x,(ya+yb)/2-.35,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.atan2(-(D[1]-A[1]),D[0]-A[0]),Math.atan2(yb-ya,l),'YZX')),V(l/9.4,R.r(.85,1.15),1));const k='hedgerow'+R.i(0,3);(put[k]||(put[k]=[])).push([Mm])}if(R()<.16)tree(R.pick([4,5,6,7,8]),x+R.r(-1,1),z+R.r(-1,1),R.r(.75,1.2))}};
    const r0=Math.floor((cz-reach-60)/G.RW),r1=Math.ceil((cz+reach+60)/G.RW),stock=[];for(let r=r0;r<=r1;r++){const c0=Math.floor((cx-reach+r*41.3)/G.CW)-1,c1=Math.ceil((cx+reach+r*41.3)/G.CW)+1;for(let c=c0;c<=c1;c++){const u=G.u0(r,c),v=r*G.RW;seg(u,v,u+G.CW,v);seg(u,v,u,v+G.RW);const mid=unwarp(u+G.CW/2,v+G.RW/2),f=fieldAt(...mid),dist=T.near(...mid).dist;const inn=(e=.09)=>unwarp(u+G.CW*R.r(e,1-e),v+G.RW*R.r(e,1-e));if(dist>430)continue;
        if(f.k===7)for(let q=0;q<(dist<200?52:30);q++){const[x,z]=inn(.05);if(clear(x,z,edge+7)&&!blocked(x,z)&&!site(x,z,26))tree(R.pick([4,5,6,7,8]),x,z,R.r(.85,1.35))}
        else if(f.k<=2&&dist<230){const cow=(r*3+c)%3===0;for(let q=0;q<(cow?9:17);q++){const[x,z]=inn(.14);if(clear(x,z,edge+13)&&!blocked(x,z)&&!site(x,z,18))place((cow?'cow':'sheep')+R.i(0,5),x,T.h(x,z)-.33,z,R.r(0,6.28),R.r(.9,1.08))}if(R()<.6){const[x,z]=inn(.3);if(clear(x,z,edge+10)&&!site(x,z,26))tree(6,x,z,1)}}
        else if(f.k===6&&dist<260)for(let q=0;q<12;q++){const[x,z]=inn(.1);if(clear(x,z,edge+12)&&!site(x,z,18))place('roundbale',x,T.h(x,z)-.30,z,R.r(0,6.28))}}}
    // things to knock over at the roadside
    for(const[u,side]of[[205,-1],[720,1],[1250,-1],[1660,1],[2120,-1],[2420,1]])kerb('finger'+(u%4),at(u),side,hw+1.7,.2);for(const[u,side]of[[300,1],[905,-1],[1380,1],[2090,1],[2520,-1]])if(Math.abs(curv(at(u),6))<.012)kerb('churns',at(u),side,hw+1.8);
    void stock};
  const k0=m=>m==='wood'?0:14;
  // ---- street furniture
  const kerb=(k,s,side,d,rot=0,sc=1)=>{const p=T.at(s,side*d);place(k,p.x,p.y+T.kh,p.z,face(p,side)+rot,sc)};
  const busy=(s,m=0)=>near(s,vs-8-m,vs+8+m)||near(s,ta-3-m,tb+3+m)||F.rail.some(([u])=>near(s,at(u)-5-m,at(u)+5+m))||near(s,cs-14-m,cs+14+m);const atStop=s=>C.bus.some(([u])=>near(s,at(u)-8,at(u)+8));
  const lamps=[];if(!rural)for(let s=6,i=0;s<T.len;s+=night?21:27,i++){if((busy(s)&&!near(s,cs-14,cs+14))||near(s,startS-3,startS+5))continue;const side=i%2?1:-1;kerb('lamp',s,side,hw+.55);const p=T.at(s,side*(hw-1.1));lamps.push([p.x,p.z,side])}
  if(T.zebra>0&&!C.euro)for(const s of[1,-1])kerb('beacon',T.zebra+2,s,hw+.6);
  const crowdZone=s=>near(s,startS-75,startS+60)?1:near(s,T.zebra-14,T.zebra+14)?.7:0;let ban=0;
  if(!race)for(const side of[1,-1])for(let s=1.2;s<T.len;s+=2.36){const c=curv(s,4),out=side>0?c<-.012:c>.012;if(busy(s,-3))continue;const z=C.noCrowd===side&&mode[side][ix(s)]==='quay'?0:crowdZone(s),fence=z>0||out;if(!fence)continue;
      if(out&&Math.abs(c)>.02){if(rural)kerb('hay',s,side,hw+.75);else{kerb(['tyres0','tyres1','tyres2'][Math.floor(s/14)%3],s,side,hw+.42);kerb('barrier',s,side,hw+1.0)}}else kerb(Math.floor(s/7)%3?'banner'+(Math.floor(s/7)*3+ban)%8:'barrier',s,side,hw+.75);
      const dens=z||(rural?.16:.62);for(let q=0;q<3;q++)for(let r=0;r<2;r++)if(R()<dens*(r?.55:.75)*(night?.7:1))kerb('person'+R.i(0,19),s+R.r(-.35,.35)+q*.72-.7,side,hw+1.45+r*.62+R.r(-.1,.15),R.r(-.35,.35),R.r(.95,1.05))}
  if(!rural)for(const side of[1,-1])for(let s=8;s<T.len;s+=R.r(11,24)){const c=curv(s,8);if(busy(s)||atStop(s)||crowdZone(s)||Math.abs(c)>.012)continue;const k=R.pick(C.street||['bollard','bin','sign0','person','person','person','hay','stree','stree']);
    if(k==='bollard')for(let i=0;i<4;i++)kerb('bollard',s+i*1.5,side,hw+.5);else if(k==='hay')for(let i=0;i<2;i++)kerb('hay',s+i*2.4,side,hw+.75);else if(k==='stree')kerb('tree'+R.i(0,3),s,side,hw+1.0,R.r(0,6),.8);else if(k==='person'){for(let i=0;i<R.i(1,4);i++)kerb('person'+R.i(0,19),s+i*.75,side,hw+R.r(1.6,2.3),R.r(-.6,.6))}else kerb(k,s,side,hw+.6)}
  C.bus.forEach(([u,sd],i)=>{kerb('busstop'+i%3,at(u),sd,edge-1.0);for(let q=0;q<4;q++)if(R()<.85)kerb('person'+R.i(0,19),at(u)+(sd>0?-1:1)*(1.6-q*.8),sd,edge-1.15-R.r(0,.35),R.r(-.5,.5))});
  for(const[u,sd]of C.phone)kerb('phone',at(u),sd,hw+2.35);for(const[u,sd]of C.post)kerb('post',at(u),sd,hw+2.3);
  if(!race)for(let i=0;i<N;i+=5){const s=i*T.ds,c=T.at(s+16).k;if(Math.abs(c)>.02&&Math.abs(T.at(s+11).k)<.004){const side=c>0?-1:1;for(let q=0;q<3;q++)kerb('chevron',s+20+q*5,side,hw+1.15);i+=60}}
  if(rural&&!race&&!C.land)countryside();
  C.build?.(ctx());
  // ---- instance everything
  for(const k in mats)if(WALLS.test(k))mats[k].userData.wall=1;else if(/^(paint|sign|ad|metal|matte|kentsign|fabric)$/.test(k))mats[k].userData.grime=1;
  const defs={cinema:PF.cinema,pub:PF.pub,garage:PF.garage,viaduct:PF.viaduct,gantry:PF.gantry,lamp:PF.lamp,phone:PF.phone,post:PF.post,beacon:PF.beacon,bollard:PF.bollard,bin:PF.bin,chevron:PF.chevron,barrier:PF.barrier,armco:PF.armco,hay:PF.hay,bus:PF.bus,tower:PF.tower,stack:PF.stack,gas:PF.gas,cooling:PF.cooling,church:PF.church,fence:PF.fence,gate:PF.gate,bench:PF.bench,vlamp:PF.vlamp,bandstand:PF.bandstand,pond:PF.pond,swings:PF.swings,goal:PF.goal,memorial:PF.memorial,petrol:PF.petrol,kirk:PF.kirk,foot:PF.foot};
  const alias={ad:'wallAd'};
  // buildings are merged into 150 m tiles per material; small props stay instanced, also per tile, so both cull well
  const tile=M=>Math.floor(M.elements[12]/150)+'_'+Math.floor(M.elements[14]/150),merged={},thin=[];const stat=[];
  const inst=[],crowd=new Crowd(T);
  const herd=new Herd(),shades=m=>!/glass|sign|ad$|misc|tuft|matte/.test(m);
  const LOD=(kind,L,near,far,reach,range,away)=>{const w=herd.add(new Swarm(scene,mats,L.map(e=>e[0]),{near,far,away,reach,range,cast:/turf|weeds/.test(kind)?()=>false:kind==='tree'?()=>true:m=>!/glass|sign|ad$|misc|tuft/.test(m)}));L.forEach((e,i)=>inst.push({b:kind,M:e[0],parts:w.handles(i)}))};void shades;
  for(const k in put){const[,b,n]=k.match(/^([a-z]+?)(\d*)$/i);if(b==='tree'){LOD('tree',put[k],treeGeo(+n,'near'),treeGeo(+n,'far'),opt.reach||34,undefined,treeGeo(+n,'away'));continue}if(b==='person'){for(const e of put[k])crowd.add(e[0],+n);continue}if(b==='hedge'){LOD(b,put[k],PF.hedge(+n),PF.hedgelow(+n),40,420);continue}if(b==='turf'||b==='weeds'){LOD(b,put[k],PF[b](+n),null,1e9,b==='turf'?56:64);continue}if(PF[b]?.lod){const[f,r,g]=PF[b].lod;LOD(b,put[k],PF[b](+n),f&&f(+n),r,g);continue}const geos=C.kit?.[b]?PF[C.kit[b]](+n):defs[k]?defs[k]():PF[alias[b]||b](+n);const solid=PF[b]?.solid||/^(terrace|shop|pub|mill|garage|cinema|ad|tower|church|stack|gas|cooling|viaduct|gantry|semi|cottage|barn|dutchbarn|oast|windmill|farmhouse|petrol|kirk|rail|foot|bandstand|memorial|pond|swings)/.test(k);
    let tr=0;for(const m in geos)tr+=geos[m].index.count/3;stat.push([k,tr*put[k].length|0]);const by={};for(const e of put[k])(by[tile(e[0])]||(by[tile(e[0])]=[])).push(e);
    if(solid){for(const t in by)for(const m in geos){const q=merged[t+'|'+m]||(merged[t+'|'+m]=[]);for(const e of by[t])q.push([geos[m],...e])}}else LOD(b,put[k],geos,null,1e9,/hedgerow|sheep|cow|roundbale|lamp/.test(b)?760:300)}
  for(const key in merged){const m=key.split('|')[1],L=merged[key];let nv=0,ni=0;for(const[g]of L){nv+=g.attributes.position.count;ni+=g.index.count}const P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),Uu=new Float32Array(nv*2),Cc=new Float32Array(nv*3),Ii=new Uint32Array(ni);let vo=0,io=0;const tn=/brick|render/.test(m);
    for(const[g,M,t]of L){const c=g.attributes.position.count,e=M.elements,p=g.attributes.position.array,n=g.attributes.normal.array,co=g.attributes.color.array;for(let i=0;i<c;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],a=n[i*3],b2=n[i*3+1],d=n[i*3+2],o=(vo+i)*3;
        P[o]=e[0]*x+e[4]*y+e[8]*z+e[12];P[o+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[o+2]=e[2]*x+e[6]*y+e[10]*z+e[14];Nn[o]=e[0]*a+e[8]*d;Nn[o+1]=b2;Nn[o+2]=e[2]*a+e[10]*d;Cc[o]=co[i*3]*(tn&&t?t.r:1);Cc[o+1]=co[i*3+1]*(tn&&t?t.g:1);Cc[o+2]=co[i*3+2]*(tn&&t?t.b:1)}
      Uu.set(g.attributes.uv.array,vo*2);const ia=g.index.array;for(let i=0;i<ia.length;i++)Ii[io+i]=ia[i]+vo;vo+=c;io+=ia.length}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.BufferAttribute(Uu,2));g.setAttribute('color',new THREE.BufferAttribute(Cc,3));g.setIndex(new THREE.BufferAttribute(Ii,1));g.computeBoundingSphere();const o=new THREE.Mesh(g,mats[m]);o.castShadow=!/glass|sign|ad$|misc/.test(m)&&!C.nocast?.test(m);o.receiveShadow=true;o.name='city '+m;scene.add(o);if(/^(paint|metal|matte|stone|render|terracotta|chrome)$/.test(m)&&ni>1500)thin.push({o,hi:g,lo:null,c:g.boundingSphere,small:/^(paint|metal|matte)$/.test(m)})}
  split(scene);crowd.build(scene,patch,night);const cd=new THREE.Vector3();
  for(const t of thin){t.lo=coarse(t.hi,.17)}
  let thinR=90,trimR=1e9;const lod=(p,cam)=>{herd.look(p,cam);for(const t of thin){const d=t.c.center.distanceTo(p)-t.c.radius;if(t.small)t.o.visible=d<trimR;const g=d>thinR?t.lo:t.hi;if(t.o.geometry!==g)t.o.geometry=g}const t=cam?Math.tan(cam.fov*Math.PI/360):0;crowd.update(p,cam&&cam.getWorldDirection(cd),cam?Math.cos(Math.min(1.5,Math.atan(Math.hypot(t,t*cam.aspect)))):-1)};
  T.stat=stat.sort((a,b)=>b[1]-a[1]).slice(0,12).map(e=>e.join(':')).join(' ');
  // ---- bunting and flags
  {const b=new B(),cl=['#c8102e','#f4f1ea','#1c3f94'];const line=[];const span=(s,h,skew=2)=>{const a=T.at(s,-edge+.1),c=T.at(s+skew,edge-.1),n=26;let pr=null;for(let i=0;i<=n;i++){const t=i/n,x=a.x+(c.x-a.x)*t,z=a.z+(c.z-a.z)*t,y=a.y+(c.y-a.y)*t+h-1.1*(1-Math.pow(2*t-1,2));const p=V(x,y,z);if(pr){line.push(pr.x,pr.y,pr.z,x,y,z);const m=V().lerpVectors(pr,p,.5);m.y-=.42;b.quad('fabric',[pr.clone(),m,m.clone(),p.clone()],[[0,0],[1,0],[1,1],[0,1]],cl[i%3]);if(night&&i%2===0)b.sph('neon',x,y-.05,z,.055,'#ffd9a0',5)}pr=p}};
    if(!race)for(let s=startS-78;s<startS+62;s+=night?14:9.5)if(Math.abs(s-startS)>4)span(s,6.1+R.r(-.2,.4),R.r(-3,3));if(id==='mill')for(const[a,b]of[[250,295],[1700,1750],[1875,1995]])for(let s=at(a);s<at(b);s+=12)if(Math.abs(curv(s,6))<.008&&!busy(s,4))span(s,5.6,R.r(-4,4));for(const[a,b,g]of C.bunting||[])for(let u=a;u<b;u+=g)if(!busy(at(u),4))span(at(u),5.7,R.r(-3,3));
    const G=b.build();for(const k in G){const m=new THREE.Mesh(G[k],mats[k]);m.castShadow=true;scene.add(m)}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(line,3));scene.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:night?'#050505':'#22201d'})))}
  // ---- moorland on the horizon
  if(!night&&!rural&&!C.noMoor){const g=new THREE.BufferGeometry(),P=[],I=[],Co=[],Uu=[],n=160,m=8,f=noise(256,5,5,33);for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=i/n*Math.PI*2,r=620+j*45,h=f[((j*9+40)%256)*256+((i%n)*256/n|0)],k=Math.sin(j/m*Math.PI*.62);P.push(cx+Math.cos(a)*r,-14+k*(20+h*150)*(C.moor||1),cz+Math.sin(a)*r);const t=h*1.2+j*.02;Co.push(...(C.moor?[.16+t*.12,.24+t*.12,.09+t*.04]:[.34+t*.22,.38+t*.12,.20+t*.08]));Uu.push(i*4,j*2);if(i<n&&j<m){const q=i*(m+1)+j;I.push(q,q+1,q+m+1,q+1,q+m+2,q+m+1)}}g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(Co,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(Uu,2));g.setIndex(I);g.computeVertexNormals();scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})))}
  // ---- light
  const sky0=paintSky(renderer,C,opt.sky||768,true),SK=sky0.S,sunD=V(...C.sun).normalize();T.sunDir=sunD;SUN.value.copy(night?V(0,1,0):sunD);U.uSunD.value.copy(night?V(0,-1,0):sunD);const sun=new THREE.DirectionalLight(night?'#7f93c9':SK.sun[0],night?.22:SK.sun[1]);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);Object.assign(sun.shadow.camera,{near:1,far:420});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;sun.shadow.radius=night?5:2.4;scene.add(sun,sun.target);
  const aim=(p,r=70)=>{const c=sun.shadow.camera;if(c.right!==r){c.left=c.bottom=-r;c.right=c.top=r;c.updateProjectionMatrix()}const g=2*r/sun.shadow.mapSize.x*4;const q=V(Math.round(p.x/g)*g,Math.round(p.y/g)*g,Math.round(p.z/g)*g);sun.target.position.copy(q);sun.position.copy(q).addScaledVector(sunD,190);sun.target.updateMatrixWorld()};
  if(night){U.uFogA.value.set('#15131c');U.uFogB.value.set('#2a1a14');U.uFogD.value=C.fogD||.0052}else{U.uFogA.value.set(SK.fogA);U.uFogB.value.setRGB(...SK.fogB);U.uFogD.value=SK.fogD}
  const LMN=2048,ext=Math.max(Mx-mx,Mz-mz)+80;U.uLR.value.set(cx-ext/2,cz-ext/2,1/ext,night?1:0);
  let halo=null,dim=null,undim=null;
  if(night){const c=canvas(LMN),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,LMN,LMN);x.globalCompositeOperation='lighter';const k=LMN/ext;const blob=(X,Z,r,col,a)=>{const u=(X-cx+ext/2)*k,v=(Z-cz+ext/2)*k,q=r*k,g=x.createRadialGradient(u,v,0,u,v,q);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(.35,`rgba(${col},${a*.55})`);g.addColorStop(.7,`rgba(${col},${a*.16})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(u-q,v-q,2*q,2*q)};
    for(const[X,Z]of lamps)blob(X,Z,21,'255,150,62',.66);for(const[M]of put.vlamp||[])blob(M.elements[12],M.elements[14],11,'255,170,90',.34);for(const k in put)if(/^busstop/.test(k))for(const[M]of put[k])blob(M.elements[12],M.elements[14],7,'220,235,255',.26);for(const[M]of put.petrol||[]){const p=V(0,0,-3).applyMatrix4(M);blob(p.x,p.z,15,'235,240,255',.5)}const nc=['255,46,136','40,215,255','255,207,48','125,255,90','255,90,54'];
    for(const key in put)if(/^shop\d/.test(key)){const i=+key.slice(4);for(const[M]of put[key]){const p=V(0,0,2.2).applyMatrix4(M);blob(p.x,p.z,7,'255,214,150',.12);if([1,3,7,15,17,10].includes(i)){const q=V(1.5,0,2.4).applyMatrix4(M);blob(q.x,q.z,11,nc[i%5],.30)}}}
    for(const key of['cinema','pub'])for(const[M]of put[key]||[]){const p=V(0,0,4).applyMatrix4(M);blob(p.x,p.z,key==='cinema'?19:12,key==='cinema'?'255,96,80':'255,190,110',.45)}
    for(const[u,o]of[[ta-5,0],[tb+5,0],[ta-3,9],[ta-3,-9],[tb+3,9],[tb+3,-9],[cs-6,8],[cs+6,-8]]){const p=T.at(u,o);blob(p.x,p.z,17,'255,170,90',.6)}
    for(const q of C.glow||[])blob(...q);
    {const p=T.at(startS);blob(p.x,p.z,10,'255,210,150',.10)}
    const t=toTex(c,{srgb:false,repeat:false});t.flipY=false;U.uLM.value=t;
    // put out one pool of light when its lamp is knocked down, uploading only that patch of the map
    const lost=[];const patchUp=(u,v,n,d)=>{const e=new THREE.DataTexture(new Uint8Array(d.data.buffer.slice(0)),n,n);e.needsUpdate=true;renderer.copyTextureToTexture(e,t,null,new THREE.Vector2(u,v));e.dispose()};
    dim=(X,Z,r)=>{const q=Math.ceil(r*k),n=2*q,u=Math.max(0,Math.min(LMN-n,Math.round((X-cx+ext/2)*k)-q)),v=Math.max(0,Math.min(LMN-n,Math.round((Z-cz+ext/2)*k)-q));lost.push([u,v,n,x.getImageData(u,v,n,n)]);const g=x.createRadialGradient(u+q,v+q,0,u+q,v+q,q);g.addColorStop(0,'rgba(0,0,0,.86)');g.addColorStop(.5,'rgba(0,0,0,.6)');g.addColorStop(1,'rgba(0,0,0,0)');x.globalCompositeOperation='source-over';x.fillStyle=g;x.fillRect(u,v,n,n);patchUp(u,v,n,x.getImageData(u,v,n,n))};
    undim=()=>{while(lost.length){const[u,v,n,d]=lost.pop();x.putImageData(d,u,v);patchUp(u,v,n,d)}};
    // soft halos round every lamp head
    const hc=canvas(128),hx=hc.getContext('2d'),g=hx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,170,80,.95)');g.addColorStop(.12,'rgba(255,140,50,.38)');g.addColorStop(.45,'rgba(255,120,40,.09)');g.addColorStop(1,'rgba(255,110,30,0)');hx.fillStyle=g;hx.fillRect(0,0,128,128);const pg=new THREE.BufferGeometry(),pp=[];for(const[M]of put.lamp){const p=V(0,7.4,1.62).applyMatrix4(M);pp.push(p.x,p.y,p.z)}pg.setAttribute('position',new THREE.Float32BufferAttribute(pp,3));halo=pg;
    scene.add(new THREE.Points(pg,new THREE.PointsMaterial({map:toTex(hc,{repeat:false}),size:7,sizeAttenuation:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.5})))}
  const dome=new THREE.Mesh(new THREE.SphereGeometry(900,48,24),sky0.mat);dome.frustumCulled=false;dome.renderOrder=-10;scene.add(dome);
  const pm=new THREE.PMREMGenerator(renderer);{const s=new THREE.Scene();s.add(dome.clone());const g=new THREE.Mesh(new THREE.CircleGeometry(300,24),new THREE.MeshBasicMaterial({color:night?'#0b0908':C.land?C.fill||'#56604a':C.rural?'#3f4a24':'#4a4238'}));g.rotation.x=-Math.PI/2;g.position.y=-6;s.add(g);
    // terraces around you block the low sky, so the generic fill light should too
    if(!C.rural&&!C.land){const wall=new THREE.Mesh(new THREE.CylinderGeometry(60,60,34,32,1,true),new THREE.MeshBasicMaterial({color:night?'#1a120d':'#5e4a3e',side:THREE.BackSide}));s.add(wall)}scene.environment=pm.fromScene(s,.03,.1,1000).texture}scene.environmentIntensity=night?2.3:SK.env;
  scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(patch)});
  const probe=(pos)=>{const rt=new THREE.WebGLCubeRenderTarget(256,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});const c=new THREE.CubeCamera(.3,1000,rt);c.position.copy(pos);const mo=U.uMirOn.value;U.uMirOn.value=0;aim(pos);lod(pos);c.update(renderer,scene);U.uMirOn.value=mo;const e=pm.fromCubemap(rt.texture).texture;rt.dispose();return e};
  const quality=q=>{const n=[4096,2048,2048,1536,1024,1024][q];if(sun.shadow.mapSize.x!==n){sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null}crowd.r0=[9,6,4,0,0,0][q];crowd.r1=[34,28,22,16,12,8][q];crowd.r2=q>4?150:280;herd.near([34,26,18,10,5,3][q]);thinR=[90,60,40,25,8,8][q];trimR=q>4?110:q>3?170:1e9;U.uLo.value=q>1?1:0;sun.shadow.radius=q>1?0:night?5:2.4};
  return{quality,lod,crowd,wind:WIND,inst,solids,halo,dim,undim,scene,T,C,mats,sun,aim,probe,dome,night,startS,roads:[road]}}
