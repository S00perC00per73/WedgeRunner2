// The sticker layer: one see-through sheet laid over a car's paint, measured in metres on the straight, undented body.
// It is part of the paint shader, so shut lines, dents and scrapes cut through stickers as they do through paint.
// A car with no stickers uses the ordinary paint shader and costs nothing extra.
import * as THREE from 'three';
export const S=455,W=2048,OZ=2.25,Y1=1.0,HS=337,X1=.947,H=1536; // left side, right side, then the top seen from above with the nose to the right
const g=v=>v.toFixed(6);
const GLSL=`{vec3 da_=dFdx(vLoc),db_=dFdy(vLoc),dn_=abs(cross(da_,db_));float dm_=max(dn_.x,max(dn_.y,dn_.z));
  // paint of one flat colour, such as the sides of a raised headlamp, takes no stickers
  vec2 uw_=fwidth(vMapUv);if(dm_>0.&&uw_.x+uw_.y>2e-6&&dn_.z<dm_){vec2 k_=vec2(${g(S/W)},${g(S/H)}),u_,p_,q_;
    if(dn_.y>=dm_){u_=vec2((vLoc.z+${g(OZ)})*k_.x,1.-(${g(2*HS/H)}+(${g(X1)}-vLoc.x)*k_.y));p_=da_.zx*k_;q_=db_.zx*k_;if(vLoc.y<.5)u_=vec2(-1.);}
    else{float e_=vLoc.x>0.?-1.:1.;u_=vec2((${g(OZ)}+e_*vLoc.z)*k_.x,1.-((${g(Y1)}-vLoc.y)*k_.y+(e_>0.?${g(HS/H)}:0.)));p_=vec2(e_,1.)*da_.zy*k_;q_=vec2(e_,1.)*db_.zy*k_;if(vLoc.y>${g(Y1-.005)}||vLoc.y<${g(Y1-HS/S+.005)})u_=vec2(-1.);}
    if(u_.x>0.&&u_.x<1.&&u_.y>0.){vec4 t_=textureGrad(uStick,u_,p_,q_);if(t_.a>.004)diffuseColor.rgb=mix(diffuseColor.rgb,min(t_.rgb/pow(t_.a,2.2),1.),t_.a);}}}`;
// a paint shader that works on its colour first marks where the stickers go with this line
export const HERE='//stickers go here';
// give a paint material a sticker layer; returns a function that shows a sheet (a canvas) or, with null, takes it off again
let live=null; // only the player's car wears stickers, so the sheet of the car before it can leave the graphics memory
export function decal(m){let tex=null;const u={value:null},obc=m.onBeforeCompile,mark='+stick';
  // the scenery's patch() copies a material's key once, so the key is wrapped again whenever stickers go on or come off
  const rekey=()=>{const k=m.customProgramCacheKey;if(k.stick)return;m.customProgramCacheKey=()=>k.call(m)+(u.value?mark:'|');m.customProgramCacheKey.stick=1};rekey();
  m.onBeforeCompile=(s,r)=>{obc.call(m,s,r);if(!u.value)return;s.uniforms.uStick=u;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D uStick;').replace(s.fragmentShader.includes(HERE)?HERE:'#include <map_fragment>',q=>q+'\n'+GLSL)};
  m.addEventListener('dispose',()=>tex?.dispose());
  return c=>{const had=!!u.value;tex?.dispose();tex=null;if(c){tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.premultiplyAlpha=true;tex.anisotropy=8;if(live!==u)live?.value?.dispose();live=u}u.value=tex;if(had!==!!tex){rekey();m.needsUpdate=true}}}
// what a look hides of the factory finish: a full side scheme replaces the stripes and number, a door sticker just the number
export const bareness=look=>!look?'':look.art?'art':look.door?'door':'';
// hook up a car's paint: returns the function that changes its stickers. repaint(bare) redraws the paint underneath when that has to change
export function sticky(paint,look,repaint){const show=decal(paint);let bare=bareness(look);show(look?look.draw():null);
  return l=>{const b=bareness(l);if(b!==bare){bare=b;repaint?.(b)}show(l?l.draw():null)}}
