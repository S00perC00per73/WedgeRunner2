// Game controllers, steering wheels and arcade panels: driving, menus and a set-up that learns any device by asking for each control
const KEY='sgp87.pads',cl=(v,a,b)=>v<a?a:v>b?b:v,$=q=>document.querySelector(q);
const B=i=>({t:'b',i}),A=(i,to)=>({t:'a',i,rest:0,to}),H=d=>({t:'h',i:9,d});
// ordinary controllers: the browser puts every button in a known place
const STD={l:[A(0,-1),B(14)],r:[A(0,1),B(15)],up:[A(1,-1),B(12)],down:[A(1,1),B(13)],gas:[B(7)],brake:[B(6)],hand:[B(0),B(5)],back:[B(2)],view:[B(3)],again:[B(8)],pause:[B(9)],ok:[B(0),B(9)],no:[B(1)]};
// anything else until it has been set up: a stick or wheel on the first axis, buttons in order
const RAW={l:[A(0,-1),H(6)],r:[A(0,1),H(2)],up:[A(1,-1),H(0)],down:[A(1,1),H(4)],gas:[B(0)],brake:[B(1)],hand:[B(2)],view:[B(3)],back:[B(4)],again:[B(8)],pause:[B(9)],ok:[B(0),B(9)],no:[B(1)]};
const WHEEL=/wheel|racing|driving force|\bg(25|27|29|920|923)\b|thrustmaster t|\bt(80|128|150|248|300|500|818)|fanatec|moza|simucube|simagic/i;
const ACTS=Object.keys(STD),MENU=['up','down','ok','no'];
// [control, what to ask, may be skipped]
const STEPS={
  wheel:[['l','Turn the wheel left, as far as you would in a tight corner, then bring it back to the middle'],['r','Now the same to the right, then back to the middle'],['gas','Press the accelerator all the way down, then let go'],['brake','Press the brake all the way down, then let go']],
  stick:[['l','Push the stick or press the button that steers left, then let go'],['r','Now the one that steers right'],['gas','Press the control for the accelerator, then let go'],['brake','Press the control for the brake, then let go']],
  extra:[['hand','Press a button for the handbrake',1],['view','Press a button to change the view',1],['back','Press a button to look behind',1],['up','Press or push up, for moving through menus',1],['down','Press or push down, for moving through menus',1],['ok','Press a button to choose things in menus',1],['no','Press a button to go back in menus',1],['pause','Press a button to leave the race',1]]};
