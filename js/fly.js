// The helicopter shot before a race: hovers high over the grid, zooms in, then swoops down to exactly where the driving camera sits. Any key, button or click skips it.
import * as THREE from 'three';
const $=q=>document.querySelector(q),calm=matchMedia('(prefers-reduced-motion: reduce)'),mix=(a,b,f)=>a+(b-a)*f,ease=u=>u*u*u*(u*(u*6-15)+10),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const HOVER=2.6,DIVE=3.4,HIGH=46,WIDE=27,FROM=2.35; // seconds, seconds, metres up, metres out, and how far round from straight behind the car
const PASS=/^(Tab|F\d+|Meta\w*|OS\w*|Alt\w*|Shift\w*|Control\w*|CapsLock|NumLock|ScrollLock|PrintScreen|ContextMenu|Audio\w*|Media\w*|Volume\w*|Launch\w*|Browser\w*|)$/;
export class Fly{
  constructor(g){this.g=g;this.t=0;this.at=new THREE.Vector3();this.f=new THREE.Vector3();const e=this.el=document.createElement('section');e.id='fly';e.hidden=true;e.innerHTML='<h2></h2><p></p><small>Press any key or button to skip</small>';document.body.append(e);
    addEventListener('pointerdown',v=>{if(this.on&&v.button===0)this.skip()})}
  get on(){return this.g.state==='fly'}
  // false when the player's computer asks for less movement: the race then starts straight away
  begin(title,line){if(calm.matches)return false;const g=this.g;this.t=0;g.state='fly';this.el.querySelector('h2').textContent=title;this.el.querySelector('p').textContent=line;this.el.hidden=false;$('#hud').hidden=true;g.post.first=true;this.step(0);return true}
  step(dt){this.t+=dt;if(this.t>=HOVER+DIVE)return this.skip();this.pose();this.g.snd.rotor(1-.75*this.u)}
  pose(){const g=this.g,m=g.me,c=g.cam,P=c.position,t=this.t;
    // where the driving camera will be. The views from inside the car finish at the close chase, then cut
    g.rig.shake=0;g.rig.update(m,g.W.T,g.view===1?1:0,false,0,true);c.getWorldDirection(this.f);const x=P.x-m.p.x,y=P.y-m.p.y,z=P.z-m.p.z,r=Math.hypot(x,z),b=wrap(Math.atan2(x,z)-m.yaw-Math.PI),fov=c.fov;
    const u=this.u=ease(Math.max(0,Math.min(1,(t-HOVER)/DIVE))),k=1-u,side=m.d>0?-1:1,low=g.W.night?.72:1,sw=k*.7,[HI,WI,FR]=g.W.C.fly||[HIGH,WIDE,FROM]; // a circuit between tall buildings has its own, along the street
    // it hovers over the far side of the road from the car, so roofs don't hide it, and lower at night, where little shows from high up
    // round to the back of the car early in the dive, so that the last part comes straight down the street between the buildings
    const a=m.yaw+Math.PI+b+(FR-.09*t)*side*Math.pow(k,1.9),R=mix(r,WI*low,k),h=mix(y,HI*low,k);
    this.at.set(m.p.x,m.p.y+.5,m.p.z).lerp(this.f.multiplyScalar(11).add(P),u*u);
    P.set(m.p.x+Math.sin(a)*R+Math.sin(t*1.3)*sw,m.p.y+h+Math.sin(t*.9+1)*sw,m.p.z+Math.cos(a)*R+Math.cos(t*1.1)*sw);c.up.set(0,1,0);c.lookAt(this.at);c.fov=mix(fov,mix(50,34,ease(Math.min(1,t/(HOVER+.6)))),k);c.updateProjectionMatrix()}
  skip(){if(!this.on)return;this.stop();const g=this.g;g.count();g.post.first=true;g.chase(0,true)}
  stop(){this.el.hidden=true;$('#hud').hidden=false;this.g.snd.rotor(0);this.g.fr=[]}
  // true when the key was only for skipping and should do nothing else. Esc, sound and music keep their usual jobs
  key(e){const N=this.g.binds;if(PASS.test(e.code))return true;if(e.code==='Escape'||N.is(e,'mute')||N.is(e,'tune'))return false;if(!e.repeat)this.skip();return true}
}
