// Tours, prize money, medals and car upgrades: the data and the rules. No drawing and no page elements here.
// To add a tour, add an entry to TOURS. A stop is a circuit id from CIRCUITS; one that doesn't exist yet shows as "Coming soon".
// Pairs run from the first stop to the last: slack is countdown time against par, pace and tune are how quick the rivals are, prize is what a win pays.
import {store} from './ghost.js';
export const TOURS=[
  {id:'uk',name:'UK Tour',stops:['folkestone','canterbury','downs','mill','lantern','raceway'],slack:[1.3,1.14],pace:[.88,1.02],tune:[0,1],prize:[1000,3000]},
  {id:'europe',name:'European Tour',needs:'uk',stops:['calais','paris','burgundy','annecy','galibier','monaco'],slack:[1.2,1.08],pace:[.96,1.02],tune:[1,2],prize:[2500,6000]},
  {id:'usa',name:'USA Tour',needs:'europe',stops:['newyork','chicago','route66','monument','vegas','sanfran'],slack:[1.17,1.09],pace:[.99,1.04],tune:[2,3],prize:[4000,9000]}];
export const PASS=3,SHARE=[1,.6,.4,.2,.15,.1],FREE=600,FINE=.05; // FINE: what each person knocked over costs, as a share of the prize for a win
// what each stage of a part does to a car, and what the stages cost
export const PARTS={
  engine:{name:'Engine',does:'Speed and acceleration',top:.025,accel:.055},
  tyres:{name:'Tyres',does:'Grip in corners',grip:.035,turn:.02},
  brakes:{name:'Brakes',does:'Shorter stopping',brake:.09},
  body:{name:'Bodywork',does:'Less crash damage',frail:-.15}};
export const TIER=[0,4000,7000,11000,18000]; // what a car costs, by the tier in its MODELS entry; no tier means it's yours from the start
export const priceOf=m=>TIER[m.tier||0]||0;
export const COST=[600,1200,2200,3800];
export const tuned=(m,up)=>{const o={...m,brake:m.brake||1,frail:m.frail||1};for(const k in PARTS){const n=up?.[k]||0,P=PARTS[k];for(const q of['top','accel','grip','turn','brake','frail'])if(P[q])o[q]*=1+P[q]*n}return o};
export const level=up=>1+Object.keys(PARTS).reduce((a,k)=>a+(up?.[k]||0),0);
export const MEDALS=[null,{name:'Bronze',at:1.16,pays:200},{name:'Silver',at:1.08,pays:400},{name:'Gold',at:1.01,pays:800}];
const mix=([a,b],f)=>a+(b-a)*f;
export const stopOf=(t,c)=>{const i=t.stops.indexOf(c),f=t.stops.length>1?i/(t.stops.length-1):0;return{i,c,slack:mix(t.slack,f),pace:mix(t.pace,f),tune:Math.round(mix(t.tune,f)),prize:Math.round(mix(t.prize,f)/100)*100}};
// Seconds from the start line to every metre of the lap, for a standard car driven tidily along the racing line. The last entry is a whole flying lap.
export function parTimes(T,par,car={top:142,accel:.94}){if(T.par)return T.par;const N=T.N,ds=T.ds,top=car.top*.447,i0=T.at(T.start).i;let v=T.v[i0];const W=new Float64Array(N+1);
  for(let lap=0;lap<2;lap++)for(let k=0;k<N;k++){const i=(i0+k)%N,a=11.5*car.accel*Math.max(0,1-Math.pow(v/top,1.7));v=Math.min(T.v[i],Math.sqrt(v*v+2*a*ds));W[k+1]=W[k]+ds/v}
  if(par){const f=par/W[N];for(let k=0;k<=N;k++)W[k]*=f}return T.par=W}
export const medalTimes=(T,par)=>MEDALS.map(m=>m&&parTimes(T,par).at(-1)*m.at);
// ---- what the player has won, bought and unlocked
const KEY='sgp87.tour',num=(v,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,v)):a;
const blank=()=>({v:1,n:0,money:0,place:{},best:{},medal:{},up:{},own:{},laps:{}});
export const TOP=10; // how many laps each track's table keeps
const tidy=o=>{if(!o||o.v!==1)return null;const r=blank();r.n=num(o.n,0,1e9);r.money=Math.round(num(o.money,0,1e8));for(const[k,a,b]of[['place',1,6],['best',5,1200],['medal',0,3]])for(const c in o[k]||{})if(Number.isFinite(o[k][c]))r[k][c]=num(o[k][c],a,b);for(const c in o.up||{}){r.up[c]={};for(const p in PARTS)r.up[c][p]=Math.round(num(o.up[c]?.[p],0,COST.length))}for(const c in o.own||{})if(o.own[c])r.own[c]=1;if(typeof o.car==='string')r.car=o.car;
  for(const c in o.laps||{})if(Array.isArray(o.laps[c]))r.laps[c]=o.laps[c].filter(l=>l&&Number.isFinite(l.t)&&l.t>5&&l.t<1200).map(l=>({t:l.t,car:/^\w{1,24}$/.test(l.car)?l.car:'',on:num(l.on,0,1e14),...(/^[A-Z0-9-]{3}$/.test(l.by)?{by:l.by}:{})})).sort((a,b)=>a.t-b.t).slice(0,TOP);
  // a best lap from before the tables were kept
  for(const c in r.best)if(!r.laps[c]?.length)r.laps[c]=[{t:r.best[c],car:'',on:0}];return r};
