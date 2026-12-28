// The artwork: invented 1980s sponsors, whole-car paint schemes, and where they sit on each car.
import {canvas,rng} from './tex.js';
import {S,W,H,OZ,Y1,HS,X1} from './decal.js';
const TAU=Math.PI*2;
// ---- sponsors: name, width and height of the drawing, painter ------------------
const type=(x,s,cx,cy,px,font,col,max,o={})=>{x.save();x.translate(cx,cy);if(o.skew)x.transform(1,0,-o.skew,1,0,0);if(o.rot)x.rotate(o.rot);{const w=/^\d+ /.exec(font)||[''];x.font=`${w[0]}${px}px ${font.slice(w[0].length)}`}x.textAlign='center';x.textBaseline='alphabetic';const m=x.measureText(s),k=Math.min(1,max/m.width);x.scale(k,1);const y=(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;x.lineJoin='round';for(const[c,w]of o.lines||[]){x.strokeStyle=c;x.lineWidth=w;x.strokeText(s,0,y)}x.fillStyle=col;x.fillText(s,0,y);x.restore()};
const box=(x,a,b,w,h,r,c)=>{x.fillStyle=c;x.beginPath();x.roundRect(a,b,w,h,r);x.fill()},disc=(x,a,b,r,c)=>{x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,TAU);x.fill()},path=(x,P,c)=>{x.fillStyle=c;x.beginPath();P.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();x.fill()};
const A='Anton,Impact,sans-serif',F='"Alfa Slab One",Rockwell,serif',P='Pacifico,cursive',R='Righteous,Arial,sans-serif',N='"Saira Condensed","Arial Narrow",sans-serif';
export const ADS={
  fizz:['Fizz!',600,300,x=>{x.save();x.beginPath();x.ellipse(300,150,292,142,0,0,TAU);x.fillStyle='#fff';x.fill();x.beginPath();x.ellipse(300,150,278,129,0,0,TAU);x.fillStyle='#e1261c';x.fill();x.clip();for(const[a,b,r]of[[70,190,20],[110,90,13],[520,205,24],[480,75,15],[545,130,11],[60,130,10],[430,250,12],[170,245,14]]){x.strokeStyle='#ffffffb0';x.lineWidth=5;x.beginPath();x.arc(a,b,r,0,TAU);x.stroke()}x.restore();type(x,'Fizz!',300,150,190,P,'#fff',430,{rot:-.08})}],
  gripwell:['Gripwell Tyres',700,220,x=>{box(x,0,0,700,220,18,'#ffcf1a');box(x,10,10,680,200,12,'#111');disc(x,112,110,84,'#ffcf1a');disc(x,112,110,70,'#111');for(let i=0;i<12;i++){x.save();x.translate(112,110);x.rotate(i*TAU/12);box(x,-7,-84,14,18,0,'#111');x.restore()}disc(x,112,110,34,'#ffcf1a');type(x,'GRIPWELL',440,90,128,A,'#ffcf1a',450,{skew:.14});type(x,'TYRES THAT TURN',440,180,44,'900 '+N,'#fff',430)}],
  zapp:['Zapp 48K',600,240,x=>{box(x,0,0,600,240,16,'#0a0a0c');['#e4202c','#f0a400','#2fbf4a','#36d6ff'].forEach((c,i)=>path(x,[[430+i*34,240],[530+i*34,0],[564+i*34,0],[464+i*34,240]].map(([a,b])=>[Math.min(a,598),b]),c));type(x,'ZAPP',225,95,150,R,'#fff',380);type(x,'48K HOME MICRO',222,195,46,'700 '+N,'#36d6ff',370)}],
  tea:['Tuffnell’s Tea',600,300,x=>{box(x,0,0,600,300,150,'#fff3cf');box(x,12,12,576,276,138,'#0f6b3c');type(x,'Tuffnell’s',300,112,104,F,'#fff3cf',470);type(x,'A PROPER BREW',300,232,50,'900 '+N,'#f2c12e',360);box(x,140,178,320,6,0,'#f2c12e')}],
  crunch:['Crunchers',620,260,x=>{const b=[];for(let i=0;i<32;i++){const a=i*TAU/32,r=i%2?1:.86;b.push([310+308*r*Math.cos(a),130+129*r*Math.sin(a)])}path(x,b,'#c4161c');type(x,'CRUNCHERS',310,112,118,A,'#ffd400',480,{skew:.1,lines:[['#5a0a0c',16]]});type(x,'CHEESE & ONION',310,196,40,'900 '+N,'#fff',300)}],
  skylark:['Skylark FM',560,260,x=>{box(x,0,0,560,260,24,'#fff');box(x,10,10,540,240,16,'#f03e8d');for(let i=0;i<3;i++){x.strokeStyle='#ffffff';x.globalAlpha=.9-.25*i;x.lineWidth=11;x.beginPath();x.arc(80,200,38+i*32,-1.35,-.1);x.stroke()}x.globalAlpha=1;disc(x,80,200,15,'#fff');type(x,'Skylark',335,95,108,P,'#fff',390);type(x,'98.4 FM',370,200,68,'900 '+N,'#ffe14a',300)}],
  meridian:['Meridian Oil',600,260,x=>{box(x,0,0,600,260,20,'#fff');box(x,9,9,582,242,13,'#123f8c');disc(x,120,130,88,'#fff');disc(x,120,130,76,'#e4202c');x.strokeStyle='#fff';x.lineWidth=8;for(const w of[26,60]){x.beginPath();x.ellipse(120,130,w,76,0,0,TAU);x.stroke()}x.beginPath();x.moveTo(44,130);x.lineTo(196,130);x.stroke();type(x,'MERIDIAN',400,105,100,A,'#fff',350);type(x,'MOTOR OIL',400,195,54,'900 '+N,'#ffcf1a',340)}],
  zingo:['Zingo Plugs',620,220,x=>{path(x,[[40,0],[620,0],[580,220],[0,220]],'#fff');path(x,[[48,10],[606,10],[570,210],[14,210]],'#ff6a00');path(x,[[150,20],[70,122],[122,122],[86,204],[190,92],[134,92]],'#fff');type(x,'ZINGO',385,88,128,A,'#fff',330,{skew:.16});type(x,'SPARK PLUGS',375,178,50,'900 '+N,'#111',310,{skew:.16})}],
  boing:['Boing! Shocks',560,280,x=>{box(x,0,0,560,280,30,'#111');box(x,8,8,544,264,24,'#7be0ff');x.strokeStyle='#111';x.lineWidth=13;x.lineCap='round';x.beginPath();for(let i=0;i<=60;i++){const t=i/60;x[i?'lineTo':'moveTo'](78+34*Math.cos(t*TAU*4.5),38+t*204)}x.stroke();type(x,'BOING!',340,112,130,F,'#e4202c',390,{rot:-.05,lines:[['#fff',18]]});type(x,'SHOCK ABSORBERS',340,222,44,'900 '+N,'#111',360)}],
  ember:['Ember Exhausts',640,200,x=>{box(x,0,0,640,200,100,'#1a1a1d');box(x,8,8,624,184,92,'#fff');box(x,16,16,608,168,84,'#1a1a1d');const g=x.createLinearGradient(0,30,0,170);g.addColorStop(0,'#ffe14a');g.addColorStop(1,'#f0301c');type(x,'EMBER',330,80,112,R,g,430);type(x,'EXHAUSTS WHILE YOU WAIT',320,154,36,'900 '+N,'#fff',430)}],
  tape:['Maxitape C90',600,300,x=>{box(x,0,0,600,300,26,'#17181c');box(x,24,20,552,200,12,'#f4efe2');['#e4202c','#f07a18','#f6c51d'].forEach((c,i)=>box(x,24,118+i*18,552,18,0,c));type(x,'MAXITAPE',300,68,82,R,'#17181c',500);box(x,150,102,300,86,43,'#17181c');for(const a of[200,400]){disc(x,a,145,31,'#f4efe2');disc(x,a,145,17,'#17181c')}type(x,'C90',300,146,48,'900 '+N,'#fff',90);path(x,[[120,300],[150,238],[450,238],[480,300]],'#2b2d33')}],
  pixel:['Pixel Palace',560,300,x=>{box(x,0,0,560,300,10,'#35e06f');box(x,10,10,540,280,4,'#12082e');const q=['..#.....#..','...#...#...','..#######..','.##.###.##.','###########','#.#######.#','#.#.....#.#','...##.##...'];q.forEach((r,j)=>[...r].forEach((c,i)=>c==='#'&&box(x,203+i*14,28+j*14,14.5,14.5,0,'#ff4fd8')));type(x,'PIXEL PALACE',280,190,78,'900 '+N,'#fff',490);type(x,'AMUSEMENT ARCADE',280,252,42,'700 '+N,'#35e06f',470)}],
  chips:['Harbour Fish Bar',620,270,x=>{box(x,0,0,620,270,24,'#0d3f7a');box(x,10,10,600,250,16,'#fff');box(x,18,18,584,234,10,'#0d3f7a');x.fillStyle='#ffcf1a';x.beginPath();x.ellipse(120,135,72,42,0,0,TAU);x.fill();path(x,[[176,135],[232,92],[232,178]],'#ffcf1a');disc(x,84,124,8,'#0d3f7a');type(x,'Harbour',420,85,96,P,'#fff',330);type(x,'FISH BAR',420,190,76,A,'#ffcf1a',320)}],
  roller:['Starlight Roller Disco',560,300,x=>{const g=x.createLinearGradient(0,0,560,300);g.addColorStop(0,'#5a1fd0');g.addColorStop(1,'#ff3fa4');box(x,0,0,560,300,40,'#fff');box(x,9,9,542,282,32,g);for(const[a,b,r]of[[70,70,34],[492,226,30],[490,60,16],[66,232,14]]){const s=[];for(let i=0;i<10;i++){const t=i*TAU/10-Math.PI/2,q=i%2?r*.42:r;s.push([a+q*Math.cos(t),b+q*Math.sin(t)])}path(x,s,'#ffe14a')}type(x,'Starlight',290,120,120,P,'#fff',400);type(x,'ROLLER DISCO',280,226,66,R,'#ffe14a',370)}],
  nippa:['Nippa Batteries',620,200,x=>{box(x,0,0,560,200,16,'#c98a2c');box(x,560,62,46,76,8,'#d8d8d8');box(x,150,0,410,200,16,'#15161a');box(x,150,0,20,200,0,'#15161a');type(x,'+',76,100,150,'900 '+N,'#15161a',120);type(x,'NIPPA',355,82,120,A,'#fff',340,{skew:.12});type(x,'KEEPS ON GOING',352,166,38,'900 '+N,'#f0a83a',330)}],
  seven:['Number 7',300,300,x=>{disc(x,150,150,148,'#111');disc(x,150,150,138,'#f6f4ee');type(x,'7',150,152,210,'"Arial Black",'+A,'#111',200)}]};
