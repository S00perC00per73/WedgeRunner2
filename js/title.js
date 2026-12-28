// The title screen: shows the opening scene and the logo until any key, button or tap, then hands over to the start menu.
import {TitleScene,WINK} from './titlescene.js';
import {WIDE,TALL,svg} from './logo.js';
import {VERSION} from './version.js';
const calm=matchMedia('(prefers-reduced-motion: reduce)'),med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];
// links that ask for a circuit, a car or a screenshot go straight there
export const wanted=Q=>Q.get('title')!=='0'&&!['shot','c','ghost','tour','car'].some(k=>Q.has(k));
// keys that belong to the browser or the computer rather than the game
const NOT=/^(Tab|F\d+|Meta\w*|OS\w*|Alt\w*|Shift\w*|ControlRight|CapsLock|NumLock|ScrollLock|PrintScreen|ContextMenu|Audio\w*|Media\w*|Volume\w*|Launch\w*|Browser\w*|Fn\w*|Power|Sleep|WakeUp|Unidentified|)$/;
export class Title{
  constructor(g){this.g=g;this.beat=0;const e=this.el=document.createElement('section');e.id='title';e.setAttribute('aria-label','Title screen');e.innerHTML=`<h1 aria-label="Wedge Runner 2: Back on the Road"><span class="wide"><i class="glow"></i>${svg(WIDE,'w')}</span><span class="tall"><i class="glow"></i>${svg(TALL,'t')}</span></h1><button id="tgo" type="button" data-first>Press any button</button><small id="ver">Version ${VERSION}</small><i class="out"></i>`;document.body.append(e)}
  // resolves when the player starts
  async run(){const g=this.g,S=this.S=new TitleScene(g.r);this.fit=()=>this.size();addEventListener('resize',this.fit);this.k=1;this.ms=g.level>5?0:4;this.size();
    S.step(1/60);if(calm.matches)S.t=0;this.at=-1;this.hush();this.listen();const done=new Promise(r=>this.done=r);let last=0,n=0;this.age=calm.matches?9:0;this.dts=[];
    g.r.setAnimationLoop(t=>{const raw=last?(t-last)/1000:1/60,dt=Math.min(.05,raw);last=t;if(n++===1){document.querySelector('#load').hidden=true;this.el.classList.add('on')}if(this.over)return;this.age+=dt;if(this.at>=0)this.at+=dt;this.pads();this.pace(raw);g.music.tick(true);this.time(dt);this.draw(dt);
      if(this.at>=0){g.snd.update({o:{model:'roadster'},rpm:Math.min(1,.45+this.at*.45),I:{gas:1},slip:this.at<.7?3.4:0,speed:20+this.at*20,hit:0},true);if(this.at>1.35)this.finish()}});await done}
  // the picture keeps time with the music, or with a clock of the same speed when there is none
  time(dt){if(calm.matches||this.at>=0){this.shot='poster';return}const S=this.S,m=this.g.music.beat,b=m??this.beat+dt/.612245;if(m!==null&&b<this.beat-1&&this.beat>.5)this.age=Math.max(this.age,2.6);const bar=Math.floor(b/4),new_=bar!==this.bar;this.beat=b;this.bar=bar;const[k,u]=TitleScene.shot(b/4);if(this.shot!==k){if(this.shot)this.g.post.first=true;this.shot=k}this.u=u;
    S.hello=k==='poster'&&bar>3&&u>.2&&u<.8;if(new_){if(k==='poster'&&bar%4===3)S.wink=WINK;if(bar%4===0&&bar){this.el.classList.remove('shine');void this.el.offsetWidth;this.el.classList.add('shine')}}
    const f=b%1,on=bar<4?.35:.8;for(const e of this.el.querySelectorAll('.glow'))e.style.opacity=(.25+on*Math.exp(-f*3.2)).toFixed(3)}
  // browsers hold back all sound until something is pressed, so on such a visit the first press brings in the music and the second starts the game
  hush(){const g=this.g;if(!g.music.silent)g.snd.start();this.locked=g.snd.c?.state==='suspended';if(this.locked){const c=g.snd.c;this.ask('Press any button for music');c.addEventListener('statechange',()=>{if(c.state==='running'&&this.locked){this.locked=false;this.ask('Press any button')}})}}
  ask(s){this.el.querySelector('#tgo').textContent=s}
  press(){if(this.at>=0||this.over||!this.el.classList.contains('on'))return;const c=this.g.snd.c;if(!this.locked||this.waking){if(!this.waking)this.start();return}this.waking=true;c.resume().catch(()=>{});
    // some buttons don't count as a press to the browser. Then there is nothing to wait for
    setTimeout(()=>{this.waking=false;if(c.state!=='running')this.start()},350)}
  draw(dt){const g=this.g,S=this.S;S.step(calm.matches&&this.at<0?0:dt,this.at);S.look(g.cam,this.age/2.6,calm.matches,this.shot,this.u);g.post.first=true;g.post.render(S,g.cam,{time:S.t})}
  size(){const g=this.g,w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,1.5)*this.k;g.r.setPixelRatio(Math.min(devicePixelRatio,1.5));g.r.setSize(w,h);g.cam.aspect=w/h;g.post.ao=false;g.post.lean=3;g.post.aa(this.ms);g.post.size(Math.round(w*d),Math.round(h*d))}
  // slower machines: first the edge smoothing goes, then some sharpness
  pace(dt){const D=this.dts;if(document.hidden||this.age<1.2||this.at>=0)return;D.push(dt);if(D.length<40)return;const m=med(D);D.length=0;if(m<.0215||(this.ms===0&&this.k<=.56))return;if(this.ms>2)this.ms=2;else if(this.ms)this.ms=0;else this.k-=m>.03?.2:.12;this.size()}
  // everything the keyboard sends stays here until the start menu is up. After that it must all get through, whatever the first key is and wherever it is pressed
  listen(){const g=this.g,eat=e=>{if(e.type==='keydown'&&NOT.test(e.code))return;e.stopImmediatePropagation()};let ctrl=false;
    this.key=e=>{if(g.state!=='boot'){this.deaf();return}if(e.type==='keyup'){if(e.code==='ControlLeft'&&ctrl)this.press();ctrl=false;return}
      ctrl=e.code==='ControlLeft'&&!e.repeat;eat(e);if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!NOT.test(e.code)){e.preventDefault();this.press()}};
    for(const k of['keydown','keyup'])addEventListener(k,this.key,true);this.el.addEventListener('click',()=>this.press())}
  deaf(){for(const k of['keydown','keyup'])removeEventListener(k,this.key,true)}
  // any button on any pad, wheel or arcade board, once it has been seen let go
  pads(){const P=this.g.pads;P.scan();for(const d of P.on){const w=this.seen||(this.seen=new Map()),id=d.p.index,now=d.p.buttons.map(b=>b.pressed),old=w.get(id);w.set(id,now);if(old&&now.some((v,i)=>v&&old[i]===false))this.press()}}
  start(){if(this.at>=0||this.over)return;this.at=0;this.g.post.first=true;this.el.classList.add('go');this.g.snd.start();this.g.snd.beep(880,.25,.25)}
  finish(){this.over=true;const g=this.g,l=document.querySelector('#load');g.r.setAnimationLoop(null);l.hidden=false;removeEventListener('resize',this.fit);if(g.snd.c)g.snd.update({o:{model:'roadster'},rpm:.2,slip:0,speed:0,hit:0},false);this.S.dispose();this.el.remove();g.grip.take();document.body.classList.remove('padnav');g.post.first=true;g.cam.fov=60;g.resize();this.done()}
}
