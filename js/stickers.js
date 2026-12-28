// Paint and stickers for the player's cars: any body colour, ready-made kits, single stickers in six places, and pictures of the player's own.
// "None" is the standard choice and leaves a car exactly as it was built.
import {canvas} from './tex.js';
import {ADS,ART,KITS,SWATCH,PAINT,OPEN,ad,artThumb,sheet} from './stickart.js';
import {MODELS,LIVERY} from './cars.js';
const KEY='sgp-stickers',PIC='sgp-pic-',MAX=12,BIG=512,CAP=180000,SPOTS=['art','door','wing','rear','bonnet','roof'];
const label=(s,m)=>({art:'Whole side',door:'Door',wing:'Front wing',rear:'Rear wing',bonnet:'Bonnet',roof:OPEN(m)?'Boot':'Roof'})[s];
let S={v:1,t:0,cars:{},pics:[]},clear=false;const pics=new Map(); // id -> {src, cut, im}
// ---- keeping things: this browser first, and the player's own private storage where the page has it
let cloud;const store=()=>cloud||(cloud=(async()=>{try{if(!self.claude?.use)return null;const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return null;const id=await user.id();return id?db.collection('data/users/'+id):null}catch{return null}})());
const local=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},keep=(k,o)=>{try{o?localStorage.setItem(k,JSON.stringify(o)):localStorage.removeItem(k);return true}catch{return false}};
const isHex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/.test(s);
const isId=s=>typeof s==='string'&&/^\w{1,24}$/.test(s);
// only known shapes are taken from storage
function tidy(o){if(!o||o.v!==1||typeof o.cars!=='object')return null;const n={v:1,t:+o.t||0,cars:{},pics:Array.isArray(o.pics)?o.pics.filter(isId).slice(0,MAX):[]};
  const one=l=>{const r={};for(const s of SPOTS){const q=l&&l[s];if(q&&isId(q.id))r[s]=s==='art'?{id:q.id,...(SWATCH[q.c]?{c:q.c}:{})}:{id:q.id,s:['s','m','l'].includes(q.s)?q.s:'m'}}return r};
  for(const m in o.cars)if(isId(m)){const c=o.cars[m]||{};n.cars[m]={use:c.use==='mine'||KITS[c.use]?c.use:'none',...(c.mine?{mine:one(c.mine)}:{}),...(isHex(c.paint)?{paint:c.paint}:{})}}return n}