// ---- schemes: drawn in metres. x runs back from the nose along the side, y is height. top() looks down with the nose to the right
export const SWATCH={red:'#d8141f',orange:'#ff6a00',yellow:'#ffcf1a',green:'#0f8a43',sky:'#37b4ea',blue:'#15399a',pink:'#f03e8d',white:'#f7f5ee',black:'#101114'};
// paint for the whole car: colours from the brochures and rally stages of the day
export const PAINT=[['Signal red','#c8120f'],['Burgundy','#5c0d1b'],['Tangerine','#f0640a'],['Sunflower','#f3b400'],['Lime','#80d616'],['Racing green','#0d3f27'],['Mint','#8fd3b6'],['Sky blue','#5fb1e0'],['Royal blue','#14489a'],['Navy','#111d42'],['Purple','#5b1fa8'],['Hot pink','#e83e8c'],['Beige','#cdbb92'],['Chocolate','#43281a'],['White','#f1f0ea'],['Silver','#aeb4ba'],['Black','#131417']];
const mixc=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
// tongues of fire sweeping back from the nose: long curling licks with round gaps between them, drawn three times, each smaller and hotter.
// T: gaps as [distance back, across]; L: tips between them as [distance back, across]. y0 and y1 close the shape at the edges
function licks(x,cols,T,L,y0,y1){cols.forEach((c,q)=>{const k=1-.20*q,r=.020+.013*q;x.fillStyle=c;x.beginPath();x.moveTo(-.3,y0);let px=T[0][0]*k,py=y0;x.lineTo(px,py);
    L.forEach(([a,b],i)=>{const n=T[i+1],lx=a*k,nx=n?n[0]*k:T[0][0]*k,ny=n?n[1]:y1,w=lx-px,v=lx-nx;x.bezierCurveTo(px+w*.35,py,px+w*.55,b-.055,lx,b);x.bezierCurveTo(nx+v*.60,b-.005,nx+v*.42,ny-r,nx,n?ny-r:ny);if(n)x.arc(nx,ny,r,-Math.PI/2,Math.PI/2,true);px=nx;py=ny+(n?r:0)});x.lineTo(-.3,y1);x.closePath();x.fill()})}