export const fineOf=(t,c)=>Math.round((t?stopOf(t,c).prize:FREE)*FINE/10)*10;
// the row that takes the fines off a race's winnings. It never takes more than the race paid, so money already saved is safe
export const fined=(rows,t,c,hits)=>{const won=rows.reduce((a,r)=>a+r[1],0),f=Math.min(won,hits*fineOf(t,c));return f?[[`${hits} ${hits>1?'people':'person'} knocked over${f<hits*fineOf(t,c)?', all winnings gone':''}`,-f]]:[]};
export class Book{
  constructor(){let o=null;try{o=tidy(JSON.parse(localStorage.getItem(KEY)))}catch{}this.d=o||blank();this.cloud=null}
  // the copy kept with the person's account wins if more has been done there; nothing is sent until it has been read
  async sync(){try{const c=await store();if(!c)return false;const s=await c.doc('tour').get(),o=tidy(s.exists?s.data():null);this.cloud=c;if(o&&o.n>this.d.n){this.d=o;this.local();return true}if(!o||o.n<this.d.n)this.push()}catch{}return false}
  local(){try{localStorage.setItem(KEY,JSON.stringify(this.d))}catch{}}
  push(){this.cloud?.doc('tour').set(JSON.parse(JSON.stringify(this.d))).catch(()=>{})}
  save(){this.d.n++;this.local();this.push()}
  up(car){return this.d.up[car]}
  owns(car,m){return!priceOf(m)||!!this.d.own[car]}
  buyCar(car,m){if(this.owns(car,m)||this.d.money<priceOf(m))return false;this.d.money-=priceOf(m);this.d.own[car]=1;this.save();return true}
  cost(car,part){return COST[this.d.up[car]?.[part]||0]}
  upgrade(car,part){const c=this.cost(car,part);if(!c||this.d.money<c)return false;this.d.money-=c;const u=this.d.up[car]||(this.d.up[car]={});u[part]=(u[part]||0)+1;this.save();return true}
  passed(c){return this.d.place[c]<=PASS}
  // stops are open in order; has() says whether a circuit exists yet
  done(t,has){return t.stops.filter(has).every(c=>this.passed(c))}
  open(t,has){const n=t.needs&&TOURS.find(q=>q.id===t.needs);return!n||t.stops.some(c=>this.passed(c))||this.done(n,has)}
  can(t,c,has){if(!has(c)||!this.open(t,has))return false;const L=t.stops.filter(has),i=L.indexOf(c);return i===0||this.passed(c)||this.passed(L[i-1])}
  // where to carry on: the first stop not passed yet, or the last one
  next(t,has){const L=t.stops.filter(has);return L.find(c=>!this.passed(c))||L.at(-1)}
  // the fastest laps on a track, best first; log() gives the place a new one takes, or 0
  top(c){return this.d.laps[c]||[]}
  log(c,t,car){const L=this.d.laps[c]||(this.d.laps[c]=[]),i=L.findIndex(l=>t<l.t),at=i<0?L.length:i;if(at>=TOP)return 0;L.splice(at,0,{t,car,on:Date.now()});L.length=Math.min(L.length,TOP);this.save();return at+1}
  // put initials to laps already in the tables
  sign(list,by){for(const q of list)for(const l of this.top(q.c))if(l.t===q.t&&!l.by)l.by=by;this.save()}
  // ease stretches the medal times for bad weather; keep says whether this lap may be the best on record
  lap(c,t,T,par,ease=1,keep=true){const old=this.d.best[c];if(keep){if(old&&t>=old)return null;this.d.best[c]=t}const L=medalTimes(T,par);let m=0;for(let k=1;k<4;k++)if(t<=L[k]*ease)m=k;const was=this.d.medal[c]||0;let pays=0;if(m>was){for(let k=was+1;k<=m;k++)pays+=MEDALS[k].pays;this.d.medal[c]=m;this.d.money+=pays}if(keep||m>was)this.save();return m>was?{m,pays}:null}
  // result of a race: rows to show, already added to the money
  settle(t,c,pos,left,D,hits=0){const s=t&&stopOf(t,c),rows=[];if(s){rows.push(['Prize money',Math.round(s.prize*SHARE[pos-1]/10)*10]);if(left>=1)rows.push([`${Math.floor(left)} seconds left on the clock`,Math.floor(left)*10]);if(D<.1&&pos<=PASS)rows.push(['Car kept tidy',Math.round(s.prize*.015)*10])}else rows.push(['Prize money',FREE*SHARE[pos-1]]);
    rows.push(...fined(rows,t,c,hits));if(s&&!(this.d.place[c]<=pos))this.d.place[c]=pos;for(const r of rows)this.d.money+=r[1];this.save();return rows}
  // out of time: a little for each checkpoint reached, less any fines
  comfort(n,t,c,hits=0){if(!n)return[];const rows=[[`${n} checkpoint${n>1?'s':''} reached`,n*50]];rows.push(...fined(rows,t,c,hits));for(const r of rows)this.d.money+=r[1];this.save();return rows}
}
