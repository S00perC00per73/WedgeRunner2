// Circuit geometry: straights joined by true arcs, sampled every metre, plus an optimised racing line.
export class Track{
  constructor(way,{hw=5.2,pv=3.1,height=()=>0,scale=1}){this.hw=hw;this.pv=pv;this.h=height;
    const n=way.length,W=way.map(w=>[w[0]*scale,w[1]*scale,w[2]]);const raw=[];
    for(let i=0;i<n;i++){const a=W[(i+n-1)%n],b=W[i],c=W[(i+1)%n];let u=[b[0]-a[0],b[1]-a[1]],v=[c[0]-b[0],c[1]-b[1]];const lu=Math.hypot(...u),lv=Math.hypot(...v);u=u.map(q=>q/lu);v=v.map(q=>q/lv);
      const cr=u[0]*v[1]-u[1]*v[0],an=Math.atan2(cr,u[0]*v[0]+u[1]*v[1]),R=b[2],t=R*Math.tan(Math.abs(an)/2);const p0=[b[0]-u[0]*t,b[1]-u[1]*t];const sg=Math.sign(an),cx=p0[0]-u[1]*R*sg,cz=p0[1]+u[0]*R*sg;const m=Math.max(4,Math.ceil(Math.abs(an)*R));
      for(let k=0;k<=m;k++){const q=an*k/m,dx=p0[0]-cx,dz=p0[1]-cz;raw.push([cx+dx*Math.cos(q)-dz*Math.sin(q),cz+dx*Math.sin(q)+dz*Math.cos(q)])}}
    const L=[0];for(let i=0;i<raw.length;i++){const a=raw[i],b=raw[(i+1)%raw.length];L.push(L[i]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
    const N=this.N=Math.round(L.at(-1));this.len=L.at(-1);this.ds=this.len/N;this.x=new Float32Array(N);this.z=new Float32Array(N);
    for(let i=0,j=0;i<N;i++){const s=i*this.ds;while(L[j+1]<s)j++;const f=(s-L[j])/(L[j+1]-L[j]||1),a=raw[j],b=raw[(j+1)%raw.length];this.x[i]=a[0]+(b[0]-a[0])*f;this.z[i]=a[1]+(b[1]-a[1])*f}
    this.tx=new Float32Array(N);this.tz=new Float32Array(N);this.k=new Float32Array(N);
    for(let i=0;i<N;i++){const a=(i+N-1)%N,b=(i+1)%N;let x=this.x[b]-this.x[a],z=this.z[b]-this.z[a];const l=Math.hypot(x,z);this.tx[i]=x/l;this.tz[i]=z/l}
    for(let i=0;i<N;i++){const a=(i+N-3)%N,b=(i+3)%N;this.k[i]=(this.tx[a]*this.tz[b]-this.tz[a]*this.tx[b])/(6*this.ds)}
    this.raceLine()}
  // height(x,z,i): i is the sample to measure from, which matters only where one stretch crosses another
  // lateral d is positive to the driver's right
  at(s,d=0){const N=this.N;let q=((s/this.ds)%N+N)%N;const i=q|0,j=(i+1)%N,f=q-i;const x=this.x[i]+(this.x[j]-this.x[i])*f,z=this.z[i]+(this.z[j]-this.z[i])*f;let tx=this.tx[i]+(this.tx[j]-this.tx[i])*f,tz=this.tz[i]+(this.tz[j]-this.tz[i])*f;const l=Math.hypot(tx,tz);tx/=l;tz/=l;
    const X=x-tz*d,Z=z+tx*d;return{x:X,z:Z,y:this.h(X,Z,i),tx,tz,k:this.k[i],i,yaw:Math.atan2(tx,tz)}}
  // how steeply the middle of the road climbs at s, smoothed so that only real humps count. Worked out on first use, once h is final
  slope(s){const N=this.N;if(!this.sl){const Y=new Float32Array(N),W=this.sl=new Float32Array(N);for(let i=0;i<N;i++)Y[i]=this.h(this.x[i],this.z[i],i);for(let i=0;i<N;i++){let a=0;for(let q=-3;q<=3;q++)a+=Y[(i+q+1+N)%N]-Y[(i+q-1+N)%N];W[i]=a/(14*this.ds)}}
    const q=((s/this.ds)%N+N)%N,i=q|0,f=q-i;return this.sl[i]*(1-f)+this.sl[(i+1)%N]*f}
  near(x,z,hint=-1,r=30){let b=1e9,bi=0;const N=this.N;const t=i=>{const dx=x-this.x[i],dz=z-this.z[i],d=dx*dx+dz*dz;if(d<b){b=d;bi=i}};if(hint>=0)for(let q=-r;q<=r;q++)t((hint+q+N)%N);else for(let i=0;i<N;i++)t(i);
    const dx=x-this.x[bi],dz=z-this.z[bi];return{i:bi,s:bi*this.ds+dx*this.tx[bi]+dz*this.tz[bi],d:-dx*this.tz[bi]+dz*this.tx[bi],dist:Math.sqrt(b)}}
  raceLine(){const N=this.N,o=this.o=new Float32Array(N),M=this.hw-1.35,g=5;for(let it=0;it<500;it++)for(let i=0;i<N;i++){const a=(i+N-g)%N,b=(i+g)%N;const P=q=>[this.x[q]-this.tz[q]*o[q],this.z[q]+this.tx[q]*o[q]];const A=P(a),Bb=P(b),c=P(i);const d=((A[0]+Bb[0])/2-c[0])*-this.tz[i]+((A[1]+Bb[1])/2-c[1])*this.tx[i];o[i]=Math.max(-M,Math.min(M,o[i]+d*.55))}
    const v=this.v=new Float32Array(N);const P=q=>{q=(q+N)%N;return[this.x[q]-this.tz[q]*o[q],this.z[q]+this.tx[q]*o[q]]};
    for(let i=0;i<N;i++){const a=P(i-6),b=P(i),c=P(i+6);const ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-b[0],vz=c[1]-b[1];const k=Math.abs(Math.atan2(ux*vz-uz*vx,ux*vx+uz*vz))/Math.hypot(ux,uz);v[i]=Math.min(70,Math.sqrt(15/Math.max(k,.002)))}
    for(let q=0;q<2;q++)for(let i=N-1;i>=0;i--){const n=v[(i+1)%N];v[i]=Math.min(v[i],Math.sqrt(n*n+2*11*this.ds))}}
}
