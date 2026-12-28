// What a frame really costs, and how often the browser is willing to show one. Lets the game tell a slow graphics chip from a browser that is saving the battery.
// tick(): the browser's own frame interval in seconds, measured while there is nothing to draw
export const tick=(n=24)=>new Promise(done=>{const L=[];let last=0;const end=()=>{if(!end.x){end.x=1;L.sort((a,b)=>a-b);done(L.length>8?L[L.length>>1]/1000:0)}};setTimeout(end,1500);const f=t=>{if(last)L.push(t-last);last=t;L.length<n?requestAnimationFrame(f):end()};requestAnimationFrame(f)});
const mid=L=>L.length?[...L].sort((a,b)=>a-b)[L.length>>1]:0,put=(L,v)=>{L.push(v);if(L.length>15)L.shift()};
export class Meter{
  constructor(gl){this.gl=gl;this.x=gl.getExtension('EXT_disjoint_timer_query_webgl2');this.G=[];this.C=[];this.n=0;this.q=null;this.on=false}
  // graphics time is sampled on every sixth frame, script time on all of them
  begin(){this.t=performance.now();const{gl,x}=this;if(!x)return;if(this.q&&!this.on&&gl.getQueryParameter(this.q,gl.QUERY_RESULT_AVAILABLE)){const ns=gl.getQueryParameter(this.q,gl.QUERY_RESULT);if(!gl.getParameter(x.GPU_DISJOINT_EXT)&&ns>1e5)put(this.G,ns/1e9);gl.deleteQuery(this.q);this.q=null}if(!this.q&&++this.n%6===0){this.q=gl.createQuery();gl.beginQuery(x.TIME_ELAPSED_EXT,this.q);this.on=true}}
  end(){if(this.on){this.gl.endQuery(this.x.TIME_ELAPSED_EXT);this.on=false}put(this.C,(performance.now()-this.t)/1000)}
  clear(){this.G.length=this.C.length=0}
  get gpu(){return this.G.length>4?mid(this.G):0}
  get cpu(){return mid(this.C)}
}