const name=p=>p.id.replace(/\s*\(.*$/,'').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i,'').trim()||'Controller';
// eight-way switches sent as one number: -1 is up, then clockwise in steps of 2/7, and past 1 when let go
const hat=v=>{const k=(v+1)*3.5,r=Math.round(k);return v<1.05&&v>-1.05&&Math.abs(k-r)<.12?r:-1};
export class Pads{
  constructor(g){this.g=g;this.on=[];this.know=new Map();this.was={};this.st=null;this.hit=0;this.fake=0;this.S={sets:[],sens:1,dead:{wheel:.02,stick:.14},shake:true};try{const o=JSON.parse(localStorage.getItem(KEY));if(o){Object.assign(this.S,o);this.S.sets=(o.sets||[]).filter(s=>s.map&&s.ids)}}catch{}
    this.msg=document.createElement('p');this.msg.id='padmsg';this.msg.hidden=true;this.msg.setAttribute('role','status');document.body.append(this.msg);this.keys();this.panel();this.scan()}
  save(){try{localStorage.setItem(KEY,JSON.stringify(this.S))}catch{}}
  get driving(){return this.g.state==='race'||this.g.state==='count'||this.g.state==='fly'}
  say(t,s=5){this.msg.textContent=t;this.msg.hidden=false;clearTimeout(this.mt);this.mt=setTimeout(()=>this.msg.hidden=true,s*1e3)}
  // what is plugged in now; n tells two of the same kind apart
  scan(){let L=[];try{L=[...(navigator.getGamepads?.()||[])].filter(p=>p&&p.connected!==false);this.blocked=!navigator.getGamepads}catch{this.blocked=true}const cnt={};
    this.on=L.map(p=>{const n=cnt[p.id]=(cnt[p.id]??-1)+1;let k=this.know.get(p.index);if(!k||k.id!==p.id){k={id:p.id,first:[...p.axes],moved:[]};this.know.set(p.index,k);if(!k.told){k.told=1;this.fresh=p}}p.axes.forEach((v,i)=>{if(v!==k.first[i])k.moved[i]=1});const sets=this.S.sets.filter(s=>s.ids.includes(p.id));return{p,n,k,sets,set:sets[0]}});
    for(const[i,k]of this.know)if(!L.some(p=>p.index===i&&p.id===k.id)){this.know.delete(i);this.say(`${name(k)} disconnected`);this.redo=true}
    if(this.fresh){const d=this.on.find(d=>d.p===this.fresh);this.fresh=null;this.redo=true;if(d)this.say(d.set||d.p.mapping==='standard'?`${name(d.p)} connected`:`${name(d.p)} connected. In the menu, hold any button on it for two seconds to set it up`,8)}
    if(this.redo){this.redo=false;this.panel()}}
  kind(d,set=d.set){return set?set.kind:WHEEL.test(d.p.id)?'wheel':'stick'}
  // how far one control is pressed, 0 to 1
  val(d,b){const p=d.p;if(b.t==='b'){const q=p.buttons[b.i];return q?(q.value>.06?q.value:q.pressed?1:0):0}const v=p.axes[b.i];if(v===undefined)return 0;if(b.t==='h'){const h=hat(v);if(h<0)return 0;const e=Math.abs(h-b.d)%8;return Math.min(e,8-e)<=1?1:0}
    // pedals read 0, which looks half pressed, until they are first touched
    if(v===0&&Math.abs(b.rest)>.5&&!d.k.moved[b.i])return 0;return cl((v-b.rest)/(b.to-b.rest),0,1)}
  // everything the player is doing, from every device at once
  sense(){const o={};for(const a of ACTS)o[a]=0;o.steer=0;o.rate=0;
    // one board can carry both a joystick and a wheel, each with its own set-up
    for(const d of this.on)for(const set of d.sets.length?d.sets:[null]){const kind=this.kind(d,set),m={};let ana=0;for(const a of ACTS){let L;if(set){const b=set.map[a];L=b&&b.id===d.p.id&&b.n===d.n?[b]:[]}else L=d.p.mapping==='standard'?STD[a]:RAW[a];let v=0;for(const b of L){
          // without a known layout an axis may be a pedal resting at one end, so wait until it has been near the middle
          if(!set&&b.t==='a'&&d.p.mapping!=='standard'){const mid=d.k.mid||(d.k.mid=[]);if(d.k.moved[b.i]&&Math.abs(d.p.axes[b.i])<.3)mid[b.i]=1;if(!mid[b.i])continue}
          const w=this.val(d,b);if(w>v){v=w;if(a==='l'||a==='r')ana=b.t==='a'}}m[a]=v}
      if(set&&!set.map.ok)m.ok=m.gas;if(set&&!set.map.no)m.no=m.brake;
      let s=m.r-m.l;if(ana){const z=this.S.dead[kind],q=Math.max(0,(Math.abs(s)-z)/(1-z));s=Math.sign(s)*Math.min(1,(kind==='wheel'?q:Math.pow(q,1.5))*this.S.sens)}
      if(Math.abs(s)>Math.abs(o.steer)||(kind==='wheel'&&ana&&!o.steer)){o.steer=s;o.rate=ana?(kind==='wheel'?20:10):0}
      for(const k of['gas','brake'])m[k]=m[k]<.04?0:Math.min(1,(m[k]-.04)/.92);for(const a of ACTS)o[a]=Math.max(o[a],m[a]);if(ACTS.some(a=>m[a]>.5))this.last=d}
    return o}
  // the driving controls, on top of whatever the keyboard says
  read(I){const s=this.st;if(!s||this.wiz)return I;if(Math.abs(s.steer)>Math.abs(I.steer)||(!I.steer&&s.rate)){I.steer=s.steer;I.rate=s.rate}I.gas=Math.max(I.gas,s.gas);I.brake=Math.max(I.brake,s.brake);if(s.hand>.4)I.hand=1;return I}
  // once a frame, before the car moves
  poll(){this.scan();const g=this.g,t=performance.now();g.padBack=false;if(this.wiz){this.learn(t);this.st=null;this.hush=true;return}
    if(!this.on.length){this.st=null;return}const s=this.st=this.sense(),d={},w=this.was;for(const a of[...ACTS])d[a]=s[a]>(w[a]?.35:.6);
    // a button still held from the last screen does nothing on the next one
    if(this.drv!==this.driving||this.hush){this.drv=this.driving;this.hush=false;this.held={...d};this.quiet=t+350}for(const a in this.held)if(!d[a])delete this.held[a];const hit=a=>d[a]&&!w[a]&&!this.held?.[a]&&t>this.quiet;
    if(ACTS.some(a=>d[a]&&!w[a])&&g.snd.c?.state==='suspended')g.snd.c.resume().catch(()=>{});
    if(g.fly.on){if(hit('pause'))this.press('Escape');else if(ACTS.some(hit))g.fly.skip()}
    else if(this.driving){g.padBack=d.back;if(hit('view'))g.setView(g.view+1);if(hit('pause'))this.press('Escape');if(d.again&&!this.held?.again){if(!this.ag)this.ag=t;else if(t-this.ag>700){this.ag=0;this.held.again=1;g.start()}}else this.ag=0}
    else{for(const[a,x,y]of[['up',0,-1],['down',0,1],['l',-1,0],['r',1,0]]){if(!d[a]||this.held?.[a])continue;if(hit(a)){this.move(x,y);this.rep=t+420}else if(w[a]&&t>this.rep){this.move(x,y);this.rep=t+130}}
      if(hit('ok'))this.ok();else if(hit('no'))this.no();else if(hit('pause')&&g.state!=='menu')this.press('Escape');
      const raw=this.on.find(d=>!d.set&&d.p.mapping!=='standard'&&d.p.buttons.some(b=>b.pressed));if(!raw)this.hold=0;else if(!this.hold)this.hold=t;else if(t-this.hold>2000){this.hold=0;this.begin(this.kind(raw))}}
    this.was=d;this.meter(s)}
  press(code){dispatchEvent(new KeyboardEvent('keydown',{code,key:code,bubbles:true}));dispatchEvent(new KeyboardEvent('keyup',{code,key:code,bubbles:true}))}
  rumble(v){if(!this.S.shake||!this.last||!this.driving)return;const t=performance.now(),k=cl(v/14,0,1);if(k<.08||(t<this.hit&&k<=this.hk))return;this.hit=t+140;this.hk=k;try{this.last.p.vibrationActuator?.playEffect('dual-rumble',{duration:120+k*260,strongMagnitude:k,weakMagnitude:Math.min(1,k*.7+.15)})?.catch?.(()=>{})}catch{}}