const heat=c=>{const h=c===SWATCH.yellow||c===SWATCH.white?SWATCH.orange:SWATCH.yellow;return[c,mixc(c,h,.5),mixc(c,h,.92)]};
const flames=(x,c)=>licks(x,heat(c),[[1.0,0],[1.45,.42],[1.05,.54],[1.65,.655],[1.2,.78]],[[2.2,.36],[3.2,.51],[2.45,.645],[3.6,.80],[2.7,.93]],.24,1.05);
export const ART={
  stripes:['Racing stripes','blue',(x,c)=>{x.fillStyle=c;x.fillRect(-.1,.43,4.7,.10);x.fillRect(-.1,.555,4.7,.03)},(x,c)=>{x.fillStyle=c;for(const s of[1,-1]){x.fillRect(-2.25,s*.17-.10,4.5,.20);x.fillRect(-2.25,s*.32-.015,4.5,.03)}}],
  flames:['Flames','red',flames,(x,c)=>{x.save();x.translate(2.15,0);x.scale(-1,1);licks(x,heat(c),[[.3,0],[.42,-.52],[.30,-.30],[.46,-.10],[.46,.10],[.30,.30],[.42,.52]],[[.75,-.70],[1.15,-.42],[.85,-.20],[1.30,0],[.85,.20],[1.15,.42],[.75,.70]],-1,1);x.restore()}],
  bolt:['Lightning','yellow',(x,c)=>{const b=(d,q)=>{x.fillStyle=q;x.beginPath();[[.3-d,.52],[1.75,.80+d],[1.62,.62+d*.4],[3.0+d,.86+d],[2.72,.60+d*.3],[4.5+d*3,.70],[2.45-d,.40-d],[2.62,.56-d*.3],[1.30-d,.36-d],[1.47,.56-d*.3]].forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();x.fill()};b(.028,c===SWATCH.black?SWATCH.white:'#101114');b(0,c)}],
  cheq:['Chequers','black',(x,c)=>{const n=.085;for(let i=0;i<54;i++)for(let j=0;j<3;j++){const X=4.5-i*n,k=i/54;x.globalAlpha=k<.45?1:Math.max(0,1-(k-.45)/.4);x.fillStyle=(i+j)%2?c:c===SWATCH.white?SWATCH.black:SWATCH.white;x.fillRect(X-n,.40+j*n,n+.001,n+.001)}x.globalAlpha=1},(x,c)=>{const n=.12;for(let i=0;i<4;i++)for(let j=0;j<16;j++){x.fillStyle=(i+j)%2?c:c===SWATCH.white?SWATCH.black:SWATCH.white;x.fillRect(.55+i*n,-.96+j*n,n+.001,n+.001)}}],
  sunset:['Sunset','pink',(x,c)=>{const q=[c,mixc(c,SWATCH.orange,.55),mixc(c,SWATCH.yellow,.6),SWATCH.yellow];q.forEach((k,i)=>{x.strokeStyle=k;x.lineWidth=.062;x.lineJoin='round';x.beginPath();x.moveTo(-.1,.36+i*.066);x.lineTo(2.25-i*.03,.36+i*.066);x.lineTo(3.05-i*.03,.68+i*.066);x.lineTo(4.7,.68+i*.066);x.stroke()})}],
  splash:['Paint splash','sky',(x,c)=>{const R=rng(29);for(const[k,q]of[[0,c],[1,mixc(c,SWATCH.white,.55)],[2,mixc(c,'#101114',.35)]])for(let i=0;i<20;i++){const X=R.r(.2,4.3),Y=R.r(.32,.9),r=R.r(.03,k?.09:.16);x.fillStyle=q;x.beginPath();for(let a=0;a<=40;a++){const t=a/40*TAU,e=r*(1+.16*Math.sin(t*3+i)+.13*Math.sin(t*5+i*2));x[a?'lineTo':'moveTo'](X+e*Math.cos(t)*1.3,Y+e*Math.sin(t))}x.fill();for(let j=0;j<7;j++){const a=R.r(0,TAU),d=r*R.r(1.2,2.1),z=r*R.r(.09,.2),X2=X+d*Math.cos(a)*1.3,Y2=Y+d*Math.sin(a);x.strokeStyle=q;x.lineCap='round';x.lineWidth=z*.9;x.beginPath();x.moveTo(X,Y);x.lineTo(X2,Y2);x.stroke();x.beginPath();x.arc(X2,Y2,z,0,TAU);x.fill()}}}]};
