// The menus, one question a page: which tour, what to do in it, which track, which car. The garage has its own page.
import {CIRCUITS} from './world.js';
import {MODELS} from './cars.js';
import {TOURS,PARTS,COST,PASS,MEDALS,priceOf,tuned,level,stopOf,medalTimes,fineOf} from './tours.js';
const $=q=>document.querySelector(q),has=c=>!!CIRCUITS[c],gbp=n=>'£'+Math.round(n).toLocaleString('en-GB'),ord=n=>n+(['','st','nd','rd'][n]||'th'),clock=t=>Math.floor(t/60)+':'+(t%60).toFixed(1).padStart(4,'0'),lap=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
const MODES={tour:'Race the tour',ghost:'Time attack with ghost',race:'Free play'},KEEP=/^(tour|mode|track|car|part|go|see)$/;
const pic=c=>`<img src="img/tracks/${c}.webp" alt="" width="480" height="240">`;
export class Menu{
  constructor(g){this.g=g;this.page='';const m=$('#menu');
    m.addEventListener('click',e=>{const b=e.target.closest('button');if(e.detail)document.activeElement?.blur?.();if(b&&!b.disabled)this.press(b)})}
  get B(){return this.g.tour.book}
  // what the game is set up for, which can differ from the page being looked at
  get now(){return this.g.tour.tour?'tour':this.g.solo?'ghost':'race'}
  // shown at the start, and again after a race with the same car and track chosen
  arrive(direct){if(!this.page){this.at=TOURS.find(t=>t.stops.includes(this.g.circuit))||TOURS[0];this.mode=this.now;this.page=direct?'car':'home'}else{this.at=TOURS.find(t=>t.stops.includes(this.g.circuit))||this.at;this.mode=this.now;this.page='car'}this.sync()}
  show(p){this.page=p;this.sync();$('#page').scrollTop=0;if(document.body.classList.contains('padnav'))this.first()?.focus({preventScroll:true})}
  first(){return $('#page [data-first]:not(:disabled)')||$('#page button:not(:disabled)')}
  // going back from the first page is left to whatever the game is running in
  back(){const up={mode:'home',track:this.mode==='tour'?'car':'mode',car:this.now==='tour'?'mode':'track',garage:'car',times:this.from}[this.page];if(this.busy)return;if(up)this.show(up);else dispatchEvent(new Event('menu-out'))}
  // the Enter key with nothing highlighted does the obvious thing
  enter(){const b=this.first();if(b&&!$('#menu').hidden)this.press(b)}
  async use(t,solo,c){this.busy=true;try{await this.g.tour.use(t,solo,c)}finally{this.busy=false}this.show('car')}
  async press(b){const g=this.g,d=b.dataset;if(this.busy||g.state!=='menu')return;
    if('back'in d)return this.back();
    if(d.tour){this.at=TOURS.find(t=>t.id===d.tour);return this.show('mode')}
    if(d.mode){this.mode=d.mode;return d.mode==='tour'?this.use(this.at,false,this.B.next(this.at,has)):this.show('track')}
    if(d.track)return this.use(this.mode==='tour'?this.at:null,this.mode==='ghost',d.track);
    if(d.car){if(d.car!==g.choice)g.field(d.car);return this.sync()}
    if(d.part){if(this.B.upgrade(g.choice,d.part)){g.me.m=tuned(MODELS[g.choice],this.B.up(g.choice));g.snd.beep(620,.1,.2)}return this.sync()}
    if(d.go==='times'){this.from=this.page;const L=this.at.stops;if(!L.includes(this.look))this.look=L.includes(g.circuit)?g.circuit:L.find(has);return this.show('times')}
    if(d.see){this.look=d.see;return this.sync()}
    if(d.go==='stops'){this.mode='tour';this.at=g.tour.tour;return this.show('track')}
    if(d.go)return this.show(d.go);
    if(b.id==='stk')g.stickers?.open(g.choice);else if(b.id==='opt')g.options.show();else if(b.id==='go')this.start()}
  // the start button does whatever the chosen car needs
  start(){const g=this.g,m=MODELS[g.choice],B=this.B;if(!$('#load').hidden)return;if(g.tour.tour&&!B.owns(g.choice,m)){if(B.buyCar(g.choice,m))this.sync();return}B.d.car=g.choice;B.local();g.start(true)}
  // redrawing the buttons must not lose the player's place among them
  sync(){if(!this.page||!this.g.me)return;const f=document.activeElement,p=$('#page'),k=p.contains(f)&&(f.id?'#'+f.id:Object.entries(f.dataset).filter(([k])=>KEEP.test(k)).map(([k,v])=>`[data-${k}="${v}"]`)[0]);$('#menu').dataset.page=this.page;p.innerHTML=this['_'+this.page]();if(k)p.querySelector(k)?.focus({preventScroll:true})}
  head(t,s=''){return`<header class="top"><button type="button" data-back>Back</button><h1>${t}</h1></header>${s?`<p class="say">${s}</p>`:''}`}
  medal(c){const m=this.B.d.medal[c];return m?`<i class="m${m}" role="img" aria-label="${MEDALS[m].name} medal"></i>`:''}
  // ---- pages, one method each
  _home(){const B=this.B;return`<header><h1>Wedge Runner <em>2</em></h1><p id="sub">Back on the Road</p></header><div class="cards two${TOURS.length>2?' three':''}">`+TOURS.map(t=>{const L=t.stops.filter(has),n=L.filter(c=>B.passed(c)).length;return`<button type="button" data-tour="${t.id}"${t===this.at?' data-first':''}>${pic(L[0])}<b>${t.name}</b><small>${CIRCUITS[L[0]].name} to ${CIRCUITS[L.at(-1)].name}</small><small>${n?`${n} of ${L.length} stops passed`:`${L.length} tracks`}</small></button>`}).join('')+'</div><div class="row"><button type="button" data-go="times">Top lap times</button><button type="button" id="opt">Options</button></div>'}
  modes(t){const B=this.B,open=B.open(t,has),done=B.done(t,has),need=TOURS.find(q=>q.id===t.needs);return[['tour',open,!open?`Finish the ${need.name} to open this.`:done?'Every stop passed. Race any of them again for prize money.':`Next stop: ${CIRCUITS[B.next(t,has)].name}. The weather can change, so beat the clock, finish in the top three and win prize money.`],['ghost',true,'Drive alone in dry weather, against a ghost of your own best lap. Laps here go in the top lap times.'],['race',true,'Race five rivals on any track, in changing weather, with no countdown.']]}
  _mode(){const L=this.modes(this.at),f=L.find(q=>q[1])[0];return this.head(this.at.name)+'<div class="list">'+L.map(([k,ok,s])=>`<button type="button" data-mode="${k}"${ok?'':' disabled'}${k===f?' data-first':''}><b>${MODES[k]}</b><small>${s}</small></button>`).join('')+'</div>'}
  _track(){const t=this.at,B=this.B,tour=this.mode==='tour',on=t.stops.includes(this.g.circuit)?this.g.circuit:t.stops.find(has);
    return this.head(tour?`${t.name}: choose a stop`:'Choose a track',tour?'':`${t.name}, ${MODES[this.mode].toLowerCase()}`)+'<div class="cards">'+t.stops.map((c,i)=>{const ok=has(c)&&(!tour||B.can(t,c,has)),p=B.d.place[c],b=B.d.best[c],s=!has(c)?'Coming soon':tour?!ok?'Locked':p?`${p<=PASS?'Passed':'Best'}, ${ord(p)}`:'Open':b?`Best lap ${clock(b)}`:'No lap time yet';return`<button type="button" ${ok?`data-track="${c}"`:'disabled'}${c===on&&ok?' data-first':''}>${pic(c)}<b>${tour?i+1+'. ':''}${has(c)?CIRCUITS[c].name:'Tour final'}</b><small>${this.medal(c)}${s}</small></button>`}).join('')+'</div><div class="row far"><button type="button" data-go="times">Top lap times</button></div>'}
  _times(){const c=this.look,L=this.B.top(c),day=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'';
    return this.head('Top lap times')+'<div class="tabs">'+TOURS.flatMap(t=>t.stops.filter(has)).map(k=>`<button type="button" data-see="${k}" aria-pressed="${k===c}"${k===c?' data-first':''}>${CIRCUITS[k].name}</button>`).join('')+`</div><h2>${CIRCUITS[c].name}</h2>`+(L.length?`<table><thead><tr><th></th><th>Player</th><th>Lap</th><th>Car</th><th>Date</th></tr></thead><tbody>${L.map((l,i)=>`<tr><td>${i+1}</td><td>${l.by||''}</td><td>${lap(l.t)}</td><td>${MODELS[l.car]?.name||''}</td><td>${day(l.on)}</td></tr>`).join('')}</tbody></table>`:'<p class="say">No laps here yet. Any full lap in time attack goes in the table.</p>')}
  bars(m){return'<div class="bars">'+[['Speed',(m.top-90)/115],['Acceleration',(m.accel-.55)/.86],['Handling',(m.turn*m.grip-.7)/.7]].map(([n,v])=>`<div><i>${n}</i><s><u style="width:${Math.round(Math.max(0,Math.min(1,v))*100)}%"></u></s></div>`).join('')+'</div>'}
  _car(){const g=this.g,B=this.B,t=g.tour.tour,C=CIRCUITS[g.circuit],m=MODELS[g.choice],up=B.up(g.choice),q=tuned(m,up),own=!t||B.owns(g.choice,m),M=medalTimes(g.W.T,C.par),cost=priceOf(m),short=!own&&B.d.money<cost;let s;
    if(t){const L=t.stops.filter(has),i=t.stops.indexOf(g.circuit),n=L[L.indexOf(g.circuit)+1];s=`${t.name}, stop ${i+1} of ${t.stops.length}. The top three ${n?'open '+CIRCUITS[n].name:'complete the tour'}. A win pays ${gbp(stopOf(t,g.circuit).prize)}.`}
    else if(g.solo)s=`${MODES.ghost}. `+(g.gBest?`Your ghost's lap is ${clock(g.gBest.time)}, in the ${MODELS[g.gBest.o.car]?.name||'same car'}.`:'Your first full lap sets the ghost.');else s=`${MODES.race}. ${C.laps} laps against five rivals.`;
    const best=B.d.best[g.circuit];return this.head(C.name,`${s}<br>Gold lap ${clock(M[3])}, silver ${clock(M[2])}, bronze ${clock(M[1])}${best?`, your best ${clock(best)}`:''}${g.solo?'':`<br>Each person you hit costs ${gbp(fineOf(t,g.circuit))}.`}`)+'<h2>Choose your car</h2><div class="cars">'+Object.entries(MODELS).filter(([,c])=>!c.rival).map(([k,c])=>`<button type="button" data-car="${k}" aria-pressed="${k===g.choice}"><b>${c.name}</b><small>${t&&!B.owns(k,c)?gbp(priceOf(c)):'Level '+level(B.up(k))}</small></button>`).join('')+`</div><p class="say">${m.tag}, ${m.year}. ${m.engine}. ${m.bhp} bhp, ${m.kg} kg, ${Math.round(q.top)} mph.</p>`+this.bars(q)
      +`<button type="button" id="go" data-first${short?' disabled':''}>${!own?short?`Costs ${gbp(cost)}, you have ${gbp(B.d.money)}`:`Buy for ${gbp(cost)}`:g.solo?'Start lapping':'Start race'}</button><div class="row"><button type="button" data-go="garage">Garage, ${gbp(B.d.money)}</button>${g.stickers?'<button type="button" id="stk">Paint and stickers</button>':''}${t?'<button type="button" data-go="stops">Change stop</button>':''}</div>`}
  _garage(){const g=this.g,B=this.B,m=MODELS[g.choice],up=B.up(g.choice),own=!g.tour.tour||B.owns(g.choice,m);let first=1;
    return this.head('Garage',`${m.name}, level ${level(up)}`)+`<p class="cash">${gbp(B.d.money)}</p>`+this.bars(tuned(m,up))+'<div class="parts">'+Object.entries(PARTS).map(([k,p])=>{const n=up?.[k]||0,c=COST[n],can=c&&own&&B.d.money>=c,f=can&&first;if(f)first=0;return`<div><span><b>${p.name}</b><small>${p.does}</small></span><i role="img" aria-label="Stage ${n} of ${COST.length}">${COST.map((_,i)=>`<u${i<n?' class="on"':''}></u>`).join('')}</i><button type="button" data-part="${k}"${can?'':' disabled'}${f?' data-first':''}>${c?gbp(c):'Full'}</button></div>`}).join('')+`</div><p class="say">${own?'Races, seconds left on the clock and medal laps all earn money.':'Buy this car before upgrading it.'}</p>`}
}
