// Sky painted once into a cube map: scattering, sun glow and lit cumulus marched through a cloud layer.
import * as THREE from 'three';
const V=(...a)=>new THREE.Vector3(...a);
export const SKIES={
  // the grey lid that slides over any of the others when the weather turns
  grey:{zen:[.30,.33,.37],mid:[.39,.42,.46],hor:[.47,.50,.54],glow:[.05,.05,.05],cover:.70,sunlit:[.60,.62,.65],shade:[.25,.27,.30]},
  late:{zen:[.13,.27,.55],mid:[.42,.56,.76],hor:[.98,.72,.47],glow:[1,.50,.18],cover:.50,sunlit:[1.45,1.05,.72],shade:[.36,.36,.45],sun:['#ffd9a6',6.6],env:1.3,fogA:'#93a2b4',fogB:[1.02,.70,.44],fogD:.0020},
  summer:{zen:[.095,.235,.56],mid:[.30,.49,.78],hor:[.74,.82,.88],glow:[.55,.48,.34],cover:.455,sunlit:[1.55,1.47,1.34],shade:[.44,.50,.60],sun:['#fff0d2',6.4],env:1.2,fogA:'#a9bdcd',fogB:[.95,.90,.78],fogD:.00125},
  sea:{zen:[.10,.26,.56],mid:[.33,.54,.79],hor:[.80,.86,.88],glow:[.6,.5,.34],cover:.43,sunlit:[1.55,1.46,1.32],shade:[.48,.54,.62],sun:['#ffeccb',6.6],env:1.25,fogA:'#b0c2cd',fogB:[1,.92,.78],fogD:.0016},
  gold:{zen:[.12,.24,.50],mid:[.40,.52,.70],hor:[.96,.80,.58],glow:[1,.62,.28],cover:.47,sunlit:[1.42,1.12,.82],shade:[.40,.40,.47],sun:['#ffdfae',6.4],env:1.5,fogA:'#a3adb8',fogB:[1.0,.78,.54],fogD:.0019}};
export function paintSky(renderer,C,size=768,grey=false){const S=SKIES[C.sky]||SKIES.late,n=!!C.night,v=k=>({value:V(...S[k])});
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:{sun:{value:V(...C.sun).normalize()},night:{value:n?1:0},zen:v('zen'),mid:v('mid'),hor:v('hor'),glow:v('glow'),lit:v('sunlit'),shade:v('shade'),cover:{value:S.cover}},
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);}',
   fragmentShader:`varying vec3 d;uniform vec3 sun,zen,mid,hor,glow,lit,shade;uniform float night,cover;
   float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
   float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
   const mat3 R=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
   float fb(vec3 p,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*n(p);p=R*p*2.03;a*=.5;}return s;}
   // cloud density: flat bases near 1 km, billowing tops
   float den(vec3 p,int o){float y=(p.y-1.)/.85;if(y<0.||y>1.)return 0.;float big=n(vec3(p.x*.16,7.,p.z*.16)+3.);float s=fb(p*vec3(.62,.95,.62)+vec3(4.,0.,9.),o)+.16*(big-.5);float sh=smoothstep(0.,.07,y)*(1.-smoothstep(.25,1.,y)*.62);return clamp((s-(1.-cover)-.10*y)*11.*sh,0.,1.);}
   void main(){vec3 v=normalize(d);float y=max(v.y,0.),c=max(dot(v,sun),0.);
    vec3 sky=mix(hor,mid,smoothstep(0.,.17,y));sky=mix(sky,zen,smoothstep(.10,.85,y));sky+=glow*(pow(c,6.)*.32+pow(c,60.)*.5);
    vec3 ng=mix(vec3(.17,.10,.085),vec3(.018,.022,.050),smoothstep(0.,.42,y));vec3 col=mix(sky,ng,night);
    if(v.y>.012){float t0=1./v.y,t1=1.85/v.y;t1=min(t1,t0+7.);float st=(t1-t0)/22.,T=1.;vec3 A=vec3(0.);float j=h(vec3(gl_FragCoord.xy,1.));
      vec3 L=night>.5?vec3(.17,.10,.075):lit,Sh=night>.5?vec3(.03,.028,.045):shade;
      for(int i=0;i<22;i++){vec3 p=v*(t0+st*(float(i)+j));float q=den(p,5);if(q<.01)continue;float o=0.;for(int k=1;k<4;k++)o+=den(p+sun*.11*float(k),3);float e=exp(-o*1.15);float pw=1.-exp(-q*3.4);vec3 cc=mix(Sh*(.72+.5*(p.y-1.)),L,e*(.45+.55*pw))+glow*pow(c,9.)*e*.9*(1.-night);float a=1.-exp(-q*st*4.6);A+=cc*a*T;T*=1.-a;if(T<.02)break;}
      float far=exp(-t0*.055);col=mix(col,A+col*T,far);
      // thin high streaks
      vec2 w=v.xz/(v.y+.09);float ci=smoothstep(.50,.80,fb(vec3(w*vec2(.45,1.9),2.),5))*smoothstep(.05,.3,y)*T;col=mix(col,mix(lit*.86,vec3(.07,.06,.07),night),ci*.32);}
    gl_FragColor=vec4(col,1.);}`});
  const rt=new THREE.WebGLCubeRenderTarget(size,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter}),s=new THREE.Scene(),b=new THREE.Mesh(new THREE.SphereGeometry(10,48,24),m);b.frustumCulled=false;s.add(b);const cc=new THREE.CubeCamera(.1,100,rt);cc.update(renderer,s);let rt2=null;if(grey&&!n){const G=SKIES.grey,u=m.uniforms;for(const[k,q]of[['zen','zen'],['mid','mid'],['hor','hor'],['glow','glow'],['lit','sunlit'],['shade','shade']])u[k].value.set(...G[q]);u.cover.value=G.cover;rt2=new THREE.WebGLCubeRenderTarget(size>>1,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});new THREE.CubeCamera(.1,100,rt2).update(renderer,s)}b.geometry.dispose();m.dispose();
  // the dome shows the painting, with the sun's disc kept sharp
  const dome=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{t:{value:rt.texture},t2:{value:(rt2||rt).texture},k:{value:0},dim:{value:1},mist:{value:0},haze:{value:new THREE.Color()},sun:{value:V(...C.sun).normalize()},day:{value:n?0:1}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
   fragmentShader:`varying vec3 d;uniform samplerCube t,t2;uniform vec3 sun,haze;uniform float day,k,dim,mist;void main(){vec3 v=normalize(d);vec3 c=textureLod(t,vec3(v.x,max(v.y,.004),v.z),0.).rgb;float s=max(dot(v,sun),0.);float cl=1.-smoothstep(.35,.9,dot(c,vec3(.3)));c+=day*(vec3(1.,.78,.5)*pow(s,260.)*1.6+vec3(1.,.88,.68)*smoothstep(.99955,.9998,s)*24.)*(.25+.75*cl);
     // k: how far the grey cloud has come over, from one side to the other. mist: hides the horizon first, then the sky
     if(k>0.){float g=smoothstep(0.,.5,k*1.5-.5-.45*dot(normalize(v.xz+1e-4),vec2(.8,.6))*(1.-v.y));c=mix(c,textureLod(t2,vec3(v.x,max(v.y,.004),v.z),0.).rgb,g);}
     c*=dim;if(mist>0.)c=mix(c,haze,clamp(mist*1.5*exp(-max(v.y,0.)*mix(9.,1.6,mist)),0.,1.));gl_FragColor=vec4(c,1.);}`});
  return{mat:dome,rt,S}}