// ---- where things go. Sides: distance forward of the middle, height, width, height of the patch. Top: distance forward, length, width
const FIT={
  roadster:{door:[.03,.56,.80,.32],wing:[.61,.50,.24,.24],rear:[-1.12,.745,.62,.14],bonnet:[1.10,.62,1.10],roof:[-1.55,.52,1.15]},
  pennine:{door:[.12,.66,.92,.34],wing:[1.13,.755,.50,.13],rear:[-1.02,.80,.56,.17],bonnet:[1.30,.56,1.05],roof:[-.42,.70,.86]},
  regent:{door:[.12,.755,.92,.27],wing:[1.20,.79,.60,.14],rear:[-1.08,.80,.62,.15],bonnet:[1.62,.60,1.05],roof:[-.40,.66,.86]},
  falchion:{door:[.12,.63,.92,.34],wing:[1.12,.685,.50,.12],rear:[-1.25,.72,.46,.13],bonnet:[1.55,.60,.68],roof:[-.38,.46,.76]},
  stanmore:{door:[-.03,.70,.92,.30],wing:[1.12,.725,.50,.12],rear:[-1.12,.79,.52,.15],bonnet:[1.45,.56,1.0],roof:[-.60,.55,.82]},
  skiddaw:{door:[.12,.745,.90,.27],wing:[1.18,.77,.50,.13],rear:[-1.10,.80,.56,.15],bonnet:[1.81,.32,1.05],roof:[-.60,.55,.82]},
  belgrave:{door:[.05,.695,.90,.30],wing:[1.28,.735,.52,.12],rear:[-1.10,.775,.54,.14],bonnet:[1.45,.56,1.0],roof:[-.52,.55,.82]},
  halberd:{door:[.20,.62,.86,.32],wing:[1.20,.665,.44,.10],rear:[-1.22,.695,.44,.105],bonnet:[1.60,.46,.70],roof:[-.38,.44,.76]}};