let queue=Promise.resolve();const push=(k,o)=>{queue=queue.then(async()=>{try{const c=await store();if(c&&clear)await(o?c.doc(k).set(o):c.doc(k).delete())}catch{}})};
function save(){S.t=Date.now();const ok=keep(KEY,S);push('stickers',JSON.parse(JSON.stringify(S)));return ok}
// ---- pictures
const decode=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src});
// clear a plain background, working inwards from the edges so that the same colour inside the picture stays
function cutout(im){const w=im.width,h=im.height,c=canvas(w,h),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const D=x.getImageData(0,0,w,h),d=D.data,n=w*h,seen=new Uint8Array(n),st=[];
  const corner=[0,w-1,(h-1)*w,n-1].map(i=>[d[i*4],d[i*4+1],d[i*4+2]]),far=(i,q)=>Math.abs(d[i*4]-q[0])+Math.abs(d[i*4+1]-q[1])+Math.abs(d[i*4+2]-q[2]);
  const bg=corner.map(q=>[q,corner.filter(r=>Math.abs(q[0]-r[0])+Math.abs(q[1]-r[1])+Math.abs(q[2]-r[2])<40).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const add=i=>{if(!seen[i]&&(d[i*4+3]<8||far(i,bg)<72)){seen[i]=1;st.push(i)}};for(let i=0;i<w;i++){add(i);add(n-1-i)}for(let j=0;j<h;j++){add(j*w);add(j*w+w-1)}
  while(st.length){const i=st.pop(),a=i%w;d[i*4+3]=0;if(a)add(i-1);if(a<w-1)add(i+1);if(i>=w)add(i-w);if(i<n-w)add(i+w)}
  // soften the cut edge a little
  for(let i=w+1;i<n-w-1;i++)if(!seen[i]&&d[i*4+3]>0){const k=seen[i-1]+seen[i+1]+seen[i-w]+seen[i+w];if(k)d[i*4+3]=Math.min(d[i*4+3],255*(1-k*.2))}
  x.putImageData(D,0,0);return trim(c)}
function trim(c){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,e=-1,f=-1;for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(d[(j*w+i)*4+3]>12){if(i<a)a=i;if(i>e)e=i;if(j<b)b=j;if(j>f)f=j}
  if(e<0||(e-a+1===w&&f-b+1===h))return c;const o=canvas(e-a+1,f-b+1);o.getContext('2d').drawImage(c,-a,-b);return o}
async function unpack(o){const i=await decode(o.src),c=canvas(i.naturalWidth,i.naturalHeight);c.getContext('2d').drawImage(i,0,0);return{src:o.src,cut:!!o.cut,raw:c,im:o.cut?cutout(c):c}}
async function readFile(f){let i;try{i=await createImageBitmap(f)}catch{i=await decode(await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)}))}
  const w0=i.width||BIG,h0=i.height||BIG;let k=Math.min(1,BIG/Math.max(w0,h0));if(/svg/.test(f.type))k=BIG/Math.max(w0,h0);
  for(let n=0;n<5;n++,k*=.75){const c=canvas(Math.max(1,Math.round(w0*k)),Math.max(1,Math.round(h0*k))),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,c.width,c.height);const t=trim(c);let s=t.toDataURL('image/webp',.86);if(!s.startsWith('data:image/webp'))s=t.toDataURL('image/png');if(s.length<CAP)return s}
  throw Error('too big')}
const okPic=o=>o&&typeof o.src==='string'&&/^data:image\/(webp|png);base64,/.test(o.src)&&o.src.length<CAP*1.2;
const loadPics=async(from)=>{await Promise.all(S.pics.map(async id=>{if(pics.has(id))return;try{const o=await from(id);if(okPic(o))pics.set(id,await unpack(o))}catch{}}))};
// ---- looks
const pic=id=>pics.get(id)?.im;
const entry=m=>S.cars[m]||(S.cars[m]={use:'none'});
// a kit's scheme turns white on a car whose own paint is nearly the same colour
const near=(a,b,d=110)=>[1,3,5].reduce((s,i)=>s+Math.abs(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16)),0)<d;
const kit=(m,k)=>{const l=KITS[k]?.[1],p=S.cars[m]?.paint||LIVERY[m]?.paint;return l?.art&&isHex(p)&&near(p,SWATCH[l.art.c])?{...l,art:{...l.art,c:'white'}}:l||null};
// the player's colour for a car, as options for makeCar. Factory lines that would vanish against it turn black or white
export const coatOf=m=>{const L=LIVERY[m],p=S.cars[m]?.paint;if(!L||!p||p===L.paint)return{};const dark=[1,3,5].reduce((s,i)=>s+parseInt(p.slice(i,i+2),16)*[.3,.59,.11][(i-1)/2],0)<120,see=c=>isHex(c)&&near(c,p,190)?dark?'#f2f2ee':'#121214':c,o={paint:p};
  if(L.accent)o.accent=see(L.accent);for(const k of['stripes','flash'])if(L[k])o[k]=L[k].map(see);return o};
