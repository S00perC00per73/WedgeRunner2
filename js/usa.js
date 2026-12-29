// The American rivals. They race against the player on the USA Tour and can't be chosen, bought or painted.
// Entries work like the ones in kits.js, with four extras:
//   lhd     driver on the left
//   alt     the second colour scheme and driver, used on the western half of the tour
//   state   (in a livery) makes the number plates American: the state goes across the top
//   mats    extra materials for the add-on parts
// Their shapes (js/cardata-*.js, 2.2 MB in all) are only fetched when a circuit needs them.
import {TOURS} from './tours.js';
const BLACK='#0b0b0c',IT='italic 900 $ "Arial Black",Arial',BK='900 $ "Arial Black",Arial';
export const USA={
  sidewinder:{lhd:1,
    model:{name:'Sidewinder 5.0',tag:'Pony car',engine:'5.0 litre V8',bhp:215,kg:1480,top:144,accel:.99,grip:1.0,turn:1.0,year:1984,tier:2,rival:1},
    livery:{model:'sidewinder',paint:'#0c0c0e',accent:'#d8a636',alloy:'gold',plate:'SNAKE 50',state:'TEXAS',who:'B. Calloway'},
    alt:{paint:'#8c1016',accent:'#e9c25a',alloy:'gold',plate:'RATTLR',state:'ARIZONA',who:'D. Reyes'},
    hl:2.18,hw:.86,hx:.852,mx:.77,tw:.765,cz:-.20,sy:-.08,val:.20,num:[-.06,.645,.76],badge:.842,wheels:'blade',pitch:44,acc:'#c9ccd0',slats:4,popup:[.53,.700,1.58],
    front:[.425,2.228,-.06],rear:[.665,-2.150,.0],plateRear:.30,pipes:[[.50,.034],[.42,.034],[-.50,.034],[-.42,.034]],
    bump:'if(y<.6&&((z>1.61&&y>.200&&!(x<.445&&abs(y-.285)<.048&&z>1.8))||(z<-1.57&&y>.285)))tc=vec4(uPa,1.);if(y>.8)tc=vec4(uPa,1.);',
    paint({A,poly,text},o){A.sides((x,f)=>{x.fillStyle=o.accent;x.fillRect(-2.25,.482,4.5,.012);x.fillRect(-2.25,.500,4.5,.004);text(x,f,'SIDEWINDER',-.03,.385,.105,IT,o.accent,.15);text(x,f,'5.0',.80,.735,.055,IT,o.accent,.15)});
      A.ends(x=>{x.fillStyle=o.accent;x.fillRect(-1,.500,2,.006)});
      // a pair of snakes on the bonnet, meeting at the nose
      A.top(x=>{x.strokeStyle=x.fillStyle=o.accent;x.lineCap='round';for(const[w,c]of[[.066,o.accent],[.022,o.paint]]){x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(.98,.60);x.bezierCurveTo(1.02,.30,1.22,.32,1.22,.46);x.bezierCurveTo(1.22,.66,1.44,.66,1.46,.44);x.bezierCurveTo(1.48,.20,1.60,.17,1.76,.20);x.stroke()}
        x.fillStyle=o.accent;poly(x,[[1.72,.13],[1.80,.115],[1.94,.17],[1.96,.205],[1.94,.24],[1.80,.29],[1.72,.27]]);x.fill();x.fillStyle=o.paint;x.beginPath();x.arc(1.84,.235,.016,0,7);x.fill();
        x.fillStyle=o.accent;for(let i=0;i<5;i++)x.fillRect(.965+i*.012,.60+i*.030,.05-i*.006,.022)})},
    lamps({A,E,rect,ribs,head,headE,on}){A.front(x=>{for(const s of[1,-1]){rect(x,s>0?.34:-.95,.40,.61,.10,'#c9cdd0');rect(x,s>0?.62:-.95,.40,.33,.10,'#e8780c')}});A.sides(x=>{rect(x,1.6,.38,.6,.13,'#e8780c');rect(x,-2.3,.55,.45,.3,'#7d0a0f');ribs(x,-2.3,.61,.45,.16,6)});
      A.back(x=>{rect(x,-1,.58,2,.24,'#1a0506');for(const s of[1,-1]){rect(x,s>0?.24:-.95,.61,.71,.16,'#a50c12');rect(x,s>0?.24:-.37,.61,.13,.16,'#d6d6d2')}for(let i=0;i<9;i++)rect(x,-1,.606+i*.019,2,.005,'#050506');for(let i=-12;i<=12;i++)rect(x,i*.078-.003,.58,.006,.24,'#050506')});
      E.back(x=>{for(const s of[1,-1])rect(x,s>0?.42:-.93,.62,.51,.14,on?'#ff1408':'#300')});E.sides(x=>rect(x,-2.3,.61,.45,.13,on?'#c00c04':'#200'))},
    parts(put,{at,rb}){put('black',at(rb(1.36,.020,.16,.006),0,.165,2.08))}},
  buckskin:{lhd:1,
    model:{name:'Buckskin GT',tag:'V8 hatchback',engine:'4.9 litre V8',bhp:210,kg:1360,top:139,accel:1.0,grip:.99,turn:1.03,year:1985,tier:1,rival:1},
    livery:{model:'buckskin',paint:'#c5161b',lower:'#26282c',accent:'#f1efe8',plate:'BUCK 85',state:'ILLINOIS',who:'S. Novak'},
    alt:{paint:'#f1efe8',lower:'#26282c',accent:'#1c3f9a',plate:'GO WEST',state:'NEVADA',who:'C. Whitlock'},
    hl:2.19,hw:.81,hx:.798,mx:.75,tw:.715,cz:-.12,sy:-.03,val:.23,num:[0,.735,.80],badge:.852,wheels:'five',pitch:47,twin:1,slats:3,acc:'#111',
    front:[.445,2.215,-.02],rear:[.710,-2.168,.03],pipes:[[.52,.032],[-.52,.032]],
    well:'{float t=q.y-(.888-(q.z-.76)*.117);if(q.x<.168&&abs(t-.030)<.015&&q.z>1.44&&q.z<1.62)well=1.;}',
    bump:'if(y<.6&&(z>1.49||z<-1.49)&&!(x<.405&&abs(y-.31)<.058&&z>1.8)&&y>.44)tc=vec4(uPa,1.);if(y>.9)tc=vec4(uPa,1.);',
    paint({A,B,text},o){A.sides((x,f)=>{x.fillStyle=o.lower;x.fillRect(-2.25,0,4.5,.505);x.fillStyle=o.accent;x.fillRect(-2.25,.553,4.5,.008);text(x,f,'GT',1.03,.655,.085,IT,o.accent,.15);
        // louvres over the quarter window pillar
        x.fillStyle=BLACK;for(let i=0;i<5;i++)x.fillRect(-1.52-i*.050,.985,.026,.10-i*.014)});
      A.ends(x=>{x.fillStyle=o.lower;x.fillRect(-1,0,2,.44)});
      A.top(x=>{x.fillStyle=o.accent;x.fillRect(.95,.23,1.3,.115);x.fillRect(.95,.365,1.3,.018);x.fillRect(-2.2,.23,.42,.115);x.fillRect(-2.2,.365,.42,.018);x.fillRect(-1.0,.23,1.0,.115);x.fillRect(-1.0,.365,1.0,.018)})},
    lamps({A,E,rect,ribs,both,on}){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.67:-.95,.5,.28,.25,'#e8780c')});A.sides(x=>{rect(x,1.7,.5,.45,.25,'#e8780c');ribs(x,1.7,.56,.6,.15,6);rect(x,-2.25,.55,.45,.3,'#a30b10');ribs(x,-2.25,.61,.45,.21,7)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.34,.64,.58,.27,'#b10c12');a(.375,.12,.62,.19,'#dadad6');for(const p of[.50,.60,.70])a(p,.010,.60,.23,'#160405');ribs(x,s>0?.36:-.95,.61,.59,.21,7)});
      both(E,(x,s)=>rect(x,s>0?.51:-.95,.615,.44,.19,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.25,.61,.45,.18,on?'#c00c04':'#200'))},
    parts(put,{at,rb,T}){for(const s of[1,-1]){put('chrome',at(new T.TorusGeometry(.046,.006,8,28),s*.56,.335,2.165));put('lens',at(new T.SphereGeometry(.044,20,8).scale(1,1,.2),s*.56,.335,2.162))}}},
  largo:{lhd:1,
    model:{name:'Largo 350',tag:'Two-seat sports car',engine:'5.7 litre V8',bhp:245,kg:1420,top:154,accel:1.06,grip:1.05,turn:1.03,year:1986,tier:3,rival:1},
    livery:{model:'largo',paint:'#eeeeea',accent:'#1d3f98',flash:'#cf1f28',plate:'LARGO 1',state:'FLORIDA',who:'M. Delacroix'},
    alt:{paint:'#0f7f88',accent:'#f4f1e6',flash:'#f07f2a',metallic:true,plate:'KEYLRGO',state:'CALIFORNIA',who:'J. Fontaine'},
    hl:2.18,hw:.90,hx:.892,mx:.79,tw:.80,cz:-.34,sy:-.11,mid:1,val:.20,num:[-.10,.675,.72],badge:.835,badgeX:.52,wheels:'blade',pitch:45,acc:'#111',slats:4,popup:[.55,.690,1.56],
    front:[.420,2.232,-.06],rear:[.665,-2.150,.02],plateRear:.30,pipes:[[.20,.032],[.12,.032],[-.12,.032],[-.20,.032]],
    well:'if(q.x>.7&&abs(q.z-.74+(q.y-.55)*.25)<.066&&abs(q.y-.47)<.121)well=1.;',
    bump:'if(y<.6&&((z>1.65&&y>.195&&!(x<.345&&abs(y-.26)<.043&&z>1.8))||(z<-1.59&&y>.275)))tc=vec4(uPa,1.);',
    paint({A,poly,text},o){A.sides((x,f)=>{for(const[c,a,b]of[[o.accent,0,.075],[o.flash,.095,.125]]){x.fillStyle=c;poly(x,[[.62,.555+a],[.62,.555+b],[-1.0,.66+b],[-2.25,.80+b],[-2.25,.80+a],[-1.0,.66+a]]);x.fill()}text(x,f,'350',-1.72,.655,.075,IT,o.accent,.15);text(x,f,'LARGO',-.08,.415,.10,IT,o.accent,.15)});
      A.top(x=>{for(const[c,a,b]of[[o.accent,.0,.13],[o.flash,.155,.185]]){x.fillStyle=c;x.fillRect(.80,a,1.45,b-a);x.fillRect(-.95,a,.85,b-a);x.fillRect(-2.2,a,.36,b-a)}})},
    lamps({A,E,rect,on}){A.front(x=>{for(const s of[1,-1]){rect(x,s>0?.38:-.95,.30,.57,.12,'#c9cdd0');rect(x,s>0?.60:-.95,.30,.35,.12,'#e8780c')}});A.sides(x=>rect(x,1.6,.28,.6,.14,'#e8780c'));
      const four=(Q,fn)=>Q.back(x=>{for(const s of[1,-1])for(const p of[.40,.62])fn(x,s*p)});
      four(A,(x,p)=>{const g=x.createRadialGradient(p,.67,.008,p,.67,.080);g.addColorStop(0,'#ff8a70');g.addColorStop(.3,'#c41018');g.addColorStop(1,'#8f0a10');x.fillStyle=g;x.beginPath();x.arc(p,.67,.078,0,7);x.fill();x.lineWidth=.010;x.strokeStyle='#8a8d92';x.stroke();x.lineWidth=.004;x.strokeStyle='rgba(0,0,0,.4)';x.beginPath();x.arc(p,.67,.050,0,7);x.stroke()});
      A.back(x=>{for(const s of[1,-1])rect(x,s>0?.205:-.275,.625,.07,.09,'#dadad6')});
      four(E,(x,p)=>{x.fillStyle=on?'#ff1408':'#300';x.beginPath();x.arc(p,.67,.074,0,7);x.fill()})},
    parts(put,{at,rb}){put('black',at(rb(1.36,.020,.16,.006),0,.155,2.08))}},
  governor:{lhd:1,
    model:{name:'Governor Turbo Six',tag:'Turbo coupé',engine:'3.8 litre turbo V6',bhp:240,kg:1550,top:146,accel:1.05,grip:.96,turn:.97,year:1987,tier:2,rival:1},
    livery:{model:'governor',paint:'#23262c',accent:'#e0531c',metallic:true,plate:'BOOST 6',state:'MICHIGAN',who:'R. Kowalski'},
    alt:{paint:'#b9bec6',accent:'#7a1322',metallic:true,plate:'HUSH 87',state:'UTAH',who:'L. Hargrove'},
    hl:2.22,hw:.83,hx:.818,mx:.77,tw:.74,cz:-.14,sy:-.01,val:.315,num:[0,.745,.84],badge:.868,wheels:'five',pitch:58,twin:1,slats:2,acc:'#111',
    front:[.430,2.238,0],rear:[.745,-2.190,.03],pipes:[[.50,.032],[-.50,.032]],
    bump:'if(y<.6&&(z>1.53||z<-1.53)&&abs(y-.425)>.018)tc=vec4(uPa,1.);if(y>.9)tc=vec4(uPa,1.);',
    paint({A,text},o){A.sides((x,f)=>{x.fillStyle=o.accent;x.fillRect(-2.25,.575,4.5,.012);x.fillRect(-2.25,.595,4.5,.004);text(x,f,'TURBO 6',.04,.415,.095,IT,o.accent,.15)});A.ends(x=>{x.fillStyle=o.accent;x.fillRect(-1,.575,2,.012)});A.back((x,f)=>text(x,f,'TURBO',0,.60,.040,IT,o.accent,.12));
      A.top(x=>{x.strokeStyle=o.accent;x.lineWidth=.010;x.beginPath();x.moveTo(.90,.36);x.lineTo(1.96,.30);x.stroke()})},
    lamps({A,E,rect,ribs,both,on}){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.71:-.95,.5,.25,.3,'#e8780c')});A.sides(x=>{rect(x,1.7,.55,.5,.25,'#e8780c');ribs(x,1.7,.60,.6,.16,5);rect(x,-2.3,.55,.45,.35,'#a30b10');ribs(x,-2.3,.62,.45,.22,5)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.38,.60,.58,.29,'#b10c12');a(.52,.10,.67,.10,'#dadad6');a(.38,.6,.715,.012,'#101010');ribs(x,s>0?.4:-.95,.62,.55,.22,5)});
      both(E,(x,s)=>rect(x,s>0?.64:-.95,.625,.31,.20,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.3,.62,.45,.19,on?'#c00c04':'#200'))},
    parts(put,{at,rb}){for(let i=0;i<13;i++)put('chrome',at(rb(.007,.190,.010,.002,1),-.30+i*.05,.660,2.172));for(const y of[.558,.763])put('chrome',at(rb(.68,.010,.014,.003),0,y,2.172));put('chrome',at(rb(.012,.05,.012,.003),0,.850,2.06))}},
  boulevard:{lhd:1,
    model:{name:'Boulevard V8',tag:'City taxi',engine:'5.7 litre V8',bhp:185,kg:1720,top:128,accel:.88,grip:.93,turn:.94,year:1982,tier:1,rival:1},
    livery:{model:'boulevard',paint:'#f2ae0c',accent:'#101114',band:['#101114','#f4f1e6'],firm:'BOULEVARD CAB CO.',plate:'TAXI 87',state:'NEW YORK',who:'V. Romano'},
    alt:{paint:'#e3582a',accent:'#f4f1e6',band:['#f4f1e6','#1b2a55'],firm:'BAY CITY CABS',plate:'BAY 415',state:'CALIFORNIA',who:'A. Tanaka'},
    hl:2.23,hw:.87,hx:.858,mx:.81,tw:.775,cz:-.08,sy:.02,val:.335,num:[.14,.800,.72],badge:.885,wheels:'steel',alloy:'chrome',pitch:42,twin:1,slats:5,seat:'tan',acc:'#111',
    front:[.440,2.246,0],rear:[.715,-2.212,.03],pipes:[[.52,.030]],
    bump:'if(y<.6&&(z>1.51||z<-1.55)&&abs(y-.435)>.022)tc=vec4(.80,.82,.84,2.);if(z<1.1&&z>-1.&&abs(y-.53)<.008)tc=vec4(.80,.82,.84,2.);',
    paint({A,B,text},o){A.sides((x,f)=>{const q=.046;for(let i=-49;i<49;i++)for(let j=0;j<2;j++){x.fillStyle=o.band[(i+j)&1];x.fillRect(i*q,.578+j*q,q+.001,q+.001)}
        text(x,f,'TAXI',-.70,.825,.17,BK,o.accent,0);text(x,f,o.firm,.12,.390,.052,BK,o.accent,0)});
      // back doors
      for(const[Q,c,w]of[[A,'rgba(4,4,6,.92)',.0085],[B,'#000',.013]])Q.sides(x=>{x.strokeStyle=c;x.lineWidth=w;x.beginPath();x.moveTo(-.44,.99);x.lineTo(-.44,.36);x.lineTo(-.86,.36);x.lineTo(-.93,.62);x.lineTo(-1.12,.86);x.lineTo(-1.16,.99);x.stroke()});
      A.sides(x=>{x.fillStyle=BLACK;x.fillRect(-1.05,.875,.16,.028)});A.back((x,f)=>text(x,f,'TAXI',0,.880,.075,BK,o.accent,0))},
    lamps({A,E,rect,ribs,both,on}){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.75:-.98,.55,.25,.3,'#e8780c')});A.sides(x=>{rect(x,1.7,.55,.5,.25,'#e8780c');ribs(x,1.7,.61,.6,.16,5);rect(x,-2.3,.55,.45,.35,'#a30b10');ribs(x,-2.3,.64,.45,.16,4)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.40,.60,.60,.24,'#b10c12');a(.43,.12,.64,.15,'#dadad6');for(const p of[.56,.69,.82])a(p,.012,.60,.24,'#c9ccd0')});
      both(E,(x,s)=>rect(x,s>0?.57:-.98,.64,.41,.15,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.3,.64,.45,.15,on?'#c00c04':'#200'))},
    parts(put,{at,rb,T}){put('chrome',at(rb(.80,.016,.02,.004),0,.780,2.176));put('chrome',at(rb(.80,.016,.02,.004),0,.580,2.186));for(let i=0;i<9;i++)put('chrome',at(rb(.010,.19,.010,.002,1),-.32+i*.08,.680,2.178));
      put('black',at(rb(.62,.022,.20,.008),0,1.412,-.30));put('sign',at(new T.BoxGeometry(.54,.150,.15),0,1.495,-.30))},
    mats({T,canvas,toTex},o){const c=canvas(512,144),x=c.getContext('2d');x.fillStyle='#fff3c4';x.fillRect(0,0,512,144);x.strokeStyle='#15151a';x.lineWidth=8;x.strokeRect(8,8,496,128);x.fillStyle='#15151a';x.font='900 104px "Arial Black",Arial';x.textAlign='center';x.textBaseline='middle';x.fillText('TAXI',256,78,440);const t=toTex(c,{repeat:false});return{sign:new T.MeshStandardMaterial({map:t,emissive:'#fff',emissiveMap:t,emissiveIntensity:o.lights?1.6:.45,roughness:.4})}}}};
