// The four extra cars. Shapes come from bake/specs.mjs; this file holds everything else that makes each one itself:
// size for the physics, paint, lamps, bumper colours, plates and add-on parts. cars.js reads it wherever a car is not one of the first three.
//   cz, sy  how far the cabin sits back, and how low the seats are
//   num     racing number: centre along the car, height, size
//   well    shader test for recesses that should be black
//   paint   o.bare is 'art' or 'door' when a sticker covers the factory stripes
//   bump    shader for the trim part: tc.rgb colour, tc.a 0 plastic, 1 painted, 2 chrome
const BLACK='#0b0b0c',IT='italic 900 $ "Arial Black",Arial';
export const KITS={
  stanmore:{
    model:{name:'Stanmore 2.8i',tag:'Fastback coupé',engine:'2.8 litre V6, race tuned',bhp:205,kg:1130,top:143,accel:.98,grip:1.02,turn:1.06,year:1984,tier:1},
    livery:{model:'stanmore',paint:'#14489a',lower:'#b9bec4',accent:'#e9ecef',metallic:true,plate:'B280 STN'},
    rival:{paint:'#101114',lower:'#101114',accent:'#d9a93a',metallic:false,plate:'C28 INJ',who:'T. Ashdown'},
    hl:2.18,hw:.83,hx:.826,mx:.76,tw:.735,cz:-.22,sy:-.04,val:.31,num:[-.02,.69,.80],badge:.845,wheels:'pepper',pitch:56,twin:1,slats:6,acc:'#c9ccd0',
    front:[.405,2.236,-.02],rear:[.70,-2.142,.11],pipes:[[.46,.030],[.38,.030]],
    bump:'if((z>1.52||z<-1.52)&&y<.6&&abs(y-.462)<.0055)tc=vec4(uAcc,0.);',
    paint({A,poly,text},o){A.sides((x,f)=>{x.fillStyle=o.lower;x.fillRect(-2.25,0,4.5,.545);if(o.bare==='art')return;x.fillStyle=o.accent;x.fillRect(-2.25,.552,4.5,.007);x.fillRect(-2.25,.566,4.5,.003);
        text(x,f,'2.8i',1.02,.700,.070,IT,o.accent,.12)});
      A.ends(x=>{x.fillStyle=o.lower;x.fillRect(-1,0,2,.545);x.fillStyle=o.accent;x.fillRect(-1,.552,2,.007)})},
    lamps({A,E,rect,ribs,both,on}){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.69:-.95,.5,.26,.25,'#e8780c')});
      A.sides(x=>{rect(x,1.7,.5,.45,.25,'#e8780c');ribs(x,1.7,.55,.6,.15,6);rect(x,-2.2,.55,.4,.3,'#a30b10');rect(x,-2.2,.735,.4,.08,'#e0700c');ribs(x,-2.2,.6,.4,.2,7)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.38,.6,.58,.24,'#b10c12');a(.40,.13,.60,.20,'#dadad6');a(.53,.45,.735,.08,'#e0700c');ribs(x,s>0?.38:-.98,.60,.6,.20,7)});
      both(E,(x,s)=>rect(x,s>0?.545:-.95,.605,.40,.12,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.2,.6,.4,.13,on?'#c00c04':'#200'))},
    parts(put,{at,rb}){put('chrome',at(rb(.70,.008,.006,.002),0,.700,2.142));put('chrome',at(rb(.70,.008,.006,.002),0,.550,2.176))}},
  skiddaw:{
    model:{name:'Skiddaw 4x4 Turbo',tag:'Rally coupé',engine:'2.1 litre turbo',bhp:220,kg:1250,top:142,accel:1.03,grip:1.055,turn:1.08,year:1985,tier:2},
    livery:{model:'skiddaw',paint:'#f1f0ea',accent:'#121214',flash:['#f0560f','#ffb21a','#121214'],alloy:'white',plate:'C404 SKD'},
    rival:{paint:'#c9cdd2',flash:['#0b7a5a','#8fd14a','#101114'],plate:'D44 RLY',who:'M. Kendal'},
    hl:2.14,hw:.87,hx:.803,mx:.76,tw:.765,cz:0,sy:-.02,val:.21,num:[.10,.70,.84],badge:.900,wheels:'five',pitch:58,twin:1,slats:5,acc:'#111',
    front:[.445,2.156,-.02],rear:[.425,-2.188,0],pipes:[[.48,.038]],
    well:'if(q.x<.176&&abs(q.y-.875)<.021&&q.z>1.49&&q.z<1.64)well=1.;if(q.x<.146&&abs(q.y-1.362)<.016&&q.z>.05&&q.z<.19)well=1.;',
    bump:'if(y<.6&&((z>1.45&&y>.215&&!(x<.468&&abs(y-.33)<.070&&z>1.75))||(z<-1.45&&y>.295)))tc=vec4(uPa,1.);if(y>.9)tc=vec4(uPa,1.);if(y<.6&&(z>1.45||z<-1.45)&&abs(y-.487)<.006)tc=vec4(vec3(.012),0.);',
    paint({A,poly,text},o){const C=o.flash;if(o.bare!=='art')A.sides((x,f)=>{const w=[.34,.15,.10];let z=-.62;w.forEach((k,i)=>{x.fillStyle=C[i];poly(x,[[z,.0],[z-k,.0],[z-k-.62,1.0],[z-.62,1.0]]);x.fill();z-=k+.03});
        if(o.bare)return;text(x,f,'4×4',.50,.665,.100,IT,o.accent,.12);text(x,f,'SKIDDAW',.20,.425,.105,IT,o.accent,.12)});
      A.top(x=>{if(o.bare!=='art')C.forEach((k,i)=>{x.fillStyle=k;x.fillRect(.95,.30+[0,.17,.25][i],1.3,[.15,.06,.04][i])});x.fillStyle=BLACK;for(let i=0;i<5;i++)x.fillRect(1.12+i*.04,.0,.02,.13)});
      A.back((x,f)=>text(x,f,'TURBO',0,.60,.038,IT,o.accent,.12))},
    lamps({A,E,rect,ribs,both,on}){A.front(x=>{for(const s of[1,-1])rect(x,s>0?.71:-.95,.5,.25,.3,'#e8780c')});
      A.sides(x=>{rect(x,1.6,.5,.5,.3,'#e8780c');ribs(x,1.6,.565,.6,.175,7);rect(x,-2.2,.6,.4,.3,'#8a0a10');ribs(x,-2.2,.63,.4,.19,7)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(0,.38,.6,.24,'#2b0608');a(.38,.6,.6,.24,'#b10c12');a(.38,.11,.63,.095,'#dadad6');a(.49,.46,.735,.09,'#d2640c');ribs(x,s>0?0:-.95,.63,.95,.19,9)});
      both(E,(x,s)=>rect(x,s>0?.51:-.95,.635,.44,.09,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.2,.6,.4,.13,on?'#c00c04':'#200'))},
    parts(put,{at,rb,T}){for(const s of[1,-1])for(const[x,y,z]of[[.155,.665,2.150],[.375,.470,2.185]]){const X=s*x;put('black',at(new T.CylinderGeometry(.080,.055,.070,28),X,y,z,Math.PI/2));put('chrome',at(new T.TorusGeometry(.079,.0055,8,32),X,y,z+.036));put('lens',at(new T.SphereGeometry(.076,24,10).scale(1,1,.18),X,y,z+.032));put('black',at(rb(.02,.16,.02,.004),X,y-.105,z-.02))}}},
  belgrave:{
    model:{name:'Belgrave V12',tag:'Grand tourer',engine:'5.3 litre V12',bhp:333,kg:1640,top:168,accel:1.09,grip:1.055,turn:1.0,year:1986,tier:3},
    livery:{model:'belgrave',paint:'#5c0d1b',accent:'#d9b25a',metallic:true,plate:'V12 BLG'},
    rival:{paint:'#12382a',accent:'#d9c48a',metallic:true,plate:'D12 GTC',who:'R. Fane'},
    hl:2.25,hw:.885,hx:.878,mx:.79,tw:.785,cz:-.15,sy:-.09,val:.345,num:[.02,.665,.78],badge:.742,badgeX:.36,wheels:'lattice',pitch:44,slats:4,seat:'tan',acc:'#cfd2d6',
    front:[.405,2.280,-.02],rear:[.665,-2.222,.27],pipes:[[.50,.034],[.42,.034],[-.50,.034],[-.42,.034]],
    bump:'if(y<.6&&(z>1.54||z<-1.51)&&y>.462)tc=vec4(.80,.82,.84,2.);if(z<1.1&&z>-.9&&abs(y-.50)<.02)tc=vec4(.80,.82,.84,2.);',
    paint({A,text},o){if(o.bare!=='art')A.sides((x,f)=>{x.fillStyle=o.accent;x.fillRect(-2.2,.772,4.4,.006);x.fillRect(-2.2,.784,4.4,.0025);text(x,f,'V12',1.0,.655,.045,'italic 700 $ Georgia,serif',o.accent,0)});
      A.top(x=>{x.fillStyle=o.accent;x.fillRect(.95,.265,1.1,.005)})},
    lamps({A,E,rect,ribs,both,on}){A.sides(x=>{rect(x,-2.3,.5,.4,.3,'#a30b10');rect(x,-2.3,.695,.4,.08,'#d8680c');ribs(x,-2.3,.56,.4,.21,6)});
      both(A,(x,s)=>{const a=(p,w,y,h,c)=>rect(x,s>0?p:-p-w,y,w,h,c);a(.44,.55,.55,.23,'#b10c12');a(.46,.12,.565,.11,'#dadad6');a(.44,.55,.695,.08,'#d8680c');ribs(x,s>0?.44:-.99,.56,.55,.21,6)});
      both(E,(x,s)=>rect(x,s>0?.59:-.95,.565,.36,.12,on?'#ff1408':'#300'));E.sides(x=>rect(x,-2.3,.56,.4,.12,on?'#c00c04':'#200'))},
    parts(put,{at,rb,T}){put('chrome',at(rb(.76,.012,.02,.004),0,.652,2.176));put('chrome',at(rb(.76,.012,.02,.004),0,.520,2.216));for(const s of[1,-1]){put('chrome',at(rb(.012,.14,.02,.004),s*.382,.585,2.188,-.28));put('amber',at(rb(.15,.035,.02,.006),s*.62,.400,2.196,0,s*.22))}
      for(let i=1;i<14;i++)put('chrome',at(rb(.0045,.115,.006,.002,1),-.37+.74*i/14,.585,2.192,-.28))}},
  halberd:{
    model:{name:'Halberd Twin Turbo',tag:'Mid-engined supercar',engine:'2.9 litre twin-turbo V8',bhp:400,kg:1160,top:185,accel:1.16,grip:1.10,turn:1.06,year:1987,tier:4},
    livery:{model:'halberd',paint:'#5b1fa8',accent:'#f4f1ff',metallic:true,plate:'E288 HTT'},
    rival:{paint:'#d8dade',accent:'#15151a',metallic:true,plate:'E1 HBD',who:'V. Sterling'},
    hl:2.15,hw:.925,hx:.888,mx:.73,tw:.82,cz:.04,sy:-.16,mid:1,val:.19,num:[.20,.60,.74],badge:.848,wheels:'five',pitch:50,acc:'#111',
    front:[.247,2.182,-.05],rear:[.375,-2.160,0],pipes:[[.16,.038],[0,.030],[-.16,.038]],popup:[.56,.63,1.62],
    well:'if(q.x>.7&&abs(q.z+.62)<.214&&abs(q.y-.555)<.144)well=1.;if(q.y>.64&&q.y<.78&&abs(q.x-.42)<.017+(1.24-q.z)*.24&&abs(q.z-1.12)<.122)well=1.;',
    bump:'if(y<.6&&((z>1.61&&y>.185&&!(x<.505&&abs(y-.25)<.048&&z>1.8))||(z<-1.59&&y>.285)))tc=vec4(uPa,1.);',
    paint({A,B,Rr,text},o){A.sides((x,f)=>{x.fillStyle=BLACK;x.fillRect(-2.2,0,4.5,.25);if(o.bare!=='art')text(x,f,'TWIN TURBO',-1.72,.655,.044,IT,o.accent,.12)});
      A.back(x=>{x.fillStyle=BLACK;x.fillRect(-.84,.585,1.68,.24)});
      for(const[Q,c]of[[A,'rgba(4,4,6,.92)'],[B,'#000']])Q.top(x=>{x.strokeStyle=c;x.lineWidth=.009;x.strokeRect(1.50,.40,.25,.31)});
      A.top(x=>{x.fillStyle='#08080a';for(let i=0;i<7;i++)x.fillRect(-1.56-i*.055,.0,.030,.46)})},
    lamps({A,E,rect,head,headE,on}){A.top(x=>{x.fillStyle='#8d969d';x.fillRect(1.7,.37,.5,.25);x.fillStyle='#e8780c';x.fillRect(1.7,.63,.5,.32)});A.front(x=>{head(x,.37,.62,.33,.42);for(const s of[1,-1])rect(x,s>0?.63:-.95,.3,.32,.15,'#e8780c')});E.front(x=>headE(x,.37,.62,.33,.42));A.sides(x=>rect(x,1.6,.3,.5,.2,'#e8780c'));
      // red clusters behind full-width slats
      A.back(x=>{for(const s of[1,-1]){rect(x,s>0?.32:-.80,.62,.48,.17,'#b10c12');rect(x,s>0?.32:-.44,.62,.12,.17,'#d8680c');rect(x,s>0?.24:-.31,.655,.07,.10,'#dadad6')}for(let i=0;i<5;i++)rect(x,-.82,.625+i*.036,1.64,.013,'#0a0a0b')});
      E.back(x=>{for(const s of[1,-1])for(let i=0;i<5;i++)rect(x,s>0?.45:-.80,.638+i*.036,.35,.022,on?'#ff1408':'#300')})},
    parts(put,{at,rb}){for(const s of[1,-1])for(let i=0;i<4;i++)put('body',at(rb(.10,.020,.44,.007),s*(.852+(i===3?-.004:0)),.462+i*.062,-.62,0,s*.02));
      for(let i=0;i<6;i++){const z=-.86-i*.105;put('blackGloss',at(rb(.90-i*.012,.010,.080,.004),0,1.058+(z+.66)*.175+.004,z,.02))}
      put('black',at(rb(1.30,.018,.16,.006),0,.150,2.07))}}};
