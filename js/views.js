// Camera views. The player steps through these with the View button, C, or a gamepad, or picks one with keys 1 to 5.
import * as THREE from 'three';
const cl=(v,a,b)=>v<a?a:v>b?b:v,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const VIEWS=[{id:'near',name:'Close chase'},{id:'far',name:'Far chase'},{id:'seat',name:'Driver’s seat'},{id:'bonnet',name:'Bonnet'},{id:'bumper',name:'Bumper'}];
const KEY='sgp87.view';
export const savedView=()=>{try{const i=VIEWS.findIndex(v=>v.id===localStorage.getItem(KEY));return i<0?0:i}catch{return 0}};
export const saveView=i=>{try{localStorage.setItem(KEY,VIEWS[i].id)}catch{}};
export class Rig{
  constructor(cam){this.cam=cam;this.shake=0;this.t=0}
  // show the cabin, and hide the driver's own head and body, only while sitting in it
  cabin(car,on){const u=car.userData;if(u.inside===on)return;u.inside=on;u.crew?.inside(on);for(const m of u.driver||[])m.visible=!on;if(u.cabin)u.cabin.visible=on;if(u.glass)u.glass.material=on?u.glassIn:u.glassOut}
  // m: the car being followed, T: track, view: index, back: looking behind
  update(m,T,view,back,dt,snap){const c=this.cam,id=VIEWS[view].id,sp=m.speed,s=Math.sin(m.yaw),k=Math.cos(m.yaw),r=back?-1:1;this.t+=dt;this.cabin(m.car,id==='seat'&&!back);
    const near=id==='seat'?.05:.15;if(c.near!==near)c.near=near;c.up.set(0,1,0);
    // a point in the car's own space: a forward, b right, h up, following pitch and roll
    const at=(a,b,h)=>new THREE.Vector3(-b,h,a).applyMatrix4(m.car.userData.shell.matrixWorld);
    if(id==='seat'&&!back){
      // put the car where it is on this frame first: a frame old, it leaves the driver's head metres behind at speed
      m.pose(T);const e=m.car.userData.eye,l=cl((m.w||0)*sp*.0012,-.03,.03),p=at(e[2],-e[0]-l,e[1]),q=at(e[2]+10,-e[0]+m.steer*.7,e[1]-.55);c.position.copy(p);c.up.copy(at(0,0,1).sub(at(0,0,0)));c.lookAt(q);c.fov=68}
    else if(id==='seat'||id==='bonnet'||id==='bumper'){const low=id==='bumper',a=back?-(m.hl+.05):low?m.hl+.02:.75,h=back?.95:low?.42:m.car.userData.eye[1]-.02;const x=m.p.x+s*a,z=m.p.z+k*a,ax=m.p.x+s*12*r,az=m.p.z+k*12*r;c.position.set(x,m.p.y+h,z);c.lookAt(ax,m.p.y+h-.10+(T.h(ax,az,m.idx)-m.p.y+(m.air||0)*.6)*.9,az);c.fov=(low?74:70)+sp*.16}
    else{const vy=sp>4?Math.atan2(m.vx,m.vz):m.yaw;let e=wrap(vy-m.yaw);if(Math.abs(e)>1.6)e=0;const a=m.yaw+e*.45;if(this.cy===undefined||snap)this.cy=a;this.cy+=wrap(a-this.cy)*(1-Math.exp(-7*dt));const yaw=this.cy+(back?Math.PI:0),fx=Math.sin(yaw),fz=Math.cos(yaw),far=id==='far';
      {const D=(far?7.2:5.3)+sp*.012,H=(far?2.35:1.72)-(m.air||0)*.7,x=m.p.x-fx*D,z=m.p.z-fz*D;c.position.set(x,Math.max(T.h(x,z,m.idx)+.9,m.p.y+H),z);const ty=T.h(m.p.x+fx*9,m.p.z+fz*9,m.idx);c.lookAt(m.p.x+fx*6,(m.p.y-(m.air||0)*.5+ty)/2+1.02,m.p.z+fz*6);c.fov=58+sp*.30;
        // stay out of the buildings
        const n=T.near(c.position.x,c.position.z,m.idx,24),sg=Math.sign(n.d)||1,o=Math.abs(n.d)-T.wl[sg][n.i]+.35;if(o>0){c.position.x+=T.tz[n.i]*sg*o;c.position.z-=T.tx[n.i]*sg*o}}}
    // slow enough to read as a sway at 30 frames a second: anything quicker flips on every frame and looks like jitter
    if(this.shake>.004){const t=this.t*60,g=id==='seat'?.35:1;c.position.x+=Math.sin(t*.55)*this.shake*.09*g;c.position.y+=Math.sin(t*.71+1)*this.shake*.07*g;c.rotateZ(Math.sin(t*.62)*this.shake*.028*g);this.shake*=Math.exp(-6*dt)}
    c.updateProjectionMatrix()}
}
