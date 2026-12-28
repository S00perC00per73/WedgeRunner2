// Three initials for a lap that makes a track's table, the way an arcade machine asks for them: turn to pick a letter, press to go on.
// Left and right (or up and down) turn the letter, so a steering wheel can do it too. Accelerate chooses, brake goes back.
import {CIRCUITS} from './world.js';
const $=q=>document.querySelector(q),KEY='sgp87.by',ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-',OK=/^(Enter|NumpadEnter|Space|ControlLeft|Digit1)$/,TURN={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1};
const ord=n=>n+(['','st','nd','rd'][n]||'th'),clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
export class Initials{
  constructor(g){this.g=g;this.wait=[];this.on=false;this.w=['A','A','A'];try{const s=localStorage.getItem(KEY);if(/^[A-Z0-9-]{3}$/.test(s))this.w=[...s]}catch{}
    const e=this.e=document.createElement('section');e.id='initials';e.hidden=true;e.setAttribute('role','dialog');e.setAttribute('aria-labelledby','inh');document.body.append(e);
    e.addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;b.blur();const d=b.dataset;if(d.turn){this.i=+d.i;this.turn(+d.turn)}else if(d.i){this.i=+d.i;this.draw()}else if(d.do==='save')this.save();else this.close()});
    addEventListener('keydown',v=>this.key(v),true);addEventListener('keyup',v=>this.down?.delete(v.code),true)}
  // a lap that made the table; asked about when the race is over, or on the way back to the menu
  add(c,t){this.wait.push({c,t})}
  ask(){if(this.on)return;const B=this.g.tour.book,L=this.wait=this.wait.filter(q=>B.top(q.c).some(l=>l.t===q.t&&!l.by));if(!L.length)return;const at=q=>B.top(q.c).findIndex(l=>l.t===q.t)+1,q=L.reduce((a,b)=>at(b)<=at(a)?b:a),n=at(q);
    this.i=0;this.on=true;this.since=performance.now();this.down=new Set();document.body.dataset.grab='';this.head=[n===1?'Fastest lap!':`${ord(n)} fastest lap`,`${CIRCUITS[q.c].name}, ${clock(q.t)}`];this.e.hidden=false;this.draw()}
  close(){this.on=false;this.wait=[];this.e.hidden=true;delete document.body.dataset.grab;if(this.g.state==='menu')this.g.hud.sync()}
  save(){const s=this.w.join('');try{localStorage.setItem(KEY,s)}catch{}this.g.tour.book.sign(this.wait,s);this.close()}
  turn(d){if(this.i>2)this.i=2;const n=ABC.length;this.w[this.i]=ABC[(ABC.indexOf(this.w[this.i])+d+n)%n];this.g.snd.beep(520,.05,.12);this.draw()}
  // the button that finished the race must not also choose a letter
  ok(){if(performance.now()-this.since<500)return;this.g.snd.beep(780,.09,.2);if(this.i>=2)this.save();else{this.i++;this.draw()}}
  back(){if(performance.now()-this.since<500)return;if(this.i>0){this.i--;this.draw()}else this.close()}
  key(e){if(!this.on)return;if(e.ctrlKey&&e.code!=='ControlLeft'||e.metaKey||e.altKey&&e.code!=='AltLeft')return;e.preventDefault();e.stopImmediatePropagation();
    // keys still held down from driving, or pressed just as the line is crossed, do nothing until they have been let go
    if(e.repeat&&!this.down.has(e.code)||performance.now()-this.since<500&&e.code!=='Escape')return;this.down.add(e.code);const L=/^Key([A-Z])$/.exec(e.code);
    if(TURN[e.code])this.turn(TURN[e.code]);else if(e.repeat)return;else if(e.code==='Escape')this.close();else if(e.code==='Backspace')this.back();else if(OK.test(e.code))this.ok();else if(L||/^Digit[02-9]$/.test(e.code)){if(this.i>2)return;this.w[this.i]=L?L[1]:e.code.slice(5);this.i++;this.draw()}}
  draw(){this.e.innerHTML=`<div><h2 id="inh">${this.head[0]}</h2><p>${this.head[1]}</p><div class="abc">${this.w.map((c,i)=>`<div class="${i===this.i?'at':''}"><button type="button" data-turn="-1" data-i="${i}" aria-label="Letter ${i+1}: previous">▲</button><button type="button" class="let" data-i="${i}" aria-label="Letter ${i+1}: ${c}">${c}</button><button type="button" data-turn="1" data-i="${i}" aria-label="Letter ${i+1}: next">▼</button></div>`).join('')}</div><p>Turn left or right to change the letter. Accelerate or Enter to choose it.</p><div class="row"><button type="button" data-do="save" class="${this.i>2?'at':''}">Save</button><button type="button" data-do="skip">Skip</button></div></div>`}
}
