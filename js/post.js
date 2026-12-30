// Frame pipeline: HDR scene > ambient occlusion > bloom > sharpen and film grade.
// Motion blur is off: at racing speed it read as haze. Pass blur:true to get it back.
import * as THREE from 'three';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {U} from './world.js';
// AgX film response by Troy Sobotka, as shipped with three.js, with a little contrast and colour put back
const AGX=`uniform float toneMappingExposure;
${THREE.ShaderChunk.tonemapping_pars_fragment.match(/const mat3 LINEAR_REC2020[\s\S]*?vec3 AgXToneMapping[\s\S]*?\n}/)[0].replace('color *= toneMappingExposure;','')}
vec3 film(vec3 x){x=AgXToneMapping(x);x=pow(max(x,vec3(0.)),vec3(1.36));float l=dot(x,vec3(.2126,.7152,.0722));return clamp(mix(vec3(l),x,1.18)*1.12,0.,1.);}`;
// at the lighter settings (shadow radius 0) the sun's shadow edge takes 4 samples instead of 16
{const C=THREE.ShaderChunk,a='vec2 uv = shadowCoord.xy;\n\t\t\tvec2 f = fract( uv * shadowMapSize + 0.5 );\n\t\t\tuv -= f * texelSize;',s=C.shadowmap_pars_fragment;if(s.includes(a)){const i=s.indexOf(a)+a.length,e=s.indexOf('* ( 1.0 / 9.0 );',i)+16;C.shadowmap_pars_fragment=s.slice(0,i)+`
      if(shadowRadius<.5)shadow=mix(mix(texture2DCompare(shadowMap,uv,shadowCoord.z),texture2DCompare(shadowMap,uv+vec2(dx,0.),shadowCoord.z),f.x),mix(texture2DCompare(shadowMap,uv+vec2(0.,dy),shadowCoord.z),texture2DCompare(shadowMap,uv+texelSize,shadowCoord.z),f.x),f.y);else{`+s.slice(i,e)+'}'+s.slice(e)}else console.warn('shadow shader changed')}
