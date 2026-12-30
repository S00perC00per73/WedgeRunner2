// Which keys do what, and the options page where they can be changed.
import {QUALITY} from './game.js';
const $=q=>document.querySelector(q),KEY='sgp87.keys';
// [action, name on the page, first key, second key]. Driving actions are the letters the game reads from its key state.
export const ACTIONS=[['u','Accelerate','ArrowUp','KeyW'],['d','Brake and reverse','ArrowDown','KeyS'],['l','Steer left','ArrowLeft','KeyA'],['r','Steer right','ArrowRight','KeyD'],['h','Handbrake','Space',''],['b','Look behind','KeyB',''],['view','Change view','KeyC',''],['again','Restart','KeyR',''],['mute','All sound on or off','KeyM',''],['tune','Music on or off','KeyN','']];
const DRIVE='udlrhb',FIXED=/^(Escape|Enter|NumpadEnter|Tab|F\d+|Meta\w*|OS\w*)$/;
const NAMES={ArrowUp:'Up arrow',ArrowDown:'Down arrow',ArrowLeft:'Left arrow',ArrowRight:'Right arrow',ShiftLeft:'Left shift',ShiftRight:'Right shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Alt',AltRight:'Alt Gr',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',Backslash:'#',IntlBackslash:'\\'};
export const keyName=c=>!c?'None':NAMES[c]||c.replace(/^(Key|Digit)/,'').replace(/^Numpad(.+)/,'Keypad $1').replace(/([a-z])([A-Z])/g,'$1 $2');
export class Keys{
  constructor(){this.map={};this.set=this.fresh();try{const o=JSON.parse(localStorage.getItem(KEY));for(const[a]of ACTIONS)if(Array.isArray(o?.[a]))this.set[a]=[0,1].map(i=>typeof o[a][i]==='string'&&!FIXED.test(o[a][i])?o[a][i]:'')}catch{}this.remap()}
  fresh(){return Object.fromEntries(ACTIONS.map(([a,,p,q])=>[a,[p,q]]))}
  // map is one object for the life of the game: key code to driving action
  remap(){for(const k in this.map)delete this.map[k];for(const a of DRIVE)for(const c of this.set[a])if(c)this.map[c]=a}
  is(e,a){return this.set[a].includes(e.code)}
  used(c){return Object.values(this.set).some(a=>a.includes(c))}
  save(){this.remap();try{localStorage.setItem(KEY,JSON.stringify(this.set))}catch{}}
  // a key does one job only, so giving it a new one takes it off the old one
  put(a,i,c){if(FIXED.test(c))return false;for(const k in this.set)this.set[k]=this.set[k].map(q=>q===c?'':q);this.set[a][i]=c;this.save();return true}
  reset(){this.set=this.fresh();this.save()}}
export class Options{
  constructor(g){this.g=g;this.k=g.binds;this.wait=null;const o=$('#options');
    addEventListener('keydown',e=>{if(!this.open)return;if(e.code==='Tab'&&!this.wait)return;if(!this.wait){if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();this.close()}else e.stopImmediatePropagation();return}
      e.preventDefault();e.stopImmediatePropagation();const[a,i]=this.wait;if(e.code!=='Escape'&&!this.k.put(a,i,e.code)){this.note(`${keyName(e.code)} can't be used. Press another key, or Esc to keep the old one.`);return}this.wait=null;this.draw();this.focus(a,i)},true);
    o.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.a){this.wait=[b.dataset.a,+b.dataset.i];this.draw();this.focus(...this.wait)}else if(b.id==='okeys'){this.wait=null;this.k.reset();this.draw()}else if(b.id==='osound'){this.g.snd.quiet=!this.g.snd.quiet;this.g.snd.hush();this.draw()}else if(b.id==='omusic'){this.g.music.next();this.draw()}else if(b.dataset.q){this.g.setQuality(+b.dataset.q);this.draw();$(`#oq [data-q="${b.dataset.q}"]`).focus()}else if(b.id==='odone')this.close()});}
  get open(){return!$('#options').hidden}
  show(){this.wait=null;$('#menu').hidden=true;$('#options').hidden=false;this.draw();$('#odone').focus({focusVisible:false})}
  close(){this.wait=null;this.grab();$('#options').hidden=true;$('#menu').hidden=false;$('#opt')?.focus({focusVisible:false})}
  focus(a,i){$(`#options [data-a="${a}"][data-i="${i}"]`)?.focus()}
  note(s){$('#onote').textContent=s}
  // tells the controller code to leave the keys alone while one is being chosen
  grab(){if(this.wait)document.body.dataset.grab='';else delete document.body.dataset.grab}
  draw(){this.grab();$('#olist').innerHTML=ACTIONS.map(([a,n])=>`<div><span>${n}</span>${[0,1].map(i=>{const w=this.wait&&this.wait[0]===a&&this.wait[1]===i;return`<button data-a="${a}" data-i="${i}" class="${w?'wait':this.k.set[a][i]?'':'none'}" aria-label="${n}, ${i?'second':'first'} key: ${w?'press a key':keyName(this.k.set[a][i])}">${w?'Press a key':keyName(this.k.set[a][i])}</button>`}).join('')}</div>`).join('');
    const lost=ACTIONS.filter(([a])=>!this.k.set[a].some(Boolean)).map(a=>a[1].toLowerCase());this.note(this.wait?'Press the key you want, or Esc to keep the old one.':lost.length?`No key set for: ${lost.join(', ')}.`:'Choose a key to change it.');$('#oq').innerHTML=QUALITY.map((q,i)=>`<button type="button" data-q="${i}" aria-pressed="${i===this.g.quality}">${q[0]}</button>`).join('');$('#oqn').textContent=QUALITY[this.g.quality][2];$('#osound').textContent=this.g.snd.quiet?'All sound is off':'All sound is on';$('#omusic').textContent='Music is '+this.g.music.name;$('#osound').setAttribute('aria-pressed',!this.g.snd.quiet)}
}