const ANY={door:[.10,.68,.88,.32],wing:[1.18,.77,.50,.13],rear:[-1.12,.80,.54,.15],bonnet:[1.45,.55,.95],roof:[-.40,.60,.80]};
export const OPEN=m=>m==='roadster';
export const fit=(m,k)=>(FIT[m]||ANY)[k];
export const SIZE={s:.68,m:1,l:1.32};
// a sponsor as its own canvas, scaled to fit; kept because the picker shows them all
const made={};
export function ad(id){if(made[id])return made[id];const[,w,h,f]=ADS[id],c=canvas(w,h);f(c.getContext('2d'));return made[id]=c}
export function artThumb(id,col,w=300){const c=canvas(w,Math.round(w*.2)),x=c.getContext('2d'),k=w/4.5;x.setTransform(k,0,0,-k,0,k*.98);ART[id][2](x,col);return c}
// paint the whole sheet. look: {art:{id,c},door:{id,s},...}; pic(id) gives an uploaded picture
export function sheet(model,look,pic,half=false){const q=half?.5:1,c=canvas(W*q,H*q),x=c.getContext('2d'),q0=()=>{x.setTransform(q,0,0,q,0,0)};x.imageSmoothingQuality='high';
  const src=id=>ADS[id]?ad(id):pic(id);
  const clip=(y,h)=>{q0();x.beginPath();x.rect(0,y,W,h);x.clip()};
  const put=(im,w,h)=>{const k=Math.min(w/im.width,h/im.height),a=im.width*k,b=im.height*k;x.drawImage(im,-a/2,-b/2,a,b)};
  for(const e of[-1,1]){const Y=e<0?0:HS;x.save();clip(Y,HS);const A=look.art;
    if(A&&ART[A.id]){const v=ART[A.id];x.transform(e<0?S:-S,0,0,-S,e<0?0:2*OZ*S,Y+Y1*S);v[2](x,SWATCH[A.c]||SWATCH[v[1]])}
    else if(A){const im=pic(A.id);if(im){const w=4.3*S,h=HS,k=Math.max(w/im.width,h/im.height);x.beginPath();x.rect(OZ*S-w/2,Y,w,h);x.clip();x.drawImage(im,OZ*S-im.width*k/2,Y+h/2-im.height*k/2,im.width*k,im.height*k)}}
    for(const s of['wing','rear','door']){const o=look[s],im=o&&src(o.id);if(!im)continue;const[z,y,w,h]=fit(model,s),k=SIZE[o.s]||1;q0();x.translate((OZ+e*z)*S,Y+(Y1-y)*S);put(im,w*k*S,h*k*S)}
    x.restore()}
  x.save();clip(2*HS,H-2*HS);const A=look.art;
  if(A&&ART[A.id]?.[3]){x.transform(S,0,0,-S,OZ*S,2*HS+X1*S);ART[A.id][3](x,SWATCH[A.c]||SWATCH[ART[A.id][1]])}
  for(const s of['bonnet','roof']){const o=look[s],im=o&&src(o.id);if(!im)continue;const[z,l,w]=fit(model,s),k=SIZE[o.s]||1;q0();x.translate((OZ+z)*S,2*HS+X1*S);x.rotate(s==='bonnet'?-Math.PI/2:Math.PI/2);put(im,w*k*S,l*k*S)}
  x.restore();return c}