  // ---- moving through menus ----
  // everything on screen that can be pressed, leaving out what is hidden, scrolled pages aside, or behind another page
  spots(){return[...document.querySelectorAll('button,input,select,a[href],[tabindex="0"]')].filter(e=>{if(e.disabled||e.closest('#hud'))return false;const r=e.getBoundingClientRect();if(r.width<2||r.height<2||getComputedStyle(e).visibility==='hidden')return false;const at=(q,n)=>{const u=document.elementFromPoint(cl(q.left+q.width/2,1,innerWidth-2),cl(q.top+q.height/2,1,innerHeight-2));return!!u&&n.contains(u)};if(at(r,e)||(e.id&&e.labels?.[0]&&at(r,e.labels[0])))return true;
      for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement)if(p.scrollHeight>p.clientHeight+2&&/auto|scroll/.test(getComputedStyle(p).overflowY)){const q=p.getBoundingClientRect(),y=r.top+r.height/2;return(y<q.top||y>q.bottom||y<0||y>innerHeight)&&at({left:q.left,width:q.width,top:Math.max(0,q.top),height:Math.min(innerHeight,q.bottom)-Math.max(0,q.top)},p)}return false})}
  focus(e){document.body.classList.add('padnav');e.focus({preventScroll:true});e.scrollIntoView({block:'nearest'})}
  first(L){return L.find(e=>e.hasAttribute('data-first'))||L.find(e=>e.id==='go')||L[0]}
  move(x,y){if(this.g.initials.on)return this.g.initials.turn(x||y);const L=this.spots(),c=document.activeElement;if(!L.length)return;if(!L.includes(c)||!document.body.classList.contains('padnav')){this.focus(L.includes(c)?c:this.first(L));return}
    if(x&&c.type==='range'){x>0?c.stepUp():c.stepDown();c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}));return}if(x&&c.tagName==='SELECT'){const i=c.selectedIndex+x;if(i>=0&&i<c.options.length){c.selectedIndex=i;c.dispatchEvent(new Event('change',{bubbles:true}))}return}
    const r=c.getBoundingClientRect(),gap=(a0,a1,b0,b1)=>Math.max(0,b0-a1,a0-b1);let best=null,bs=1e9;for(const e of L){if(e===c)continue;const q=e.getBoundingClientRect(),f=x?(x>0?q.left-r.right:r.left-q.right):(y>0?q.top-r.bottom:r.top-q.bottom);if(f<-3)continue;const o=x?gap(r.top,r.bottom,q.top,q.bottom):gap(r.left,r.right,q.left,q.right);if(x&&o>0)continue;const s=Math.max(f,0)+o*3+Math.abs(x?q.top-r.top:q.left-r.left)*.05;if(s<bs){bs=s;best=e}}
    this.focus(best||L[(L.indexOf(c)+(x+y)+L.length)%L.length])}
  ok(){if(this.g.initials.on)return this.g.initials.ok();const L=this.spots(),c=document.activeElement;if(!L.length)return;if(!L.includes(c)||!document.body.classList.contains('padnav'))this.focus(L.includes(c)?c:this.first(L));else if(c.type!=='range')c.click()}
  no(){if(this.g.initials.on)return this.g.initials.back();const L=this.spots();const b=L.find(e=>e.hasAttribute('data-back'))||L.find(e=>e.id==='back');if(b)b.click();else if(!$('#menu').hidden)this.g.hud.pages.back()}
  // arcade panels often act as a keyboard, so arrows, Enter and the usual first button and start keys work in menus too
  keys(){let solo=false;const nav=()=>document.body.classList.contains('padnav'),stop=e=>{e.preventDefault();e.stopImmediatePropagation()};
    addEventListener('keydown',e=>{if(this.wiz){stop(e);if(e.code==='Escape')this.end();else if(e.code==='Enter'&&!e.repeat)this.skip();return}
      if(!e.isTrusted&&e.code==='Escape')return;solo=e.code==='ControlLeft'&&!e.repeat;if(this.driving||'grab'in document.body.dataset||/^(text|search|email|number)$/.test(e.target.type||'')||e.metaKey||(e.ctrlKey&&e.code!=='ControlLeft'&&!/^Arrow/.test(e.code)))return;
      const a={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code];if(a){stop(e);this.move(...a)}else if(nav()&&/^(Enter|NumpadEnter|Space|Digit1)$/.test(e.code)&&this.spots().includes(document.activeElement)){stop(e);if(!e.repeat)this.ok()}},true);
    addEventListener('keyup',e=>{if(e.code==='ControlLeft'&&solo&&nav()&&!this.driving&&!this.wiz&&!('grab'in document.body.dataset))this.ok();solo=false},true);
    addEventListener('pointerdown',()=>{solo=false;document.body.classList.remove('padnav')},true)}

  // ---- set-up ----
  begin(kind){this.end();const steps=[...STEPS[kind],...STEPS.extra];this.wiz={kind,steps,i:0,map:{}};const s=this.box=document.createElement('section');s.id='padwiz';s.setAttribute('role','dialog');s.setAttribute('aria-label','Controller set-up');s.innerHTML='<h2></h2><p class="q" aria-live="polite"></p><p class="n"></p><div class="bar"><u></u></div><button type="button" class="s">Skip this one</button><button type="button" class="x">Cancel</button>';document.body.append(s);s.querySelector('.s').addEventListener('click',()=>this.skip());s.querySelector('.x').addEventListener('click',()=>this.end());s.querySelector('h2').textContent=kind==='wheel'?'Set up a steering wheel':'Set up a controller or arcade stick';this.ask()}
  end(){this.wiz=null;this.box?.remove();this.box=null;this.panel()}
  note(t){this.box.querySelector('.n').textContent=t}
  ask(){const w=this.wiz,t=performance.now();if(w.i>=w.steps.length)return this.finish();w.wait=t+300;w.rec=null;w.since=0;this.box.querySelector('.q').textContent=w.steps[w.i][1];this.note(this.on.length?`Step ${w.i+1} of ${w.steps.length}`:'Nothing found yet. Plug it in and press a button on it');this.box.querySelector('.bar u').style.width='0'}
  skip(){const w=this.wiz;if(!w)return;w.i++;this.ask()}
  finish(){const{map,kind}=this.wiz;if(!map.l||!map.r||!map.gas){this.end();this.say('Nothing was changed: it needs left, right and the accelerator',7);return}const ids=[...new Set(Object.values(map).map(b=>b.id))];this.S.sets=[...this.S.sets.filter(s=>s.kind!==kind||!s.ids.some(i=>ids.includes(i))),{kind,ids,map}];this.save();this.end();this.say('All set')}
  // watch every axis and button until one of them has been used and let go
  learn(t){const w=this.wiz;if(!this.on.length){w.wait=t+300;w.rec=null;w.since=0;this.note('Nothing found yet. Plug it in and press a button on it');return}
    if(t<w.wait)return;if(!w.rec){if(this.on.some(d=>d.p.buttons.some(b=>b.pressed)))return;w.rec=this.on.map(d=>({id:d.p.id,n:d.n,ax:d.p.axes.map((v,i)=>({v0:v,r1:null,lo:v,hi:v,v,still:t,new0:v===0&&!d.k.moved[i],hv:null})),bt:d.p.buttons.map(()=>0)}));w.since=t;this.note(`Step ${w.i+1} of ${w.steps.length}`)}
    const[act,,opt]=w.steps[w.i],turn=act==='l'||act==='r',need=turn&&w.kind==='wheel'?.12:.4;let got=null,show=0,busy=false;
    for(const d of this.on){const R=w.rec.find(r=>r.id===d.p.id&&r.n===d.n);if(!R){w.rec=null;return}
      d.p.axes.forEach((v,i)=>{const a=R.ax[i];if(!a)return;if(Math.abs(v-a.v)>.012){a.v=v;a.still=t}
        if(v>1.05||a.v0>1.05){a.hat=1;if(hat(v)>=0)a.hv=hat(v);if(v>1.05&&a.hv!==null&&!got)got={t:'h',i,d:a.hv};return}if(a.v0===0&&hat(v)>=0)a.hv=hat(v);
        // an axis that has never moved reads 0; if it leaps when first touched, where it leaps to is where it rests
        if(a.new0&&a.r1===null&&v!==0){a.r1=Math.abs(v)>.5?Math.sign(v):0;if(a.r1){a.lo=a.hi=v}}
        a.lo=Math.min(a.lo,v);a.hi=Math.max(a.hi,v);const ends=[a.v0];if(a.r1)ends.unshift(a.r1);
        for(const rest of ends){const to=Math.abs(a.hi-rest)>Math.abs(a.lo-rest)?a.hi:a.lo,far=Math.abs(to-rest);if(far<need)continue;busy=true;show=Math.max(show,Math.min(1,Math.abs(v-rest)/far));if(Math.abs(v-rest)<far*(turn?.35:.2)&&t-a.still>180&&!got)got={t:'a',i,rest:Math.abs(rest)<.1?0:rest,to}}});
      if(got&&!got.id){got.id=d.p.id;got.n=d.n}}
    // some pedals and triggers report both ways, and the axis is the finer of the two
    if(!got||(got.t==='a'&&opt&&!MENU.includes(act)))for(const d of this.on){const R=w.rec.find(r=>r.id===d.p.id&&r.n===d.n);d.p.buttons.forEach((b,i)=>{if(b.pressed){R.bt[i]=t;show=1}else if(R.bt[i]&&(opt||!busy)&&t-R.bt[i]>60)got={t:'b',i,id:d.p.id,n:d.n}})}
    this.box.querySelector('.bar u').style.width=Math.round(show*100)+'%';
    if(got){const same=(a,b)=>a.t===b.t&&a.id===b.id&&a.n===b.n&&a.i===b.i&&(a.t!=='h'||a.d===b.d)&&(a.t!=='a'||(a.to>a.rest)===(b.to>b.rest));if(!MENU.includes(act)&&Object.values(w.map).some(b=>same(b,got))){w.rec=null;w.wait=t+300;this.note('That one is already used. Try another');return}w.map[act]=got;w.i++;this.ask();return}
    if(busy||show)w.since=t;const left=(opt?9:45)-(t-w.since)/1e3;if(opt)this.note(`Step ${w.i+1} of ${w.steps.length}. Skipping in ${Math.max(1,Math.ceil(left))}`);if(left<=0)opt?this.skip():this.end()}

  // ---- the section on the options page ----
  panel(){let h=$('#padset');if(!h)return;const had=h.contains(document.activeElement)&&document.activeElement.dataset.p,S=this.S,ks=[...new Set(this.on.flatMap(d=>d.sets.length?d.sets.map(s=>s.kind):[this.kind(d)]))];if(!ks.length)ks.push('stick');h.textContent='';
    const add=(t,x,c)=>{const e=document.createElement(t);if(x)e.textContent=x;if(c)e.className=c;h.append(e);return e};add('h2','Controllers and wheels');
    if(this.blocked)add('p','This browser is not letting the game see controllers. Try Chrome or Edge.');else if(!this.on.length)add('p','None found. Plug one in and press any button on it.');
    else for(const d of this.on)add('p',`${name(d.p)}: ${d.set?'using your set-up':d.p.mapping==='standard'?'ready':'needs setting up'}`);
    if(this.on.some(d=>!d.set&&d.p.mapping==='standard'))add('p','Left stick or D-pad steers, right trigger goes, left trigger brakes. A is the handbrake, X looks behind, Y changes the view. Start leaves the race, and holding Back restarts it.','keys');
    const bar=add('div','','padbar');bar.innerHTML='<span>Steering</span><s class="m"><u></u></s><span>Accelerator</span><s><u></u></s><span>Brake</span><s><u></u></s>';this.bars=[...bar.querySelectorAll('u')];bar.hidden=!this.on.length;
    const btn=(p,t,f)=>{const b=add('button',t);b.type='button';b.dataset.p=p;b.addEventListener('click',f);return b};btn('w','Set up a steering wheel',()=>this.begin('wheel'));btn('s','Set up a controller or arcade stick',()=>this.begin('stick'));if(S.sets.length)btn('r','Forget my set-up',()=>{S.sets=[];this.save();this.scan();this.panel()});
    const sl=(p,t,v,a,b,f)=>{const l=add('label'),s=document.createElement('span'),i=document.createElement('input');s.textContent=t;Object.assign(i,{type:'range',min:a,max:b,step:p[0]==='z'?1:5});i.value=v;i.dataset.p=p;const o=document.createElement('b');o.textContent=v+'%';i.addEventListener('input',()=>{o.textContent=i.value+'%';f(+i.value);this.save()});l.append(s,i,o)};
    sl('v','Steering sensitivity',Math.round(S.sens*100),50,200,v=>S.sens=v/100);for(const k of ks)sl('z'+k,ks.length>1?`Dead zone, ${k}`:'Dead zone',Math.round(S.dead[k]*100),0,40,v=>S.dead[k]=v/100);const r=btn('q','',()=>{S.shake=!S.shake;this.save();lab()}),lab=()=>{r.textContent=`Rumble when you hit things: ${S.shake?'on':'off'}`};lab();
    if(had)h.querySelector(`[data-p="${had}"]`)?.focus({preventScroll:true})}
  meter(s){if(this.driving||!this.bars||!this.bars[0].isConnected)return;const[a,b,c]=this.bars,x=s.steer*50;a.style.marginLeft=50+Math.min(0,x)+'%';a.style.width=Math.abs(x)+'%';b.style.width=s.gas*100+'%';c.style.width=s.brake*100+'%';a.closest('.padbar').hidden=false}
}