// ---- fetching the shapes
export const DATA={};let loading;
export const usaReady=()=>loading||(loading=Promise.all([import('./cardata-sidewinder.js'),import('./cardata-buckskin.js'),import('./cardata-largo.js'),import('./cardata-governor.js'),import('./cardata-boulevard.js')]).then(L=>{Object.keys(USA).forEach((k,i)=>{DATA[k]=L[i].default})}).catch(e=>{loading=null;throw e}));
// ---- who lines up where
const stops=()=>TOURS.find(t=>t.id==='usa')?.stops||[],asked=typeof location!=='undefined'&&new URLSearchParams(location.search).get('rivals')==='usa';
export const american=c=>asked||stops().includes(c); // ?rivals=usa puts them on any circuit, for testing
// All five race at every stop, in their second colours from the fourth stop on. Pairs swap grid places from stop to stop.
// `as` is the car whose figures they use in a tour, or against a cheaper car, so the difficulty is what the other tours have.
export function americans(c,slow){const i=Math.max(0,stops().indexOf(c)),s=i%2,L=[['governor','sidewinder'][s],['boulevard','buckskin'][s],'largo',['buckskin','boulevard'][s],['sidewinder','governor'][s]],as=['regent','pennine','falchion','pennine','regent'];
  return L.map((k,j)=>({...USA[k].livery,...(i>2?USA[k].alt:{}),...(slow(USA[k].model)?{as:as[j]}:{})}))}
