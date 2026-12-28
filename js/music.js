// The Wedge Runner theme, reworked: one mix for the title screen and menu, three for the races. bake/theme.py makes the files.
import {TOURS} from './tours.js';
const KEY='sgp87.music',$=q=>document.querySelector(q),EURO=TOURS.find(t=>t.id==='europe')?.stops||[];
// loop points and beat in seconds, as printed by bake/theme.py. first: where the tune itself comes in
const MIX={title:{start:12.2449,end:61.22449,beat:.612245},uk:{start:7.89472,end:71.05263,beat:.394737},night:{start:7.5,end:67.5,beat:.375},europe:{start:7.69229,end:69.23075,beat:.384615}};
for(const m of Object.values(MIX))m.first=m.start-m.beat*4;
export const LEVEL=[['on',1],['quiet',.42],['off',0]];
// how loud and how muffled the music is at each moment of the game
const MOOD={title:[.46,18000],menu:[.27,1500],race:[.34,18000],over:[.24,900],paused:[.12,700]},LAST=1.0595;
export class Music{
  constructor(g){this.g=g;this.level=0;try{const i=LEVEL.findIndex(l=>l[0]===localStorage.getItem(KEY));if(i>0)this.level=i}catch{}this.raw={};this.dec={};
    // browsers keep a page silent until it is clicked or a key is pressed
    const wake=()=>{if(this.silent)return;g.snd.start()};for(const k of['pointerdown','keydown'])addEventListener(k,wake,{capture:true});
    document.addEventListener('visibilitychange',()=>{const c=g.snd.c;if(!c)return;if(document.hidden)c.suspend().catch(()=>{});else c.resume().catch(()=>{})})}
  get silent(){return !LEVEL[this.level][1]||!!this.g.snd.quiet}
  get name(){return LEVEL[this.level][0]}
  get playing(){return!!this.now&&this.g.snd.c?.state==='running'&&!this.silent}
  next(){this.set((this.level+1)%LEVEL.length)}
  toggle(){const l=this.level;this.set(l===2?this.back||0:2);if(l!==2)this.back=l}
  set(i){this.level=i;try{localStorage.setItem(KEY,LEVEL[this.level][0])}catch{}if(!this.silent)this.g.snd.start()}
  // the graph: each mix has its own fader, then one filter and one volume for all of them, then a dip for crashes
  wire(){const c=this.g.snd.c;if(!c||this.c===c)return!!c;this.c=c;const f=this.f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=18000;f.Q.value=.5;this.v=c.createGain();this.v.gain.value=0;this.d=c.createGain();f.connect(this.v).connect(this.d).connect(c.destination);return true}
  mixFor(id){return this.g.W?.night&&this.g.circuit===id?'night':EURO.includes(id)?'europe':'uk'}
  // fetched and unpacked ahead of time, so that a race starts with its music
  get(k){return this.dec[k]||(this.dec[k]=(async()=>{const r=await fetch(`music/${k}.mp3`);if(!r.ok)throw Error(`music/${k}.mp3: ${r.status}`);return this.c.decodeAudioData(await r.arrayBuffer())})().catch(e=>{console.warn('No music:',e.message);return null}))}
  // only the title music and one race mix are kept unpacked
  tidy(k){for(const q in this.dec)if(q!=='title'&&q!==k)delete this.dec[q]}
  // lead: seconds until the tune should come in, for a countdown. Whole beats of the opening are skipped to fit.
  async play(k,lead){const c=this.c,id=this.id=(this.id||0)+1,t0=c.currentTime;this.want=k;const b=await this.get(k);if(id!==this.id||!b)return;const m=MIX[k],t=c.currentTime;let at=t+.03,from=0;
    if(lead!==undefined){const left=lead-(t-t0)-.03,n=Math.floor(left/m.beat);if(n>=0){at=t+.03+left-n*m.beat;from=Math.max(0,m.first-n*m.beat)}else from=m.first-left}
    this.stop(lead===undefined?1.2:.12);const s=c.createBufferSource(),q=c.createGain();s.buffer=b;s.loop=true;s.loopStart=m.start;s.loopEnd=m.end;s.connect(q).connect(this.f);q.gain.setValueAtTime(0,at);q.gain.linearRampToValueAtTime(1,at+.012);s.start(at,from);this.now={k,s,q,m,at,from}}
  stop(d=.4){const o=this.now;this.now=null;if(!o)return;const t=this.c.currentTime;o.q.gain.cancelScheduledValues(t);o.q.gain.setValueAtTime(o.q.gain.value,t);o.q.gain.linearRampToValueAtTime(0,t+d);o.s.stop(t+d+.05)}
  // beats since the title music began, for things that move in time with it
  get beat(){const o=this.now;return o&&o.k==='title'?Math.max(0,this.c.currentTime-o.at+o.from)/o.m.beat:null}
  // a race or a restart: the old music stops now, and tick() times the new one so that the tune lands as the lights go out
  race(){if(this.c)this.stop(.15);this.id=(this.id||0)+1;this.want=null;this.fast=false}
  // a knock takes the music down for a moment
  dip(v){if(!this.d||v<2)return;const g=this.d.gain,t=this.c.currentTime;if(t<(this.dt||0))return;this.dt=t+.25;g.cancelScheduledValues(t);g.setTargetAtTime(Math.max(.3,1-v*.07),t,.015);g.setTargetAtTime(1,t+.18,.45)}
  // called every frame: puts on whatever suits what is happening. paused: the race is waiting for the player to come back
  tick(title,paused){if(!this.wire())return;const g=this.g,c=this.c;if(this.silent){if(this.was!=='off'){this.was='off';this.v.gain.setTargetAtTime(0,c.currentTime,.04)}return}
    const s=title?'title':g.state,race=s==='count'||s==='race'||s==='done',m=title?'title':!race?'menu':paused?'paused':s==='done'||g.tour.out?'over':'race',k=race?this.mixFor(g.circuit):'title';
    // the first moments of a countdown can stutter, so its clock is only trusted after them
    if(paused&&s==='count'){if(this.want)this.race();return}
    if(this.want!==k){if(s!=='count')this.play(k);else if(g.cd<3.35)this.play(k,g.cd)}
    if(!race&&!title){const n=this.mixFor(g.circuit);if(this.near!==n){this.near=n;this.tidy(n);this.get(n)}}
    const last=race&&!g.solo&&s==='race'&&g.me.lap>1&&g.me.lap===g.W.C.laps;if(last!==!!this.fast&&this.now&&this.now.k===k){this.fast=last;this.now.s.playbackRate.setTargetAtTime(last?LAST:1,c.currentTime,.12)}
    const key=m+this.level;if(key!==this.was){const t=c.currentTime,slow=this.was===undefined||this.was==='off'||m==='race'?.05:.35;this.was=key;this.v.gain.setTargetAtTime(MOOD[m][0]*LEVEL[this.level][1],t,slow);this.f.frequency.setTargetAtTime(MOOD[m][1],t,slow)}}
}