export const KITS={
  works:['Works team',{art:{id:'stripes',c:'blue'},door:{id:'seven',s:'m'},wing:{id:'meridian',s:'l'},rear:{id:'zingo',s:'m'},bonnet:{id:'meridian',s:'m'},roof:{id:'gripwell',s:'m'}}],
  rally:['Rally stage',{art:{id:'sunset',c:'red'},door:{id:'gripwell',s:'m'},wing:{id:'boing',s:'l'},rear:{id:'ember',s:'m'},bonnet:{id:'gripwell',s:'m'},roof:{id:'seven',s:'l'}}],
  seafront:['Seafront special',{art:{id:'splash',c:'sky'},door:{id:'chips',s:'m'},wing:{id:'fizz',s:'l'},rear:{id:'skylark',s:'l'},bonnet:{id:'chips',s:'m'},roof:{id:'fizz',s:'m'}}],
  arcade:['Arcade night',{art:{id:'bolt',c:'pink'},door:{id:'pixel',s:'m'},wing:{id:'tape',s:'l'},rear:{id:'zapp',s:'l'},bonnet:{id:'roller',s:'m'},roof:{id:'zapp',s:'m'}}],
  hotrod:['Hot rod',{art:{id:'flames',c:'red'},rear:{id:'ember',s:'l'},roof:{id:'nippa',s:'m'}}],
  brew:['Village fête',{art:{id:'cheq',c:'green'},door:{id:'tea',s:'m'},wing:{id:'crunch',s:'l'},rear:{id:'nippa',s:'l'},bonnet:{id:'tea',s:'m'},roof:{id:'crunch',s:'m'}}]};