const chosen=m=>{const c=S.cars[m];return!c||c.use==='none'?null:c.use==='mine'?c.mine||null:kit(m,c.use)};
const wrap=(m,l)=>{if(!l)return null;const r={};for(const s of SPOTS){const q=l[s];if(q&&(pics.has(q.id)||(s==='art'?ART:ADS)[q.id]))r[s]=q}return Object.keys(r).length?{...r,draw:()=>sheet(m,r,pic)}:null};
export const lookOf=m=>wrap(m,chosen(m));
export const kitLook=(k,m='roadster')=>wrap(m,kit(m,k));
export async function stickersReady(){const o=tidy(local(KEY));if(o)S=o;await loadPics(async id=>local(PIC+id))}
const el=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)a==='on'?e.addEventListener('click',p.on):a in e&&a!=='list'?e[a]=p[a]:e.setAttribute(a,p[a]);e.append(...k.filter(q=>q!=null));return e};
export class Stickers{
  constructor(game){this.g=game;this.spot='door';document.head.append(el('link',{rel:'stylesheet',href:new URL('../css/stickers.css',import.meta.url).href}));
    const p=this.p=el('section',{id:'stick',hidden:true});p.setAttribute('aria-label','Paint and stickers');document.body.append(p);
    this.file=el('input',{type:'file',accept:'image/*',multiple:true,hidden:true});this.file.addEventListener('change',()=>{const f=[...this.file.files];this.file.value='';this.take(f)});document.body.append(this.file);
    addEventListener('keydown',e=>{if(!this.on)return;if(e.code==='Escape'){e.preventDefault();this.close()}e.stopImmediatePropagation()}); // ahead of the game's own keys, after the controller's

    const v=document.getElementById('view');v.addEventListener('pointerdown',e=>{if(this.on){this.drag=e.clientX;v.setPointerCapture(e.pointerId)}});v.addEventListener('pointermove',e=>{if(this.on&&this.drag!=null){this.a-=(e.clientX-this.drag)*.008;this.drag=e.clientX;this.goal=null}});for(const n of['pointerup','pointercancel'])v.addEventListener(n,()=>this.drag=null);
    addEventListener('dragover',e=>{if(this.on)e.preventDefault()});addEventListener('drop',e=>{if(this.on){e.preventDefault();this.take([...e.dataTransfer.files])}});
    this.sync()}
  look(m){return lookOf(m)}
  // the player's own storage may hold a newer set, made on another computer
  async sync(){const c=await store();if(!c)return;try{const s=await c.doc('stickers').get(),o=s.exists?tidy(s.data()):null;if(!s.metadata?.fromCache)clear=true;
      if(o&&o.t>S.t){S=o;keep(KEY,S);await loadPics(async id=>local(PIC+id)||(async()=>{const q=await c.doc('pic-'+id).get();const d=q.exists?q.data():null;if(okPic(d))keep(PIC+id,{src:d.src,cut:!!d.cut});return d})());this.show();if(this.on)this.draw()}
      else if(S.t&&clear&&(!o||o.t<S.t)){push('stickers',JSON.parse(JSON.stringify(S)));for(const id of S.pics)if(!o?.pics.includes(id)&&pics.has(id))push('pic-'+id,{src:pics.get(id).src,cut:pics.get(id).cut})}}catch{}}
  show(){const m=this.g.me;if(m){const k=m.o.model,c=coatOf(k);m.o.paint=c.paint||LIVERY[k].paint;m.car.userData.respray?.({...LIVERY[k],...c});m.car.userData.restick?.(lookOf(k))}}
  open(m=this.g.choice){this.m=m;this.on=true;this.msg='';this.a=this.g.spinA;this.h=1.35;this.aim();document.getElementById('menu').hidden=true;this.p.hidden=false;this.p.scrollTop=0;this.draw();this.p.querySelector('.done').focus()}
  close(){if(!this.on)return;this.on=false;this.drag=null;this.p.hidden=true;this.g.spinA=this.a;document.getElementById('menu').hidden=false;this.g.hud.sync();document.getElementById('stk')?.focus()}
  aim(){this.goal={art:[1.5,1.2],door:[1.45,1.2],wing:[1.05,1.3],rear:[2.1,1.4],bonnet:[.38,2.5],roof:[2.75,2.9]}[this.spot]}
  // the camera swings round to the place being worked on; dragging turns the car by hand
  cam(dt,cam,c){const k=1-Math.exp(-4*dt);if(this.goal){let e=this.goal[0]-this.a;e=Math.atan2(Math.sin(e),Math.cos(e));this.a+=e*k;this.h+=(this.goal[1]-this.h)*k}
    const a=this.a+c.yaw,wide=innerWidth>800,r=wide?7:7.2;cam.up.set(0,1,0);cam.fov=38;cam.position.set(c.p.x+Math.sin(a)*r,c.p.y+this.h,c.p.z+Math.cos(a)*r);const o=wide?1.95:0;cam.lookAt(c.p.x-Math.cos(a)*o,c.p.y+(wide?.6:-.75),c.p.z+Math.sin(a)*o);cam.updateProjectionMatrix()}
  use(k){entry(this.m).use=k;this.commit()}
  spray(c){const e=entry(this.m);if(!c||c===LIVERY[this.m]?.paint)delete e.paint;else e.paint=c;this.commit()}
  // changing anything turns the current look into the player's own design
  edit(s,v){const e=entry(this.m),l={...(chosen(this.m)||{})};if(v)l[s]=v;else delete l[s];if(Object.keys(l).length){e.mine=l;e.use='mine'}else{delete e.mine;e.use='none'}this.commit()}
  commit(){this.msg=save()?'':'This browser would not save that, so it may be gone next time.';this.show();this.draw()}
  async take(files){files=files.filter(f=>/^image\//.test(f.type));if(!files.length)return;let bad='',last;for(const f of files){if(S.pics.length>=MAX){bad=`There is room for ${MAX} pictures. Delete one to add another.`;break}
      try{const src=await readFile(f),id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),p=await unpack({src});pics.set(id,p);S.pics.push(id);last=id;if(!keep(PIC+id,{src,cut:false}))bad='This browser’s storage is full, so that picture may be gone next time.';push('pic-'+id,{src,cut:false})}catch{bad='That file could not be read as a picture. Try a JPG or PNG.'}}
    if(last)this.edit(this.spot,this.spot==='art'?{id:last}:{id:last,s:this.size()});if(bad){this.msg=bad;this.draw()}}
  async cut(id){const p=pics.get(id);p.cut=!p.cut;p.im=p.cut?cutout(p.raw):p.raw;const o={src:p.src,cut:p.cut};keep(PIC+id,o);push('pic-'+id,o);this.show();this.draw()}
  drop(id){if(this.sure!==id){this.sure=id;this.draw();return}this.sure=null;S.pics=S.pics.filter(i=>i!==id);pics.delete(id);keep(PIC+id,null);push('pic-'+id,null);for(const m in S.cars){const c=S.cars[m];for(const s in c.mine||{})if(c.mine[s].id===id)delete c.mine[s];if(c.mine&&!Object.keys(c.mine).length){delete c.mine;if(c.use==='mine')c.use='none'}}this.commit()}
  // any other colour, from the browser's own colour picker: the car follows while it moves, and the choice is kept when it closes
  any(e){const own=e.paint&&!PAINT.some(q=>q[1]===e.paint),i=el('input',{type:'color',value:e.paint||LIVERY[this.m]?.paint||'#c8120f','data-f':'p-any'}),l=el('label',{className:'any'+(own?' on':'')},i,'Any colour');let t=0;
    i.addEventListener('input',()=>{e.paint=i.value;clearTimeout(t);t=setTimeout(()=>this.show(),60)});i.addEventListener('change',()=>{clearTimeout(t);this.spray(i.value)});return l}
  size(){return(chosen(this.m)||{})[this.spot]?.s||'m'}
  draw(){const m=this.m,e=entry(m),l=chosen(m)||{},s=this.spot,cur=l[s],own=cur&&pics.has(cur.id),y=this.p.scrollTop,f=document.activeElement?.dataset?.f;
    const chip=(k,t,on,go,x={})=>el('button',{type:'button','aria-pressed':String(!!on),'data-f':k,on:go,...x},t);
    const tile=(k,name,im,on,go)=>{const c=canvas(132,66),x=c.getContext('2d');if(im){x.imageSmoothingQuality='high';const q=Math.min(124/im.width,58/im.height);x.drawImage(im,66-im.width*q/2,33-im.height*q/2,im.width*q,im.height*q)}c.setAttribute('aria-hidden','true');return el('button',{type:'button',className:'tile','aria-pressed':String(!!on),'data-f':k,on:go},c,el('span',{},name))};
    const mine=S.pics.filter(i=>pics.has(i)).map((id,i)=>tile(id,`Your picture ${i+1}`,pics.get(id).im,cur?.id===id,()=>this.edit(s,s==='art'?{id}:{id,s:this.size()})));
    const col=cur?.c||(cur&&ART[cur.id]?.[1]);
    const ready=s==='art'?Object.entries(ART).map(([id,a])=>tile(id,a[0],artThumb(id,SWATCH[cur?.id===id?col:a[1]]),cur?.id===id,()=>this.edit(s,{id,c:a[1]}))):Object.entries(ADS).map(([id,a])=>tile(id,a[0],ad(id),cur?.id===id,()=>this.edit(s,{id,s:this.size()})));
    this.p.replaceChildren(...[
      el('header',{},el('h2',{},`Paint and stickers: ${MODELS[m]?.name||'car'}`),el('button',{type:'button',className:'done','data-back':'','data-f':'done',on:()=>this.close()},'Done')),
      el('h3',{},'Paint'),el('div',{className:'row paints'},chip('p-0','Original',!e.paint,()=>this.spray(null),{'data-first':''}),
        ...PAINT.filter(q=>q[1]!==LIVERY[m]?.paint).map(([n,c])=>{const b=chip('p-'+c,'',e.paint===c,()=>this.spray(c),{className:'sw',ariaLabel:n,title:n});b.style.background=c;return b}),this.any(e)),
      el('h3',{},'Stickers'),
      el('div',{className:'row'},chip('none','No stickers',e.use==='none',()=>this.use('none')),...(e.mine?[chip('mine','Your design',e.use==='mine',()=>this.use('mine'))]:[]),...Object.entries(KITS).map(([k,q])=>chip('k-'+k,q[0],e.use===k,()=>this.use(k)))),
      el('h3',{},'Change one place'),
      el('div',{className:'row'},...SPOTS.map(k=>chip('s-'+k,label(k,m)+(l[k]?' ●':''),k===s,()=>{this.spot=k;this.sure=null;this.msg='';this.aim();this.draw()},{ariaLabel:label(k,m)+(l[k]?', has a sticker':', empty')}))),
      cur&&s!=='art'?el('div',{className:'row set'},el('span',{},'Size'),...[['s','Small'],['m','Medium'],['l','Large']].map(([k,t])=>chip('z-'+k,t,cur.s===k,()=>this.edit(s,{...cur,s:k})))):null,
      cur&&ART[cur.id]?el('div',{className:'row set'},el('span',{},'Colour'),...Object.entries(SWATCH).map(([k,c])=>{const b=chip('c-'+k,'',col===k,()=>this.edit(s,{...cur,c:k}),{className:'sw',ariaLabel:k});b.style.background=c;return b})):null,
      own?el('div',{className:'row set'},chip('cut','Cut out plain background',pics.get(cur.id).cut,()=>this.cut(cur.id)),chip('del',this.sure===cur.id?'Press again to delete it':'Delete this picture',false,()=>this.drop(cur.id))):null,
      this.msg?el('p',{role:'status'},this.msg):null,
      el('div',{className:'grid'},tile('empty','Nothing here',null,!cur,()=>this.edit(s,null)),el('button',{type:'button',className:'tile add','data-f':'add',on:()=>this.file.click()},el('b',{},'+'),el('span',{},'Add your picture')),...mine,...ready)].filter(Boolean));
    this.p.scrollTop=y;if(f)[...this.p.querySelectorAll('[data-f]')].find(b=>b.dataset.f===f)?.focus({preventScroll:true})}
}