const vs='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(u,fs)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:vs,fragmentShader:fs,depthTest:false,depthWrite:false});
export class Post{
  constructor(r,{samples=4,ao=true,blur=false}={}){this.r=r;this.ao=ao;this.blur=blur;const H={type:THREE.UnsignedInt101111Type,format:THREE.RGBFormat};this.a=new THREE.WebGLRenderTarget(4,4,{...H,samples,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)});this.b=new THREE.WebGLRenderTarget(4,4,H);this.o=new THREE.WebGLRenderTarget(4,4);this.o2=new THREE.WebGLRenderTarget(4,4);
    this.mir=new THREE.WebGLRenderTarget(4,4,{...H,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.his=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});this.mc=new THREE.PerspectiveCamera();this.q=new FullScreenQuad();this.bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.35,.6,1.0);
    const head='varying vec2 v;uniform sampler2D tD;uniform mat4 iP;uniform vec2 px;vec3 P(vec2 u){vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}';
    this.mAO=mk({tD:{value:this.a.depthTexture},iP:{value:new THREE.Matrix4()},px:{value:new THREE.Vector2()},pr:{value:1}},head+`uniform float pr;
      void main(){vec3 p=P(v);if(-p.z>220.){gl_FragColor=vec4(1.);return;}vec3 a=P(v+vec2(px.x,0.))-p,b=p-P(v-vec2(px.x,0.)),c=P(v+vec2(0.,px.y))-p,d=p-P(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283;float s=0.;for(int k=0;k<2;k++){float R=k==0?.45:1.9;float rr=clamp(R*pr/-p.z,2.*px.y,.22);for(int i=0;i<8;i++){float f=(float(i)+.5)/8.;float t=ph+float(i)*2.399+float(k);vec2 o=vec2(cos(t),sin(t))*rr*sqrt(f);o.x*=px.x/px.y;vec3 q=P(v+o)-p;float l=length(q);s+=max(0.,dot(n,q)/l-.10)*smoothstep(R*1.6,R*.2,l);}}
      gl_FragColor=vec4(vec3(clamp(1.-s/16.*1.75,0.,1.)),1.);}`);
    this.mB=mk({t:{value:null},tD:{value:this.a.depthTexture},iP:this.mAO.uniforms.iP,px:{value:new THREE.Vector2()}},head+`uniform sampler2D t;void main(){float z=P(v).z,s=0.,w=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 o=v+vec2(i,j)*px;float k=exp(-abs(P(o).z-z)*6./max(1.,-z*.12));s+=texture2D(t,o).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`);
    this.mC=mk({t:{value:this.a.texture},tA:{value:this.o2.texture},tD:{value:this.a.depthTexture},iVP:{value:new THREE.Matrix4()},pVP:{value:new THREE.Matrix4()},car:{value:[]},nc:{value:0},amt:{value:0},ao:{value:1}},`varying vec2 v;uniform sampler2D t,tA,tD;uniform mat4 iVP,pVP;uniform mat4 car[6];uniform int nc;uniform float amt,ao;
      bool inCar(vec2 u,out vec3 w){vec4 p=iVP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);w=p.xyz/p.w;for(int i=0;i<6;i++){if(i>=nc)break;vec3 q=(car[i]*vec4(w,1.)).xyz;if(abs(q.x)<1.12&&q.y>.03&&q.y<1.6&&abs(q.z)<2.45)return true;}return false;}
      void main(){vec3 w;bool c=inCar(v,w);vec3 col=texture2D(t,v).rgb;float A=mix(1.,texture2D(tA,v).r,ao);col*=mix(A,1.,smoothstep(1.2,3.,max(col.r,max(col.g,col.b))));
      if(amt>0.&&!c){vec4 q=pVP*vec4(w,1.);vec2 d=(v-(q.xy/q.w*.5+.5))*amt;float l=length(d);d*=min(1.,.085/max(l,1e-5));if(l>.0008){float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 s=col;float k=1.;for(int i=0;i<12;i++){vec2 u=v+d*((float(i)+n)/12.-.5);vec3 x;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)continue;if(!inCar(u,x)){s+=min(texture2D(t,u).rgb,vec3(12.))*mix(1.,texture2D(tA,u).r,ao);k+=1.;}}col=s/k;}}
      gl_FragColor=vec4(col,1.);}`);
    this.mJ=mk({t:{value:this.a.texture}},'varying vec2 v;uniform sampler2D t;void main(){gl_FragColor=vec4(texture2D(t,v).rgb,1.);}');
    // the finished scene at half size with its distances, for the next frame's wet road
    this.mH=mk({t:{value:null},tD:{value:this.a.depthTexture},n:{value:.1},f:{value:1000}},'varying vec2 v;uniform sampler2D t,tD;uniform float n,f;void main(){float d=texture2D(tD,v).r;gl_FragColor=vec4(min(texture2D(t,v).rgb,vec3(30.)),d>=.99999?2000.:n*f/(f-d*(f-n)));}');
    this.sh=new THREE.WebGLRenderTarget(4,4,H);this.sh2=new THREE.WebGLRenderTarget(4,4,H);
    // sunlight streaming past whatever stands in front of it
    this.mS=mk({t:{value:null},tD:{value:this.a.depthTexture},s:{value:new THREE.Vector3()},k:{value:0},asp:{value:1.6}},`varying vec2 v;uniform sampler2D t,tD;uniform vec3 s;uniform float k,asp;void main(){vec2 d=(s.xy-v);if(k<.5){float z=texture2D(tD,v).r;float r=length(d*vec2(asp,1.));vec3 c=min(texture2D(t,v).rgb,vec3(6.));gl_FragColor=vec4(z>=.99999?c*smoothstep(.75,.0,r):vec3(0.),1.);return;}float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec3 a=vec3(0.);float w=0.;for(int i=0;i<20;i++){float f=(float(i)+n)/20.;float q=1.-f*.7;a+=texture2D(t,v+d*f*.85).rgb*q;w+=q;}gl_FragColor=vec4(a/w,1.);}`);
    this.mF=mk({t:{value:this.b.texture},tS:{value:this.sh2.texture},px:{value:new THREE.Vector2()},shaft:{value:0},fx:{value:0},night:{value:0},exp:{value:1},time:{value:0},gloom:{value:0},asp:{value:1.6}},`varying vec2 v;uniform sampler2D t,tS;uniform float gloom,night,exp,time,asp,shaft,fx;uniform vec2 px;
      vec3 cr(vec3 x){return x/(1.+max(x.r,max(x.g,x.b)));}
      ${AGX}
      vec3 aces(vec3 x){const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
      void main(){vec2 c=v-.5;float r=dot(c*vec2(1.,1./asp*1.2),c);vec3 x=cr(texture2D(t,v).rgb),n1=cr(texture2D(t,v+vec2(px.x,0.)).rgb),n2=cr(texture2D(t,v-vec2(px.x,0.)).rgb),n3=cr(texture2D(t,v+vec2(0.,px.y)).rgb),n4=cr(texture2D(t,v-vec2(0.,px.y)).rgb);
       // sharpen, but never past the brightest or darkest neighbour, so edges get no halo
       vec3 lo=min(x,min(min(n1,n2),min(n3,n4))),hi0=max(x,max(max(n1,n2),max(n3,n4)));
       // without multisampling, stepped edges are smoothed along their own direction instead
       if(fx>.5){const vec3 L=vec3(.3,.59,.11);float a=dot(n1,L),b=dot(n2,L),e=dot(n3,L),d=dot(n4,L),m=dot(x,L),R=max(max(max(a,b),max(e,d)),m)-min(min(min(a,b),min(e,d)),m);vec2 g=vec2(e-d,b-a);
         if(R>.05){g/=max(min(abs(g.x),abs(g.y)),.12*(abs(g.x)+abs(g.y))+.002);g=clamp(g,-4.,4.)*px;vec3 k=.5*(cr(texture2D(t,v+g*.17).rgb)+cr(texture2D(t,v-g*.17).rgb));vec3 y=k*.5+.25*(cr(texture2D(t,v+g*.5).rgb)+cr(texture2D(t,v-g*.5).rgb));float l=dot(y,L);x=l<min(min(a,b),min(e,d))||l>max(max(a,b),max(e,d))?k:y;}else x=clamp(x+(x-(n1+n2+n3+n4)*.25)*.35,lo,hi0);}
       else x=clamp(x+(x-(n1+n2+n3+n4)*.25)*.35,lo,hi0);x/=max(1.-max(x.r,max(x.g,x.b)),.004);x+=texture2D(tS,v).rgb*shaft*vec3(1.,.86,.66);x=night>.5?aces(x*exp):film(x*exp);
       float l=dot(x,vec3(.2126,.7152,.0722));vec3 sh=mix(vec3(.985,1.0,1.03),vec3(.94,.99,1.08),night),hi=mix(vec3(1.03,1.0,.955),vec3(1.03,1.,.97),night);x*=mix(sh,hi,smoothstep(.05,.7,l));x=mix(vec3(l)*mix(vec3(1.),vec3(.96,1.,1.05),gloom),x,1.09-.22*gloom);
       x*=1.-r*.85;x=mix(x*12.92,1.055*pow(max(x,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,x));x+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(x,1.);}`);
    this.pVP=new THREE.Matrix4();this.first=true}
  size(w,h){this.a.setSize(w,h);this.b.setSize(w,h);const p=w>>1,q=h>>1;this.o.setSize(p,q);this.o2.setSize(p,q);this.mir.setSize(p,q);this.his.setSize(p,q);this.kept=false;this.sh.setSize(p>>1,q>>1);this.sh2.setSize(p>>1,q>>1);this.bloom.setSize(this.lean>1?p:w,this.lean>1?q:h);this.mAO.uniforms.px.value.set(1/p,1/q);this.mB.uniforms.px.value.set(1/p,1/q);U.uRes.value.set(w,h);this.mF.uniforms.asp.value=w/h;this.mF.uniforms.px.value.set(1/w,1/h);this.w=w;this.h=h}
  aa(n){if(this.a.samples!==n){this.a.samples=n;this.a.dispose()}}
  pass(m,t){this.q.material=m;this.r.setRenderTarget(t);this.q.render(this.r)}
  render(W,cam,{shutter=.5,cars=[],exposure=1,time=0,at=null}={}){const r=this.r;r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=W.sunny!==0||!W.sun.shadow.map;r.toneMapping=THREE.NoToneMapping;cam.updateMatrixWorld();U.uMirOn.value=0;W.lod?.(cam.position,cam);if(W.wind)W.wind.value=time%3000;
    const wet=W.wx?W.wx.wet:W.night?1:0,near=Math.min(1,wet*4);if(W.night&&near>0&&!(this.lean>4)){const m=this.mc;m.projectionMatrix.copy(cam.projectionMatrix);m.projectionMatrixInverse.copy(cam.projectionMatrixInverse);m.matrixAutoUpdate=false;const S=new THREE.Matrix4().makeScale(1,-1,1);
      // mirror the camera through the road surface; the extra local flip keeps triangle winding valid
      m.matrix.copy(S).multiply(cam.matrixWorld).multiply(S);m.matrix.decompose(m.position,m.quaternion,m.scale);m.matrixWorld.copy(m.matrix);m.matrixWorldInverse.copy(m.matrix).invert();m.matrixWorldAutoUpdate=false;
      const pl=new THREE.Plane(new THREE.Vector3(0,1,0),-.10);r.clippingPlanes=[pl];r.setRenderTarget(this.mir);r.render(W.scene,m);r.clippingPlanes=[];U.uMir.value=this.mir.texture;U.uMirOn.value=near}
    // by day a wet road mirrors the street only at the sharper settings: it means drawing everything twice. The mirror lies along the road at the car, so it works on hills
    else if(!W.night&&near>0&&this.lean<3&&at){const m=this.mc,h=W.T.h,e=4,x=at.p.x,z=at.p.z,y=h(x,z,at.idx),n=new THREE.Vector3((h(x-e,z,at.idx)-h(x+e,z,at.idx))/(2*e),1,(h(x,z-e,at.idx)-h(x,z+e,at.idx))/(2*e)).normalize(),d=-(n.x*x+n.y*y+n.z*z);
      const R=new THREE.Matrix4().set(1-2*n.x*n.x,-2*n.x*n.y,-2*n.x*n.z,-2*n.x*d,-2*n.y*n.x,1-2*n.y*n.y,-2*n.y*n.z,-2*n.y*d,-2*n.z*n.x,-2*n.z*n.y,1-2*n.z*n.z,-2*n.z*d,0,0,0,1);
      m.matrixAutoUpdate=false;m.matrixWorldAutoUpdate=false;m.matrixWorldInverse.copy(cam.matrixWorldInverse).multiply(R);m.matrixWorld.copy(m.matrixWorldInverse).invert();m.matrix.copy(m.matrixWorld);m.projectionMatrix.makeScale(1,-1,1).multiply(cam.projectionMatrix);m.projectionMatrixInverse.copy(m.projectionMatrix).invert();
      r.clippingPlanes=[new THREE.Plane(n,d-.03)];r.setRenderTarget(this.mir);r.render(W.scene,m);r.clippingPlanes=[];r.shadowMap.needsUpdate=false;U.uMir.value=this.mir.texture;U.uMirOn.value=near}
    const vp=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse),keep=near>0&&!U.uMirOn.value;U.uHisOn.value=keep&&this.kept&&!this.first?near:0;U.uHis.value=this.his.texture;U.uVP.value.copy(vp);
    r.setRenderTarget(this.a);r.render(W.scene,cam);
    if(this.ao){this.mAO.uniforms.iP.value.copy(cam.projectionMatrixInverse);this.mAO.uniforms.pr.value=.5/Math.tan(cam.fov*Math.PI/360);this.pass(this.mAO,this.o);this.mB.uniforms.t.value=this.o.texture;this.pass(this.mB,this.o2)}
    // with no corner shading or blur to add, the scene goes straight on to the glow
    let S=this.b;if(!this.ao&&!this.blur){if(this.a.samples)this.pass(this.mJ,this.b);else S=this.a}else{const u=this.mC.uniforms;u.ao.value=this.ao?1:0;u.iVP.value.copy(vp).invert();u.pVP.value.copy(this.first?vp:this.pVP);u.amt.value=this.blur?shutter:0;const M=[];for(let i=0;i<6;i++)M.push(cars[i]?cars[i].matrixWorld.clone().invert():new THREE.Matrix4());u.car.value=M;u.nc.value=Math.min(6,cars.length);this.pass(this.mC,this.b)}this.pVP.copy(vp);this.first=false;if(keep){const u=this.mH.uniforms;u.t.value=S.texture;u.n.value=cam.near;u.f.value=cam.far;this.pass(this.mH,this.his)}this.kept=keep;
    this.bloom.strength=W.night?.34:.20;this.bloom.threshold=W.night?1.0:1.6;this.bloom.render(r,null,S,0,false);
    let sf=0;if(!W.night&&W.T.sunDir){const p=cam.position.clone().addScaledVector(W.T.sunDir,500).project(cam),fw=cam.getWorldDirection(new THREE.Vector3()).dot(W.T.sunDir);sf=this.lean>2?0:Math.max(0,Math.min(1,(fw-.25)/.45))*.2*(W.sunny??1);if(sf>0){const s=this.mS.uniforms;s.s.value.set(p.x*.5+.5,p.y*.5+.5,0);s.asp.value=this.w/this.h;s.k.value=0;s.t.value=this.a.texture;this.pass(this.mS,this.sh);s.k.value=1;s.t.value=this.sh.texture;this.pass(this.mS,this.sh2)}}
    const f=this.mF.uniforms;f.t.value=S.texture;f.fx.value=this.a.samples?0:1;f.shaft.value=sf;f.night.value=W.night?1:0;f.gloom.value=W.night?0:W.wx?.cloud||0;f.exp.value=exposure*(W.night?1.15:1.3);f.time.value=time%10;this.pass(this.mF,null)}
}
