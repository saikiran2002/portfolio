var Gs=Object.defineProperty;var Xs=(o,t,e)=>t in o?Gs(o,t,{enumerable:!0,configurable:!0,writable:!0,value:e}):o[t]=e;var w=(o,t,e)=>Xs(o,typeof t!="symbol"?t+"":t,e);import{j as p,r as B,u as Ws,c as $s}from"./styles-Crsl2a9R.js";const Ks=[[],[1/5],[3/40,9/40],[44/45,-56/15,32/9],[19372/6561,-25360/2187,64448/6561,-212/729],[9017/3168,-355/33,46732/5247,49/176,-5103/18656],[35/384,0,500/1113,125/192,-2187/6784,11/84]],Vs=[0,1/5,3/10,4/5,8/9,1,1],Ys=[35/384,0,500/1113,125/192,-2187/6784,11/84,0],Js=[5179/57600,0,7571/16695,393/640,-92097/339200,187/2100,1/40];function Es(o,t,e,s,a={}){var x;const i=t.length,n=a.rtol??1e-8,r=a.atol??1e-10,l=a.hMax??Math.abs(s-e),d=a.maxSteps??1e5,h=Math.sign(s-e)||1;let u=Math.min(a.h0??Math.abs(s-e)/100,l)*h;const c=Array.from({length:7},()=>new Float64Array(i)),m=new Float64Array(i),f=new Float64Array(i);let b=e;o(b,t,c[0]);for(let g=0;g<d&&h*(s-b)>0;g++){h*(b+u-s)>0&&(u=s-b);for(let M=1;M<7;M++){for(let k=0;k<i;k++){let T=t[k];for(let F=0;F<M;F++)T+=u*Ks[M][F]*c[F][k];m[k]=T}o(b+Vs[M]*u,m,c[M])}let v=0;for(let M=0;M<i;M++){let k=t[M],T=t[M];for(let A=0;A<7;A++)k+=u*Ys[A]*c[A][M],T+=u*Js[A]*c[A][M];f[M]=k;const F=r+n*Math.max(Math.abs(t[M]),Math.abs(k));v=Math.max(v,Math.abs(k-T)/F)}if((v<=1||Math.abs(u)<1e-14)&&(b+=u,t.set(f),c[0].set(c[6]),(x=a.onStep)!=null&&x.call(a,b,t)))return b;const E=v===0?5:Math.min(5,Math.max(.2,.9*Math.pow(v,-.2)));u=h*Math.min(Math.abs(u*E),l)}return b}function le(o,t=!0){const e=1+Math.cbrt(1-o*o)*(Math.cbrt(1+o)+Math.cbrt(1-o)),s=Math.sqrt(3*o*o+e*e),a=Math.sqrt((3-e)*(3+e+2*s));return t?3+s-a:3+s+a}function os(o,t=!0){return 2*(1+Math.cos(2/3*Math.acos(t?-o:o)))}function Qs(o,t){const e=Math.sqrt(o);return(1-2/o+t/(o*e))/Math.sqrt(1-3/o+2*t/(o*e))}const As=(o,t)=>1/(Math.pow(o,1.5)+t);function ne(o){const t=Math.sqrt(1-o*o),e=le(o,!0);return{horizon:1+t,innerHorizon:1-t,ergosphere:2,iscoPrograde:e,iscoRetrograde:le(o,!1),photonPrograde:os(o,!0),photonRetrograde:os(o,!1),efficiency:1-Qs(e,o)}}function Zs(o,t,e){const s=As(o,t),a=-(1-2/o),i=-2*t/o,n=o*o+t*t+2*t*t/o,r=-(a+2*i*s+n*s*s);return r<=0?0:1/(1/Math.sqrt(r)*(1-s*e))}function Rs(o,t){return(e,s,a)=>{const i=s[0],n=s[1],r=s[3],l=s[4];let d=Math.sin(n);Math.abs(d)<1e-9&&(d=d<0?-1e-9:1e-9);const h=Math.cos(n),u=i*i-2*i+o*o,c=2*i-2,m=i*i+o*o-o*t,f=t/d-o*d,b=-t*h/(d*d)-o*h;a[0]=u*r,a[1]=l,a[2]=o*m/u+f/d,a[3]=-.5*(c*r*r-4*i*m/u+m*m*c/(u*u)),a[4]=-f*b}}function Fs(o,t,e,s,a,i){const n=Math.sin(e),r=Math.cos(e),l=t*t+o*o*r*r,d=t*t-2*t+o*o,h=(t*t+o*o)**2-o*o*d*n*n,u=Math.sqrt(l*d/h),c=2*o*t/h,m=Math.sqrt(l/d)*s,f=Math.sqrt(l)*a,b=Math.sqrt(h/l)*n*i,x=u+c*b;return{L:b/x,state:Float64Array.from([t,e,0,m/x,f/x])}}function ta(o,t,e=30,s=40){const a=Math.hypot(e,t),i=Math.atan2(t,e),n=t,r=a*a-2*a+o*o,l=a*a+o*o-o*n,d=n-o,h=l*l/r-d*d;if(h<0)return{fate:"escape",path:[]};const u=Float64Array.from([a,Math.PI/2,i,-Math.sqrt(h/r),0]),c=1+Math.sqrt(1-o*o),m=[[e,t]];let f="escape";return Es(Rs(o,n),u,0,50,{rtol:1e-9,atol:1e-11,h0:1e-4,hMax:.05,maxSteps:2e4,onStep:(b,x)=>{if(m.push([x[0]*Math.cos(x[2]),x[0]*Math.sin(x[2])]),x[0]<c*1.01)return f="horizon",!0;if(x[0]>s&&x[3]>0)return!0}}),{fate:f,path:m}}function Pe(o,t,e){const s=o.spin,a=Math.tan(o.fov*Math.PI/360),i=[-1,-e*a,t*o.aspect*a],n=Math.hypot(i[0],i[1],i[2]),{L:r,state:l}=Fs(s,o.distance,o.inclination*Math.PI/180,1/n,-i[1]/n,-i[2]/n),d=le(s,!0),h=1+Math.sqrt(1-s*s),u=Math.max(o.distance*1.6,50),c={kind:"horizon",r:0,cosPhi:0,g:0,order:0};let m=l[0],f=l[1],b=l[2];return Es(Rs(s,r),l,0,-200,{rtol:1e-7,atol:1e-9,h0:1e-4,hMax:.002,maxSteps:4e4,onStep:(x,g)=>{const v=Math.cos(f),E=Math.cos(g[1]);if(v*E<=0&&v!==E){const M=v/(v-E),k=m+(g[0]-m)*M;if(k>d&&k<o.diskOuter){const T=b+(g[2]-b)*M,F=f+(g[1]-f)*M;return c.kind="disk",c.r=k,c.cosPhi=Math.cos(T)*Math.sign(Math.sin(F)),c.g=Zs(k,s,r),!0}c.order++}if(g[0]<h*1.01+.005)return!0;if(g[0]>u&&g[0]>m)return c.kind="sky",!0;m=g[0],f=g[1],b=g[2]}}),c}function Je(o){const t=()=>new Float64Array(o);return{r:t(),th:t(),ph:t(),pr:t(),pth:t(),E:t(),L:t()}}const Gt=o=>1+Math.sqrt(1-o*o);let Vt=0,Yt=0,Jt=0,Qt=0,Zt=0;function pe(o,t,e,s,a,i,n){let r=Math.sin(e);Math.abs(r)<1e-7&&(r=r<0?-1e-7:1e-7);const l=Math.cos(e),d=t*t-2*t+o*o,h=2*t-2,u=t*t+o*o,c=i*u-o*n,m=n/r-o*i*r,f=-n*l/(r*r)-o*i*l,b=1/(u*c/d+o*m*r);Vt=d*s*b,Yt=a*b,Jt=(o*c/d+m/r)*b,Qt=-.5*(h*s*s-4*t*i*c/d+c*c*h/(d*d)+2*t)*b,Zt=(-m*f+o*o*r*l)*b}function ce(o,t,e,s){const a=t.E[e],i=t.L[e],n=t.r[e],r=t.th[e],l=t.ph[e],d=t.pr[e],h=t.pth[e];pe(o,n,r,d,h,a,i);const u=Vt,c=Yt,m=Jt,f=Qt,b=Zt,x=.5*s;pe(o,n+x*u,r+x*c,d+x*f,h+x*b,a,i);const g=Vt,v=Yt,E=Jt,M=Qt,k=Zt;pe(o,n+x*g,r+x*v,d+x*M,h+x*k,a,i);const T=Vt,F=Yt,A=Jt,_=Qt,I=Zt;pe(o,n+s*T,r+s*F,d+s*_,h+s*I,a,i);const L=s/6;t.r[e]=n+L*(u+2*g+2*T+Vt);let P=r+L*(c+2*v+2*F+Yt),D=l+L*(m+2*E+2*A+Jt);t.pr[e]=d+L*(f+2*M+2*_+Qt);let z=h+L*(b+2*k+2*I+Zt);P<0?(P=-P,z=-z,D+=Math.PI):P>Math.PI&&(P=2*Math.PI-P,z=-z,D+=Math.PI),t.th[e]=P,t.ph[e]=D,t.pth[e]=z}function Ae(o,t){const e=Math.abs(Math.sin(t));return .035*o*Math.sqrt(o)*Math.min(1,.15+4*e*e)}function Bt(o,t,e,s){const a=Ae(t.r[e],t.th[e]),i=Math.max(1,Math.ceil(Math.abs(s)/a)),n=s/i;for(let r=0;r<i;r++)ce(o,t,e,n)}function Ot(o,t,e,s,a,i,n){const r=Math.sin(e),l=Math.cos(e),d=t*t+o*o*l*l,h=t*t-2*t+o*o,u=(t*t+o*o)**2-o*o*h*r*r,c=Math.sqrt(d*h/u),m=2*o*t/u,f=(i-m*n)/c;let b=Math.sqrt(h/d)*s/f,x=a/Math.sqrt(d)/f,g=n*Math.sqrt(d/u)/r/f;const v=b*b+x*x+g*g;if(!(v<.98)){const E=v>0&&Number.isFinite(v)?Math.sqrt(.98/v):0;b*=E,x*=E,g*=E}return{vr:b,vth:x,vph:g,gamma:f}}function Nt(o,t,e,s,a,i){const n=t.r[e],r=t.th[e],l=Math.sin(r),d=Math.cos(r),h=n*n+o*o*d*d,u=n*n-2*n+o*o,c=(n*n+o*o)**2-o*o*u*l*l,m=Math.sqrt(h*u/c),f=2*o*n/c,b=s*s+a*a+i*i;if(!(b<.9999))return;const x=1/Math.sqrt(1-b),g=x*i*l*Math.sqrt(c/h);t.pr[e]=x*s*Math.sqrt(h/u),t.pth[e]=x*a*Math.sqrt(h),t.L[e]=g,t.E[e]=m*x+f*g}function ea(o,t){const e=t*t-2*t+o*o,s=(t*t+o*o)**2-o*o*e,a=2*o*t/s;return(1/(Math.pow(t,1.5)+o)-a)*s/(t*t*Math.sqrt(e))}function ye(o,t,e,s){const a=t*Math.cos(e),i=t*t*Math.sin(e)**2;return 2*s*s*s-t*t*s*s+2*((a-o)**2+i)*s-o*o*i}function qe(o,t,e){const s=Gt(o);let a=Math.max(60,t*t);if(ye(o,t,e,a)<=0)return null;let i=a;for(;i>s&&(i=Math.max(s,i*.99),!(ye(o,t,e,i)<0));)if(a=i,i===s)return null;for(let n=0;n<60;n++){const r=.5*(i+a);ye(o,t,e,r)<0?i=r:a=r}return a}function sa(o,t){let e=.5,s=8;for(let a=0;a<50;a++){const i=.5*(e+s);qe(o,i,t)===null?e=i:s=i}return s}function aa(o,t,e,s,a,i,n,r){const l=s*Math.cos(a),d=s*s*Math.sin(a)**2,u=Math.abs(Math.sin(a))*Math.sin(n),c=Math.acos(u),m=Math.sin(c),f=Math.max(0,d-u*u*l*l/(m*m)),b=i*i-2*i+o*o;t.r[e]=i,t.th[e]=c,t.ph[e]=r,t.pr[e]=-Math.sqrt(Math.max(0,ye(o,s,a,i)))/b,t.pth[e]=(Math.cos(n)>=0?-1:1)*Math.sqrt(f),t.E[e]=1,t.L[e]=l}function Ht(o,t,e,s,a){const i=Math.hypot(t,e,s),n=Math.max(t*t+e*e,1e-20),r=Math.sqrt(n),l=s/i,d=n/(i*i),h=i*i+o*o*l*l,u=i*i-2*i+o*o,c=-(1-2*i/h),m=-2*o*i*d/h,f=h/u,b=h,x=(i*i+o*o+2*o*o*i*d/h)*d,g=[t/i,e/i,s/i],v=[t*s/(i*i*r),e*s/(i*i*r),-r/(i*i)],E=[-e/n,t/n,0];a.fill(0),a[0]=c;for(let M=0;M<3;M++){a[M+1]=a[4*(M+1)]=m*E[M];for(let k=0;k<3;k++)a[4*(M+1)+k+1]=f*g[M]*g[k]+b*v[M]*v[k]+x*E[M]*E[k]}}function ia(o,t){const e=Array.from({length:4},(s,a)=>Array.from({length:8},(i,n)=>n<4?o[4*a+n]:n-4===a?1:0));for(let s=0;s<4;s++){let a=s;for(let n=s+1;n<4;n++)Math.abs(e[n][s])>Math.abs(e[a][s])&&(a=n);[e[s],e[a]]=[e[a],e[s]];const i=e[s][s];for(let n=0;n<8;n++)e[s][n]/=i;for(let n=0;n<4;n++){if(n===s)continue;const r=e[n][s];if(r!==0)for(let l=0;l<8;l++)e[n][l]-=r*e[s][l]}}for(let s=0;s<4;s++)for(let a=0;a<4;a++)t[4*s+a]=e[s][a+4]}function oa(o,t,e,s){const a=new Float64Array(16),i=new Float64Array(16);Ht(o,t,e,s,a),ia(a,i);const n=1e-5*Math.hypot(t,e,s),r=[new Float64Array(16),new Float64Array(16),new Float64Array(16),new Float64Array(16)],l=new Float64Array(16),d=new Float64Array(16),h=[0,0,0];for(let c=0;c<3;c++){h[0]=h[1]=h[2]=0,h[c]=n,Ht(o,t+h[0],e+h[1],s+h[2],l),Ht(o,t-h[0],e-h[1],s-h[2],d);for(let m=0;m<16;m++)r[c+1][m]=(l[m]-d[m])/(2*n)}const u=new Float64Array(64);for(let c=0;c<4;c++)for(let m=0;m<4;m++)for(let f=0;f<4;f++){let b=0;for(let x=0;x<4;x++)b+=i[4*c+x]*(r[m][4*x+f]+r[f][4*x+m]-r[x][4*m+f]);u[16*c+4*m+f]=.5*b}return u}function Oe(o,t,e){const s=t.r[e],a=t.th[e],i=t.ph[e],n=Math.sin(a),r=Math.cos(a),l=Math.cos(i),d=Math.sin(i),h=s*s+o*o*r*r,u=s*s-2*s+o*o,c=t.E[e]*(s*s+o*o)-o*t.L[e],m=t.L[e]/n-o*t.E[e]*n,f=((s*s+o*o)*c/u+o*m*n)/h,b=u*t.pr[e]/h,x=t.pth[e]/h,g=(o*c/u+m/n)/h;return{x:[0,s*n*l,s*n*d,s*r],u:[f,n*l*b+s*r*l*x-s*n*d*g,n*d*b+s*r*d*x+s*n*l*g,r*b-s*n*x]}}function Ss(o,t,e,s,a,i,n){const r=new Float64Array(16);Ht(o,s,a,i,r);let l=0;for(let _=0;_<4;_++)for(let I=0;I<4;I++)l+=r[4*_+I]*n[_]*n[I];const d=1/Math.sqrt(-l),h=Math.hypot(s,a,i),u=s*s+a*a,c=Math.sqrt(u),m=Math.acos(i/h),f=n[0]*d,b=(s*n[1]+a*n[2]+i*n[3])/h*d,x=(i*(s*n[1]+a*n[2])/c-c*n[3])/(h*h)*d,g=(s*n[2]-a*n[1])/u*d,v=u/(h*h),E=i/h,M=h*h+o*o*E*E,k=h*h-2*h+o*o,T=-(1-2*h/M),F=-2*o*h*v/M,A=(h*h+o*o+2*o*o*h*v/M)*v;t.r[e]=h,t.th[e]=m,t.ph[e]=Math.atan2(a,s),t.pr[e]=M/k*b,t.pth[e]=M*x,t.E[e]=-(T*f+F*g),t.L[e]=F*f+A*g}function je(o,t,e){const{x:s,u:a}=Oe(o,t,e),i=new Float64Array(16);Ht(o,s[1],s[2],s[3],i);const n=(l,d)=>{let h=0;for(let u=0;u<4;u++)for(let c=0;c<4;c++)h+=i[4*u+c]*l[u]*d[c];return h},r=[];for(let l=0;l<3;l++){let d=[0,0,0,0];d[l+1]=1;const h=n(d,a);d=d.map((c,m)=>c+h*a[m]);for(const c of r){const m=n(d,c);d=d.map((f,b)=>f-m*c[b])}const u=Math.sqrt(n(d,d));r.push(d.map(c=>c/u))}return{x:s,u:a,e:r,gamma:oa(o,s[1],s[2],s[3])}}function ns(o,t,e,s,a,i,n){const r=[0,0,0,0];for(let h=0;h<4;h++)r[h]=t.e[0][h]*a+t.e[1][h]*i+t.e[2][h]*n;const l=[0,0,0,0],d=[0,0,0,0];for(let h=0;h<4;h++){let u=0,c=0;for(let m=0;m<4;m++)for(let f=0;f<4;f++){const b=t.gamma[16*h+4*m+f];u+=b*r[m]*r[f],c+=b*r[m]*t.u[f]}l[h]=t.x[h]+r[h]-.5*u,d[h]=t.u[h]-c}Ss(o,e,s,l[1],l[2],l[3],d),l[0]!==0&&Bt(o,e,s,-l[0])}const Ps=1.476625,de=4925491e-12,De=[{id:"geometric",label:"Any mass (units of M)",solarMasses:null},{id:"stellar",label:"Stellar: 10 Suns",solarMasses:10},{id:"sgra",label:"Sagittarius A*: 4.3 million Suns",solarMasses:43e5},{id:"m87",label:"M87*: 6.5 billion Suns",solarMasses:65e8}],_e=1495978707e-1,na=259020683712e-1,kt=o=>o>=100?o.toFixed(0):o>=10?o.toFixed(1):o.toFixed(2);function ra(o){return o<1e4?`${kt(o)} km`:o<1e6?`${Math.round(o).toLocaleString("en-US")} km`:o<.5*_e?`${kt(o/1e6)} million km`:o<2e3*_e?`${kt(o/_e)} AU`:`${kt(o/na)} light-days`}function Re(o){return o<.001?`${kt(o*1e6)} µs`:o<1?`${kt(o*1e3)} ms`:o<120?`${kt(o)} s`:o<7200?`${kt(o/60)} min`:o<172800?`${kt(o/3600)} hours`:o<2*365.25*86400?`${kt(o/86400)} days`:`${kt(o/(365.25*86400))} years`}const Fe=(o,t)=>ra(o*t*Ps),Be=(o,t)=>Re(o*t*de),ha=695700,qt=[{id:"sun",label:"Sun-like star",mass:1,radius:1,teff:5772,n:3,betaFull:1.85,weight:.45},{id:"dwarf",label:"Red dwarf",mass:.3,radius:.32,teff:3400,n:1.5,betaFull:1,weight:.3},{id:"astar",label:"Hot A-type star",mass:2,radius:1.7,teff:8600,n:3,betaFull:1.85,weight:.25}];function Qe(o,t){const e=o.radius*ha/(Ps*t),s=o.mass/t;return{radius:e,q:s,tidal:e*Math.cbrt(1/s)}}function js(o){const t=[0],e=[0],s=.002;let a=1e-4,i=1-a*a/6,n=-a/3;const r=(h,u,c)=>-Math.pow(Math.max(u,0),o)-2/h*c;for(;i>0&&a<20;){t.push(a),e.push(-a*a*n);const h=n,u=r(a,i,n),c=n+.5*s*u,m=r(a+.5*s,i+.5*s*h,c),f=n+.5*s*m,b=r(a+.5*s,i+.5*s*c,f),x=n+s*b,g=r(a+s,i+s*f,x);i+=s/6*(h+2*c+2*f+x),n+=s/6*(u+2*m+2*b+g),a+=s}const l=t[t.length-1],d=e[e.length-1];return{x:Float64Array.from(t,h=>h/l),m:Float64Array.from(e,h=>h/d)}}function la(o){const{x:t,m:e}=js(o),s=t.length-2;return a=>{const i=Math.max(1,Math.min(s,Math.floor(a*(t.length-1)))),n=.5*(t[i]+t[i+1]);return(e[i+1]-e[i])/(t[i+1]-t[i])/(3*n*n)}}function ca(o,t,e){const{x:s,m:a}=js(o),i=new Float32Array(t*3);let n=0;for(let r=0;r<t;r++){const l=(r+e())/t;for(;n<a.length-2&&a[n+1]<l;)n++;const d=s[n]+(s[n+1]-s[n])*(l-a[n])/Math.max(a[n+1]-a[n],1e-12),h=2*e()-1,u=2*Math.PI*e(),c=Math.sqrt(1-h*h);i[3*r]=d*c*Math.cos(u),i[3*r+1]=d*c*Math.sin(u),i[3*r+2]=d*h}for(let r=t-1;r>0;r--){const l=Math.floor(e()*(r+1));for(let d=0;d<3;d++){const h=i[3*r+d];i[3*r+d]=i[3*l+d],i[3*l+d]=h}}return i}function He(o,t=qt){let e=o()*t.reduce((s,a)=>s+a.weight,0);for(const s of t)if((e-=s.weight)<=0)return s;return t[0]}function rs(o,t,e,s=He(e)){const a=Qe(s,t);let i=0;for(;Math.abs(i)<.1;)i=2*e()-1;const n=Math.acos(i),r=2*Math.PI*e(),l=2*Math.PI*e(),d=sa(o,n),h={star:s,scale:a,inc:n,phase:r,phi0:l};if(a.tidal<1.05*Gt(o)){const v=d*Math.sqrt(.15+.8*e());return{...h,kind:"swallow",ell:v,pericenter:null,beta:null}}const u=a.tidal/Math.max(1,s.betaFull);let c=d,m=Math.max(d+.5,Math.sqrt(2*u)+2);for(let v=0;v<50;v++){const E=.5*(c+m),M=qe(o,E,n);M!==null&&M>u?m=E:c=E}const f=m;if(e()<.2||f<=d*1.01){const v=d*Math.sqrt(.5+.47*e());return{...h,kind:"plunge",ell:v,pericenter:null,beta:null}}const b=d*d*1.03+(f*f-d*d*1.03)*e(),x=Math.sqrt(b),g=qe(o,x,n);return{...h,kind:"disrupt",ell:x,pericenter:g,beta:g?a.tidal/g:null}}function Ds(o){let t=o>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}const _s=1.4766,da=198847e25,Ze=[{id:"rocky",label:"Rocky planet",massKg:5972e21,radiusKm:6371,layers:[{to:.5462,density:10.98,name:"iron core"},{to:1,density:4.45,name:"rock mantle"}],teff:2200}];function ua(o){return 1e12*(_s*o)**3/(o*da)}const hs=o=>Math.cbrt(3/(4*Math.PI*o));function Ls(o,t){const e=_s*t,s=ua(t),a=o.massKg/(4/3*Math.PI*o.radiusKm**3)*1e-12,i=hs(a*s),n=o.radiusKm/e,r=Math.max(n,.07*i);return{trueRadius:n,radius:r,mass:(r/i)**3,enlarged:r/n,tidal:i,tidalLayers:o.layers.map(l=>hs(l.density*s)),lengthKm:e,timeSec:e/299792.458}}function fa(o,t,e){const s=o.layers,a=s.map((h,u)=>h.to**3-(u?s[u-1].to**3:0)),i=s.reduce((h,u,c)=>h+u.density*a[c],0),n=s.map((h,u)=>h.density*a[u]/i),r=new Float32Array(3*t),l=new Uint8Array(t),d=Array.from({length:t},(h,u)=>u);for(let h=t-1;h>0;h--){const u=Math.floor(e()*(h+1)),c=d[h];d[h]=d[u],d[u]=c}for(let h=0;h<t;h++){const u=d[h],c=(h+e())/t;let m=0,f=0;for(;m<s.length-1&&c>f+n[m];)f+=n[m++];const b=m?s[m-1].to:0,x=Math.cbrt(b**3+(c-f)/n[m]*a[m]),g=2*e()-1,v=2*Math.PI*e(),E=Math.sqrt(1-g*g);r[3*u]=x*E*Math.cos(v),r[3*u+1]=x*E*Math.sin(v),r[3*u+2]=x*g,l[u]=m}return{xi:r,layer:l}}function Se(o,t,e,s,a){const i=Je(1),n=Gt(o);let r=0;const l=c=>{i.r[0]=t,i.th[0]=Math.PI/2,i.ph[0]=0,Nt(o,i,0,0,-c*Math.sin(s),c*Math.cos(s)),r=0;for(let m=0;m<2e4;m++){const f=Ae(i.r[0],i.th[0]),b=i.r[0],x=i.pr[0];if(ce(o,i,0,f),r+=f,!(i.r[0]>n+.1))return 0;if(i.pr[0]>0){if(m===0||i.r[0]>t)return t;const g=x/(x-i.pr[0]);return r-=(1-g)*f,Math.min(b,i.r[0])}}return 0};let d=.02,h=.7;if(l(h)<e)return null;for(let c=0;c<44;c++){const m=.5*(d+h);l(m)<e?d=m:h=m}const u=l(h);return!(u>0)||u>=t||Math.abs(u-e)>.05*e?null:{apo:t,peri:u,inc:s,phi0:a,speed:h,period:2*r}}const Le=1e7,pa=1.66,ma=.95,Ge=2.1;function Xe(o,t){const e=Ls(Ze[0],t).tidal;return Ge*e>32?`A hole this light pulls a planet apart about ${Math.round(1.5*e).toLocaleString("en-US")} M out, far outside the picture. Pick a heavier hole.`:Se(o,Ge*e,ma*e,.3,0)===null?"Around a hole this heavy (or one that spins this slowly) a planet falls in whole: no stable orbit comes close enough for the tide to take it apart. Pick a lighter hole.":null}function ga(o,t,e,s){const a=Ze[0],i=Ls(a,t);if(Xe(o,t)!==null)return null;const n=(6+8*s())*Math.PI/180*(s()<.5?-1:1),r=Se(o,Ge*i.tidal,pa*i.tidal,n,2*Math.PI*s());return r?{type:a,scale:i,orbit:r,rDom:Math.max(e,1.3*r.apo)}:null}const Rt=96,Ie=5,xa=.64,ba=.16,wa=.35;class Is{constructor(t){w(this,"start",new Int32Array(0));w(this,"cell");w(this,"order");w(this,"sc");w(this,"sx");w(this,"sy");w(this,"sz");w(this,"su");w(this,"sv");w(this,"sw");w(this,"ss");w(this,"fx");w(this,"fy");w(this,"fz");w(this,"sl");w(this,"ahead",new Int32Array(4));this.cell=new Int32Array(t),this.order=new Int32Array(t),this.sc=new Int32Array(t);const e=()=>new Float64Array(t);this.sx=e(),this.sy=e(),this.sz=e(),this.su=e(),this.sv=e(),this.sw=e(),this.ss=e(),this.fx=e(),this.fy=e(),this.fz=e(),this.sl=e()}run(t,e,s,a,i,n,r,l,d,h,u){const c=Math.max(3,Math.min(72,Math.floor(2*r/n))),f=1/(2*r/c),b=c*c*c;this.start.length<b+2&&(this.start=new Int32Array(b+2));const{start:x,cell:g,order:v,sc:E,sx:M,sy:k,sz:T,su:F,sv:A,sw:_,ss:I,fx:L,fy:P,fz:D,sl:z,ahead:C}=this;x.fill(0,0,b+2);for(let S=0;S<e;S++){const N=t[S],j=Math.floor((s[3*N]+r)*f),G=Math.floor((s[3*N+1]+r)*f),Y=Math.floor((s[3*N+2]+r)*f);if(j<1||G<1||Y<1||j>c-2||G>c-2||Y>c-2){g[N]=-1;continue}const tt=(Y*c+G)*c+j;g[N]=tt,x[tt+1]++}for(let S=0;S<b;S++)x[S+1]+=x[S];const O=x[b];x[b+1]=O;for(let S=e-1;S>=0;S--){const N=t[S],j=g[N];j>=0&&(v[--x[j+1]]=N)}for(let S=0;S<O;S++){const N=v[S];E[S]=g[N],M[S]=s[3*N],k[S]=s[3*N+1],T[S]=s[3*N+2],F[S]=a[3*N],A[S]=a[3*N+1],_[S]=a[3*N+2],I[S]=i[N],L[S]=P[S]=D[S]=z[S]=0}C[0]=c,C[1]=c*c-c,C[2]=c*c,C[3]=c*c+c;for(let S=0;S<O;S++){const N=E[S],j=M[S],G=k[S],Y=T[S],tt=I[S],ct=F[S],rt=A[S],ot=_[S];let ft=0,gt=0,dt=0,nt=0;for(let ht=-1;ht<4;ht++){let Z,lt;if(ht<0)Z=S+1,lt=x[N+3];else{const y=N+C[ht];Z=x[y],lt=x[y+3]}for(;Z<lt;Z++){const y=j-M[Z],R=G-k[Z],$=Y-T[Z],K=tt+I[Z],q=y*y+R*R+$*$;if(q>=K*K||q<1e-24)continue;const X=Math.sqrt(q),H=y/X,U=R/X,V=$/X,W=(ct-F[Z])*H+(rt-A[Z])*U+(ot-_[Z])*V,at=l*(K-X)-d*W;if(at<=0)continue;ft+=at*H,gt+=at*U,dt+=at*V,L[Z]-=at*H,P[Z]-=at*U,D[Z]-=at*V;const st=.5*d*W*W;nt+=st,z[Z]+=st}}L[S]+=ft,P[S]+=gt,D[S]+=dt,z[S]+=nt}for(let S=0;S<O;S++){const N=v[S];h[3*N]+=L[S],h[3*N+1]+=P[S],h[3*N+2]+=D[S],u[N]+=z[S]}}}class va{constructor(t,e,s){w(this,"count");w(this,"done",!1);w(this,"model",null);w(this,"steps",0);w(this,"motion",0);w(this,"x");w(this,"v");w(this,"force");w(this,"loss");w(this,"size");w(this,"layer");w(this,"list");w(this,"dist");w(this,"hist",new Float64Array(Rt+1));w(this,"contacts");w(this,"stiff");w(this,"sizeMax",0);w(this,"dt");w(this,"type");w(this,"quiet",0);this.type=t,this.count=e;const a=fa(t,e,s);this.x=Float64Array.from(a.xi),this.v=new Float64Array(3*e),this.force=new Float64Array(3*e),this.loss=new Float64Array(e),this.layer=a.layer,this.size=new Float32Array(e),this.list=Int32Array.from({length:e},(d,h)=>h),this.dist=new Float64Array(e),this.contacts=new Is(e);const i=t.layers,n=i.map(()=>0);for(let d=0;d<e;d++)n[a.layer[d]]++;const r=i.map((d,h)=>Math.cbrt(xa*(d.to**3-(h?i[h-1].to**3:0))/Math.max(n[h],1)));for(let d=0;d<e;d++)this.size[d]=r[a.layer[d]];this.sizeMax=Math.max(...r);const l=Math.cbrt(4*Math.PI/3/e);this.stiff=.25*l/ba,this.dt=.25/Math.sqrt(2*this.stiff*e)}work(t){const e=performance.now();for(;!this.done;){for(let s=0;s<4&&!this.done;s++)this.step();if(performance.now()-e>=t)break}return this.done}step(){const{count:t,x:e,v:s,force:a,loss:i,dist:n,hist:r,size:l,list:d,dt:h}=this,u=1/t;let c=0,m=0,f=0;for(let M=0;M<t;M++)c+=e[3*M],m+=e[3*M+1],f+=e[3*M+2];c/=t,m/=t,f/=t,r.fill(0);const b=2/Rt;for(let M=0;M<t;M++){const k=e[3*M]-=c,T=e[3*M+1]-=m,F=e[3*M+2]-=f,A=Math.sqrt(k*k+T*T+F*F);n[M]=A,r[Math.min(Rt-1,Math.floor(A/b))]++}let x=0;for(let M=0;M<=Rt;M++){const k=r[M];r[M]=x,x+=k}a.fill(0),i.fill(0);const g=2*.7*Math.sqrt(.5*this.stiff*u);this.contacts.run(d,t,e,s,l,2*this.sizeMax,1.5,this.stiff,g,a,i);let v=0;const E=Math.exp(-6*h);for(let M=0;M<t;M++){const k=n[M],T=k/b,F=Math.min(Rt-1,Math.floor(T)),A=F===0?T*T*T:T-F,I=-(u*(r[F]+(r[F+1]-r[F])*A))/Math.max(k*k*k,1e-9);for(let L=0;L<3;L++){const P=(s[3*M+L]+(a[3*M+L]/u+I*e[3*M+L])*h)*E;s[3*M+L]=P,e[3*M+L]+=P*h,v+=P*P}}this.steps++,this.motion=v/t,this.motion<5e-5?this.quiet++:this.quiet=0,(this.quiet>20&&this.steps>300||this.steps>=2500)&&this.finish()}finish(){const{count:t,x:e,size:s,layer:a,dist:i}=this,n=this.type.layers,r=Float64Array.from(i).sort(),l=r[Math.floor(.7*t)],d=r[Math.floor(.9*t)],h=Math.cbrt(d**3+.1*(d**3-l**3)/.2),u=new Float32Array(3*t);for(let f=0;f<3*t;f++)u[f]=e[f]/h;const c=new Float32Array(t);for(let f=0;f<t;f++)c[f]=s[f]/h;const m=n.map((f,b)=>{let x=0,g=1/0;for(let v=0;v<t;v++)a[v]===b?x=Math.max(x,i[v]):a[v]===b+1&&(g=Math.min(g,i[v]));return b===n.length-1?1:.5*(x+g)/h});this.model={count:t,xi:u,size:c,layer:a,stiff:this.stiff*h**3,sizeMax:this.sizeMax/h,edges:m},this.done=!0}}class ya{constructor(t){w(this,"radius",0);w(this,"mass",0);w(this,"piece",0);w(this,"held",0);w(this,"heldLayer",[]);w(this,"totalLayer",[]);w(this,"size");w(this,"sizeMax",0);w(this,"stiff",0);w(this,"warm");w(this,"adrift",!1);w(this,"xi");w(this,"vel");w(this,"force");w(this,"loss");w(this,"u");w(this,"trig");w(this,"dist");w(this,"pull");w(this,"list");w(this,"contacts");w(this,"hist",new Float64Array(Rt+1));w(this,"g",new Float64Array(16));w(this,"e",[new Float64Array(4),new Float64Array(4),new Float64Array(4)]);w(this,"ec",[new Float64Array(4),new Float64Array(4),new Float64Array(4)]);this.xi=new Float64Array(3*t),this.vel=new Float64Array(3*t),this.force=new Float64Array(3*t),this.loss=new Float64Array(t),this.u=new Float64Array(4*t),this.trig=new Float64Array(4*t),this.dist=new Float64Array(t),this.pull=new Float64Array(t),this.list=new Int32Array(t),this.size=new Float32Array(t),this.warm=new Float32Array(t),this.contacts=new Is(t)}frame(t,e,s){const{g:a,e:i,ec:n}=this;Ht(t,e[1],e[2],e[3],a);const r=(l,d)=>{let h=0;for(let u=0;u<4;u++)for(let c=0;c<4;c++)h+=a[4*u+c]*l[u]*d[c];return h};for(let l=0;l<3;l++){const d=i[l];d.fill(0),d[l+1]=1;const h=r(d,s);for(let c=0;c<4;c++)d[c]+=h*s[c];for(let c=0;c<l;c++){const m=r(d,i[c]);for(let f=0;f<4;f++)d[f]-=m*i[c][f]}const u=Math.sqrt(r(d,d));for(let c=0;c<4;c++)d[c]/=u}for(let l=0;l<3;l++)for(let d=0;d<4;d++){let h=0;for(let u=0;u<4;u++)h+=a[4*d+u]*i[l][u];n[l][d]=h}}kick(t,e,s,a,i,n,r,l,d){const{xi:h,vel:u,force:c,loss:m,u:f,trig:b,dist:x,pull:g,hist:v,list:E,e:M,ec:k,g:T,size:F,warm:A}=this,_=this.radius;let{x:I,u:L}=Oe(t,e,n);this.frame(t,I,L);let P=0,D=0,z=0,C=0,O=0,S=0,N=0;const j=[0,0,0,0],G=.25*_*_;for(let y=0;y<i;y++){if(s[y]!==r)continue;const R=e.r[y],$=e.th[y],K=e.ph[y],q=Math.sin($),X=Math.cos($),H=Math.cos(K),U=Math.sin(K);b[4*y]=q,b[4*y+1]=X,b[4*y+2]=H,b[4*y+3]=U;const V=R*q*H-I[1],W=R*q*U-I[2],at=R*X-I[3],st=k[0][1]*V+k[0][2]*W+k[0][3]*at,xt=k[1][1]*V+k[1][2]*W+k[1][3]*at,bt=k[2][1]*V+k[2][2]*W+k[2][3]*at;h[3*y]=st,h[3*y+1]=xt,h[3*y+2]=bt;const J=R*R+t*t*X*X,vt=R*R-2*R+t*t,Et=e.E[y]*(R*R+t*t)-t*e.L[y],Ft=e.L[y]/q-t*e.E[y]*q,yt=((R*R+t*t)*Et/vt+t*Ft*q)/J,St=vt*e.pr[y]/J,jt=e.pth[y]/J,it=(t*Et/vt+Ft/q)/J,At=q*H*St+R*X*H*jt-R*q*U*it,Q=q*U*St+R*X*U*jt+R*q*H*it,et=X*St-R*q*jt;f[4*y]=yt,f[4*y+1]=At,f[4*y+2]=Q,f[4*y+3]=et,u[3*y]=k[0][0]*yt+k[0][1]*At+k[0][2]*Q+k[0][3]*et,u[3*y+1]=k[1][0]*yt+k[1][1]*At+k[1][2]*Q+k[1][3]*et,u[3*y+2]=k[2][0]*yt+k[2][1]*At+k[2][2]*Q+k[2][3]*et,st*st+xt*xt+bt*bt<G&&(P++,D+=V,z+=W,C+=at,O+=st,S+=xt,N+=bt,j[0]+=yt,j[1]+=At,j[2]+=Q,j[3]+=et)}if(P>=24){D/=P,z/=P,C/=P,O/=P,S/=P,N/=P,Ss(t,e,n,I[1]+D,I[2]+z,I[3]+C,j.map(R=>R/P));const y=Oe(t,e,n);I=y.x,L=y.u,this.frame(t,I,L),this.adrift=!1}else O=S=N=0,this.adrift=!0;v.fill(0);const Y=Ie*_/Rt,tt=Ie*Ie*_*_,ct=4*_*_;let rt=0,ot=0;const ft=this.heldLayer;ft.fill(0);for(let y=0;y<i;y++){if(s[y]!==r)continue;const R=h[3*y]-=O,$=h[3*y+1]-=S,K=h[3*y+2]-=N,q=R*R+$*$+K*K;if(q>=tt){d(y);continue}const X=Math.sqrt(q);x[y]=X,E[ot++]=y,c[3*y]=c[3*y+1]=c[3*y+2]=0,m[y]=0,v[Math.min(Rt-1,Math.floor(X/Y))]++,q<ct&&(rt++,ft[a[y]]++)}this.held=rt;let gt=0;for(let y=0;y<=Rt;y++){const R=v[y];v[y]=gt,gt+=R}const dt=this.piece,nt=2*wa*Math.sqrt(.5*this.stiff*dt);this.contacts.run(E,ot,h,u,F,2*this.sizeMax,2.5*_,this.stiff,nt,c,m);let ht=0,Z=0,lt=0;for(let y=0;y<ot;y++){const R=E[y],$=x[R],K=$/Y,q=Math.min(Rt-1,Math.floor(K)),X=q===0?K*K*K:K-q,U=-(dt*(v[q]+(v[q+1]-v[q])*X))/Math.max($*$*$,1e-12*_*_*_);g[R]=U,ht+=U*h[3*R],Z+=U*h[3*R+1],lt+=U*h[3*R+2]}ot>0&&(ht/=ot,Z/=ot,lt/=ot);for(let y=0;y<ot;y++){const R=E[y],$=g[R],K=$*h[3*R]-ht+c[3*R]/dt,q=$*h[3*R+1]-Z+c[3*R+1]/dt,X=$*h[3*R+2]-lt+c[3*R+2]/dt,H=K*M[0][0]+q*M[1][0]+X*M[2][0],U=K*M[0][1]+q*M[1][1]+X*M[2][1],V=K*M[0][2]+q*M[1][2]+X*M[2][2],W=K*M[0][3]+q*M[1][3]+X*M[2][3];let at=T[0]*H+T[1]*U+T[2]*V+T[3]*W,st=T[4]*H+T[5]*U+T[6]*V+T[7]*W,xt=T[8]*H+T[9]*U+T[10]*V+T[11]*W,bt=T[12]*H+T[13]*U+T[14]*V+T[15]*W;const J=e.r[R],vt=b[4*R],Et=b[4*R+1],Ft=b[4*R+2],yt=b[4*R+3],St=f[4*R],jt=f[4*R+1],it=f[4*R+2],At=f[4*R+3],Q=J*vt*Ft,et=J*vt*yt,Tt=J*Et,mt=J*vt,Dt=e.pr[R]*Q/J+e.pth[R]*Q*Tt/(J*J*mt)-e.L[R]*et/(mt*mt),_t=e.pr[R]*et/J+e.pth[R]*et*Tt/(J*J*mt)+e.L[R]*Q/(mt*mt),Xt=e.pr[R]*Tt/J-e.pth[R]*mt/(J*J),Pt=at*St+st*jt+xt*it+bt*At;at+=Pt*-e.E[R],st+=Pt*Dt,xt+=Pt*_t,bt+=Pt*Xt;const Lt=l/St;e.E[R]-=at*Lt,e.pr[R]+=(st*Q+xt*et+bt*Tt)/J*Lt,e.pth[R]+=(st*Tt*Ft+xt*Tt*yt-bt*mt)*Lt,e.L[R]+=(xt*Q-st*et)*Lt;const It=J*J+t*t*Et*Et,ue=J*J-2*J+t*t,fe=e.E[R]*(J*J+t*t)-t*e.L[R],Wt=e.L[R]/vt-t*e.E[R]*vt,Ct=Math.sqrt(-(ue*e.pr[R]*e.pr[R]+e.pth[R]*e.pth[R]-fe*fe/ue+Wt*Wt)/It);e.E[R]/=Ct,e.pr[R]/=Ct,e.pth[R]/=Ct,e.L[R]/=Ct,A[R]+=m[R]/dt*Lt}}}const pt=0,$t=1,ut=2,Kt=3,Ne=5,zt=6,Te=15,Ma=2e3;function Ta(o,t){return Math.max(Math.min(Ma,o),o*Math.pow(Math.max(t,.25),-2/3))}const ka=1.6,Mt=40,wt=160,me=Math.log(1.15),ls=Math.log(26),Ce=.05,Ea=.02,Aa=.05,cs=.25,Ra=26,Fa=70,ds=20,Sa=1/150,Pa=1500,us=6e3,ja=.02,Da=.13,ze=.002,_a=.3,La=1200,Ia=3400,Na=898755e11,Ca=34e-7,za=.14,Ua=.4,qa=1/40,Oa=5772**4/Sa;class Ba{constructor(t,e=Math.random()*2**31|0){w(this,"n");w(this,"p");w(this,"state");w(this,"heat");w(this,"weight");w(this,"own");w(this,"due");w(this,"entered");w(this,"span");w(this,"wide");w(this,"burn");w(this,"base");w(this,"born");w(this,"flow",0);w(this,"passes");w(this,"partner");w(this,"next");w(this,"pairD0");w(this,"stretch");w(this,"cx");w(this,"cy");w(this,"cz");w(this,"pairAt",0);w(this,"releasedAt",-1);w(this,"prevCos");w(this,"xi",new Float32Array(0));w(this,"rnd");w(this,"queue",[]);w(this,"tick",0);w(this,"glow",0);w(this,"centre",!1);w(this,"bodyRadius",.1);w(this,"blob",.3);w(this,"teff",5772);w(this,"pieces",1);w(this,"lostNow",0);w(this,"planet",null);w(this,"trapped",0);w(this,"tight",null);w(this,"power",0);w(this,"energy",0);w(this,"phase","idle");w(this,"encounter",null);w(this,"spin",.9);w(this,"diskOuter",14);w(this,"rDom",30);w(this,"eventTime",0);w(this,"lapse",1);w(this,"tFirst",0);w(this,"tMin",0);w(this,"counts",{total:0,bound:0,swallowed:0,escaped:0,returned:0,free:0});w(this,"curveT",new Float32Array(0));w(this,"curveRate",new Float32Array(0));w(this,"eMax",0);w(this,"vMax",0);w(this,"render");w(this,"renderCount",0);w(this,"disk",new Float32Array(Mt*wt));w(this,"diskPhase",new Float32Array(Mt));w(this,"diskDirty",!1);w(this,"diskLive",!1);w(this,"lapseRate",0);w(this,"strip",t=>{this.base[t]=this.pieceTemperature(t),this.partner[t]=-1,this.stretch[t]=1,this.born[t]=this.eventTime,this.state[t]=ut,this.passes[t]=1,this.own[t]=this.eventTime,this.entered[t]=this.eventTime,this.prevCos[t]=Math.cos(this.p.th[t])});w(this,"cellOf",new Map);w(this,"cellSum",new Float64Array(0));w(this,"vx",new Float64Array(0));w(this,"vy",new Float64Array(0));w(this,"vz",new Float64Array(0));w(this,"cellId",new Int32Array(0));this.n=t,this.p=Je(t+1),this.state=new Uint8Array(t),this.heat=new Float32Array(t),this.weight=new Float32Array(t),this.own=new Float64Array(t),this.due=new Float64Array(t),this.entered=new Float64Array(t),this.span=new Float32Array(t),this.wide=new Float32Array(t).fill(1),this.burn=new Float32Array(t),this.base=new Float32Array(t),this.born=new Float32Array(t),this.passes=new Uint8Array(t),this.partner=new Int32Array(t).fill(-1),this.next=new Int32Array(t).fill(-1),this.pairD0=new Float32Array(t),this.stretch=new Float32Array(t).fill(1),this.cx=new Float32Array(t),this.cy=new Float32Array(t),this.cz=new Float32Array(t),this.prevCos=new Float32Array(t),this.rnd=Ds(e),this.render=new Float32Array(t*Te)}get active(){return this.phase!=="idle"}get starIndex(){return this.planet?this.phase==="orbiting"&&!this.planet.body.adrift?this.n:-1:this.centre?this.tight?this.phase==="approach"?this.n:-1:this.phase==="approach"||this.phase==="disruption"&&this.eventTime<45?this.n:-1:-1}get diskHot(){return this.diskLive}get busy(){return this.phase!=="idle"&&this.phase!=="afterglow"}start(t,e,s=null){const{n:a,state:i}=this;this.tight=s?{...s,laps:0}:null;for(let l=0;l<a;l++)i[l]!==ut&&(i[l]=pt);this.encounter=t,this.planet=null,this.bodyRadius=t.scale.radius,this.blob=.3,this.teff=t.star.teff,this.pieces=a,this.power=0,this.energy=0,this.rDom=e,this.queue.length=0,this.xi=ca(t.star.n,a,this.rnd);const n=la(t.star.n);let r=0;for(let l=0;l<a;l++){if(i[l]!==pt)continue;i[l]=$t;const d=Math.hypot(this.xi[3*l],this.xi[3*l+1],this.xi[3*l+2]);this.wide[l]=Math.max(.8,Math.min(1.8,Math.cbrt(1/Math.max(n(d),.001)))),this.heat[l]=0,this.burn[l]=0,this.base[l]=t.star.teff,this.partner[l]=-1,this.stretch[l]=1,this.span[l]=0,this.passes[l]=0,this.weight[l]=1,r++}if(s){const l=s.orbit;this.p.r[a]=l.apo,this.p.th[a]=Math.PI/2,this.p.ph[a]=l.phi0,Nt(this.spin,this.p,a,0,-l.speed*Math.sin(l.inc),l.speed*Math.cos(l.inc))}else{const l=Math.max(e,1.25*t.scale.tidal);aa(this.spin,this.p,a,t.ell,t.inc,l,t.phase,t.phi0)}this.counts={total:r,bound:0,swallowed:0,escaped:0,returned:0,free:0},this.phase="approach",this.eventTime=0,this.lapse=1,this.glow=0,this.flow=0,this.vMax=0,this.centre=!0,this.tFirst=this.tMin=0,this.curveT=new Float32Array(0),this.curveRate=new Float32Array(0)}startPlanet(t,e,s,a,i){const{n,state:r,p:l}=this;this.tight=null;const d=this.spin,h=Math.min(i.count,n);let u=0;for(let g=0;g<n;g++)r[g]!==ut&&(r[g]=pt),r[g]===pt&&u++;u<h&&r.fill(pt),this.encounter=null,this.rDom=a,this.queue.length=0,l.r[n]=s.apo,l.th[n]=Math.PI/2,l.ph[n]=s.phi0,Nt(d,l,n,0,-s.speed*Math.sin(s.inc),s.speed*Math.cos(s.inc));const c=je(d,l,n),m=e.radius,f=new ya(n);f.radius=m,f.mass=e.mass,f.piece=e.mass/h,f.held=h,f.heldLayer=t.layers.map(()=>0),f.totalLayer=t.layers.map(()=>0),f.sizeMax=m*i.sizeMax,f.stiff=i.stiff*e.mass*e.mass/(m*m*m);const b=new Uint8Array(n);let x=0;for(let g=0;g<n&&x<h;g++)r[g]===pt&&(ns(d,c,l,g,m*i.xi[3*x],m*i.xi[3*x+1],m*i.xi[3*x+2]),b[g]=i.layer[x],f.totalLayer[b[g]]++,f.size[g]=m*i.size[x],r[g]=zt,this.wide[g]=1,this.heat[g]=0,this.burn[g]=0,this.base[g]=t.teff,this.partner[g]=-1,this.stretch[g]=1,this.span[g]=0,this.passes[g]=0,this.weight[g]=1,x++);this.planet={type:t,scale:e,orbit:s,body:f,layer:b,total:h,laps:0,closest:s.apo,lastPeri:s.apo,inbound:!1,kelvin:Na/(La*e.enlarged*e.enlarged),vapour:Ca*e.enlarged},this.bodyRadius=m,this.blob=1.3*i.sizeMax,this.teff=t.teff,this.pieces=h,this.counts={total:h,bound:0,swallowed:0,escaped:0,returned:0,free:0},this.phase="orbiting",this.eventTime=0,this.lapse=1,this.glow=0,this.flow=0,this.vMax=0,this.power=0,this.energy=0,this.centre=!1,this.tFirst=this.tMin=0,this.curveT=new Float32Array(0),this.curveRate=new Float32Array(0)}pieceTemperature(t){const e=this.planet;return Math.min(Ia,e.type.teff+e.kelvin*e.body.warm[t])}get stepLimit(){const t=this.planet;return!t||this.phase!=="orbiting"?1/0:.4/Math.sqrt(2*t.body.stiff/t.body.piece)}stepPlanet(t,e){const s=this.spin,{n:a,p:i,state:n}=this,r=this.planet;r.body.kick(s,i,n,r.layer,a,a,zt,t,this.strip),Bt(s,i,a,t);for(let h=0;h<a;h++)n[h]===zt&&(Bt(s,i,h,t),i.r[h]>e+.05||(n[h]=pt,this.counts.swallowed++));const l=i.r[a],d=l>e+.05;if(d){const h=i.pr[a]<0;if(r.inbound&&!h&&r.laps++,!r.inbound&&h&&r.laps>0){const c=1-Da*l/(2*(l+r.lastPeri));for(let m=0;m<=a;m++){if(m<a&&n[m]!==zt)continue;const f=Ot(s,i.r[m],i.th[m],i.pr[m],i.pth[m],i.E[m],i.L[m]);Nt(s,i,m,f.vr*c,f.vth*c,f.vph*c)}r.lastPeri=l}r.inbound=h,l<r.closest&&(r.closest=l),l<r.lastPeri&&(r.lastPeri=l);const u=Ot(s,l,i.th[a],i.pr[a],i.pth[a],i.E[a],i.L[a]);this.vMax=Math.max(this.vMax,Math.hypot(u.vr,u.vth,u.vph))}if(!d||r.body.held<ja*r.total){for(let h=0;h<a;h++)n[h]===zt&&this.strip(h);r.body.held=0,r.body.heldLayer.fill(0),this.phase="afterglow",this.glow=0}}clear(){this.state.fill(pt),this.queue.length=0,this.phase="idle",this.encounter=null,this.planet=null,this.tight=null,this.power=0,this.energy=0,this.renderCount=0,this.counts.free=0,this.diskLive&&(this.disk.fill(0),this.diskDirty=!0,this.diskLive=!1)}step(t){if(t<=0)return;if(this.phase==="idle"){this.stepDisk(t);return}const e=this.spin,s=Gt(e),a=this.encounter,{n:i,p:n,state:r}=this;this.tick++,this.lostNow=0,this.planet&&this.phase==="orbiting"&&this.stepPlanet(t,s);let l=!1;if(this.centre&&(this.phase==="approach"||this.phase==="disruption")){const g=n.pr[i];if(Bt(e,n,i,t),this.tight&&g<0&&n.pr[i]>=0&&this.tight.laps++,n.r[i]<s+.05||n.r[i]>this.rDom&&n.pr[i]>0)this.centre=!1;else{const v=Ot(e,n.r[i],n.th[i],n.pr[i],n.pth[i],n.E[i],n.L[i]);this.vMax=Math.max(this.vMax,Math.hypot(v.vr,v.vth,v.vph))}}if(this.phase==="approach")if(n.r[i]<s+.05){for(let g=0;g<i;g++)r[g]===$t&&(r[g]=pt);this.counts.swallowed=this.counts.total,this.phase="afterglow"}else a.kind!=="swallow"&&n.r[i]<=a.scale.tidal&&n.pr[i]<0&&(this.release(),l=!0);const d=le(e,!0),h=this.diskOuter,u=this.phase==="disruption"||this.phase==="away"||this.phase==="fallback"||this.phase==="orbiting"||this.planet!==null&&this.phase==="afterglow",c=1/(1.5*this.rDom);let m=0,f=0;for(let g=0;g<i;g++){if(r[g]!==ut)continue;l&&this.own[g]===0||(Bt(e,n,g,t),this.own[g]+=t);const v=n.r[g];if(!(v>s+.05)){r[g]=pt,this.counts.swallowed++;continue}const E=n.E[g],M=1-E*E;if(v>this.rDom&&n.pr[g]>0&&M<c){E>=1?(r[g]=pt,this.counts.escaped++):u?(r[g]=Ne,this.queue.push(g)):r[g]=pt;continue}m++,this.passes[g]||f++;const k=Math.cos(n.th[g]);if(this.passes[g]&&v>d&&v<h&&this.diskDrag(g,k,t,d,h),this.prevCos[g]=k,this.tight&&!this.passes[g]&&this.burn[g]>ze&&(this.passes[g]=1),r[g]===ut&&(this.tight?this.burn[g]>ze:M>=c)&&v>d){const T=Aa*t/(v*Math.sqrt(v)),F=n.E[g],A=Ot(e,v,n.th[g],n.pr[g],n.pth[g],F,n.L[g]);Nt(e,n,g,A.vr*(1-T),A.vth*(1-T),A.vph*(1-T)),F>n.E[g]&&(this.heat[g]+=F-n.E[g],this.burn[g]+=F-n.E[g],this.lostNow+=this.weight[g]*(F-n.E[g]))}this.heat[g]>0&&(this.heat[g]*=Math.exp(-t/(.6*v*Math.sqrt(v))))}this.counts.free=m,m>1&&!l&&!(this.tick&1)&&this.collide(2*t),this.flyQueued(2.5),this.stepDisk(t);const b=this.eventTime;if(this.tight&&this.phase==="disruption")this.eventTime+=t,this.lapse=1,m<=.03*this.counts.total&&this.queue.length===0&&(this.phase="afterglow");else if(this.phase==="disruption"){this.eventTime+=t,this.lapse=1;const g=.95*Math.pow(this.rDom,1.5);if(this.queue.length===0&&(f<=.01*this.counts.total||this.eventTime>4*g)){let v=1/0;for(let E=0;E<i;E++)r[E]===Kt&&this.due[E]<v&&(v=this.due[E]);v===1/0?this.phase="afterglow":(this.tFirst=v,this.lapseRate=Math.log(Math.max(v/this.eventTime,1.0001))/Ra,this.phase="away")}}else if(this.phase==="away")this.lapse=Math.max(1,this.eventTime*this.lapseRate),this.eventTime*=Math.exp(this.lapseRate*t),this.eventTime>=this.tFirst&&(this.phase="fallback");else if(this.phase==="fallback"){if(this.lapse=Math.max(1,this.eventTime/Fa),this.eventTime+=t*this.lapse,this.eventTime>ds*this.tMin){for(let g=0;g<i;g++)(r[g]===Kt||r[g]===Ne)&&(r[g]=pt);this.queue.length=0,this.phase="afterglow"}}else this.phase==="orbiting"?(this.lapse=1,this.eventTime+=t):this.phase==="afterglow"&&(this.lapse=1,this.glow+=t,this.planet&&(this.eventTime+=t));const x=this.lostNow/Math.max(this.pieces,1);if(this.energy+=x,this.power+=(x/t-this.power)*Math.min(1,t/25),this.phase==="fallback"||this.phase==="away"||this.planet){const g=this.eventTime;let v=0;for(let M=0;M<i;M++)r[M]===Kt&&this.due[M]<=g&&v++;this.flow+=(v/t-this.flow)*Math.min(1,t/4);const E=1/Math.max(this.flow,.5);for(let M=0;M<i;M++){if(r[M]!==Kt||this.due[M]>g)continue;r[M]=ut,this.span[M]=E;const k=g-this.due[M],T=g>b&&k<g-b?k/(g-b):this.rnd();T>0&&Bt(e,n,M,T*t),this.prevCos[M]=Math.cos(n.th[M]);const F=this.passes[M];this.planet||(F?this.weight[M]*=Math.pow((F+1)/F,2/3)*Math.pow(this.entered[M]/g,5/3):(this.counts.returned++,this.weight[M]=Math.min(1,this.tFirst/g))),this.entered[M]=g,this.own[M]=this.due[M],F<255&&this.passes[M]++}}this.phase==="afterglow"&&(this.glow>(this.planet?us:Pa)?this.clear():m===0&&this.queue.length===0&&(this.phase="idle"))}release(){const{n:t,p:e,state:s}=this,a=this.encounter,i=this.spin,n=je(i,e,t),r=a.scale.radius;let l=0,d=0;const h=[];for(let u=0;u<t;u++)s[u]===$t&&(ns(i,n,e,u,r*this.xi[3*u],r*this.xi[3*u+1],r*this.xi[3*u+2]),s[u]=ut,this.own[u]=0,this.prevCos[u]=Math.cos(e.th[u]),e.E[u]<1?(l++,h.push(2*Math.PI*Math.pow(1-e.E[u]*e.E[u],-1.5))):e.E[u]-1>d&&(d=e.E[u]-1));if(this.counts.bound=l,this.eMax=d,this.eventTime=0,this.phase="disruption",this.releasedAt=this.tick,h.length>8&&!this.tight){h.sort((x,g)=>x-g),this.tMin=h[Math.floor(h.length*.005)];const u=44,c=Math.log(this.tMin*.7),m=Math.log(this.tMin*40),f=new Float32Array(u),b=new Float32Array(u);for(const x of h){const g=Math.floor((Math.log(x)-c)/(m-c)*u);g>=0&&g<u&&b[g]++}for(let x=0;x<u;x++){const g=Math.exp(c+(m-c)*x/u),v=Math.exp(c+(m-c)*(x+1)/u);f[x]=Math.sqrt(g*v),b[x]/=this.counts.total*(v-g)}this.curveT=f,this.curveRate=b}}flyQueued(t){if(!this.queue.length)return;const e=this.spin,{p:s,state:a}=this,i=performance.now(),n=Math.max(this.tMin,1)*ds*1.2;for(;this.queue.length;){const r=this.queue.pop();if(a[r]!==Ne)continue;const l=2*Math.PI*Math.pow(Math.max(1-s.E[r]*s.E[r],1e-12),-1.5);if(this.tMin>0&&l>n||this.planet&&l>us)a[r]=pt,this.planet&&this.counts.escaped++;else{let d=0,h=!1;for(let u=0;u<6e3;u++){const c=2*Ae(s.r[r],s.th[r]),m=s.r[r],f=s.th[r],b=s.ph[r],x=s.pr[r],g=s.pth[r];if(ce(e,s,r,c),s.r[r]<=this.rDom&&s.pr[r]<0){let v=0,E=c;for(let M=0;M<12;M++){const k=.5*(v+E);s.r[r]=m,s.th[r]=f,s.ph[r]=b,s.pr[r]=x,s.pth[r]=g,ce(e,s,r,k),s.r[r]<=this.rDom&&s.pr[r]<0?E=k:v=k}d+=.5*(v+E),h=!0;break}d+=c}h?(a[r]=Kt,this.due[r]=this.own[r]+d):a[r]=pt}if(performance.now()-i>t)break}}diskProfile(t,e,s){const a=(i,n,r)=>{const l=Math.max(0,Math.min(1,(r-i)/(n-i)));return l*l*(3-2*l)};return a(e,e*1.12,t)*(1-a(.62*s,s,t))}diskDrag(t,e,s,a,i){const n=Math.abs(e)<Ce;if(!n&&e*this.prevCos[t]>=0)return;const r=this.spin,{p:l}=this,d=l.r[t],h=Ot(r,d,l.th[t],l.pr[t],l.pth[t],l.E[t],l.L[t]),u=ea(r,d),c=h.vph-u,m=Math.hypot(h.vr,h.vth,c),f=n?s:Math.min(s,2*Ce*d/Math.max(Math.abs(h.vth),.001)),b=Ea/Math.max(this.weight[t],.02)*(m*f/(2*Ce*d))*this.diskProfile(d,a,i),x=1-Math.exp(-b);if(x<=0)return;const g=1-x,v=.5*m*m*(1-g*g);this.heat[t]+=v,this.burn[t]+=v,this.heatDisk(d,l.ph[t],this.weight[t]*v);const E=l.E[t];Nt(r,l,t,h.vr*g,h.vth*g,u+c*g),this.lostNow+=this.weight[t]*(E-l.E[t])}heatDisk(t,e,s){const a=(Math.log(t)-me)/(ls-me)*(Mt-1);if(!(a>=0&&a<=Mt-1))return;const{disk:i,diskPhase:n}=this,r=Math.min(Math.floor(a),Mt-2),l=a-r,d=s*Mt*wt/this.n;for(let h=0;h<2;h++){const u=r+h,c=(e-n[u])/(2*Math.PI),m=(c-Math.floor(c))*wt-.5,f=Math.floor(m),b=m-f,x=h?l:1-l;i[u*wt+(f+wt)%wt]+=d*x*(1-b),i[u*wt+(f+1)%wt]+=d*x*b}this.diskLive=!0}stepDisk(t){if(!this.diskLive)return;const e=this.spin,{disk:s,diskPhase:a}=this;let i=0;for(let n=0;n<Mt;n++){const r=Math.exp(me+(ls-me)*n/(Mt-1)),l=1/(r*Math.sqrt(r)+e);a[n]=(a[n]+l*t)%(2*Math.PI);const d=Math.exp(-.1*l*t),h=n*wt;for(let u=0;u<wt;u++){const c=s[h+u]*=d;c>i&&(i=c)}}this.diskDirty=!0,i<.002&&(s.fill(0),this.diskLive=!1)}collide(t){const e=this.spin,{n:s,p:a,state:i,weight:n}=this;this.vx.length<s&&(this.vx=new Float64Array(s),this.vy=new Float64Array(s),this.vz=new Float64Array(s),this.cellId=new Int32Array(s));const{vx:r,vy:l,vz:d,cellId:h,cellOf:u}=this,c=Math.max(.75,this.rDom/40),m=le(e,!0);u.clear();let f=0,b=this.cellSum;for(let x=0;x<s;x++){if(h[x]=-1,i[x]!==ut||a.r[x]<m)continue;const g=a.r[x],v=a.th[x],E=a.ph[x],M=Math.sin(v),k=Math.cos(v),T=Math.cos(E),F=Math.sin(E),A=Ot(e,g,v,a.pr[x],a.pth[x],a.E[x],a.L[x]);r[x]=A.vr*M*T+A.vth*k*T-A.vph*F,l[x]=A.vr*M*F+A.vth*k*F+A.vph*T,d[x]=A.vr*k-A.vth*M;const _=Math.floor(g*M*T/c)+512,I=Math.floor(g*M*F/c)+512,L=Math.floor(g*k/c)+512,P=(_*1024+I)*1024+L;let D=u.get(P);if(D===void 0){if(D=f++,u.set(P,D),b.length<6*f){const O=new Float64Array(Math.max(1536,12*f));O.set(b),b=this.cellSum=O}b.fill(0,6*D,6*D+6)}h[x]=D;const z=n[x],C=6*D;b[C]++,b[C+1]+=z,b[C+2]+=z*r[x],b[C+3]+=z*l[x],b[C+4]+=z*d[x],b[C+5]+=z*(r[x]*r[x]+l[x]*l[x]+d[x]*d[x])}for(let x=0;x<s;x++){if(i[x]!==ut||h[x]<0)continue;const g=6*h[x];if(b[g]<2)continue;const v=b[g+1],E=b[g+2]/v,M=b[g+3]/v,k=b[g+4]/v,T=b[g+5]/v-(E*E+M*M+k*k),F=a.r[x];if(T*F<cs*cs)continue;const A=1-Math.exp(-1.5*Math.sqrt(T)*t/c),_=r[x]-E,I=l[x]-M,L=d[x]-k,P=1-A,D=.5*(_*_+I*I+L*L)*(1-P*P);this.heat[x]+=D,this.burn[x]+=D;const z=E+_*P,C=M+I*P,O=k+L*P,S=a.th[x],N=a.ph[x],j=Math.sin(S),G=Math.cos(S),Y=Math.cos(N),tt=Math.sin(N),ct=a.E[x];Nt(e,a,x,z*j*Y+C*j*tt+O*G,z*G*Y+C*G*tt-O*j,-z*tt+C*Y),this.lostNow+=n[x]*(ct-a.E[x])}}pairStream(){const{n:t,p:e,state:s,partner:a,pairD0:i,stretch:n,passes:r,cx:l,cy:d,cz:h}=this;let u=0,c=0;for(let m=0;m<t;m++){if(s[m]!==ut)continue;const f=e.r[m],b=Math.sin(e.th[m]);l[m]=f*b*Math.cos(e.ph[m]),d[m]=f*b*Math.sin(e.ph[m]),h[m]=f*Math.cos(e.th[m]),u++;const x=a[m];(x<0||s[x]!==ut||r[x]!==r[m])&&(a[m]=-1,c++)}if(!(u<2||this.tick-this.releasedAt<3)){if(this.pairAt++,c>.02*u||this.pairAt>15){this.pairAt=0;const{next:m}=this,f=this.sortedByEnergy(u),b=Math.max(1,Math.round(ka*f.length/1e3));for(let x=0;x<f.length;x++){const g=f[x];m[g]=-1;for(let k=x+1;k<f.length&&k<x+4;k++)if(r[f[k]]===r[g]){m[g]=f[k];break}if(a[g]>=0)continue;let v=x+b<f.length?x+b:x-b;for(;v>=0&&v<f.length&&r[f[v]]!==r[g];)v+=v>x?1:-1;if(v<0||v>=f.length)continue;const E=f[v];a[g]=E;const M=Math.hypot(l[E]-l[g],d[E]-d[g],h[E]-h[g]);i[g]=Math.max(M,1e-6)/Math.max(n[g],.001)}}for(let m=0;m<t;m++){const f=a[m];if(s[m]!==ut||f<0)continue;const b=Math.hypot(l[f]-l[m],d[f]-d[m],h[f]-h[m]);n[m]+=(b/i[m]-n[m])*.25}}}sortedByEnergy(t){const{n:e,p:s,state:a}=this;let i=1/0,n=-1/0;for(let u=0;u<e;u++){if(a[u]!==ut)continue;const c=s.E[u];c<i&&(i=c),c>n&&(n=c)}const r=Math.max(16,4*t),l=n>i?(r-1)/(n-i):0,d=new Int32Array(r+1);for(let u=0;u<e;u++)a[u]===ut&&d[(s.E[u]-i)*l|0]++;for(let u=0,c=0;u<=r;u++){const m=d[u];d[u]=c,c+=m}const h=new Int32Array(t);for(let u=0;u<e;u++)a[u]===ut&&(h[d[(s.E[u]-i)*l|0]++]=u);return h}stretchOf(t){return this.stretch[t]}collect(){const{n:t,p:e,state:s,render:a}=this;if(this.phase==="idle")return this.renderCount=0;const i=this.spin,n=this.bodyRadius,r=this.blob*n,l=this.planet,d=Math.PI*n*n/this.pieces*(l?qa:1),h=this.teff;let u=0,c=null,m=0,f=0,b=0;if(this.phase==="approach"&&this.encounter){const T=je(i,e,t);c=[];for(let F=1;F<=3;F++)for(let A=0;A<3;A++)c.push(T.e[A][F]-T.u[F]/T.u[0]*T.e[A][0]);m=T.x[1],f=T.x[2],b=T.x[3]}const x=this.rDom,g=Math.max(1,Math.round(this.pieces/1500));this.pairStream();const{next:v,cx:E,cy:M,cz:k}=this;for(let T=0;T<t;T++){const F=s[T];if(F!==$t&&F!==ut&&F!==zt)continue;const A=u*Te;if(a[A+11]=-1,a[A+14]=T,F===zt)a[A]=e.r[T],a[A+1]=e.th[T],a[A+2]=e.ph[T],a[A+3]=e.pr[T],a[A+4]=e.pth[T],a[A+5]=e.E[T],a[A+6]=e.L[T],a[A+7]=d,a[A+8]=this.pieceTemperature(T),a[A+9]=1.2*l.body.size[T],a[A+10]=0;else if(F===$t){if(!c||T%g!==0)continue;const _=n*this.xi[3*T],I=n*this.xi[3*T+1],L=n*this.xi[3*T+2],P=m+c[0]*_+c[1]*I+c[2]*L,D=f+c[3]*_+c[4]*I+c[5]*L,z=b+c[6]*_+c[7]*I+c[8]*L,C=Math.hypot(P,D,z);a[A]=C,a[A+1]=Math.acos(z/C),a[A+2]=Math.atan2(D,P),a[A+3]=e.pr[t],a[A+4]=e.pth[t],a[A+5]=e.E[t],a[A+6]=e.L[t],a[A+7]=d*g,a[A+8]=h,a[A+9]=r,a[A+10]=0}else{const _=e.r[T],I=Math.min(this.heat[T],.25),L=Math.max(0,Math.min(1,(x-_)/(.12*x)));let P=r*this.wide[T];const D=Math.min(.3,Math.sqrt((this.tight?this.heat[T]:this.burn[T])*_));P=Math.min(Math.max(.12,P),P+.25*_*D),l?P=Math.min(Ua,Math.max(P,r+l.vapour*(this.eventTime-this.born[T]))):P=Math.max(P,za),this.tight&&this.burn[T]>ze&&(P=Math.max(P,Math.min(1,_a/3*_*this.trapped))),a[A]=_,a[A+1]=e.th[T],a[A+2]=e.ph[T],a[A+3]=e.pr[T],a[A+4]=e.pth[T],a[A+5]=e.E[T],a[A+6]=e.L[T],a[A+7]=d*L*this.weight[T];const z=Ta(this.base[T],this.stretch[T]);a[A+8]=Math.min(12e3,Math.pow(z**4+Oa*I*41.57/(_*Math.sqrt(_)),.25)),a[A+9]=P,a[A+10]=this.span[T];const C=v[T];C>=0&&s[C]===ut&&Math.hypot(E[C]-E[T],M[C]-M[T],k[C]-k[T])<Math.min(Math.max(.8,8*P),.3*_)&&(a[A+11]=e.r[C],a[A+12]=e.th[C],a[A+13]=e.ph[C])}u++}return this.renderCount=u}}const Ha=`#version 300 es
precision highp float;
precision highp sampler3D;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aPos;      // r, θ, φ, p_r
layout(location = 2) in vec4 aMom;      // p_θ, E, L, light (area in M² × weight)
layout(location = 3) in vec3 aLook;     // temperature in K, blob radius in M, time gap to the next piece of stream
layout(location = 4) in vec4 aNb;       // the stream neighbour's r, θ, φ (r < 0: none), and the piece's own number
uniform sampler3D uLens;
uniform sampler3D uNoise;
uniform float uChildren;    // blobs drawn per piece
uniform float uTime;        // M, for the slow change of the turbulence pattern
uniform sampler2D uRecord;
uniform sampler2D uRecordB;
uniform vec3 uLensDim;      // nodes per chart side, nodes along ln r, layers
uniform vec2 uLensLn;       // ln r of the first and last node
uniform float uLayer;
uniform float uA;
uniform float uRcam;
uniform float uThcam;
uniform float uTanHalfFov;
uniform float uPhiCam;
uniform float uDoppler;
uniform float uRin;
uniform float uRout;
uniform float uTpeak;
uniform float uGain;
uniform float uOpacity;     // optical depth of the intact star, averaged over its disc
uniform float uFade;
uniform vec2 uRes;          // size of the picture being drawn into, pixels
out vec2 vLocal;
out vec4 vColor;            // colour (scaled down to fit the buffer) and peak optical depth
out float vFront;           // how much of the blob is in front of the disk's gas (1 = all of it)

const float PI = 3.14159265;
const float REACH = 1.7107963;   // CHART_REACH of lensmap.ts
const float CUT = 2.6;           // blobs are drawn out to this many standard deviations

vec3 blackbody(float T) {
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047), 0.0, 1.0);
  c.g = T <= 66.0 ? clamp(0.3900816 * log(T) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(T - 60.0, -0.0755148), 0.0, 1.0);
  c.b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.5432068 * log(T - 10.0) - 1.1962541, 0.0, 1.0));
  return c;
}

// how much light gets through the disk where a ray crosses it at radius r
float through(float r) {
  float profile = smoothstep(uRin, uRin * 1.12, r) * (1.0 - smoothstep(0.62 * uRout, uRout, r));
  return exp(-0.7 * profile);
}

vec3 hash3(float x) {
  vec3 p = fract(vec3(x * 0.1031, x * 0.1030, x * 0.0973));
  p += dot(p, p.yxz + 33.33);
  return 2.0 * fract((p.xxy + p.yxx) * p.zyx) - 1.0;
}

vec3 cartesian(float r, float th, float ph) {
  return r * vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
}

void main() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);   // off screen unless everything below works out
  vLocal = vec2(0.0);
  vColor = vec4(0.0);
  float light = aMom.w;
  if (light <= 0.0 || uLayer >= uLensDim.z) return;

  // ---- which child of its piece this blob is, and where in space it sits ----
  float C = max(uChildren, 1.0);
  float child = float(gl_InstanceID) - C * floor(float(gl_InstanceID) / C + 1e-4);
  float seed = aNb.w;
  vec3 h = hash3(seed * 1.618 + child * 7.31 + 3.7);
  bool spray = child > 0.5 && fract(seed * 0.7548 + child * 0.5698) < 0.18;
  vec3 Pw = cartesian(aPos.x, aPos.y, aPos.z);
  float s = aLook.y;
  if (child > 0.5) {
    if (aNb.x > 0.0) Pw = mix(Pw, cartesian(aNb.x, aNb.y, aNb.z), clamp((child + 0.5 * h.x) / C, 0.0, 1.0));
    Pw += h * s * (spray ? 2.2 : aNb.x > 0.0 ? 0.6 : 0.4);
  }
  float r = length(Pw);
  if (!(r > 0.0)) return;
  // gas fades out as it reaches the horizon (its light is redshifted away there)
  light *= smoothstep(1.1, 1.6, r / (1.0 + sqrt(max(1.0 - uA * uA, 0.0))));
  if (light <= 0.0) return;
  float th = acos(clamp(Pw.z / r, -1.0, 1.0));
  float phW = atan(Pw.y, Pw.x);
  // the turbulence pattern this piece of gas carries with it
  vec3 nc = fract(vec3(seed * 0.0731, seed * 0.01937, seed * 0.00513) + h * 0.015) + vec3(0.0, 0.0, uTime * 0.0015);
  vec4 nz = texture(uNoise, nc);
  float smoke = 0.25 + 1.5 * smoothstep(0.2, 0.8, nz.x);
  float flick = 0.88 + 0.24 * nz.y;
  s *= spray ? 0.3 : 1.0;
  light *= (spray ? 0.1 : 1.0) * smoke / C;
  float n = uLensDim.x;
  float nr = uLensDim.y;
  float a = uA;
  float D = uRcam;

  // ---- where is the point, seen from the hole, relative to the camera direction ----
  float ph = phW - uPhiCam;
  float sc = sin(uThcam), cc = cos(uThcam);
  float sn = max(sin(th), 1e-4), cs = cos(th);
  vec3 p = vec3(sn * cos(ph), sn * sin(ph), cs);
  float cpsi = clamp(p.x * sc + p.z * cc, -1.0, 1.0);
  float psi = acos(cpsi);
  vec2 e = vec2(p.y, -cc * p.x + sc * p.z);
  float el = length(e);
  e = el > 1e-5 ? e / el : vec2(1.0, 0.0);
  vec2 et = vec2(-e.y, e.x);
  float chart = psi < 0.5 * PI ? 0.0 : 1.0;
  float rho = chart > 0.5 ? PI - psi : psi;

  // ---- look it up in the lens map (trilinear, by hand: empty nodes must not be blended in) ----
  float half_ = 0.5 * (n - 1.0);
  float kq = half_ / REACH;
  vec2 f = half_ + rho * e * kq;
  float kr = (nr - 1.0) / (uLensLn.y - uLensLn.x);
  float fu = (log(r) - uLensLn.x) * kr;
  if (fu < 0.0 || fu > nr - 1.0) return;
  float iu = min(floor(fu), nr - 2.0);
  vec2 i2 = clamp(floor(f), 0.0, n - 2.0);
  vec3 w = vec3(f - i2, fu - iu);
  ivec3 o = ivec3(int(i2.x), int(i2.y), int((uLayer * 2.0 + chart) * nr + iu));
  vec4 c000 = texelFetch(uLens, o, 0);
  vec4 c100 = texelFetch(uLens, o + ivec3(1, 0, 0), 0);
  vec4 c010 = texelFetch(uLens, o + ivec3(0, 1, 0), 0);
  vec4 c110 = texelFetch(uLens, o + ivec3(1, 1, 0), 0);
  vec4 c001 = texelFetch(uLens, o + ivec3(0, 0, 1), 0);
  vec4 c101 = texelFetch(uLens, o + ivec3(1, 0, 1), 0);
  vec4 c011 = texelFetch(uLens, o + ivec3(0, 1, 1), 0);
  vec4 c111 = texelFetch(uLens, o + ivec3(1, 1, 1), 0);
  float lowest = min(min(min(c000.x, c100.x), min(c010.x, c110.x)), min(min(c001.x, c101.x), min(c011.x, c111.x)));
  if (lowest < -5000.0) return;                 // no light path from here to the camera
  vec4 x00 = mix(c000, c100, w.x), x10 = mix(c010, c110, w.x);
  vec4 x01 = mix(c001, c101, w.x), x11 = mix(c011, c111, w.x);
  vec4 y0 = mix(x00, x10, w.y), y1 = mix(x01, x11, w.y);
  vec4 v = mix(y0, y1, w.z);
  // slopes of the image position along the map's three axes
  vec2 dfx = mix(mix(c100.xy - c000.xy, c110.xy - c010.xy, w.y), mix(c101.xy - c001.xy, c111.xy - c011.xy, w.y), w.z);
  vec2 dfy = mix(x10.xy - x00.xy, x11.xy - x01.xy, w.z);
  vec2 dfu = y1.xy - y0.xy;

  // image offset from the screen centre as an impact parameter, b = D sin α (cos β, sin β), and
  // how far it moves per unit of length the point is moved: towards the chart's rim, round the
  // chart's centre, and outward in r
  vec2 b = v.xy;
  // straight-line distance from the camera: gas about to brush past the lens is faded out, as a
  // camera's near limit would do, instead of filling the picture with a few giant blobs
  float d2 = D * D + r * r - 2.0 * D * r * cpsi;
  float d = sqrt(d2);
  // (begun well before the camera: a lone blob a few M away would otherwise show as a large soft disc)
  float near = smoothstep(0.45 * D, 0.75 * D, d);
  if (near <= 0.0) return;
  float sinRho = max(sin(rho), 1e-3);
  vec2 Jp = (dfx * e.x + dfy * e.y) * kq / r;
  vec2 Jt = (dfx * et.x + dfy * et.y) * kq * rho / (r * sinRho);
  vec2 Jr = dfu * kr / r;
  if (uLayer < 0.5) {
    // the direct image is stored as its difference from the straight-line image: add that back
    if (r * cpsi > D - 2.0) return;             // beside or behind the camera
    float sp = sin(psi);
    b += (D * r * sp / d) * e;
    Jp += (chart > 0.5 ? -1.0 : 1.0) * (D * (cpsi * d2 - D * r * sp * sp) / (d2 * d)) * e;
    Jt += (D / d) * et;
    Jr += (D * D * sp * (D - r * cpsi) / (d2 * d)) * e;
  }
  float sinA = length(b) / D;
  if (sinA > 0.9) return;
  float cosA = sqrt(1.0 - sinA * sinA);
  float kS = 1.0 / (D * cosA * uTanHalfFov);     // impact parameter → screen (half-heights)
  vec2 centre = b * kS;
  float aspect = uRes.x / uRes.y;
  if (abs(centre.y) > 1.25 || abs(centre.x) > 1.25 * aspect) return;

  // ---- redshift: photon momentum at the point (E = 1) against the gas's 4-velocity ----
  float r2a = r * r + a * a;
  float Dl = r * r - 2.0 * r + a * a;
  float sig = r * r + a * a * cs * cs;
  // the photon's angular momentum is fixed by the direction it arrives from
  float sigC = D * D + a * a * cc * cc;
  float DlC = D * D - 2.0 * D + a * a;
  float AC = (D * D + a * a) * (D * D + a * a) - a * a * DlC * sc * sc;
  float pph = -sqrt(AC / sigC) * sc * b.x / D;
  float Lph = pph / (sqrt(sigC * DlC / AC) + (2.0 * a * D / AC) * pph);
  float kr_ = v.z * r2a / Dl;
  float kth = v.w;
  float E = aMom.y, L = aMom.z;
  float P = E * r2a - a * L;
  float T = L / sn - a * E * sn;
  float ut = (r2a * P / Dl + a * T * sn) / sig;
  float ur = Dl * aPos.w / sig;
  float uth = aMom.x / sig;
  float uph = (a * P / Dl + T / sn) / sig;
  float ginv = ut - kr_ * ur - kth * uth - Lph * uph;
  float g = ginv > 1e-3 ? min(1.0 / ginv, 4.0) : 0.0;
  g = mix(1.0, g, uDoppler);

  // ---- the blob's image: an ellipse with the covariance s² J Jᵀ ----
  float sxx = s * s * (Jp.x * Jp.x + Jt.x * Jt.x + Jr.x * Jr.x);
  float sxy = s * s * (Jp.x * Jp.y + Jt.x * Jt.y + Jr.x * Jr.y);
  float syy = s * s * (Jp.y * Jp.y + Jt.y * Jt.y + Jr.y * Jr.y);
  float area = sqrt(max(sxx * syy - sxy * sxy, 1e-24));
  // A piece of the returning stream stands for the whole stretch of stream up to the next piece:
  // draw it out along its motion by the distance it covers in that time, so the stream shows as
  // a thread instead of a row of beads. The light it carries stays the same.
  // (Not needed where the gap to the next piece is already filled by blobs along the stream.)
  float len = 0.0;
  if (aLook.z > 0.0 && aNb.x <= 0.0) {
    vec3 thHat = vec3(cs * cos(ph), cs * sin(ph), -sn);
    vec3 phHat = vec3(-sin(ph), cos(ph), 0.0);
    vec3 vel = (ur * p + r * uth * thHat + r * sn * uph * phHat) / ut;
    float speed = length(vel);
    len = min(aLook.z * speed, 0.6);
    if (len > s) {
      vec3 j1 = vec3(0.0, 1.0, 0.0), j2 = vec3(-cc, 0.0, sc);
      vec3 vh = vel / speed;
      float vRho = (chart > 0.5 ? -1.0 : 1.0) * dot(vh, cpsi * (e.x * j1 + e.y * j2) - sin(psi) * vec3(sc, 0.0, cc));
      vec2 wv = Jp * vRho + Jt * dot(vh, et.x * j1 + et.y * j2) + Jr * dot(vh, p);
      float extra = len * len - s * s;
      sxx += extra * wv.x * wv.x;
      sxy += extra * wv.x * wv.y;
      syy += extra * wv.y * wv.y;
    }
  }
  float mean = 0.5 * (sxx + syy), diff = 0.5 * (sxx - syy);
  float rad = sqrt(diff * diff + sxy * sxy);
  float s1 = sqrt(max(mean + rad, 1e-12));
  float s2 = sqrt(max(mean - rad, 1e-12));
  float ang = rad > 1e-12 ? 0.5 * atan(2.0 * sxy, sxx - syy) : 0.0;
  // never thinner than a pixel can show, never absurdly large; keep the total light when clamped
  float px = 0.5 * uRes.y * kS;                  // pixels per unit of impact parameter
  // The stretch is the map's slope at the blob's centre, which stops being a fair description
  // once a blob is stretched across a large part of the picture: limit it to a few times the
  // blob's plain size along the stretch (lensing draws things out into arcs), and across it to
  // less than that for blobs that are large to begin with.
  float zoom = uLayer < 0.5 ? max(1.0, D / d) : 1.0;
  float limit = 0.022 * uRes.y / px;
  float most = min(limit, min(4.0 * s, max(1.4 * s, 0.15)) * zoom);
  float least = min(0.8 / px, most);
  float t1 = clamp(s1, least, min(limit, max(4.0 * s, 1.5 * len) * zoom));
  float t2 = clamp(s2, least, most);
  float amp = min(area / (t1 * t2), 3.0);

  // ---- gas of the disk in the way ----
  float seen = 1.0;
  ivec2 size = textureSize(uRecord, 0);
  vec2 uv = clamp(vec2(centre.x / aspect, centre.y) * 0.5 + 0.5, 0.0, 0.9999);
  ivec2 pix = ivec2(uv * vec2(size));
  vec4 ra = texelFetch(uRecord, pix, 0);
  if (ra.x > 0.0) {
    // angle from the camera direction to where the ray crosses the disk, against the point's own
    float psiA = acos(clamp(sc * cos(ra.y), -1.0, 1.0));
    if (uLayer > 0.5 || psiA < psi) seen *= through(ra.x);
    vec4 rb = texelFetch(uRecordB, pix, 0);
    if (rb.x > 0.0) {
      float psiB = acos(clamp(sc * cos(rb.y), -1.0, 1.0));
      if (uLayer > 0.5 ? psiB > psi : (psiB < psi && psiB > psiA)) seen *= through(rb.x);
    }
  }

  // ---- colour ----
  float Tk = aLook.x;
  vec3 bb = pow(blackbody(Tk * g), vec3(2.2));
  // cool gas is pushed toward a deeper red than a display's white balance would leave it, so that
  // the range from white-hot to cool, thinned-out gas reads on screen
  bb = mix(vec3(dot(bb, vec3(0.2126, 0.7152, 0.0722))), bb, mix(1.6, 1.25, smoothstep(2500.0, 5000.0, Tk * g)));
  // σT⁴ g⁴, compressed for display; the very hottest gas is held below a ceiling so that a few
  // pieces cannot outshine the whole stream
  float I = uGain * pow(pow(Tk / uTpeak, 4.0) * pow(g, 4.0), 0.85);
  I = I / (1.0 + I / 5.0) * flick * (spray ? 1.4 : 1.0);
  // light = the blob's share of the star's disc area: over the intact star τ averages uOpacity
  // Gas stretched so thin that it has cooled to the floor (STREAM_FLOOR in engine.ts) has also
  // recombined and lost most of its opacity: it shows as a faint red haze, not a dark curtain.
  float thin = mix(0.12, 1.0, smoothstep(2000.0, 2800.0, Tk));
  float tau = uOpacity * uFade * near * amp * thin * light / (6.2831853 * s * s);
  vColor = vec4(max(bb, 0.0) * I * seen * 0.125, tau);
  vFront = seen;

  vec2 ax1 = vec2(cos(ang), sin(ang));
  vec2 ax2 = vec2(-ax1.y, ax1.x);
  vec2 ndc = centre + (ax1 * t1 * aCorner.x + ax2 * t2 * aCorner.y) * CUT * kS;
  gl_Position = vec4(ndc.x / aspect, ndc.y, 0.0, 1.0);
  vLocal = aCorner * CUT;
}
`,Ga=`#version 300 es
precision highp float;
in vec2 vLocal;
in vec4 vColor;
in float vFront;
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outBlock;
void main() {
  // a Gaussian blob of optical depth, taken smoothly to zero at the edge of its quad
  float tau = vColor.a * (exp(-0.5 * dot(vLocal, vLocal)) - 0.034);
  if (tau <= 0.0) discard;
  outColor = vec4(vColor.rgb * tau, tau);
  // the part of it that stands in front of the disk hides what is behind it
  outBlock = vec4(tau * vFront, 0.0, 0.0, 0.0);
}
`,Xa=`#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform sampler2D uBlock;
uniform float uFlare;       // 0 … 1: how much orbital energy the gas is turning into heat right now
uniform float uSmooth;      // radius of the smoothing of thick gas, in texels (0: off)
in vec2 vUv;
out vec4 outColor;

// twelve points spread over a disc (two rings, turned against each other)
const vec2 TAPS[12] = vec2[12](
  vec2(0.5, 0.0), vec2(0.25, 0.433), vec2(-0.25, 0.433), vec2(-0.5, 0.0), vec2(-0.25, -0.433), vec2(0.25, -0.433),
  vec2(0.866, 0.5), vec2(0.0, 1.0), vec2(-0.866, 0.5), vec2(-0.866, -0.5), vec2(0.0, -1.0), vec2(0.866, -0.5));

void main() {
  vec4 d = texture(uTex, vUv);
  // Where the gas is thick, the individual blobs it is drawn with would show as overlapping
  // streaks. Gas is not made of blobs: there the summed optical depth and colour are averaged
  // over a few texels, so it reads as one body of smoke. Thin gas (the spray, faint wisps) is
  // left sharp.
  if (uSmooth > 0.0) {
    vec2 px = uSmooth / vec2(textureSize(uTex, 0));
    // a different turn of the pattern at every pixel, so the average has no ring structure
    float t = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    mat2 rot = mat2(cos(t), sin(t), -sin(t), cos(t));
    vec4 sum = d;
    for (int k = 0; k < 12; k++) sum += texture(uTex, vUv + rot * TAPS[k] * px);
    sum /= 13.0;
    d = mix(d, sum, 0.85 * smoothstep(0.3, 3.0, max(d.a, sum.a)));
  }
  // Limb darkening: where the gas is thick you look straight into its hotter, deeper layers;
  // near its edge you see only the cooler outer ones. Centre to edge about 2 to 1, as on the Sun.
  float limb = 0.62 + 0.76 * clamp(log(1.0 + d.a) / 3.7, 0.0, 1.0);
  // alpha = how much of the picture behind shows through (the scene is multiplied by it)
  vec3 c = d.a > 1e-6 ? d.rgb / d.a * (1.0 - exp(-d.a)) * limb * 8.0 : vec3(0.0);
  // never let a bad value into the picture: the bloom would spread it over everything
  if (any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  // while the gas is giving up orbital energy fast, its hottest parts shine far above the rest
  // (well past 1 in this buffer, so the bloom spreads them into a flare)
  float peak = max(c.r, max(c.g, c.b));
  c *= 1.0 + uFlare * 1.5 * smoothstep(0.6, 2.5, peak);
  float block = texture(uBlock, vUv).r;
  outColor = vec4(c, isnan(block) ? 1.0 : exp(-block));
}
`,Wa=`#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`,ts=`
const float DISK_HR = 0.024;      // half-thickness of the gas layer as a fraction of its radius
`,Ns=`
uniform vec2 uRes;
uniform float uA;
uniform float uRcam;
uniform float uThcam;
uniform float uTanHalfFov;
uniform float uRin;
uniform float uRout;
uniform float uRh;
uniform float uEps;
uniform float uResEscape;

// Mino-time derivatives of (r, θ, p_r, p_θ) and φ for a photon with E = 1, p_φ = L
void rhs(vec4 s, float L, out vec4 ds, out float dphi) {
  float a = uA;
  float r = s.x;
  // keep the sign of sin θ: the equations then continue smoothly through the poles
  float sn = sin(s.y);
  sn = sn >= 0.0 ? max(sn, 1e-5) : min(sn, -1e-5);
  float cs = cos(s.y);
  float D = r * r - 2.0 * r + a * a;
  float dD = 2.0 * r - 2.0;
  float P = r * r + a * a - a * L;
  float T = L / sn - a * sn;
  float dT = -L * cs / (sn * sn) - a * cs;
  ds = vec4(
    D * s.z,
    s.w,
    -0.5 * (dD * s.z * s.z - 4.0 * r * P / D + P * P * dD / (D * D)),
    -T * dT
  );
  dphi = a * P / D + T / sn;
}

// Redshift g = ν_obs/ν_emit for gas on a prograde Keplerian orbit in the equatorial plane
float diskRedshift(float r, float L) {
  float a = uA;
  float om = 1.0 / (pow(r, 1.5) + a);
  float gtt = -(1.0 - 2.0 / r);
  float gtp = -2.0 * a / r;
  float gpp = r * r + a * a + 2.0 * a * a / r;
  float norm = -(gtt + 2.0 * gtp * om + gpp * om * om);
  if (norm <= 0.0) return 0.0;
  return sqrt(norm) / (1.0 - om * L);
}

// A record: x = disk radius (> 0), -1 horizon, -2 sky.   disk: y = φ, z = ±g, w = lean
//                                                       sky:  y = θ, z = φ
// The sign of z says which face of the disk the path enters by (+ = the northern one). The lean
// is how far the path moves sideways per unit of height while inside the gas: the tangents of
// its radial and azimuthal slopes, each mapped by atan to 0…1 and packed 12 bits apiece.
// recA is the first thing the ray meets, recB the next (it only matters when recA is disk gas).
void trace(vec2 frag, out vec4 recA, out vec4 recB) {
  vec2 uv = (frag / uRes) * 2.0 - 1.0;
  uv.x *= uRes.x / uRes.y;
  // view direction in the camera's ZAMO frame: forward = −e_r, up = −e_θ, right = +e_φ
  vec3 n = normalize(vec3(-1.0, -uv.y * uTanHalfFov, uv.x * uTanHalfFov));

  float a = uA;
  float r = uRcam;
  float th = uThcam;
  float sn = sin(th), cs = cos(th);
  float sig = r * r + a * a * cs * cs;
  float D = r * r - 2.0 * r + a * a;
  float A = (r * r + a * a) * (r * r + a * a) - a * a * D * sn * sn;
  float lapse = sqrt(sig * D / A);
  float omega = 2.0 * a * r / A;
  // the photon reaching us travels along −n; build its covariant momentum, then trace it back
  float pr = sqrt(sig / D) * -n.x;
  float pth = sqrt(sig) * -n.y;
  float pph = sqrt(A / sig) * sn * -n.z;
  float E = lapse + omega * pph;
  float L = pph / E;
  vec4 s = vec4(r, th, pr / E, pth / E);
  float phi = 0.0;
  bool first = true;
  recA = vec4(-1.0, 0.0, 0.0, 0.0);
  recB = vec4(-1.0, 0.0, 0.0, 0.0);

  for (int i = 0; i < 800; i++) {
    vec4 k1, k2, k3, k4;
    float f1, f2, f3, f4;
    rhs(s, L, k1, f1);
    // Step so that r changes by a small fraction and the direction moves through a small angle.
    // Near the spin axis the (θ, φ) coordinates are singular: a ray passing the pole swings
    // through Δφ ≈ π within a tiny arc, so there the step also shrinks in proportion to the
    // distance from the axis (it takes only a few dozen steps, since the shrinkage is geometric).
    float sth = max(abs(sin(s.y)), 1e-4);
    float speed = abs(k1.x) / s.x + (abs(k1.y) + abs(f1) * sth) * max(1.0, 0.3 / sth);
    float h = -uEps / max(speed, 1e-6);
    rhs(s + 0.5 * h * k1, L, k2, f2);
    rhs(s + 0.5 * h * k2, L, k3, f3);
    rhs(s + h * k3, L, k4, f4);
    vec4 ns = s + (h / 6.0) * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
    float nphi = phi + (h / 6.0) * (f1 + 2.0 * f2 + 2.0 * f3 + f4);

    float c0 = cos(s.y);
    float c1 = cos(ns.y);
    if (c0 * c1 <= 0.0 && c0 != c1) {
      float f = c0 / (c0 - c1);
      float rr = mix(s.x, ns.x, f);
      float dz = -rr * (ns.y - s.y);                   // change of height z = r cos θ over the step
      vec2 lean = vec2(ns.x - s.x, rr * (nphi - phi)) / dz;
      // The gas layer has some thickness, so a path that crosses the mid-plane just outside the
      // disk's edges can still pass through gas above or below it. "reach" is how far in ln r
      // the leaning path gets from the crossing while inside the layer (as the shading samples it).
      float reach = 1.15 * DISK_HR * abs(lean.x) * min(1.0, 4.0 / max(length(lean), 1e-4));
      if (rr > uRin * exp(-reach) && rr < uRout * exp(reach)) {
        float ph = mod(mix(phi, nphi, f), 6.2831853);
        vec2 pk = atan(lean) / 3.14159265 + 0.5;
        float packed = min(floor(pk.x * 4096.0), 4095.0) + clamp(pk.y, 0.0, 0.9997);
        vec4 hit = vec4(rr, ph, max(diskRedshift(rr, L), 1e-4) * (dz < 0.0 ? 1.0 : -1.0), packed);
        if (first) { recA = hit; first = false; }
        else { recB = hit; return; }
      }
    }
    // a ray passing over a pole leaves (0, π) in θ: continue it on the other side of the axis
    if (ns.y < 0.0) { ns.y = -ns.y; ns.w = -ns.w; nphi += 3.14159265; }
    else if (ns.y > 3.14159265) { ns.y = 6.2831853 - ns.y; ns.w = -ns.w; nphi += 3.14159265; }
    if (ns.x < uRh * 1.01 + 0.005) return; // fell in: the pending record stays "horizon"
    if (ns.x > uResEscape && ns.x > s.x) {
      vec4 far = vec4(-2.0, ns.y, mod(nphi, 6.2831853), 0.0);
      if (first) recA = far; else recB = far;
      return;
    }
    s = ns;
    phi = nphi;
  }
}
`,$a=`#version 300 es
precision highp float;
${ts}
${Ns}
layout(location = 0) out vec4 outA;
layout(location = 1) out vec4 outB;
void main() {
  trace(gl_FragCoord.xy, outA, outB);
}
`,Cs=`
const float DISK_GAIN = 0.75;
const float DISK_POWER = 0.85;
const float SKY_GAIN = 1.8;
const float DISK_OPACITY = 1.1;   // optical depth of average gas seen face-on
uniform highp sampler3D uNoise;
uniform float uTime;
uniform float uA;
uniform float uRin;
uniform float uRout;
uniform float uPhiCam;
uniform float uDoppler;     // 1 = apply g, 0 = pretend g = 1 to show what it does
uniform float uTpeak;       // display colour temperature of the hottest gas, K
// Heat dumped into the disk by the debris of a disrupted star (see physics/tde/engine.ts): a
// grid in (φ, ln r), each ring of it turning with the gas at its radius.
uniform sampler2D uHeat;
uniform float uHeatPhase[40];
uniform float uHeatOn;
const float HEAT_RINGS = 40.0;
const float HEAT_LN0 = 0.1397619;   // ln 1.15
const float HEAT_LN1 = 3.2580965;   // ln 26
const float HEAT_GAIN = 1.5;        // emitted flux per unit of stored heat, relative to the disk's peak

float hash13(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
// Smooth random field with four independent channels, read from a small repeating 3D texture
// of random numbers (one lookup instead of eight hashes; the cubic step hides the lattice).
vec4 noise4(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return texture(uNoise, (i + f + 0.5) / 32.0);
}
float noise3(vec3 p) { return noise4(p).r; }
float fbm(vec3 p) {
  float v = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) { v += amp * noise3(p); p = p.yzx * 2.03 + 3.1; amp *= 0.5; }
  return v;
}

// Approximate sRGB colour of a blackbody at temperature T (K)
vec3 blackbody(float T) {
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  vec3 c;
  c.r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047), 0.0, 1.0);
  c.g = T <= 66.0 ? clamp(0.3900816 * log(T) - 0.6318414, 0.0, 1.0) : clamp(1.1298909 * pow(T - 60.0, -0.0755148), 0.0, 1.0);
  c.b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.5432068 * log(T - 10.0) - 1.1962541, 0.0, 1.0));
  return c;
}

// Thin-disk emitted flux shape (Newtonian limit of Novikov–Thorne): F ∝ r⁻³ (1 − √(r_in/r))
float diskFlux(float r) {
  return max(0.0, (1.0 - sqrt(uRin / r))) / (r * r * r);
}

// Turbulent gas density at (ln r, φ, height in scale heights). Returns about 0…1, mean near 0.4.
//
// The turbulence is carried round at the Keplerian rate Ω(r). Inner gas orbits faster, so the
// pattern is sheared into trailing spiral streaks. Left alone it would wind ever tighter and
// dissolve into pixel noise, so two patterns each wind for one cycle and are cross-faded half a
// cycle apart, each fading in and out afresh: the streaks stay resolved however long it runs.
//
// foot is the pixel's size in (ln r, φ). Each octave of detail fades to its average once it is
// finer than a pixel, which is what a detector pixel would see, and keeps it from shimmering.
float gas(float lr, float phi, float zeta, float t, vec2 foot) {
  const float CYCLE = 44.0;   // in units of M
  const float KA = 2.6;       // noise cells per radian
  const float KR = 5.0;       // noise cells per e-fold of radius
  float r = exp(lr);
  float om = 1.0 / (pow(r, 1.5) + uA);
  float shear = 1.5 * om * pow(r, 1.5) / (pow(r, 1.5) + uA);   // −dΩ/d ln r
  float v = 0.0;
  for (int k = 0; k < 2; k++) {
    float tt = t / CYCLE + 0.5 * float(k);
    float cyc = floor(tt);
    float ph = fract(tt);
    float w = 1.0 - abs(2.0 * ph - 1.0);
    float wind = (ph - 0.5) * CYCLE;
    float ang = phi - om * wind;
    vec3 q = vec3(cos(ang) * KA, sin(ang) * KA, lr * KR)
           + (cyc * 17.3 + float(k) * 5.1) * vec3(0.37, 0.11, 1.0)
           + zeta * vec3(0.19, -0.23, 0.31);
    // pixel size in noise cells, allowing for the winding (it turns radial steps into phase)
    float fq = foot.x * (KR + KA * abs(shear * wind)) + foot.y * KA;
    // swirl: bend the coordinates by a slow random field
    q += 0.45 * (noise4(q * 0.6 + 11.7).rgb - 0.5);
    float n = 0.0, amp = 0.5, f = 1.0;
    for (int o = 0; o < 5; o++) {
      float x = noise4(q * f).r;
      if (o >= 2) x = 1.0 - abs(2.0 * x - 1.0);          // fine octaves as thin ridges: filaments
      n += amp * mix(0.5, x, 1.0 - smoothstep(0.3, 0.9, fq * f));
      q = q.yzx + 1.7;
      amp *= 0.55;
      f *= 2.15;
    }
    v += w * n;
  }
  // push the contrast: dark lanes between bright streams
  return smoothstep(0.26, 0.74, v) * (0.35 + 0.9 * v);
}

vec3 sky(float th, float ph) {
  vec3 d = vec3(sin(th) * cos(ph), sin(th) * sin(ph), cos(th));
  vec3 col = vec3(0.0);
  // two layers of stars: at most one per cell of a 3D grid cut by the celestial sphere. Each
  // star sits well inside its cell, so its round glow is never clipped by the cell walls.
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 70.0 : 150.0;
    vec3 p = d * sc;
    vec3 cell = floor(p);
    float h = hash13(cell);
    if (h > (l == 0 ? 0.9 : 0.93)) {
      vec3 c = cell + 0.25 + 0.5 * vec3(hash13(cell + 7.1), hash13(cell + 3.3), hash13(cell + 1.7));
      float dist = length(p - c);
      float rad = l == 0 ? 0.2 : 0.24;
      float b = smoothstep(rad, 0.0, dist);
      b = b * b * (l == 0 ? 1.6 : 0.8);
      vec3 tint = mix(vec3(0.72, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash13(cell + 11.0));
      col += tint * b * (0.35 + 0.65 * hash13(cell + 5.0));
    }
  }
  // a faint galactic band along a tilted great circle
  vec3 axis = normalize(vec3(0.3, 0.8, 0.5));
  float band = exp(-pow(dot(d, axis) / 0.18, 2.0));
  col += band * (0.05 + 0.06 * fbm(d * 6.0)) * vec3(0.55, 0.6, 0.85);
  // the values above were chosen by eye as display values: convert to linear light
  return pow(col, vec3(2.2)) * SKY_GAIN;
}

// The gas as particles. Space is cut into thin rings, each turning rigidly at the Keplerian rate
// of its own radius, so inner rings overtake outer ones exactly as orbiting matter does (and
// nothing winds up, because a ring never shears inside itself). Each ring is cut into cells
// that are square in (ln r, φ); a cell holds at most one clump, placed and sized by a hash of
// its ring and cell numbers. Three layers of different grain give fine sparks, mid-sized knots
// and soft clouds, sparse enough to read as bright knots riding in the gas rather than a pattern.
// Returns the summed density of the clumps covering this point.
//
// fp is the size of this pixel measured in (ln r, φ). Where gravity squeezes the image (the far
// side arching over the hole, the higher-order rings) a pixel covers many clumps, and sampling
// one point of them would sparkle and crawl. So each clump is widened by the pixel's footprint
// with its total light kept the same, and once a pixel spans most of a cell the layer fades to
// its average density: what a real detector pixel would collect.
float particles(float r, float phi, float t, vec2 fp) {
  float lr = log(r);
  float d = 0.0;
  for (int l = 0; l < 3; l++) {
    float dl = l == 0 ? 0.05 : (l == 1 ? 0.1 : 0.22); // ring thickness in ln r = cell size in rad
    float n = floor(6.2831853 / dl);                  // cells round each ring
    float shift = 0.37 * float(l);
    float x = lr / dl + shift;
    float ring = floor(x);
    float rc = exp((ring + 0.5 - shift) * dl);
    float om = 1.0 / (pow(rc, 1.5) + uA);
    float y = fract((phi - om * t) / 6.2831853) * n;
    vec3 id = vec3(ring, floor(y), 19.0 * float(l) + 3.0);
    vec2 foot = fp / dl;                              // pixel footprint in cells
    float keep = 1.0 - smoothstep(0.25, 0.6, max(foot.x, foot.y));
    float w = l == 0 ? 1.0 : (l == 1 ? 0.9 : 0.55);
    if (keep > 0.0 && hash13(id) < (l == 0 ? 0.3 : 0.22)) {
      vec2 c = 0.3 + 0.4 * vec2(hash13(id + 5.7), hash13(id + 11.3));
      float size = (l == 2 ? 0.12 : 0.085) * (0.6 + 0.6 * hash13(id + 2.9));
      // a little longer along the orbit than across it
      vec2 sz = vec2(size, size * (l == 2 ? 1.4 : 1.7));
      vec2 wide = sqrt(sz * sz + 0.25 * foot * foot);
      vec2 q = (vec2(fract(x), fract(y)) - c) / wide;
      d += keep * w * (0.35 + 0.65 * hash13(id + 7.1)) * (sz.x * sz.y) / (wide.x * wide.y) * exp(-dot(q, q));
    }
    d += (1.0 - keep) * (l == 0 ? 0.0065 : 0.0044);   // the layer's mean density
  }
  return d;
}

// Extra heat in the gas at (ln r, φ), from the grid of patches the debris has shocked
float diskHeat(float lr, float ang) {
  float fu = (lr - HEAT_LN0) / (HEAT_LN1 - HEAT_LN0) * (HEAT_RINGS - 1.0);
  if (fu < 0.0 || fu > HEAT_RINGS - 1.0) return 0.0;
  float i0 = min(floor(fu), HEAT_RINGS - 2.0);
  int k = int(i0);
  float h0 = texture(uHeat, vec2((ang - uHeatPhase[k]) / 6.2831853, (i0 + 0.5) / HEAT_RINGS)).r;
  float h1 = texture(uHeat, vec2((ang - uHeatPhase[k + 1]) / 6.2831853, (i0 + 1.5) / HEAT_RINGS)).r;
  return mix(h0, h1, fu - i0);
}

// Thermal glow of the gas at radius r, seen with redshift factor g; heat = extra energy being
// radiated there on top of the disk's own
vec3 diskGlow(float r, float g, float heat) {
  float F = diskFlux(r) / diskFlux(uRin * 49.0 / 36.0); // normalised at the flux peak
  F += HEAT_GAIN * heat;                                // shock heat is radiated on top of the disk's own
  float T = uTpeak * pow(max(F, 0.0), 0.25) * g;
  // bolometric intensity ∝ g⁴ F, gently compressed so the faint side of the disk stays in range
  float I = DISK_GAIN * pow(F * pow(g, 4.0), DISK_POWER);
  vec3 bb = pow(blackbody(T), vec3(2.2));          // blackbody() gives display values: linearise
  bb = mix(vec3(dot(bb, vec3(0.2126, 0.7152, 0.0722))), bb, 1.25); // a little extra saturation
  return max(bb, 0.0) * I;
}

// One record → premultiplied linear-light colour and opacity. Sky and horizon are opaque backdrops.
vec4 shadeLayer(vec4 rec, vec2 fp) {
  if (rec.x > 0.0) {
    float g = mix(1.0, abs(rec.z), uDoppler);
    float lr0 = log(rec.x);
    float ang0 = rec.y + uPhiCam;
    // how the photon's path leans while it is inside the gas layer
    vec2 lean = tan((vec2((floor(rec.w) + 0.5) / 4096.0, fract(rec.w)) - 0.5) * 3.14159265);
    float tilt = length(lean);
    lean *= min(1.0, 4.0 / max(tilt, 1e-4));       // very grazing paths: don't smear without limit
    float path = sqrt(1.0 + min(tilt * tilt, 6.0)); // length inside the layer, relative to face-on
    float side = rec.z < 0.0 ? -1.0 : 1.0;
    float knots = particles(rec.x, ang0, uTime, fp);
    float heat = uHeatOn > 0.5 ? diskHeat(lr0, ang0) : 0.0;
    vec3 col = vec3(0.0);
    float through = 1.0;                            // fraction of light from behind still getting through
    // three sheets of the layer, nearest the camera first: above, in and below the mid-plane
    for (int k = 0; k < 3; k++) {
      float zeta = side * (1.0 - float(k)) * 1.15;
      float lr = lr0 + zeta * DISK_HR * lean.x;
      float ang = ang0 + zeta * DISK_HR * lean.y;
      float r = exp(lr);
      // the gas thins out toward the outer edge and stops at the ISCO, where it plunges
      float profile = smoothstep(uRin, uRin * 1.12, r) * (1.0 - smoothstep(0.62 * uRout, uRout, r));
      float rho = gas(lr, ang, zeta, uTime, fp);
      if (k == 1) rho += 0.9 * knots;               // the knots sit in the mid-plane
      float tau = DISK_OPACITY * path * (k == 1 ? 0.44 : 0.28) * rho * profile;
      float a = 1.0 - exp(-tau);
      col += through * a * diskGlow(r, g, heat) * (0.55 + 1.1 * min(rho, 1.8));
      through *= 1.0 - a;
    }
    return vec4(col, 1.0 - through);
  }
  if (rec.x < -1.5) return vec4(sky(rec.y, rec.z + uPhiCam), 1.0);
  return vec4(0.0, 0.0, 0.0, 1.0);
}

// Lay the nearer record over the one behind it. fa and fb are the size of this pixel in each
// record's disk coordinates (ln r, φ).
vec3 composite(vec4 a, vec4 b, vec2 fa, vec2 fb) {
  vec4 front = shadeLayer(a, fa);
  if (front.a > 0.995) return front.rgb;
  return front.rgb + (1.0 - front.a) * shadeLayer(b, fb).rgb;
}
`,zs=`
uniform float uExposure;
vec3 tonemap(vec3 c) {
  c *= uExposure;
  // hold the hue of very bright gas a little longer before the curve bleaches it to white
  float peak = max(max(c.r, c.g), c.b);
  if (peak > 1.0) c = mix(c, c / peak * (1.0 + log(peak)), 0.6);
  c = (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14);
  return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
}
`,Ka=`#version 300 es
precision highp float;
uniform sampler2D uRecord;
uniform sampler2D uRecordB;
in vec2 vUv;
out vec4 outColor;
${ts}
${Cs}
// Size of one pixel in a record's disk coordinates, from the neighbouring pixels' records. Along
// each screen axis it takes the smaller of the two one-sided steps, so at the edge of an image
// of the disk (where the pixel on one side holds something else) it uses the side that continues.
vec2 footprint(sampler2D tex, ivec2 p, vec4 c) {
  if (c.x <= 0.0) return vec2(0.0);
  ivec2 hi = textureSize(tex, 0) - 1;
  float lc = log(c.x);
  vec2 f = vec2(0.0);
  for (int axis = 0; axis < 2; axis++) {
    ivec2 d = axis == 0 ? ivec2(1, 0) : ivec2(0, 1);
    vec2 best = vec2(1e3);
    for (int sgn = -1; sgn <= 1; sgn += 2) {
      vec4 n = texelFetch(tex, clamp(p + d * sgn, ivec2(0), hi), 0);
      if (n.x <= 0.0) continue;
      float da = abs(n.y - c.y);
      vec2 step = vec2(abs(log(n.x) - lc), min(da, 6.2831853 - da));
      if (step.x + step.y < best.x + best.y) best = step;
    }
    if (best.x < 1e2) f += best;
  }
  return f;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 a = texelFetch(uRecord, p, 0);
  vec4 b = texelFetch(uRecordB, p, 0);
  outColor = vec4(composite(a, b, footprint(uRecord, p, a), footprint(uRecordB, p, b)), 1.0);
}
`,Va=`#version 300 es
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
out vec4 outColor;
void main() {
  outColor = texture(uTex, vUv);
}
`,Ya=`#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;        // 1 / size of the source
in vec2 vUv;
out vec4 outColor;
vec3 tap(float x, float y) { return texture(uTex, vUv + uTexel * vec2(x, y)).rgb; }
void main() {
  vec3 c = tap(0.0, 0.0) * 0.125;
  c += (tap(-2.0, 2.0) + tap(2.0, 2.0) + tap(-2.0, -2.0) + tap(2.0, -2.0)) * 0.03125;
  c += (tap(0.0, 2.0) + tap(-2.0, 0.0) + tap(2.0, 0.0) + tap(0.0, -2.0)) * 0.0625;
  c += (tap(-1.0, 1.0) + tap(1.0, 1.0) + tap(-1.0, -1.0) + tap(1.0, -1.0)) * 0.125;
  outColor = vec4(c, 1.0);
}
`,Ja=`#version 300 es
precision highp float;
uniform sampler2D uBase;    // this level
uniform sampler2D uWide;    // the accumulated wider levels, half this size
uniform vec2 uTexel;        // 1 / size of uWide
in vec2 vUv;
out vec4 outColor;
vec3 tap(float x, float y) { return texture(uWide, vUv + uTexel * vec2(x, y)).rgb; }
void main() {
  vec3 w = tap(0.0, 0.0) * 4.0;
  w += (tap(-1.0, 0.0) + tap(1.0, 0.0) + tap(0.0, -1.0) + tap(0.0, 1.0)) * 2.0;
  w += tap(-1.0, -1.0) + tap(1.0, -1.0) + tap(-1.0, 1.0) + tap(1.0, 1.0);
  outColor = vec4(texture(uBase, vUv).rgb + w / 16.0, 1.0);
}
`,Qa=`#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomNorm;   // 1 / number of blur levels summed in uBloom
uniform float uBloomAmount;
in vec2 vUv;
out vec4 outColor;
${zs}
void main() {
  vec3 scene = texture(uScene, vUv).rgb;
  vec3 glow = texture(uBloom, vUv).rgb * uBloomNorm;
  outColor = vec4(tonemap(mix(scene, glow, uBloomAmount)), 1.0);
}
`,Za=`#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uTexel;
in vec2 vUv;
out vec4 outColor;
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
void main() {
  vec3 m = texture(uTex, vUv).rgb;
  float lNW = luma(texture(uTex, vUv + uTexel * vec2(-1.0, 1.0)).rgb);
  float lNE = luma(texture(uTex, vUv + uTexel * vec2(1.0, 1.0)).rgb);
  float lSW = luma(texture(uTex, vUv + uTexel * vec2(-1.0, -1.0)).rgb);
  float lSE = luma(texture(uTex, vUv + uTexel * vec2(1.0, -1.0)).rgb);
  float lM = luma(m);
  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
  vec3 col = m;
  if (lMax - lMin > max(0.03, lMax * 0.125)) {
    vec2 dir = vec2((lSW + lSE) - (lNW + lNE), (lNW + lSW) - (lNE + lSE));
    float reduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + reduce), -6.0, 6.0) * uTexel;
    vec3 a = 0.5 * (texture(uTex, vUv + dir * (1.0 / 3.0 - 0.5)).rgb + texture(uTex, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 b = 0.5 * a + 0.25 * (texture(uTex, vUv - dir * 0.5).rgb + texture(uTex, vUv + dir * 0.5).rgb);
    float lB = luma(b);
    col = (lB < lMin || lB > lMax) ? a : b;
  }
  vec3 p = vec3(gl_FragCoord.xy, 1.0);
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  col += (fract((p.x + p.y) * p.z) - 0.5) / 255.0;
  outColor = vec4(col, 1.0);
}
`,ti=`#version 300 es
precision highp float;
${ts}
${Ns}
${Cs.replace("uniform float uA;","").replace("uniform float uRin;","").replace("uniform float uRout;","")}
${zs}
out vec4 outColor;
// pixel size in a record's disk coordinates, from screen-space derivatives
vec2 footprint(vec4 rec) {
  float lr = log(max(rec.x, 1e-3));
  return vec2(fwidth(lr), length(vec2(fwidth(cos(rec.y)), fwidth(sin(rec.y)))));
}
void main() {
  vec4 a, b;
  trace(gl_FragCoord.xy, a, b);
  outColor = vec4(tonemap(composite(a, b, footprint(a), footprint(b))), 1.0);
}
`,Us={spin:.9,inclination:82,azimuth:0,distance:28,diskOuter:14,fov:42,doppler:!0,exposure:2.4,speed:6},fs=4600,ei=.14,si=.95,ai=2500,ps=42e5,Ee=class Ee{constructor(t){w(this,"gl");w(this,"progressive");w(this,"params",{...Us});w(this,"progress",0);w(this,"trace");w(this,"shade");w(this,"combined");w(this,"copy");w(this,"bloomDown");w(this,"bloomUp");w(this,"final");w(this,"fxaa");w(this,"low",null);w(this,"mid",null);w(this,"high",null);w(this,"scene",null);w(this,"lowHdr",null);w(this,"midHdr",null);w(this,"ldr",null);w(this,"down",[]);w(this,"up",[]);w(this,"noise");w(this,"quadVao",null);w(this,"debris");w(this,"debrisLight");w(this,"debrisAcc",null);w(this,"debrisVao",null);w(this,"debrisBuf",null);w(this,"debrisCap",0);w(this,"debrisCount",0);w(this,"children",4);w(this,"flare",0);w(this,"smooth",3);w(this,"flareTarget",0);w(this,"debrisFade",0);w(this,"lensTex",null);w(this,"lens",null);w(this,"heatTex",null);w(this,"heatPhase",new Float32Array(Mt));w(this,"heatOn",!1);w(this,"economy",!1);w(this,"autoEconomy",!0);w(this,"slowFrames",0);w(this,"lastFrame",0);w(this,"lowDirty",!0);w(this,"midCursor",0);w(this,"cursor",0);w(this,"interacting",!1);w(this,"combinedDirty",!0);w(this,"simTime",0);w(this,"timeRate",1);w(this,"quality",1);this.canvas=t;const e=t.getContext("webgl2",{antialias:!1,alpha:!1,powerPreference:"high-performance"});if(!e)throw new Error("WebGL2 is not available");this.gl=e,this.progressive=!!e.getExtension("EXT_color_buffer_float");const s=this.quadVao=e.createVertexArray();e.bindVertexArray(s);const a=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,a),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW),this.progressive?(this.trace=this.program($a),this.shade=this.program(Ka),this.copy=this.program(Va),this.bloomDown=this.program(Ya),this.bloomUp=this.program(Ja),this.final=this.program(Qa),this.fxaa=this.program(Za),this.setupDebris()):this.combined=this.program(ti),this.noise=this.makeNoise(),this.quality=matchMedia("(max-width: 700px), (pointer: coarse)").matches?.75:1}program(t,e){const s=this.gl,a=(l,d)=>{const h=s.createShader(l);if(s.shaderSource(h,d),s.compileShader(h),!s.getShaderParameter(h,s.COMPILE_STATUS))throw new Error(s.getShaderInfoLog(h)??"shader error");return h},i=s.createProgram();if(s.attachShader(i,a(s.VERTEX_SHADER,e??Wa)),s.attachShader(i,a(s.FRAGMENT_SHADER,t)),e||s.bindAttribLocation(i,0,"aPos"),s.linkProgram(i),!s.getProgramParameter(i,s.LINK_STATUS))throw new Error(s.getProgramInfoLog(i)??"link error");e||(s.enableVertexAttribArray(0),s.vertexAttribPointer(0,2,s.FLOAT,!1,0,0));const n={},r=s.getProgramParameter(i,s.ACTIVE_UNIFORMS);for(let l=0;l<r;l++){const d=s.getActiveUniform(i,l).name;n[d.replace("[0]","")]=s.getUniformLocation(i,d)}return{prog:i,u:n}}setupDebris(){const t=this.gl;try{this.debris=this.program(Ga,Ha),this.debrisLight=this.program(Xa)}catch(n){console.warn("Debris shader unavailable:",n);return}this.debrisVao=t.createVertexArray(),t.bindVertexArray(this.debrisVao);const e=t.createBuffer();t.bindBuffer(t.ARRAY_BUFFER,e),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0),this.debrisBuf=t.createBuffer(),t.bindBuffer(t.ARRAY_BUFFER,this.debrisBuf);const s=Te*4,a=[[1,4,0],[2,4,16],[3,3,32],[4,4,44]];for(const[n,r,l]of a)t.enableVertexAttribArray(n),t.vertexAttribPointer(n,r,t.FLOAT,!1,s,l),t.vertexAttribDivisor(n,this.children);t.bindVertexArray(this.quadVao);const i=this.heatTex=t.createTexture();t.bindTexture(t.TEXTURE_2D,i),t.texImage2D(t.TEXTURE_2D,0,t.R16F,wt,Mt,0,t.RED,t.FLOAT,new Float32Array(wt*Mt)),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE)}setDebrisChildren(t){if(t=Math.max(1,Math.round(t)),t===this.children||(this.children=t,!this.debrisVao))return;const e=this.gl;e.bindVertexArray(this.debrisVao);for(const s of[1,2,3,4])e.vertexAttribDivisor(s,t);e.bindVertexArray(this.quadVao)}setFlare(t){this.flareTarget=Math.max(0,Math.min(1,t))}get canDrawDebris(){return!!this.debris}setLens(t){if(!this.debris)return;const e=this.gl;this.lensTex||(this.lensTex=e.createTexture()),e.bindTexture(e.TEXTURE_3D,this.lensTex),e.texImage3D(e.TEXTURE_3D,0,e.RGBA16F,t.n,t.n,t.layers*2*t.nr,0,e.RGBA,e.FLOAT,t.data),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_3D,e.TEXTURE_WRAP_R,e.CLAMP_TO_EDGE),this.lens={spin:t.spin,distance:t.distance,thetaCam:t.thetaCam,n:t.n,nr:t.nr,layers:t.layers,ln0:t.lnRmin,ln1:t.lnRmax}}setDebris(t,e){if(this.debrisCount=this.debris?e:0,!this.debrisCount)return;const s=this.gl;s.bindBuffer(s.ARRAY_BUFFER,this.debrisBuf),t.length>this.debrisCap&&(s.bufferData(s.ARRAY_BUFFER,t.byteLength,s.DYNAMIC_DRAW),this.debrisCap=t.length),s.bufferSubData(s.ARRAY_BUFFER,0,t,0,e*Te)}setDiskHeat(t,e){if(!this.heatTex||(this.heatOn=!!t,!t))return;const s=this.gl;s.bindTexture(s.TEXTURE_2D,this.heatTex),s.texSubImage2D(s.TEXTURE_2D,0,0,0,wt,Mt,s.RED,s.FLOAT,t),e&&this.heatPhase.set(e)}lensFits(){const t=this.lens,e=this.params;return!!t&&t.spin===e.spin&&t.distance===e.distance&&Math.abs(t.thetaCam-e.inclination*Math.PI/180)<1e-9}drawDebris(t,e){if(this.debrisFade=Math.max(0,Math.min(1,this.debrisFade+(this.lensFits()?1:-1)*Math.max(e,.008)*5)),!this.debris||!this.debrisLight||!this.debrisAcc||!this.debrisCount||!this.lens||this.debrisFade<=0)return;const s=this.gl,a=this.scene,i=this.debrisAcc,{prog:n,u:r}=this.debris,l=this.params,d=this.lens;s.useProgram(n),s.bindFramebuffer(s.FRAMEBUFFER,i.fbo),s.viewport(0,0,i.w,i.h),s.clearColor(0,0,0,0),s.clear(s.COLOR_BUFFER_BIT),s.activeTexture(s.TEXTURE3),s.bindTexture(s.TEXTURE_3D,this.lensTex),s.uniform1i(r.uLens,3),this.bind(0,t.tex,r.uRecord),this.bind(1,t.texB,r.uRecordB),s.uniform3f(r.uLensDim,d.n,d.nr,d.layers),s.uniform2f(r.uLensLn,d.ln0,d.ln1),s.uniform1f(r.uA,d.spin),s.uniform1f(r.uRcam,d.distance),s.uniform1f(r.uThcam,d.thetaCam),s.uniform1f(r.uTanHalfFov,Math.tan(l.fov/2*Math.PI/180)),s.uniform1f(r.uPhiCam,l.azimuth*Math.PI/180),s.uniform1f(r.uDoppler,l.doppler?1:0),s.uniform1f(r.uRin,ne(l.spin).iscoPrograde),s.uniform1f(r.uRout,l.diskOuter),s.uniform1f(r.uTpeak,fs),s.uniform1f(r.uGain,si),s.uniform1f(r.uOpacity,ai),s.uniform1f(r.uFade,this.debrisFade),s.uniform2f(r.uRes,i.w,i.h),s.uniform1f(r.uChildren,this.children),s.uniform1f(r.uTime,this.simTime),s.activeTexture(s.TEXTURE2),s.bindTexture(s.TEXTURE_3D,this.noise),s.uniform1i(r.uNoise,2),s.bindVertexArray(this.debrisVao),s.enable(s.BLEND),s.blendFunc(s.ONE,s.ONE);for(let h=0;h<d.layers;h++)s.uniform1f(r.uLayer,h),s.drawArraysInstanced(s.TRIANGLE_STRIP,0,4,this.debrisCount*this.children);s.bindVertexArray(this.quadVao),s.useProgram(this.debrisLight.prog),this.bind(0,i.tex,this.debrisLight.u.uTex),this.bind(1,i.tex2,this.debrisLight.u.uBlock),this.flare+=(this.flareTarget-this.flare)*Math.min(1,Math.max(e,.008)*(this.flareTarget>this.flare?6:1.2)),s.uniform1f(this.debrisLight.u.uFlare,this.flare),s.uniform1f(this.debrisLight.u.uSmooth,this.smooth*(i.h/Math.max(this.canvas.clientHeight,1))),s.blendFunc(s.ONE,s.SRC_ALPHA),this.draw(a),s.disable(s.BLEND)}makeNoise(){const t=this.gl,e=32,s=new Float32Array(e*e*e*4);let a=2654435769;for(let n=0;n<s.length;n++){a=a+1831565813|0;let r=Math.imul(a^a>>>15,1|a);r=r+Math.imul(r^r>>>7,61|r)^r,s[n]=((r^r>>>14)>>>0)/4294967296}const i=t.createTexture();return t.bindTexture(t.TEXTURE_3D,i),t.texImage3D(t.TEXTURE_3D,0,t.RGBA16F,e,e,e,0,t.RGBA,t.FLOAT,s),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_MAG_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_S,t.REPEAT),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_T,t.REPEAT),t.texParameteri(t.TEXTURE_3D,t.TEXTURE_WRAP_R,t.REPEAT),i}makeTarget(t,e){const s=this.gl,a=()=>{const l=s.createTexture();return s.bindTexture(s.TEXTURE_2D,l),s.texImage2D(s.TEXTURE_2D,0,s.RGBA32F,t,e,0,s.RGBA,s.FLOAT,null),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_MAG_FILTER,s.NEAREST),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_S,s.CLAMP_TO_EDGE),s.texParameteri(s.TEXTURE_2D,s.TEXTURE_WRAP_T,s.CLAMP_TO_EDGE),l},i=a(),n=a(),r=s.createFramebuffer();return s.bindFramebuffer(s.FRAMEBUFFER,r),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,i,0),s.framebufferTexture2D(s.FRAMEBUFFER,s.COLOR_ATTACHMENT1,s.TEXTURE_2D,n,0),s.drawBuffers([s.COLOR_ATTACHMENT0,s.COLOR_ATTACHMENT1]),s.bindFramebuffer(s.FRAMEBUFFER,null),{tex:i,texB:n,fbo:r,w:t,h:e}}freeTarget(t){t&&(this.gl.deleteTexture(t.tex),this.gl.deleteTexture(t.texB),this.gl.deleteFramebuffer(t.fbo))}makeColor(t,e,s,a=!1){const i=this.gl,n=()=>{const h=i.createTexture();return i.bindTexture(i.TEXTURE_2D,h),s?i.texImage2D(i.TEXTURE_2D,0,i.RGBA16F,t,e,0,i.RGBA,i.HALF_FLOAT,null):i.texImage2D(i.TEXTURE_2D,0,i.RGBA8,t,e,0,i.RGBA,i.UNSIGNED_BYTE,null),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),h},r=n(),l=a?n():void 0,d=i.createFramebuffer();return i.bindFramebuffer(i.FRAMEBUFFER,d),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,r,0),l&&(i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT1,i.TEXTURE_2D,l,0),i.drawBuffers([i.COLOR_ATTACHMENT0,i.COLOR_ATTACHMENT1])),i.clearColor(0,0,0,1),i.clear(i.COLOR_BUFFER_BIT),i.bindFramebuffer(i.FRAMEBUFFER,null),{tex:r,tex2:l,fbo:d,w:t,h:e}}freeColor(t){t&&(this.gl.deleteTexture(t.tex),t.tex2&&this.gl.deleteTexture(t.tex2),this.gl.deleteFramebuffer(t.fbo))}freeAll(){this.freeTarget(this.low),this.freeTarget(this.mid),this.freeTarget(this.high);for(const t of[this.scene,this.lowHdr,this.midHdr,this.ldr,this.debrisAcc,...this.down,...this.up])this.freeColor(t);this.low=this.mid=this.high=null,this.scene=this.lowHdr=this.midHdr=this.ldr=this.debrisAcc=null,this.down=[],this.up=[]}resize(t,e){const s=Math.min(window.devicePixelRatio||1,2),a=Math.max(64,Math.round(t*s*this.quality)),i=Math.max(64,Math.round(e*s*this.quality));if(!(a===this.canvas.width&&i===this.canvas.height&&(this.high||!this.progressive))){if(this.canvas.width=a,this.canvas.height=i,this.progressive){let n=Math.max(1,2/s);a*i*n*n>ps&&(n=Math.max(1,Math.sqrt(ps/(a*i))));const r=Math.round(a*n),l=Math.round(i*n);this.freeAll(),this.low=this.makeTarget(Math.ceil(r/4),Math.ceil(l/4)),this.mid=this.makeTarget(Math.ceil(r/2),Math.ceil(l/2)),this.high=this.makeTarget(r,l),this.scene=this.makeColor(r,l,!0),this.lowHdr=this.makeColor(this.low.w,this.low.h,!0),this.midHdr=this.makeColor(this.mid.w,this.mid.h,!0),this.ldr=this.makeColor(r,l,!1),this.debris&&(this.debrisAcc=this.makeColor(Math.ceil(r/2),Math.ceil(l/2),!0,!0));let d=r,h=l;for(let u=0;u<7&&(d=Math.max(1,d>>1),h=Math.max(1,h>>1),!(Math.min(d,h)<6));u++)this.down.push(this.makeColor(d,h,!0));for(let u=0;u<this.down.length-1;u++)this.up.push(this.makeColor(this.down[u].w,this.down[u].h,!0))}this.invalidate()}}setParams(t){const e=this.params;this.params={...e,...t},["spin","inclination","distance","diskOuter","fov"].some(a=>t[a]!==void 0&&t[a]!==e[a])?this.invalidate():this.progressive||(this.combinedDirty=!0)}setInteracting(t){this.interacting=t}invalidate(){this.lowDirty=!0,this.midCursor=0,this.cursor=0,this.progress=0,this.combinedDirty=!0}setTraceUniforms(t,e,s){const a=this.gl,i=this.params,n=ne(i.spin);a.uniform2f(t.uRes,e,s),a.uniform1f(t.uA,i.spin),a.uniform1f(t.uRcam,i.distance),a.uniform1f(t.uThcam,i.inclination*Math.PI/180),a.uniform1f(t.uTanHalfFov,Math.tan(i.fov/2*Math.PI/180)),a.uniform1f(t.uRin,n.iscoPrograde),a.uniform1f(t.uRout,i.diskOuter),a.uniform1f(t.uRh,n.horizon),a.uniform1f(t.uEps,.045),a.uniform1f(t.uResEscape,Math.max(i.distance*1.6,50))}setShadeUniforms(t){const e=this.gl,s=this.params;e.uniform1f(t.uTime,this.simTime),e.uniform1f(t.uA,s.spin),e.uniform1f(t.uRin,ne(s.spin).iscoPrograde),e.uniform1f(t.uRout,s.diskOuter),e.uniform1f(t.uPhiCam,s.azimuth*Math.PI/180),e.uniform1f(t.uDoppler,s.doppler?1:0),t.uExposure&&e.uniform1f(t.uExposure,s.exposure),e.uniform1f(t.uTpeak,fs),e.activeTexture(e.TEXTURE2),e.bindTexture(e.TEXTURE_3D,this.noise),e.uniform1i(t.uNoise,2),e.uniform1f(t.uHeatOn,this.heatOn?1:0),this.heatTex&&(e.activeTexture(e.TEXTURE4),e.bindTexture(e.TEXTURE_2D,this.heatTex),e.uniform1i(t.uHeat,4),e.uniform1fv(t.uHeatPhase,this.heatPhase))}traceInto(t,e,s){const a=this.gl,{prog:i,u:n}=this.trace;a.useProgram(i),this.setTraceUniforms(n,t.w,t.h),a.bindFramebuffer(a.FRAMEBUFFER,t.fbo),a.viewport(0,0,t.w,t.h),a.enable(a.SCISSOR_TEST),a.scissor(0,e,t.w,s),a.drawArrays(a.TRIANGLES,0,3),a.disable(a.SCISSOR_TEST),a.bindFramebuffer(a.FRAMEBUFFER,null)}frame(t){const e=this.gl;if(this.simTime+=t*this.params.speed*this.timeRate,!this.progressive){if(!this.combinedDirty)return;const{prog:u,u:c}=this.combined;e.useProgram(u),this.setTraceUniforms(c,this.canvas.width,this.canvas.height),this.setShadeUniforms(c),e.viewport(0,0,this.canvas.width,this.canvas.height),e.drawArrays(e.TRIANGLES,0,3),this.combinedDirty=!1,this.progress=1;return}const s=this.low,a=this.mid,i=this.high,n=u=>Math.max(2,Math.ceil(Ee.PIXELS_PER_FRAME/u.w));if(this.lowDirty)this.traceInto(s,0,s.h),this.lowDirty=!1;else if(!this.interacting&&this.midCursor<a.h){const u=Math.min(n(a),a.h-this.midCursor);this.traceInto(a,this.midCursor,u),this.midCursor+=u}else if(!this.interacting&&!this.economy&&this.cursor<i.h){const u=Math.min(n(i),i.h-this.cursor);this.traceInto(i,this.cursor,u),this.cursor+=u}const r=this.midCursor>=a.h,l=!this.economy&&this.cursor>=i.h;this.progress=this.economy?Math.min(1,this.midCursor/a.h):Math.min(1,this.midCursor/a.h*.2+this.cursor/i.h*.8);const d=performance.now();l&&this.lastFrame&&d-this.lastFrame<500&&(this.slowFrames=d-this.lastFrame>45?this.slowFrames+1:Math.max(0,this.slowFrames-1),this.slowFrames>45&&this.autoEconomy&&(this.economy=!0)),this.lastFrame=d;const h=l?i:r?a:s;this.shadeLevel(h,h.h),!l&&!(this.economy&&r)&&(r&&this.cursor>0?this.shadeLevel(i,this.cursor):!r&&this.midCursor>0&&this.shadeLevel(a,this.midCursor)),this.drawDebris(h,t),this.post()}draw(t,e){const s=this.gl,a=t?t.w:this.canvas.width,i=t?t.h:this.canvas.height;s.bindFramebuffer(s.FRAMEBUFFER,t?t.fbo:null),s.viewport(0,0,a,i);const n=e!==void 0&&e<i;n&&(s.enable(s.SCISSOR_TEST),s.scissor(0,0,a,Math.max(0,e))),s.drawArrays(s.TRIANGLES,0,3),n&&s.disable(s.SCISSOR_TEST)}bind(t,e,s){const a=this.gl;a.activeTexture(a.TEXTURE0+t),a.bindTexture(a.TEXTURE_2D,e),a.uniform1i(s,t)}shadeLevel(t,e){const s=this.gl,a=this.scene,i=t===this.high?a:t===this.mid?this.midHdr:this.lowHdr,{prog:n,u:r}=this.shade;s.useProgram(n),this.setShadeUniforms(r),this.bind(0,t.tex,r.uRecord),this.bind(1,t.texB,r.uRecordB),this.draw(i,e),i!==a&&(s.useProgram(this.copy.prog),this.bind(0,i.tex,this.copy.u.uTex),this.draw(a,e>=t.h?a.h:Math.floor((e-1)/t.h*a.h)))}post(){const t=this.gl,e=this.scene,s=this.ldr;let a=e;t.useProgram(this.bloomDown.prog);for(const l of this.down)this.bind(0,a.tex,this.bloomDown.u.uTex),t.uniform2f(this.bloomDown.u.uTexel,1/a.w,1/a.h),this.draw(l),a=l;let i=this.down[this.down.length-1];t.useProgram(this.bloomUp.prog);for(let l=this.up.length-1;l>=0;l--)this.bind(0,this.down[l].tex,this.bloomUp.u.uBase),this.bind(1,i.tex,this.bloomUp.u.uWide),t.uniform2f(this.bloomUp.u.uTexel,1/i.w,1/i.h),this.draw(this.up[l]),i=this.up[l];const n=this.final;t.useProgram(n.prog),this.bind(0,e.tex,n.u.uScene),this.bind(1,i.tex,n.u.uBloom),t.uniform1f(n.u.uBloomNorm,1/this.down.length),t.uniform1f(n.u.uBloomAmount,ei),t.uniform1f(n.u.uExposure,this.params.exposure),this.draw(s);const r=this.fxaa;t.useProgram(r.prog),this.bind(0,s.tex,r.u.uTex),t.uniform2f(r.u.uTexel,1/s.w,1/s.h),this.draw(null)}dispose(){const t=this.gl;if(!t.isContextLost()){this.freeAll(),t.deleteTexture(this.noise),t.deleteTexture(this.lensTex),t.deleteTexture(this.heatTex),t.deleteBuffer(this.debrisBuf),t.deleteVertexArray(this.debrisVao),this.debris&&t.deleteProgram(this.debris.prog),this.debrisLight&&t.deleteProgram(this.debrisLight.prog);for(const e of[this.trace,this.shade,this.combined,this.copy,this.bloomDown,this.bloomUp,this.final,this.fxaa])e&&t.deleteProgram(e.prog)}}};w(Ee,"PIXELS_PER_FRAME",4e4);let We=Ee;const ii=.1,qs=2,oi=18,ni=120,ri=200,hi=1/1.6;function Os(o,t){const e=Qe(o,t),s=ii*e.tidal;return{trueRadius:e.radius,radius:s,enlarged:s/e.radius,tidal:e.tidal}}function li(o,t){const e=Je(1);e.r[0]=t.apo,e.th[0]=Math.PI/2,e.ph[0]=0,Nt(o,e,0,0,-t.speed*Math.sin(t.inc),t.speed*Math.cos(t.inc));const s=Gt(o);let a=0,i=!1;for(let n=0;n<6e4;n++){const r=e.pr[0],l=e.ph[0];if(ce(o,e,0,.5*Ae(e.r[0],e.th[0])),!(e.r[0]>s+.1))return 1/0;if(r<0&&e.pr[0]>=0){const d=r/(r-e.pr[0]),h=l+d*(e.ph[0]-l);if(!i)a=h,i=!0;else return(h-a)*180/Math.PI*Math.sign(Math.cos(t.inc))-360}}return 1/0}const ms=new Map;function Bs(o,t,e){const s=`${o}|${t.id}|${e}`,a=ms.get(s);if(a!==void 0)return a;const i=(()=>{const{tidal:n}=Os(t,e),r=t.id==="sun"?"Sun-like star":t.label[0].toLowerCase()+t.label.slice(1),l=qs*n,d=Gt(o);if(l>oi)return`A ${r} is torn apart about ${Math.round(n)} M out round this hole: an orbit that brings it there does not fit the picture.`;if(n<2*d)return`The tidal radius of a ${r} lies too close to this hole's horizon for it to swing past.`;const h=n/Math.max(1,t.betaFull),u=10*Math.PI/180;let c=null;const m=Math.min(hi*n,h);for(let f=0;f<=16;f++){for(const b of f?[1,-1]:[1]){const x=m*(1+b*.04*f);if(x>h+1e-9||x<d+1)continue;const g=Se(o,l,x,u,0);if(!g)continue;const v=li(o,g);if(v>=ni&&v<=ri){c={peri:x,swing:v};break}}if(c)break}return c||`Round this hole no bound orbit takes a ${r} deep enough to destroy it while turning its stream back onto itself: it would plunge or whirl round instead.`})();return ms.set(s,i),i}function $e(o,t,e){const s=Bs(t,o,e);return typeof s=="string"?s:null}function ci(o,t,e,s){const a=Bs(o,t,e);if(typeof a=="string")return null;const i=Os(t,e),n=(6+8*s())*Math.PI/180*(s()<.5?-1:1),r=Se(o,qs*i.tidal,a.peri,n,2*Math.PI*s());return r?{scale:i,orbit:r,swing:a.swing,rDom:Math.max(26,1.3*1.45*r.apo)}:null}const ke=43e5,gs=15,xs=6;class re{constructor(t,e=9+6*Math.random()){w(this,"engine");w(this,"auto",!0);w(this,"choice","random");w(this,"rate",1);w(this,"wait");w(this,"manual",null);w(this,"spin",-1);w(this,"suns");w(this,"builder");w(this,"planetNext",!1);w(this,"holeSuns",Le);this.engine=new Ba(t?4e3:14e3),this.builder=new va(Ze[0],t?1600:4e3,Ds(Math.random()*2**31|0)),this.wait=e}static obstacle(t){return Qe(qt[0],t??ke).radius>.5?"A star is far bigger than a hole this light (the hole would be a speck inside it), so there is nothing to show at this scale. Pick a heavier hole.":null}static planetObstacle(t,e){return Xe(t,e??Le)}send(t="any"){this.manual=t}update(t,e,s,a,i,n){const r=this.engine;if((e!==this.spin||s!==this.suns)&&(this.spin>=0&&r.clear(),this.spin=e,this.suns=s),r.spin=e,r.diskOuter=i,!this.builder.done&&(!r.busy||this.manual==="planet")&&this.builder.work(this.manual==="planet"?12:3),!r.busy&&t>0&&(this.auto&&(this.wait-=t),(this.manual||this.auto&&this.wait<=0)&&this.begin(e,s,a)),(!(r.planet||r.tight)||r.phase==="idle")&&(this.rate=1),r.tight&&r.encounter){const c=Ke(Math.max(r.power,0),r.encounter.star,this.holeSuns)/Me(this.holeSuns);r.trapped+=(Math.min(1,c)-r.trapped)*Math.min(1,2*t)}else r.trapped=0;const l=r.stepLimit,d=l===1/0?.25:Math.min(.5,l),h=Math.max(1,Math.min(8,Math.ceil(t*n*this.rate/d))),u=Math.min(t*n*this.rate,h*d*(r.planet?1:6));for(let c=0;c<h;c++)r.step(u/h)}begin(t,e,s){const a=this.engine,i=Math.max(20,Math.min(40,.9*s)),n=this.manual&&this.manual!=="any"?this.manual:this.choice==="planet"?"planet":this.choice==="random"?"any":"star",r=re.obstacle(e)===null,l=e??Le,d=Xe(t,l)===null;let h=n==="planet"||n==="any"&&(this.planetNext||!r);if(h&&!d&&(h=!1),h&&!this.builder.done){if(n==="planet"||!r)return;h=!1}if(!h&&(!r||n==="planet")){this.manual=null,this.wait=15+30*Math.random();return}if(h){const u=ga(t,l,i,Math.random);u&&(a.startPlanet(u.type,u.scale,u.orbit,u.rDom,this.builder.model),this.holeSuns=l,this.rate=Math.max(1,Math.min(8,u.orbit.period/(gs*xs))),n==="any"&&(this.planetNext=!1))}else{const u=e??ke,c=qt.find(x=>x.id===this.choice),m=qt.filter(x=>$e(x,t,u)===null),f=c??(m.length?He(Math.random,m):He(Math.random)),b=$e(f,t,u)===null?ci(t,f,u,Math.random):null;if(b){const x=rs(t,u,Math.random,f),g={...x,kind:"disrupt",scale:{...x.scale,radius:b.scale.radius},pericenter:b.orbit.peri,beta:b.scale.tidal/b.orbit.peri};a.start(g,b.rDom,b),this.holeSuns=u,this.rate=Math.max(1,Math.min(8,b.orbit.period/(gs*xs)))}else a.start(rs(t,u,Math.random,f),i);n==="any"&&(this.planetNext=!0)}this.wait=15+30*Math.random(),this.manual=null}flare(){const t=this.engine;if(t.power<=0)return 0;if(t.tight&&t.encounter){const e=Math.min(Ke(t.power,t.encounter.star,this.holeSuns),Me(this.holeSuns));return .5*Math.max(0,Math.min(1,Math.log10(e/(.001*Me(this.holeSuns)))/3))}return t.power>1e-6?Math.min(1,Math.log10(t.power/1e-6)/2.3):0}status(){const t=this.engine;if(!t.active)return null;const e=t.planet;if(e){const a=Math.max(e.total,1),i=t.phase==="orbiting";return{body:"planet",phase:t.phase,type:e.type,scale:e.scale,orbit:e.orbit,holeSuns:this.holeSuns,distance:i&&!e.body.adrift?t.p.r[t.n]:null,closest:e.closest,laps:e.laps,whole:e.body.held/a,layers:e.body.heldLayer.map((n,r)=>n/Math.max(e.body.totalLayer[r],1)),loose:t.counts.free/a,swallowed:t.counts.swallowed/a,eventTime:t.eventTime,rate:this.rate,power:t.power,energy:t.energy,vMax:t.vMax}}const s=t.encounter;return s?{body:"star",phase:t.phase,kind:s.kind,star:s.star,radius:s.scale.radius,tidal:s.scale.tidal,pericenter:s.pericenter,beta:s.beta,eventTime:t.eventTime,lapse:t.lapse,tMin:t.tMin,counts:{...t.counts},vMax:t.vMax,curveT:t.curveT,curveRate:t.curveRate,tight:t.tight?{enlarged:t.tight.scale.enlarged,laps:t.tight.laps,rate:this.rate,holeSuns:this.holeSuns}:null,power:t.power,energy:t.energy}:null}}const di=198847e25,ui=898755e11,fi=3828e23,pi=4925491e-12;function Ke(o,t,e){return o*t.mass*di*ui/(e*pi)}function Me(o){return 32800*fi*o}const Ve=-1e4,he=Math.PI/2+.14,te=2*Math.PI,bs=1.36;let ee=0,se=0,ae=0,ie=0,oe=0;function ge(o,t,e,s,a,i){let n=Math.sin(s);Math.abs(n)<1e-7&&(n=n<0?-1e-7:1e-7);const r=Math.cos(s),l=e*e-2*e+o*o,d=2*e-2,h=e*e+o*o-o*t,u=t/n-o*n,c=-t*r/(n*n)-o*r;ee=l*a,se=i,ae=o*h/l+u/n,ie=-.5*(d*a*a-4*e*h/l+h*h*d/(l*l)),oe=-u*c}function xe(o,t,e,s,a,i,n,r,l=.03){const d=Math.sin(s),{L:h,state:u}=Fs(o,t,e,Math.cos(s),d*Math.sin(a),-d*Math.cos(a));let c=u[0],m=u[1],f=0,b=u[3],x=u[4];const g=1+Math.sqrt(1-o*o);let v=Math.sin(m),E=0,M=Math.cos(m),k=Math.log(c),T=(c*c-2*c+o*o)*b/(c*c+o*o),F=0,A=0;const _=(L,P,D,z,C,O,S,N)=>{const j=6*L,G=n.v;G[j]=D+P*(k-D),G[j+1]=z+P*(v-z),G[j+2]=C+P*(E-C),G[j+3]=O+P*(M-O),G[j+4]=S+P*(T-S),G[j+5]=N+P*(x-N)};n&&_(A++,1,k,v,E,M,T,x);let I="limit";for(let L=0;L<6e3;L++){ge(o,h,c,m,b,x);const P=ee,D=se,z=ae,C=ie,O=oe,S=Math.max(Math.abs(Math.sin(m)),1e-4),N=Math.abs(P)/c+(Math.abs(D)+Math.abs(z)*S)*Math.max(1,.3/S);let j=-l/Math.max(N,1e-9);Math.abs(j*P)>.4*(c-g)&&(j=-.4*(c-g)/Math.abs(P)),ge(o,h,c+.5*j*P,m+.5*j*D,b+.5*j*C,x+.5*j*O);const G=ee,Y=se,tt=ae,ct=ie,rt=oe;ge(o,h,c+.5*j*G,m+.5*j*Y,b+.5*j*ct,x+.5*j*rt);const ot=ee,ft=se,gt=ae,dt=ie,nt=oe;ge(o,h,c+j*ot,m+j*ft,b+j*dt,x+j*nt);const ht=c+j/6*(P+2*G+2*ot+ee);m+=j/6*(D+2*Y+2*ft+se),f+=j/6*(z+2*tt+2*gt+ae),b+=j/6*(C+2*ct+2*dt+ie);const Z=x;x+=j/6*(O+2*rt+2*nt+oe);let lt=!1;m<0?(m=-m,x=-x,f+=Math.PI,lt=!0):m>Math.PI&&(m=te-m,x=-x,f+=Math.PI,lt=!0);const y=ht>c;if(c=ht,!(c>g*1.01+.004)){I="horizon";break}const R=Math.sin(m),$=v,K=E,q=M,X=k,H=T;if(v=R*Math.cos(f),E=R*Math.sin(f),M=Math.cos(m),n){k=Math.log(c),T=(c*c-2*c+o*o)*b/(c*c+o*o);const U=$*v+K*E+q*M,V=F+Math.acos(U>1?1:U<-1?-1:U),W=lt?x:Z;for(;A<n.ns&&A*n.ds<=V;)_(A,V>F?(A*n.ds-F)/(V-F):1,X,$,K,q,H,W),A++;if(F=V,A>=n.ns)return y&&c>i?"escape":"limit"}if(c>i&&y){I="escape";break}}if(n&&I==="escape")for(;A<n.ns;A++)_(A,1,k,v,E,M,T,x);return I}function Hs(o,t,e){const s=Math.sin(t);return e*o*s/Math.sqrt(e*e+o*o-2*e*o*Math.cos(t))}const be=[0,1,3,7,0,3,2,7,0,2,6,7,0,6,4,7,0,4,5,7,0,5,1,7];class ws{constructor(t,e,s,a={}){w(this,"table");w(this,"nbeta");w(this,"detail");w(this,"column",0);w(this,"lastCritical",0);w(this,"first",null);w(this,"prev",null);w(this,"cu",new Float64Array(8));w(this,"cx",new Float64Array(16));w(this,"cy",new Float64Array(16));w(this,"att",new Float64Array(32));w(this,"ns",141);w(this,"ds",te/128);w(this,"done",!1);const i=a.nr??64,n=a.n??64,r=a.layers??2,l=1+Math.sqrt(1-t*t),d=a.rMax??Math.max(80,1.3*e);this.detail=a.detail??1,this.nbeta=a.nbeta??48,this.table={spin:t,distance:e,thetaCam:s,nr:i,n,layers:r,lnRmin:Math.log(l*1.03+.01),lnRmax:Math.log(d),data:new Float32Array(r*2*i*n*n*4).fill(Ve)}}get progress(){return this.column/(this.nbeta+1)}step(t){if(this.done)return!0;const e=performance.now();for(;this.column<=this.nbeta;){const s=this.column++;let a;if(s===this.nbeta?(a={alphas:this.first.alphas,recs:this.first.recs},this.prepare(a,s)):(a=this.traceColumn(s),this.prepare(a,s)),s===0?this.first=a:this.fill(this.prev,a),this.prev=a,performance.now()-e>t&&this.column<=this.nbeta)return!1}return this.first=this.prev=null,this.done=!0,!0}traceColumn(t){const e=this.table,{spin:s,distance:a,thetaCam:i}=e,n=te*t/this.nbeta,r=30*Math.exp(e.lnRmax);let l=.001,d=bs;if(this.lastCritical>0){const E=.93*this.lastCritical,M=1.07*this.lastCritical;xe(s,a,i,E,n,r)!=="escape"&&xe(s,a,i,M,n,r)==="escape"&&(l=E,d=M)}for(;d-l>2e-9*d;){const E=.5*(l+d);xe(s,a,i,E,n,r)==="escape"?d=E:l=E}const h=d;this.lastCritical=h;const u=this.detail,c=[.001,.003,.01],m=Math.round(40*u);for(let E=1;E<m;E++)c.push(E/m);const f=Math.round(34*u);for(let E=f;E>=0;E--)c.push(1-1e-6*Math.pow(2e4,E/f));for(let E=0;E<=f;E++)c.push(1+1e-6*Math.pow(2e4,E/f));const b=Math.round(24*u);for(let E=1;E<=b;E++)c.push(1.02+.48*E/b);const x=Math.round(48*u),g=c.map(E=>E*h);for(let E=1;E<=x;E++)g.push(1.5*h+(bs-1.5*h)*E/x);const v=g.map(E=>{const M={v:new Float64Array(this.ns*6).fill(NaN),ns:this.ns,ds:this.ds};return xe(s,a,i,E,n,r,M),M});return{alphas:g,recs:v}}prepare(t,e){const s=this.table,{distance:a,thetaCam:i,nr:n,n:r}=s,l=Math.sin(i),d=Math.cos(i),h=(s.lnRmax-s.lnRmin)/(n-1),u=(r-1)/2,c=u/he,m=te*e/this.nbeta,f=Math.cos(m),b=Math.sin(m),x=this.ns,g=new Float64Array(t.alphas.length*x*12);for(let v=0;v<t.alphas.length;v++){const E=t.recs[v].v,M=a*Math.sin(t.alphas[v]);for(let k=0;k<x;k++){const T=6*k,F=(v*x+k)*12,A=E[T];if(A!==A){g[F]=NaN;continue}const _=Math.hypot(E[T+1],E[T+2],E[T+3]),I=E[T+1]/_,L=E[T+2]/_,P=E[T+3]/_,D=Math.acos(Math.max(-1,Math.min(1,I*l+P*d)));let z=L,C=-d*I+l*P;const O=Math.hypot(z,C);O>1e-12?(z/=O,C/=O):(z=f,C=b),g[F]=(A-s.lnRmin)/h,g[F+1]=u+D*z*c,g[F+2]=u+D*C*c,g[F+3]=u+(Math.PI-D)*z*c,g[F+4]=u+(Math.PI-D)*C*c,g[F+5]=M*f,g[F+6]=M*b;const S=k===0?M:Hs(Math.exp(A),D,a);g[F+7]=S*(k===0?f:z),g[F+8]=S*(k===0?b:C),g[F+9]=E[T+4],g[F+10]=E[T+5],g[F+11]=(D<he+.2?1:0)+(Math.PI-D<he+.2?2:0)}}t.P=g}fill(t,e){const s=this.table,{nr:a,n:i}=s,n=this.ns,r=Math.round(Math.PI/this.ds),l=s.layers>1?Math.round(te/this.ds):r,{cu:d,cx:h,cy:u,att:c}=this,m=[t.P,e.P];for(let f=0;f+1<t.alphas.length;f++)for(let b=0;b<l;b++){const x=b<r?0:1;let g=!0,v=3,E=1/0,M=-1/0;for(let k=0;k<8;k++){const T=m[k>>1&1],F=((f+(k>>2&1))*n+b+(k&1))*12,A=T[F];if(A!==A){g=!1;break}d[k]=A,A<E&&(E=A),A>M&&(M=A),h[2*k]=T[F+1],u[2*k]=T[F+2],h[2*k+1]=T[F+3],u[2*k+1]=T[F+4],c[4*k]=x?T[F+5]:T[F+5]-T[F+7],c[4*k+1]=x?T[F+6]:T[F+6]-T[F+8],c[4*k+2]=T[F+9],c[4*k+3]=T[F+10],v&=T[F+11]}if(!(!g||!v||Math.ceil(E-1e-9)>Math.floor(M+1e-9)||M<0||E>a-1))for(let k=0;k<2;k++){if(!(v&1<<k))continue;let T=1/0,F=-1/0,A=1/0,_=-1/0;for(let L=0;L<8;L++){const P=h[2*L+k],D=u[2*L+k];P<T&&(T=P),P>F&&(F=P),D<A&&(A=D),D>_&&(_=D)}if(Math.ceil(T-1e-9)>Math.floor(F+1e-9)||Math.ceil(A-1e-9)>Math.floor(_+1e-9)||F<0||_<0||T>i-1||A>i-1)continue;const I=(x*2+k)*a;for(let L=0;L<24;L+=4)this.tet(be[L],be[L+1],be[L+2],be[L+3],k,I)}}}tet(t,e,s,a,i,n){const{cu:r,cx:l,cy:d,att:h}=this,{nr:u,n:c,data:m}=this.table,f=r[t],b=l[2*t+i],x=d[2*t+i],g=r[e],v=l[2*e+i],E=d[2*e+i],M=r[s],k=l[2*s+i],T=d[2*s+i],F=r[a],A=l[2*a+i],_=d[2*a+i],I=Math.max(0,Math.ceil(Math.min(f,g,M,F)-1e-9)),L=Math.min(u-1,Math.floor(Math.max(f,g,M,F)+1e-9));if(I>L)return;const P=Math.max(0,Math.ceil(Math.min(b,v,k,A)-1e-9)),D=Math.min(c-1,Math.floor(Math.max(b,v,k,A)+1e-9));if(P>D)return;const z=Math.max(0,Math.ceil(Math.min(x,E,T,_)-1e-9)),C=Math.min(c-1,Math.floor(Math.max(x,E,T,_)+1e-9));if(z>C)return;const O=g-f,S=M-f,N=F-f,j=v-b,G=k-b,Y=A-b,tt=E-x,ct=T-x,rt=_-x,ot=G*rt-Y*ct,ft=Y*tt-j*rt,gt=j*ct-G*tt,dt=O*ot+S*ft+N*gt;if(Math.abs(dt)<1e-12)return;const nt=1/dt,ht=-1e-7;for(let Z=I;Z<=L;Z++)for(let lt=z;lt<=C;lt++)for(let y=P;y<=D;y++){const R=Z-f,$=y-b,K=lt-x,q=(ot*R+(N*ct-S*rt)*$+(S*Y-N*G)*K)*nt,X=(ft*R+(O*rt-N*tt)*$+(N*j-O*Y)*K)*nt,H=(gt*R+(S*tt-O*ct)*$+(O*G-S*j)*K)*nt,U=1-q-X-H;if(U<ht||q<ht||X<ht||H<ht)continue;const V=(((n+Z)*c+lt)*c+y)*4;if(m[V]===Ve)for(let W=0;W<4;W++)m[V+W]=U*h[4*t+W]+q*h[4*e+W]+X*h[4*s+W]+H*h[4*a+W]}}}function mi(o,t,e,s,a,i=o.distance,n=o.thetaCam){if(a>=o.layers)return null;const r=Math.sin(n),l=Math.cos(n),d=Math.sin(e),h=d*Math.cos(s),u=d*Math.sin(s),c=Math.cos(e),m=Math.acos(Math.max(-1,Math.min(1,h*r+c*l)));let f=u,b=-l*h+r*c;const x=Math.hypot(f,b);x>1e-12?(f/=x,b/=x):(f=1,b=0);const g=m<Math.PI/2?0:1,v=g?Math.PI-m:m,E=(o.n-1)/2,M=E+v*f*E/he,k=E+v*b*E/he,T=(Math.log(t)-o.lnRmin)/(o.lnRmax-o.lnRmin)*(o.nr-1);if(T<0||T>o.nr-1)return null;const F=Math.min(Math.floor(T),o.nr-2),A=Math.min(Math.floor(M),o.n-2),_=Math.min(Math.floor(k),o.n-2),I=T-F,L=M-A,P=k-_,D=[0,0,0,0],z=(a*2+g)*o.nr;for(let j=0;j<2;j++)for(let G=0;G<2;G++)for(let Y=0;Y<2;Y++){const tt=(((z+F+j)*o.n+_+G)*o.n+A+Y)*4;if(o.data[tt]===Ve)return null;const ct=(j?I:1-I)*(G?P:1-P)*(Y?L:1-L);for(let rt=0;rt<4;rt++)D[rt]+=ct*o.data[tt+rt]}let C=D[0],O=D[1];{const j=Hs(t,m,i);C+=j*f,O+=j*b}const S=Math.hypot(C,O)/i;if(S>=1)return null;let N=Math.asin(S);return t*Math.cos(m)>i&&(N=Math.PI-N),{alpha:N,beta:Math.atan2(O,C),wr:D[2],pth:D[3]}}const gi=[{detail:.6,nbeta:32,n:48,nr:48,layers:1},{}],xi=[{detail:.6,nbeta:32,n:48,nr:48,layers:1}];class bi{constructor(t,e){w(this,"worker",null);w(this,"id",0);w(this,"key","");w(this,"local",null);w(this,"ready",!1);this.light=t,this.onTable=e;try{this.worker=new Worker(new URL(""+new URL("lens.worker-0f8s1m0v.js",import.meta.url).href,import.meta.url),{type:"module"}),this.worker.onmessage=s=>{const a=s.data;a.id===this.id&&(this.ready=a.last,this.onTable(a))},this.worker.onerror=()=>{var a;(a=this.worker)==null||a.terminate(),this.worker=null;const s=this.key;if(this.key="",s){const[i,n,r]=s.split("|").map(Number);this.request(i,n,r)}}}catch{this.worker=null}}request(t,e,s){const a=`${t}|${e}|${s}`;if(a===this.key)return;this.key=a,this.ready=!1;const i={id:++this.id,spin:t,distance:e,thetaCam:s,stages:this.light?xi:gi};this.worker?this.worker.postMessage(i):this.local={builder:new ws(t,e,s,i.stages[0]),stage:0,job:i}}tick(t=3){const e=this.local;if(!e||!e.builder.step(t))return;const s=e.stage===e.job.stages.length-1;this.ready=s,this.onTable(e.builder.table),s?this.local=null:(e.stage++,e.builder=new ws(e.job.spin,e.job.distance,e.job.thetaCam,e.job.stages[e.stage]))}dispose(){var t;(t=this.worker)==null||t.terminate(),this.worker=null,this.local=null}}const wi=o=>{if(!Number.isFinite(o.value))return"—";if(o.format==="date")return vi(o.value);const t=o.format==="sci"?o.value.toExponential(o.digits??2):o.value.toFixed(o.digits??3);return o.unit?`${t} ${o.unit}`:t},vi=o=>{const t=(o-24405875e-1)*864e5,e=new Date(t);return Number.isNaN(e.getTime())?"—":e.toISOString().slice(0,10)};function Ut({label:o,value:t,min:e,max:s,step:a,onChange:i,format:n,hint:r}){return p.jsxs("label",{className:"lab-control",title:r,children:[p.jsxs("span",{className:"lab-control-row",children:[p.jsx("span",{children:o}),p.jsx("output",{children:n?n(t):t})]}),p.jsx("input",{type:"range",min:e,max:s,step:a,value:t,onChange:l=>i(+l.target.value)})]})}function Ue({label:o,checked:t,onChange:e,hint:s}){return p.jsxs("label",{className:"lab-toggle",title:s,children:[p.jsx("input",{type:"checkbox",checked:t,onChange:a=>e(a.target.checked)}),p.jsx("span",{className:"lab-switch","aria-hidden":"true"}),p.jsx("span",{children:o})]})}function vs({label:o,value:t,options:e,onChange:s}){return p.jsxs("label",{className:"lab-control",children:[p.jsx("span",{className:"lab-control-row",children:p.jsx("span",{children:o})}),p.jsx("select",{value:t,onChange:a=>s(a.target.value),children:e.map(a=>p.jsx("option",{value:a.value,children:a.label},a.value))})]})}function yi({items:o}){return p.jsx("dl",{className:"lab-readouts",children:o.map(t=>p.jsxs("div",{title:t.hint,children:[p.jsxs("dt",{children:[t.label,t.hint&&p.jsx("i",{className:"fa-regular fa-circle-question","aria-hidden":"true"})]}),p.jsxs("dd",{children:[wi(t),t.note&&p.jsx("small",{children:t.note})]})]},t.label))})}function we({title:o,children:t}){return p.jsxs("section",{className:"lab-panel",children:[p.jsx("h3",{children:o}),t]})}const Mi=o=>o.kind!=="disk"?o.kind:o.order>0?"second":o.cosPhi<0?"far":"near",ve=140,ys=90;function Ti(o){const t={},e=c=>(c+1)/2,s=c=>(1-c)/2,a=Array.from({length:ve},(c,m)=>1-2*(m+.5)/ve),i=a.map(c=>Mi(Pe(o,0,c))),n={};for(let c=0;c<ve;){let m=c;for(;m+1<ve&&i[m+1]===i[c];)m++;const f=n[i[c]];(!f||m-c>f.to-f.from)&&(n[i[c]]={from:c,to:m}),c=m+1}const r=(c,m)=>{const f=n[c];if(!(!f||f.to-f.from+1<m))return(a[f.from]+a[f.to])/2},l=r("horizon",3),d=r("far",3),h=r("second",3);if(l!==void 0&&(t.shadow={x:.5,y:s(l)}),d!==void 0&&(t.far={x:.5,y:s(d)}),h!==void 0&&(t.second={x:.5,y:s(h)}),l!==void 0){const c=b=>Pe(o,b,l).kind==="horizon";let m=0,f=0;for(;f<1&&c(f);)m=f,f+=.03;if(f<1){for(let b=0;b<7;b++){const x=(m+f)/2;c(x)?m=x:f=x}t.ring={x:e(f),y:s(l)}}}const u=[{us:[],g:0},{us:[],g:0}];for(let c=0;c<ys;c++){const m=-1+2*(c+.5)/ys,f=Pe(o,m,0);if(f.kind!=="disk"||f.order>0)continue;const b=u[m<0?0:1];b.us.push(m),b.g+=f.g}if(u[0].us.length>2&&u[1].us.length>2){const[c,m]=u.map(f=>({g:f.g/f.us.length,u:f.us[Math.floor(f.us.length/2)]}));if(Math.abs(c.g-m.g)>.08){const[f,b]=c.g>m.g?[c,m]:[m,c];t.bright={x:e(f.u),y:.5},t.dim={x:e(b.u),y:.5}}}return t}const Ms={shadow:{title:"SHADOW",dx:0,dy:0},far:{title:"Far side of the disk",sub:"its light bends around the hole",dx:.2,dy:-.12},ring:{title:"Photon ring",sub:"light that circled the hole",dx:.21,dy:-.04},second:{title:"Second image",sub:"the far disk's other face",dx:-.23,dy:.09},bright:{title:"Gas moving toward you",sub:"brighter and bluer",dx:0,dy:-.2},dim:{title:"Gas moving away",sub:"dimmer and redder",dx:.02,dy:.19}},Ts=(o,t,e)=>Math.max(t,Math.min(e,o));function ki({spin:o,inclination:t,distance:e,fov:s,diskOuter:a,doppler:i,clear:n}){const r=B.useRef(null),[l,d]=B.useState(1.6),[h,u]=B.useState(null),c=[o,t,e,s,a,l.toFixed(3)].join("|");B.useEffect(()=>{const f=r.current,b=()=>f.clientHeight>0&&d(f.clientWidth/f.clientHeight),x=new ResizeObserver(b);return x.observe(f),b(),()=>x.disconnect()},[]),B.useEffect(()=>{const f=setTimeout(()=>{u({key:c,features:Ti({spin:o,inclination:t,distance:e,fov:s,diskOuter:a,aspect:l})})},180);return()=>clearTimeout(f)},[c]);const m=Object.keys(Ms).filter(f=>(h==null?void 0:h.features[f])&&(i||f!=="bright"&&f!=="dim")).map(f=>{const b=h.features[f],x=Ms[f];return{id:f,a:b,l:x,tx:Ts(b.x+x.dx,.14,.86),ty:Ts(b.y+x.dy,.07,.84)}}).filter(f=>{if(!n||f.id==="shadow")return!0;const b=r.current;return b?n.bottom?f.ty*b.clientHeight+20<b.clientHeight-n.h:f.tx*b.clientWidth-85>n.w||f.ty*b.clientHeight-20>n.h:!0});return p.jsxs("div",{ref:r,className:`kerr-labels${(h==null?void 0:h.key)===c?"":" stale"}`,"aria-hidden":"true",children:[p.jsx("svg",{viewBox:"0 0 100 100",preserveAspectRatio:"none",children:m.filter(f=>f.id!=="shadow").map(f=>p.jsx("line",{x1:f.a.x*100,y1:f.a.y*100,x2:f.tx*100,y2:f.ty*100},f.id))}),m.map(f=>f.id==="shadow"?p.jsx("span",{className:"kerr-label bare",style:{left:`${f.tx*100}%`,top:`${f.ty*100}%`},children:f.l.title},f.id):p.jsxs("span",{children:[p.jsx("span",{className:"kerr-dot",style:{left:`${f.a.x*100}%`,top:`${f.a.y*100}%`}}),p.jsxs("span",{className:"kerr-label",style:{left:`${f.tx*100}%`,top:`${f.ty*100}%`},children:[f.l.title,f.l.sub&&p.jsx("small",{children:f.l.sub})]})]},f.id))]})}const Ei=365.25*86400;function Ai(o){if(o.kind==="swallow")return o.phase==="approach"?"Falling in: tides too weak to break it":"Swallowed whole";switch(o.phase){case"approach":return"Falling toward the hole";case"disruption":return o.kind==="plunge"?"Torn apart on its way in":"Torn apart by tides";case"away":return"Debris far out on long orbits";case"fallback":return"Debris falling back";default:return"Last of the gas draining in"}}const Ri=898755e11,es=3828e23;function Ye(o){const t=o/es,e=s=>s>=10?Math.round(s).toString():s.toFixed(1);return t>=1e12?`${e(t/1e12)} trillion Suns`:t>=1e9?`${e(t/1e9)} billion Suns`:t>=1e6?`${e(t/1e6)} million Suns`:`${Math.round(t).toLocaleString("en-US")} Suns`}function Fi(o){return o.phase!=="orbiting"?"Gone: its gas is draining into the hole":o.whole>.97?o.laps===0?"In orbit, coming closer each lap":"Grazing the edge of what it can survive":o.layers.length>1&&o.layers[o.layers.length-1]<.12?"Rock stripped away: the iron core is going":"Being peeled apart, lap after lap"}function Si({status:o,suns:t,speed:e}){const s=o.holeSuns,a=h=>`${Math.round(100*Math.max(0,Math.min(1,h)))}%`,i=s*de,n=o.power*o.type.massKg*Ri/i,r=Math.max(e,0)*o.rate,l=o.rate>1.05,d=o.type.layers.map(h=>h.name.split(" ").pop());return p.jsxs("div",{className:`tde-hud tde-planet${l?" lapsing":""}`,role:"status","aria-live":"off",children:[p.jsxs("div",{className:"tde-hud-head",children:[p.jsx("i",{className:"fa-solid fa-earth-americas","aria-hidden":"true"}),p.jsxs("span",{children:[p.jsx("strong",{children:o.type.label}),p.jsx("small",{children:Fi(o)})]})]}),p.jsxs("dl",{className:"tde-hud-rows",children:[p.jsxs("div",{title:`A real planet next to a hole this size is far smaller than a pixel. Where it is torn apart depends on its density, not its size, so it is simulated and drawn enlarged at its true density.${t?"":` Sizes are for a hole of ${(s/1e6).toFixed(0)} million Suns.`}`,children:[p.jsx("dt",{children:"Drawn"}),p.jsxs("dd",{children:[Math.round(o.scale.enlarged).toLocaleString("en-US"),"× life size"]})]}),p.jsxs("div",{title:"The hole's tide beats the planet's own gravity at about this distance: r_t = (3M / 4πρ)^(1/3). A planet with no strength starts to lose its outer layers on passes inside about 1.7 r_t.",children:[p.jsx("dt",{children:"Tidal radius"}),p.jsxs("dd",{children:[o.scale.tidal.toFixed(1)," M",p.jsx("small",{children:Fe(o.scale.tidal,s)})]})]}),p.jsxs("div",{title:"How far the planet's centre is from the hole now, and the closest it has come. Its orbit is made to sink a little each lap.",children:[p.jsxs("dt",{children:["Distance",p.jsx("span",{className:"tde-more",children:" / closest"})]}),p.jsxs("dd",{children:[o.distance!==null?o.distance.toFixed(1):"–",p.jsxs("span",{className:"tde-more",children:[" / ",o.closest.toFixed(1)]}),o.distance!==null?" M":p.jsx("span",{className:"tde-more",children:" M"})]})]}),p.jsxs("div",{title:"How much of the planet is still held together by its own gravity. The light rock goes first, the dense iron core last.",children:[p.jsx("dt",{children:"Still together"}),p.jsxs("dd",{children:[a(o.whole),p.jsx("small",{children:o.layers.map((h,u)=>`${d[u]} ${a(h)}`).join(" · ")})]})]}),p.jsxs("div",{className:"tde-more",title:"Share of the planet now orbiting the hole as debris, and share that has crossed the horizon.",children:[p.jsx("dt",{children:"Loose / swallowed"}),p.jsxs("dd",{children:[a(o.loose)," / ",a(o.swallowed)]})]}),o.vMax>0&&p.jsxs("div",{className:"tde-more",title:"Highest speed of the planet's centre so far, measured by observers at rest where it is.",children:[p.jsx("dt",{children:"Top speed"}),p.jsxs("dd",{children:[Math.round(o.vMax*100),"% of light"]})]}),p.jsxs("div",{title:"Orbital energy that the planet's debris is turning into heat, and so into light, as it grinds its way in: for a planet of Earth's mass, in units of the Sun's output. In all, a few percent of the planet's rest energy m c² is released.",children:[p.jsxs("dt",{children:["Power",p.jsx("span",{className:"tde-more",children:" released"})]}),p.jsxs("dd",{children:[n>es?Ye(n):"–",o.energy>5e-4&&p.jsxs("small",{children:[(100*o.energy).toFixed(1),"% of m c² so far"]})]})]}),r>0&&p.jsxs("div",{className:"tde-clock",title:"A lap takes minutes at the disk's usual pace, so the planet and its debris are shown as a steady time-lapse. The disk keeps its own pace.",children:[p.jsx("dt",{children:l?p.jsxs(p.Fragment,{children:[p.jsx("span",{className:"tde-more",children:"Shown "}),o.rate.toFixed(1),"× faster"]}):"Clock"}),p.jsxs("dd",{children:["1 s = ",Re(r*i)]})]})]})]})}function Pi({status:o,suns:t,speed:e}){var h;if(o.body==="planet")return p.jsx(Si,{status:o,suns:t,speed:e});if(o.tight)return p.jsx(_i,{status:o,suns:t,speed:e});const s=o,a=s.counts,i=t??ke,n=u=>`${Math.round(100*u/Math.max(a.total,1))}%`,r=s.phase!=="approach"&&s.kind!=="swallow",l=Math.max(e,0)*s.lapse,d=s.lapse>1.5;return p.jsxs("div",{className:`tde-hud${d?" lapsing":""}`,role:"status","aria-live":"off",children:[p.jsxs("div",{className:"tde-hud-head",children:[p.jsx("i",{className:"fa-solid fa-star","aria-hidden":"true"}),p.jsxs("span",{children:[p.jsx("strong",{children:s.star.label}),p.jsx("small",{children:Ai(s)})]})]}),p.jsxs("dl",{className:"tde-hud-rows",children:[p.jsxs("div",{title:"Inside this distance the hole's tides beat the star's own gravity: r_t = R (M/m)^(1/3).",children:[p.jsx("dt",{children:"Tidal radius"}),p.jsxs("dd",{children:[s.tidal.toFixed(1)," M",p.jsx("small",{children:Fe(s.tidal,i)})]})]}),s.kind==="disrupt"&&s.pericenter!==null&&p.jsxs("div",{title:"Closest point of the star's orbit. β is how many times deeper than the tidal radius it goes.",children:[p.jsx("dt",{children:"Closest approach"}),p.jsxs("dd",{children:[s.pericenter.toFixed(1)," M",p.jsxs("small",{children:["β = ",(h=s.beta)==null?void 0:h.toFixed(1)]})]})]}),s.kind==="plunge"&&p.jsxs("div",{title:"Its angular momentum is below the capture limit: the orbit has no closest point outside the horizon.",children:[p.jsx("dt",{children:"Closest approach"}),p.jsx("dd",{children:"none: it goes in"})]}),s.vMax>0&&p.jsxs("div",{title:"Highest speed of the star's centre so far, measured by observers at rest where it is.",children:[p.jsx("dt",{children:"Top speed"}),p.jsxs("dd",{children:[Math.round(s.vMax*100),"% of light"]})]}),r&&p.jsxs("div",{title:"Time since the star was torn apart, on a distant observer's clock.",children:[p.jsx("dt",{children:"Since disruption"}),p.jsx("dd",{children:Be(s.eventTime,i)})]}),r&&l>0&&p.jsxs("div",{className:"tde-clock",title:"While the debris is away the calendar runs as a time-lapse. Debris near the hole is still shown at watching speed.",children:[p.jsx("dt",{children:d?"Time-lapse":"Clock"}),p.jsxs("dd",{children:["1 s = ",Re(l*i*de)]})]}),r&&p.jsxs("div",{className:"tde-more",title:"Pieces nearer the hole end up bound to it, pieces farther out fly away for good: about half each.",children:[p.jsx("dt",{children:"Bound / flung out"}),p.jsxs("dd",{children:[n(a.bound)," / ",n(a.total-a.bound)]})]}),r&&(a.returned>0||a.swallowed>0)&&p.jsxs("div",{className:"tde-more",title:"How much of the star has come back so far, and how much has crossed the horizon.",children:[p.jsx("dt",{children:"Returned / swallowed"}),p.jsxs("dd",{children:[n(a.returned)," / ",n(a.swallowed)]})]})]}),s.curveT.length>0&&s.kind==="disrupt"&&p.jsx(ji,{status:s,mass:i})]})}function ji({status:o,mass:t}){const e=B.useRef(null),{curveT:s,curveRate:a,eventTime:i,tMin:n,star:r}=o;let l=0;for(const m of a)l=Math.max(l,m);const d=l*r.mass*Ei/(t*de),h=d/(22e-9*t);B.useEffect(()=>{const m=e.current;if(!m||!s.length)return;const f=Math.min(window.devicePixelRatio||1,2),b=m.clientWidth,x=m.clientHeight;m.width=b*f,m.height=x*f;const g=m.getContext("2d");g.setTransform(f,0,0,f,0,0),g.clearRect(0,0,b,x);const v=Math.log(s[0]),E=Math.log(s[s.length-1]),M=Math.log(l*1.6),k=M-Math.log(400),T=D=>(Math.log(D)-v)/(E-v)*b,F=D=>x-(Math.log(Math.max(D,1e-300))-k)/(M-k)*x,A=Math.floor(s.length*.8);let _=0,I=0;for(let D=A-3;D<=A+3;D++)a[D]>0&&(_+=a[D]*Math.pow(s[D],5/3),I++);I&&(_/=I,g.strokeStyle="rgba(160,190,255,.55)",g.setLineDash([3,3]),g.beginPath(),g.moveTo(T(n*1.5),F(_*Math.pow(n*1.5,-5/3))),g.lineTo(T(s[s.length-1]),F(_*Math.pow(s[s.length-1],-5/3))),g.stroke(),g.setLineDash([]));const L=Array.from(a,(D,z)=>{const C=a[Math.max(0,z-1)],O=a[Math.min(a.length-1,z+1)];return .25*C+.5*a[z]+.25*O}),P=(D,z,C)=>{g.strokeStyle=z,g.lineWidth=C,g.beginPath();let O=!1;for(let S=0;S<s.length;S++)s[S]>D||L[S]<=0||(O?g.lineTo(T(s[S]),F(L[S])):g.moveTo(T(s[S]),F(L[S])),O=!0);g.stroke()};P(1/0,"rgba(230,236,250,.3)",1),P(i,"#ffc98a",1.6),i>s[0]&&i<s[s.length-1]&&(g.strokeStyle="rgba(255,255,255,.7)",g.lineWidth=1,g.beginPath(),g.moveTo(T(i),0),g.lineTo(T(i),x),g.stroke())},[s,a,l,n,Math.round(Math.log(Math.max(i,1))*40)]);const u=`${d>=10?d.toFixed(0):d.toPrecision(2)} Suns a year`,c=h>=.1?`, ${h>=10?h.toFixed(0):h.toPrecision(2)} times the Eddington limit`:"";return p.jsxs("figure",{className:"tde-curve tde-more",title:`How fast debris returns to the hole, against time since the disruption (both on logarithmic scales). It peaks at about ${u}${c}, then settles onto the t^(-5/3) decline (dashed) that telescopes see in real events.`,children:[p.jsx("canvas",{ref:e}),p.jsxs("figcaption",{children:["Fall-back rate, peak ",u,"; dashed: t",p.jsx("sup",{children:"−5/3"})]})]})}function Di(o){const t=o.tight;return o.phase==="approach"?"On a tight orbit, swinging in":o.phase!=="disruption"?"The last of its gas is draining in":t.laps<=1?"Torn apart: its gas is winding round":o.counts.swallowed<.25*o.counts.total?"The stream runs into itself":"A ring of hot gas, draining into the hole"}function _i({status:o,suns:t,speed:e}){var f;const s=o.tight,a=s.holeSuns,i=o.counts,n=b=>`${Math.round(100*b/Math.max(i.total,1))}%`,r=o.phase!=="approach",l=a*de,d=Ke(o.power,o.star,a),h=Me(a),u=Math.min(d,h),c=Math.max(e,0)*s.rate,m=s.rate>1.05;return p.jsxs("div",{className:`tde-hud${m?" lapsing":""}`,role:"status","aria-live":"off",children:[p.jsxs("div",{className:"tde-hud-head",children:[p.jsx("i",{className:"fa-solid fa-star","aria-hidden":"true"}),p.jsxs("span",{children:[p.jsx("strong",{children:o.star.label}),p.jsx("small",{children:Di(o)})]})]}),p.jsxs("dl",{className:"tde-hud-rows",children:[p.jsxs("div",{title:`A real star here would be a few pixels across. Where it is torn apart depends on its density, not its size, so it is simulated and drawn enlarged at its true density.${t?"":` Sizes are for a hole of ${(a/1e6).toFixed(1)} million Suns.`}`,children:[p.jsx("dt",{children:"Drawn"}),p.jsxs("dd",{children:[Math.round(s.enlarged).toLocaleString("en-US"),"× life size"]})]}),p.jsxs("div",{title:"Inside this distance the hole's tides beat the star's own gravity: r_t = R (M/m)^(1/3).",children:[p.jsx("dt",{children:"Tidal radius"}),p.jsxs("dd",{children:[o.tidal.toFixed(1)," M",p.jsx("small",{children:Fe(o.tidal,a)})]})]}),o.pericenter!==null&&p.jsxs("div",{title:"Closest point of the star's orbit. β is how many times deeper than the tidal radius it goes.",children:[p.jsx("dt",{children:"Closest approach"}),p.jsxs("dd",{children:[o.pericenter.toFixed(1)," M",p.jsxs("small",{children:["β = ",(f=o.beta)==null?void 0:f.toFixed(1)]})]})]}),r&&p.jsxs("div",{title:"Close passes of the orbit the star was on. Its gas keeps winding round after it has come apart.",children:[p.jsx("dt",{children:"Laps"}),p.jsx("dd",{children:s.laps})]}),r&&p.jsxs("div",{title:"Share of the star still orbiting the hole as gas, and share that has crossed the horizon. On a tight orbit none of it escapes.",children:[p.jsx("dt",{children:"In orbit / swallowed"}),p.jsxs("dd",{children:[n(i.total-i.swallowed)," / ",n(i.swallowed)]})]}),o.vMax>0&&p.jsxs("div",{className:"tde-more",title:"Highest speed of the star's centre so far, measured by observers at rest where it is.",children:[p.jsx("dt",{children:"Top speed"}),p.jsxs("dd",{children:[Math.round(o.vMax*100),"% of light"]})]}),r&&p.jsxs("div",{title:`Orbital energy the gas is turning into heat as it runs into itself and spirals in. For a whole star that is far more than can shine out: the light is capped at the Eddington limit of this hole (${Ye(h)}), where the radiation itself pushes the gas away; the rest stays trapped in the gas or is blown out as a wind.`,children:[p.jsxs("dt",{children:["Light",p.jsx("span",{className:"tde-more",children:" given off"})]}),p.jsxs("dd",{children:[u>es?Ye(u):"–",d>h&&p.jsx("small",{children:"at the Eddington limit"}),o.energy>5e-4&&p.jsxs("small",{children:[(100*o.energy).toFixed(1),"% of m c² released so far"]})]})]}),c>0&&p.jsxs("div",{className:"tde-clock",title:"A lap takes minutes at the disk's usual pace, so the star and its gas are shown as a steady time-lapse. The disk keeps its own pace.",children:[p.jsx("dt",{children:m?p.jsxs(p.Fragment,{children:[p.jsx("span",{className:"tde-more",children:"Shown "}),s.rate.toFixed(1),"× faster"]}):"Clock"}),p.jsxs("dd",{children:["1 s = ",Re(c*l)]})]})]})]})}const ks=80;function Li(){var Z,lt;const o=B.useRef(null),t=B.useRef(null),[e,s]=B.useState(Us),[a,i]=B.useState(null),[n,r]=B.useState(0),[l,d]=B.useState(""),[h,u]=B.useState(!0),[c,m]=B.useState("sgra"),[f,b]=B.useState(!0),[x,g]=B.useState("random"),[v,E]=B.useState(null),[M,k]=B.useState(!0),T=B.useRef(null),F=B.useRef(null),[A,_]=B.useState(()=>matchMedia("(max-width: 600px)").matches);B.useEffect(()=>{const y=matchMedia("(max-width: 600px)"),R=()=>_(y.matches);return y.addEventListener("change",R),()=>y.removeEventListener("change",R)},[]);const[I,L]=B.useState(!1),P=B.useRef(null);B.useEffect(()=>{if(!I)return;const y=R=>{var $;R.key==="Escape"&&(L(!1),($=P.current)==null||$.focus())};return window.addEventListener("keydown",y),()=>window.removeEventListener("keydown",y)},[I]);const[D,z]=B.useState(0),C=B.useRef(e);C.current=e;const O=B.useRef(null);O.current=((Z=De.find(y=>y.id===c))==null?void 0:Z.solarMasses)??null;const S=B.useRef({auto:f,choice:x});S.current={auto:f,choice:x},B.useEffect(()=>{const y=o.current;if(!y)return;let R;try{R=new We(y)}catch(it){i(it instanceof Error?it.message:String(it));return}i(null),t.current=R,new URLSearchParams(location.search).get("quality")==="full"&&(R.autoEconomy=!1),R.setParams(C.current),d(R.progressive?"GPU ray tracing, progressive":"GPU ray tracing, static (no float render targets)");const $=new ResizeObserver(()=>R.resize(y.clientWidth,y.clientHeight));$.observe(y),R.resize(y.clientWidth,y.clientHeight);const K=matchMedia("(prefers-reduced-motion: reduce)").matches,q=matchMedia("(max-width: 700px), (pointer: coarse)").matches,X=R.canDrawDebris&&!K;k(X);const H=X?new re(q):null;R.smooth=q?0:3;let U=null;const V=X?new bi(q,it=>{U=it,R.setLens(it)}):null;T.current=H,H&&new URLSearchParams(location.search).get("star")==="now"&&H.send("star"),H&&new URLSearchParams(location.search).get("planet")==="now"&&H.send("planet"),new URLSearchParams(location.search).has("debug")&&(window.__kerr={director:H,renderer:R});let W=0,at=!1,st=0,xt=performance.now(),bt=-1;const J=[];let vt=!1,Et=!1,Ft=0;const yt=it=>{if(J.length<30&&(Ft&&J.push(it-Ft),Ft=it,J.length===30&&(vt=[...J].sort((Q,et)=>Q-et)[15]<11)),Et=!Et,vt&&Et){st=requestAnimationFrame(yt);return}const At=K?0:Math.min(.05,(it-xt)/1e3);if(xt=it,H&&V){const Q=C.current;V.request(Q.spin,Q.distance,Q.inclination*Math.PI/180),V.tick(),H.auto=S.current.auto,H.choice=S.current.choice,H.update(At,Q.spin,O.current,Q.distance,Q.diskOuter,Q.speed);const et=H.engine,Tt=et.collect();R.setDebrisChildren(q?Tt>6e3?1:2:Tt>8e3?1:Tt>4e3?2:4),R.setDebris(et.render,Tt),R.setFlare(H.flare()),et.diskDirty&&(R.setDiskHeat(et.diskHot?et.disk:null,et.diskPhase),et.diskDirty=!1);const mt=F.current;if(mt){let Dt=!1;const _t=et.starIndex,Xt=Q.inclination*Math.PI/180;if(_t>=0&&U&&U.spin===Q.spin&&U.distance===Q.distance&&Math.abs(U.thetaCam-Xt)<1e-9){const Pt=et.p.r[_t],Lt=et.p.ph[_t]-Q.azimuth*Math.PI/180,It=mi(U,Pt,et.p.th[_t],Lt,0),ue=Math.sin(et.p.th[_t])*Math.cos(Lt)*Math.sin(Xt)+Math.cos(et.p.th[_t])*Math.cos(Xt),fe=Q.distance*Q.distance+Pt*Pt-2*Q.distance*Pt*ue>.17*Q.distance*Q.distance;if(It&&It.alpha<1.2&&fe){const Wt=Math.tan(Q.fov/2*Math.PI/180),Ct=Math.tan(It.alpha)*Math.sin(It.beta)/Wt,ss=Math.tan(It.alpha)*Math.cos(It.beta)/Wt/(y.clientWidth/y.clientHeight);if(Math.abs(ss)<.97&&Math.abs(Ct)<.95){Dt=!0;const as=(ss*.5+.5)*y.clientWidth,is=(.5-.5*Ct)*y.clientHeight;mt.style.transform=`translate(${as.toFixed(1)}px, ${is.toFixed(1)}px)`,mt.classList.toggle("tde-marker-left",as>y.clientWidth-150),mt.classList.toggle("tde-marker-below",is<64)}}}mt.style.opacity=Dt?"1":"0"}if(it-W>200){W=it;const Dt=H.status();(Dt||at)&&E(Dt),at=!!Dt}}R.frame(At),R.progress!==bt&&(bt=R.progress,r(bt)),st=requestAnimationFrame(yt)};st=requestAnimationFrame(yt);const St=it=>{it.preventDefault(),cancelAnimationFrame(st),r(0)},jt=()=>z(it=>it+1);return y.addEventListener("webglcontextlost",St),y.addEventListener("webglcontextrestored",jt),()=>{cancelAnimationFrame(st),$.disconnect(),y.removeEventListener("webglcontextlost",St),y.removeEventListener("webglcontextrestored",jt),V==null||V.dispose(),T.current=null,E(null),R.dispose(),t.current=null}},[D]),B.useEffect(()=>{var y;(y=t.current)==null||y.setParams(e)},[e]),B.useEffect(()=>{const y=o.current;let R=null,$=0;const K=U=>{R={x:U.clientX,y:U.clientY,id:U.pointerId},y.setPointerCapture(U.pointerId)},q=U=>{var at;if(!R||U.pointerId!==R.id)return;const V=U.clientX-R.x,W=U.clientY-R.y;R.x=U.clientX,R.y=U.clientY,Math.abs(W)>0&&((at=t.current)==null||at.setInteracting(!0)),s(st=>({...st,azimuth:st.azimuth-V*.3,inclination:Math.max(3,Math.min(177,st.inclination+W*.25))}))},X=()=>{var U;R=null,(U=t.current)==null||U.setInteracting(!1)},H=U=>{var V;U.preventDefault(),(V=t.current)==null||V.setInteracting(!0),clearTimeout($),$=window.setTimeout(()=>{var W;return(W=t.current)==null?void 0:W.setInteracting(!1)},200),s(W=>({...W,distance:Math.max(8,Math.min(ks,W.distance*Math.exp(U.deltaY*.001)))}))};return y.addEventListener("pointerdown",K),y.addEventListener("pointermove",q),y.addEventListener("pointerup",X),y.addEventListener("pointercancel",X),y.addEventListener("wheel",H,{passive:!1}),()=>{y.removeEventListener("pointerdown",K),y.removeEventListener("pointermove",q),y.removeEventListener("pointerup",X),y.removeEventListener("pointercancel",X),y.removeEventListener("wheel",H)}},[]);const N=ne(e.spin),j=((lt=De.find(y=>y.id===c))==null?void 0:lt.solarMasses)??null,G=y=>j?Fe(y,j):void 0,Y=re.obstacle(j),tt=B.useMemo(()=>re.planetObstacle(e.spin,j),[e.spin,j]),[ct,rt]=B.useState(e.spin);B.useEffect(()=>{const y=setTimeout(()=>rt(e.spin),150);return()=>clearTimeout(y)},[e.spin]);const ot=B.useMemo(()=>qt.filter(y=>$e(y,ct,j??ke)===null),[ct,j]),ft=!!v&&v.phase!=="afterglow",gt=2*Math.PI/As(N.iscoPrograde,e.spin),dt=[{label:"Event horizon r₊",value:N.horizon,unit:"M",digits:3,note:G(N.horizon),hint:"r₊ = M + √(M² − a²). Nothing, not even light, gets back out from inside."},{label:"Ergosphere (equator)",value:N.ergosphere,unit:"M",digits:1,note:G(N.ergosphere),hint:"Inside the static limit, frame dragging forces everything to co-rotate with the hole."},{label:"Photon orbit, prograde",value:N.photonPrograde,unit:"M",digits:3,note:G(N.photonPrograde),hint:"Light can circle the hole here; it outlines the edge of the shadow on the co-rotating side."},{label:"Photon orbit, retrograde",value:N.photonRetrograde,unit:"M",digits:3,note:G(N.photonRetrograde)},{label:"ISCO (disk inner edge)",value:N.iscoPrograde,unit:"M",digits:3,note:G(N.iscoPrograde),hint:"Innermost stable circular orbit. Gas inside it plunges, so the disk ends here."},{label:"Orbit time at the ISCO",value:gt,unit:"M",digits:1,note:j?Be(gt,j):void 0,hint:"How long gas at the inner edge takes to circle the hole, as timed by a distant observer: T = 2π(r^1.5 + a) GM/c³."},{label:"Radiative efficiency",value:N.efficiency*100,unit:"%",digits:1,hint:"Fraction of rest-mass energy radiated by gas spiralling down to the ISCO: 5.7% at a = 0, 32% at a = 0.998."}],nt=y=>s(R=>({...R,...y})),ht=y=>`${Math.round(y)}°`;return p.jsxs("div",{className:`lab-layout${I?" panel-open":""}`,children:[p.jsxs("div",{className:"lab-stage",children:[p.jsx("canvas",{ref:o,className:"lab-canvas","aria-label":"Ray-traced Kerr black hole. Drag to orbit, scroll to zoom."}),h&&!a&&!((v==null?void 0:v.body)==="planet"&&v.phase==="orbiting")&&p.jsx(ki,{spin:e.spin,inclination:e.inclination,distance:e.distance,fov:e.fov,diskOuter:e.diskOuter,doppler:e.doppler,clear:v?A?{w:0,h:118,bottom:!0}:{w:268,h:v.body==="planet"||v.tight?285:v.curveT.length?300:215}:void 0}),v&&!a&&p.jsxs("div",{ref:F,className:"tde-marker",style:{opacity:0},"aria-hidden":"true",children:[p.jsx("span",{className:"tde-marker-ring"}),p.jsx("span",{className:"tde-marker-label",children:v.body==="planet"?v.type.label:v.star.label})]}),v&&!a&&p.jsx(Pi,{status:v,suns:j,speed:e.speed}),a&&p.jsxs("div",{className:"lab-error",children:[p.jsx("i",{className:"fa-solid fa-triangle-exclamation"})," This simulation needs WebGL2, which isn't available here: ",a]}),p.jsxs("button",{ref:P,type:"button",className:"lab-btn lab-side-toggle","aria-expanded":I,"aria-controls":"kerr-side",onClick:()=>L(y=>!y),children:[p.jsx("i",{className:I?"fa-solid fa-xmark":"fa-solid fa-sliders","aria-hidden":"true"}),I?"Hide controls":"Controls and readouts"]}),p.jsxs("div",{className:"lab-stage-bar",children:[n<1&&!a&&p.jsxs("span",{className:"lab-progress",children:[p.jsx("i",{className:"fa-solid fa-spinner fa-spin"})," Tracing photons… ",Math.round(n*100),"%"]}),p.jsx("span",{className:"lab-stage-hint",children:"Drag to orbit · scroll to zoom"})]})]}),I&&p.jsxs("aside",{className:"lab-side",id:"kerr-side","aria-label":"Black hole readouts and controls",children:[p.jsxs("div",{className:"lab-side-head",children:[p.jsx("span",{children:"Controls and readouts"}),p.jsx("button",{type:"button",className:"lab-side-close","aria-label":"Hide controls",onClick:()=>L(!1),children:p.jsx("i",{className:"fa-solid fa-xmark","aria-hidden":"true"})})]}),p.jsxs(we,{title:"Black hole",children:[p.jsx(vs,{label:"Mass",value:c,options:De.map(y=>({value:y.id,label:y.label})),onChange:m}),p.jsx(yi,{items:dt}),l&&p.jsx("p",{className:"lab-note",children:l})]}),p.jsxs(we,{title:"Controls",children:[p.jsx(Ue,{label:"Labels",checked:h,onChange:u,hint:"Callouts placed by tracing photons for the current view, so they follow the image as you change it."}),p.jsx(Ut,{label:"Spin a/M",value:e.spin,min:0,max:.998,step:.001,onChange:y=>nt({spin:y}),format:y=>y.toFixed(3),hint:"0 is a Schwarzschild (non-rotating) hole; 0.998 is Thorne's limit for holes spun up by a disk."}),p.jsx(Ut,{label:"Inclination",value:e.inclination,min:3,max:177,step:1,onChange:y=>nt({inclination:y}),format:ht,hint:"Angle between the line of sight and the spin axis. 90° is edge-on."}),p.jsx(Ut,{label:"Camera distance",value:e.distance,min:8,max:ks,step:.5,onChange:y=>nt({distance:y}),format:y=>`${y.toFixed(1)} M`}),p.jsx(Ut,{label:"Disk outer edge",value:e.diskOuter,min:6,max:24,step:.5,onChange:y=>nt({diskOuter:y}),format:y=>`${y.toFixed(1)} M`}),p.jsx(Ut,{label:"Field of view",value:e.fov,min:15,max:80,step:1,onChange:y=>nt({fov:y}),format:ht}),p.jsx(Ut,{label:"Exposure",value:e.exposure,min:.5,max:8,step:.1,onChange:y=>nt({exposure:y}),format:y=>y.toFixed(1)}),p.jsx(Ut,{label:"Disk time scale",value:e.speed,min:0,max:30,step:1,onChange:y=>nt({speed:y}),format:y=>`${y} M/s`,hint:`How many units of GM/c³ pass per real second.${j?` For this hole, 1 M = ${Be(1,j)}.`:" For a 10-solar-mass hole, 1 M ≈ 49 µs."}`}),p.jsx(Ue,{label:"Doppler beaming and redshift",checked:e.doppler,onChange:y=>nt({doppler:y}),hint:"Switch off to see the disk as if every part emitted at its rest frequency: the lopsided brightness disappears."})]}),p.jsx(we,{title:"Stars and planets",children:Y&&tt||!M?p.jsx("p",{className:"lab-note lab-note-first",children:M?Y:"These events need animation and floating-point rendering, which are switched off or unavailable here."}):p.jsxs(p.Fragment,{children:[p.jsx(Ue,{label:"Visitors arrive at random",checked:f,onChange:b,hint:"Every minute or two a star or a planet strays too close. Its orbit and tilt are drawn at random each time."}),p.jsx(vs,{label:"Next visitor",value:x,options:[{value:"random",label:"Stars and planets in turn"},...tt?[]:[{value:"planet",label:"Rocky planet"}],...Y?[]:qt.map(y=>({value:y.id,label:ot.includes(y)?y.label:`${y.label} (true size, time-lapse)`}))],onChange:g}),p.jsxs("div",{className:"lab-star-btns",children:[p.jsxs("button",{type:"button",className:"lab-btn lab-star-btn",disabled:ft||!!Y,onClick:()=>{var y;return(y=T.current)==null?void 0:y.send("star")},children:[p.jsx("i",{className:"fa-solid fa-star","aria-hidden":"true"})," ",ft&&(v==null?void 0:v.body)==="star"?"A star is on its way":"Send a star"]}),p.jsxs("button",{type:"button",className:"lab-btn lab-star-btn",disabled:ft||!!tt,onClick:()=>{var y;return(y=T.current)==null?void 0:y.send("planet")},children:[p.jsx("i",{className:"fa-solid fa-earth-americas","aria-hidden":"true"})," ",ft&&(v==null?void 0:v.body)==="planet"?"A planet is in orbit":"Send a planet"]})]}),p.jsxs("p",{className:"lab-note",children:[Y||(j&&j>1e8?"This hole is so heavy that the tides at its horizon are gentle: a Sun-like star crosses it in one piece and simply vanishes.":ot.length?`A ${ot.map(y=>y.label.toLowerCase().replace("sun-like","Sun-like").replace("a-type","A-type")).join(" or ")} is shown on a tight orbit, in one unbroken take: drawn enlarged at its true density, torn apart on its first close pass, its stream winds round, runs into itself, forms a ring and drains into the hole. None of it escapes.${qt.length>ot.length?' A star type marked "true size" comes in from far away instead: about half of it is flung away, the rest falls back over months, shown as a time-lapse.':""}`:"A star is torn apart where the tides beat its own gravity. About half of it is flung away; the rest falls back over months, shown as a time-lapse."),!j&&" Star sizes are taken for a hole of 4.3 million Suns."]}),p.jsxs("p",{className:"lab-note",children:[tt??"A planet is denser, so it gets closer. On an orbit that sinks a little each lap it is peeled apart: rock first, iron core last. Its gas heats up as it grinds its way in and lights up the disk.",!j&&!tt&&" Planet sizes are taken for a hole of 10 million Suns.",!tt&&" The camera stays put: zoom out to about 45 M to keep its whole orbit in view. Its laps are shown as a steady time-lapse; the disk keeps its own pace."]})]})}),p.jsx(we,{title:"Equatorial light paths",children:p.jsx(Ii,{spin:e.spin})})]})]})}function Ii({spin:o}){const t=B.useRef(null),[e,s]=B.useState(o);B.useEffect(()=>{const i=setTimeout(()=>s(o),120);return()=>clearTimeout(i)},[o]);const a=B.useMemo(()=>{const i=[];for(let n=-9;n<=9.001;n+=.6)i.push({...ta(e,n,22,26),b:n});return i},[e]);return B.useEffect(()=>{const i=t.current,n=i.getContext("2d"),r=Math.min(window.devicePixelRatio||1,2),l=i.clientWidth;i.width=l*r,i.height=l*r,n.setTransform(r,0,0,r,0,0);const d=l/2/13,h=b=>l/2-b*d,u=b=>l/2+b*d;n.fillStyle="#04060f",n.fillRect(0,0,l,l);const c=ne(e),m=(b,x,g=[],v)=>{n.beginPath(),n.setLineDash(g),n.arc(l/2,l/2,b*d,0,Math.PI*2),v&&(n.fillStyle=v,n.fill()),n.strokeStyle=x,n.stroke(),n.setLineDash([])};n.lineWidth=1,m(c.iscoPrograde,"rgba(255,190,110,.6)",[3,3]),m(c.photonPrograde,"rgba(160,190,255,.55)",[2,3]),m(c.photonRetrograde,"rgba(160,190,255,.55)",[2,3]),m(c.ergosphere,"rgba(200,140,255,.6)",[4,2],"rgba(120,70,200,.12)"),m(c.horizon,"rgba(0,0,0,1)",[],"#000");for(const b of a)n.strokeStyle=b.fate==="horizon"?"rgba(255,120,90,.8)":"rgba(140,200,255,.75)",n.beginPath(),b.path.forEach(([x,g],v)=>v?n.lineTo(h(x),u(g)):n.moveTo(h(x),u(g))),n.stroke();n.strokeStyle="rgba(255,255,255,.6)",n.beginPath();const f=(c.horizon+.2)*d;n.arc(l/2,l/2,f*.6,-.6,.6),n.stroke()},[a,e]),p.jsxs("figure",{className:"lab-diagram",children:[p.jsx("canvas",{ref:t}),p.jsxs("figcaption",{children:["Photons arrive from the left with different impact parameters."," ",p.jsx("span",{style:{color:"#ff8a6a"},children:"Red"})," ones cross the horizon; ",p.jsx("span",{style:{color:"#8cc8ff"},children:"blue"})," ones escape. Rings: horizon (black), ergosphere (violet), photon orbits (blue), ISCO (orange). Spin makes it lopsided: co-rotating light can skim much closer."]})]})}const Ni=[{id:"blackhole",title:"Spinning black hole",icon:"fa-solid fa-circle-dot",tagline:"Every pixel is a photon traced backward through Kerr spacetime on your GPU. Now and then a star or a planet strays too close and is torn apart.",physics:p.jsxs(p.Fragment,{children:[p.jsxs("p",{children:["A rotating black hole of mass M and spin a is described by the ",p.jsx("strong",{children:"Kerr metric"}),". In Boyer–Lindquist coordinates, with G = c = M = 1, light obeys H = ½ g",p.jsx("sup",{children:"μν"}),"p",p.jsx("sub",{children:"μ"}),"p",p.jsx("sub",{children:"ν"})," = 0. The metric doesn't depend on t or φ, so each photon keeps its energy E and angular momentum L. That leaves four coupled equations:"]}),p.jsx("pre",{className:"lab-eq",children:`dr/dλ   = Δ p_r                     dθ/dλ   = p_θ
dφ/dλ   = aP/Δ + T/sin θ            dp_θ/dλ = −T ∂T/∂θ
dp_r/dλ = −½ ∂/∂r ( Δ p_r² − P²/Δ )

Δ = r² − 2r + a²    P = r² + a² − aL    T = L/sin θ − a sin θ`}),p.jsx("p",{children:"For each pixel, the shader sets up the photon in the local frame of a camera that co-rotates with the space around it (a zero-angular-momentum observer). It then integrates backward with 4th-order Runge–Kutta, using adaptive steps, until the photon hits the disk, falls through the horizon, or escapes to the stars. The same equations run on the CPU for the side diagram and the unit tests. Those tests check the Schwarzschild capture radius 3√3 M, the spin asymmetry, and that the null constraint is conserved."}),p.jsxs("p",{children:["The disk is a thin layer of gas that ends at the ",p.jsx("strong",{children:"innermost stable circular orbit"}),". Its temperature follows a thin-disk profile, T ∝ [r⁻³(1 − √(r",p.jsx("sub",{children:"in"}),"/r))]",p.jsx("sup",{children:"¼"}),". What you see is shifted by g = 1 / [u",p.jsx("sup",{children:"t"}),"(1 − ΩL)], which combines gravitational redshift, time dilation and Doppler shift. Brightness scales as g⁴, which makes the approaching side blaze. Light from the far side is bent over the top of the shadow. The thin ring hugging the shadow is light that circled the hole before reaching you."]}),p.jsxs("p",{children:["The gas is a turbulent layer with some thickness, not a painted sheet. Each time a photon's path passes through it, the shader samples the gas at three heights along that leaning path, so sheets of gas at different depths slide over one another as you change the view. The turbulence is carried round at the Keplerian rate, Ω = 1/(r",p.jsx("sup",{children:"3/2"})," + a). Inner gas laps outer gas, which winds the turbulence into trailing streaks, with brighter knots riding in it. The gas is partly see-through: each ray records the first two times it passes through the disk, so the far side, the stars and the shadow show through the thinner parts."]}),p.jsx("p",{children:"The last step treats that light as a camera would. Bright gas spills a soft glow into its surroundings, as it does in any real lens. A film-like response curve fits the huge range of brightness onto a screen. Detail finer than a pixel is averaged, and edges are smoothed, so thin features such as the photon ring don't flicker."}),p.jsx("p",{className:"lab-note",children:"Simplifications: light is bent as if the gas lay exactly in the equatorial plane, and its thickness is added when the picture is coloured; each ray sees at most two passages through the disk; the turbulence is a random pattern that is sheared by the rotation, not a fluid simulation; light travel-time differences across the disk are ignored; and the picture is adjusted for display: the hottest gas is shown at about 4,600 K so the blue and red shifts stay visible, and brightness is gently compressed so the faint side of the disk doesn't vanish next to the bright one."}),p.jsx("h3",{className:"lab-sub",children:"When a star comes too close"}),p.jsxs("p",{children:["Every minute or two a star or a planet strays too close; you can also send one from the controls. A star can meet its end in two ways, and both are simulated here. The usual way is for it to fall in from far away, on a parabolic orbit of the kind that scatterings in a galactic nucleus produce: it is torn apart in an instant, but its gas then takes months to come back. That is described first. The way shown by default, a compact star on a tight orbit that is destroyed and swallowed in one unbroken take, comes after it. In both, the star's centre follows a"," ",p.jsx("strong",{children:"timelike Kerr geodesic"}),": the same equations as for light, but for a body with mass (g",p.jsx("sup",{children:"μν"}),"p",p.jsx("sub",{children:"μ"}),"p",p.jsx("sub",{children:"ν"})," = −1), stepped in time with 4th-order Runge–Kutta. So the orbit precesses, is dragged round by the spin, and plunges if its angular momentum is below the capture limit, exactly as relativity says."]}),p.jsx("pre",{className:"lab-eq",children:`r_t = R (M/m)^(1/3)                 tidal radius: inside it the tide beats the star's gravity
ΔE  ≈ ± G M R / r_t²                spread of orbital energy across the star
t   = 2π G M (−2E)^(−3/2)           time for a bound piece to come back (Kepler)
dM/dt = (dM/dE)(dE/dt) ∝ t^(−5/3)   rate at which the debris returns`}),p.jsxs("p",{children:["The star is a polytrope (a Sun-like star, a red dwarf or a hot A-type star, each with its real mass, radius and temperature) built from thousands of equal-mass pieces. At the ",p.jsx("strong",{children:"tidal radius"})," r",p.jsx("sub",{children:"t"})," the hole's tide overcomes the star's own gravity. From there each piece moves on its own geodesic, and the star is drawn out along its orbit. A piece on the side nearer the hole sits deeper in the hole's gravity and ends up bound to it; a piece on the far side ends up unbound. That is why about half of the star is flung away for good, and why the other half comes back spread out over years: the most tightly bound gas first, the rest in a tail that declines as t",p.jsx("sup",{children:"−5/3"}),". The curve in the readout is counted from the pieces' actual energies. The numbers depend on the hole: for Sagittarius A* a Sun-like star breaks up at about 18 M, while M87* is so large that the tidal radius lies inside its horizon and the star is swallowed whole."]}),p.jsx("p",{children:"The first return takes months, so the calendar runs as a time-lapse while the debris is away (the readout shows the rate), and the gas near the hole still moves at watching speed. The returning stream swings round the hole, and relativity turns its orbit so that it runs into gas still arriving. Where streams cross at high relative speed, the pieces share their momentum and the motion that is lost becomes heat. Gas that crosses the disk is slowed by it and heats both itself and the disk, which glows there until the heat is radiated away. Gas that has lost enough energy to stay near the hole is slowed further, as turbulence does in a real accretion flow, and spirals in through the horizon."}),p.jsx("p",{children:"The debris is lensed like everything else. For each view the photon equations are solved once more, in the background, to build a map of where a point anywhere near the hole appears on screen, both directly and by the path round the far side of the hole. Each piece of gas is drawn where that map puts it, stretched the way the lens stretches it, and coloured by its temperature and by the same shift factor g as the disk, taken from the photon's momentum and the gas's own velocity. Stellar gas is opaque, so the pieces are not simply added up: their optical depths are summed first, which shows the star and the stream as glowing surfaces with darker edges, and lets thinned-out gas turn see-through. Disk gas in front of the debris dims it. Each piece stands for a stretch of gas, not a point, so it is drawn as several smaller blobs spread toward its neighbour along the stream (the piece next to it in orbital energy), and the stream shows as one continuous body with a fine spray where it is thin. Where the gas is thick, its summed optical depth and colour are averaged over a few pixels, so that it reads as smoke rather than as the blobs it is drawn with (on phones this step is left out)."}),p.jsxs("p",{children:["The colour comes from a temperature with a reason behind it. Each piece is paired with a neighbour along the stream, and how far the tide has pulled the pair apart is the stream's local stretch ",p.jsx("em",{children:"s"}),". The stream's width is held by its own gravity, so its density falls as 1/",p.jsx("em",{children:"s"}),", and gas that expands without exchanging heat cools as T ∝ ρ",p.jsx("sup",{children:"2/3"}),": a stream stretched eight times has cooled by a factor four, from the star's white-yellow toward a deep red. Gas squeezed at the closest approach heats the same way, and on top of that comes the heat from collisions, the disk and turbulence, radiated over its cooling time. While the gas is giving up orbital energy fast (the power in the readout) its hottest parts flare well above the rest. The tests check the orbits against known results (capture limits, precession, conserved quantities), the energy spread at the tidal radius, the t",p.jsx("sup",{children:"−5/3"})," ","decline, momentum in collisions, and the lens map against directly traced photons."]}),p.jsx("p",{className:"lab-note",children:"Simplifications: once the star breaks up, its pieces feel only the hole, not each other's gravity or pressure, so the stream is not held as thin as in a full fluid simulation; shocks are treated as sticky collisions between pieces, and only inside the region shown; gas that leaves the region on a second orbit is brought back at once instead of an orbit later, with its brightness adjusted so that the mix on screen is the true one; the drag from the disk and from turbulence are simple friction laws; the disk itself is only heated by the debris, not reshaped; light travel-time differences are ignored; gas that passes very close to the camera is faded out; the opacity and brightness of the gas are set for display; the stream is only about as wide as the star, a pixel or two here, so it is drawn several times wider; the cooling stops at 2000 K, where hydrogen has recombined and the gas turns see-through; the smoky texture is a fixed random pattern carried along with each piece of gas, not computed turbulence; and the flare is the same dissipated power shown brighter, not a separate calculation. A hole of a few solar masses is far smaller than a star, so star events are switched off for it."}),p.jsx("h3",{className:"lab-sub",children:"A star on a tight orbit, in one take"}),p.jsxs("p",{children:["The far-orbit story cannot be watched in one sitting: the gas is away for months. A star that is already on a tight, stretched orbit round the hole can be, and such stars are a real idea: stars that have spiralled in close are one explanation for the repeating X-ray eruptions seen from some galaxies. So by default a star is put on such an orbit, in the same way as the planet below: a bound Kerr geodesic whose farthest point is twice the tidal radius and whose closest point is chosen for the hole's spin, so that the orbit's long axis turns round by 120° to 200° each lap (for a red dwarf round Sagittarius A* at a spin of 0.9: closest 5.3 M, 137°). The star starts whole at its farthest point and is released into pieces where it crosses r",p.jsx("sub",{children:"t"})," on the way in, by the same frozen-in rule as above. From then on every piece is followed without a break."]}),p.jsxs("p",{children:["On the first pass the star is drawn into a short comet, whips round the hole and swings back out as a growing river: the spread of energies across it, about R/r",p.jsx("sub",{children:"t"}),"², gives its pieces orbital periods that differ by half or more. On the second lap the head of the river comes back round, turned by the spin and by relativity, and runs into its own tail. The collisions take the motion out of the gas and turn it into heat, the gas settles into a lopsided ring at about one and a half to two times the closest distance, and turbulence then drains the ring into the hole, lighting up the disk as it goes. While more energy is released than can shine out, the trapped light holds the ring up: it stays puffed up, about 0.3 of its radius high, and thins as the power drops below the limit. None of it escapes, unlike the far-orbit case. On the way in the gas gives up about the same share of its rest energy as the disk does, around 16% for a spin of 0.9. For a whole star that would be some 10",p.jsx("sup",{children:"14"})," Suns, far more than can shine out: radiation that strong pushes the gas away. So the light shown is capped at the ",p.jsx("strong",{children:"Eddington limit"})," of the hole, 3.3 × 10",p.jsx("sup",{children:"4"})," Suns per solar mass of the hole (about 140 billion Suns for Sagittarius A*), and the flare follows that capped light. Only star types whose orbit fits the picture are shown this way (round Sagittarius A*, the red dwarf); a larger star picked by name comes in from far away, true to size, with its time-lapse."]}),p.jsx("p",{className:"lab-note",children:"Simplifications: a real star here would be a few pixels across, so it is simulated and drawn about 24 to 32 times enlarged at its true density, which keeps the tidal radius, and so where it comes apart, unchanged, and widens the spread of its gas's orbits by the same factor; the orbit is put there by hand, not grown from a history of close encounters; once the star breaks up its pieces feel only the hole, not each other's gravity or pressure; shocks are sticky collisions between pieces; the fresh stream, far denser than the disk, passes through it unhindered, and only gas that has run into itself is slowed by the disk and by turbulence; the light is capped at the Eddington limit rather than worked out from how radiation leaks out of the gas; and the ring's thickness while the light is at that limit is set at 0.3 of its radius, not computed from a pressure equation. The other simplifications listed above apply too."}),p.jsx("h3",{className:"lab-sub",children:"When a planet comes too close"}),p.jsx("p",{children:"A planet meets a slower end. Where a body is pulled apart depends only on its density and on the hole's mass, and rock and iron are denser than a star, so a planet survives closer in. For Sagittarius A* the tidal radius is about 11 M for an Earth-like planet as a whole, 12 M for its rock mantle and 9 M for its iron core. The planet shown is on a bound, tilted orbit round the hole: a Kerr geodesic again, found by solving for the speed at the far point that gives the wanted closest approach."}),p.jsx("pre",{className:"lab-eq",children:`r_t = (3M / 4πρ)^(1/3)              tidal radius, from the density ρ alone
r_p < about 1.7 r_t                 a body without strength starts to shed its outer layers
F   = k·overlap − c·(closing speed) push between two touching pieces
dQ/dt = c·(closing speed)²          motion lost in that push: heat (tidal heating)
L   = −dE/dt · m c²                 light from the orbital energy E the gas gives up`}),p.jsx("p",{children:"The planet is a ball of a few thousand equal pieces, iron inside rock. They pull on each other (each is drawn toward the centre by the mass that lies closer in) and push each other apart where they touch, like soft balls that lose part of their relative motion as heat. That is how rubble piles and tidally disrupted comets are modelled, and it is a fair picture of a planet, whose rock is far too weak to matter against its own weight. Before the ball is used it is left to settle until gravity and pressure balance; it ends up with Earth's proportions, a core holding a third of the mass at twice the mean density. The tide is not put in by hand. Every piece follows its own geodesic, and the difference between neighbouring geodesics is the tide; the planet's own forces are worked out in its rest frame and added as a change of each piece's 4-momentum."}),p.jsxs("p",{children:["On each close pass the tide stretches the planet along the line to the hole. Material at the two ends is no longer held and leaves in ",p.jsx("strong",{children:"two tails"}),", one inside the planet's orbit and one outside it. The light rock goes first and the dense core holds out longest, as the tidal radii above say it should. What is left is kneaded by the tide, and the friction between its pieces heats it by thousands of degrees, so the planet glows brighter after every pass (the temperature is capped where rock boils). Left alone it would repeat nearly the same orbit for millions of years while gravitational waves slowly shrink it. To show its end in a few laps, its closest approach is lowered by about an eighth each time it passes its far point, and the planet and its gas are shown as a steady time-lapse, several times faster than the disk, which keeps its own pace; the readout says how much. The camera stays where you put it: zoom out to about 45 M to see the whole orbit round Sagittarius A*."]}),p.jsx("p",{children:"The gas that comes off spreads out at its speed of sound, runs into itself as relativity turns its orbit, is slowed by the disk and by turbulence, and spirals in. The orbital energy it gives up on the way becomes heat and then light: the gas glows and so do the patches of disk it hits. By the innermost stable orbit that adds up to between 6% of its rest energy m c² (no spin) and 42% (fastest spin), about 16% at a spin of 0.9. For a planet of Earth's mass swallowed over a few hours that is the output of billions of Suns, which is the power shown in the readout. Planets in front of the disk also hide it: you may catch one crossing as a dark dot before the tide has heated it."}),p.jsx("p",{className:"lab-note",children:'Simplifications: a real planet here would be far smaller than a pixel, so it is simulated and drawn several hundred times enlarged at its true density, which leaves where and how it comes apart unchanged as long as it stays small compared with its distance from the hole (its gas is drawn thinner to make up for the size); its own gravity is that of a round body, so the pull of its tails on it is left out; pressure is the push between touching pieces rather than a full equation of state, and melting and boiling appear only as a cap on the temperature; the sinking of the orbit is put in by hand and enormously sped up; and once gas has left the planet it is treated like the debris of a star, with the simplifications listed above. Planets are shown for holes from about three million to a few tens of millions of Suns: a lighter hole pulls a planet apart far outside the picture, and round a heavier one (or one that spins too slowly) no stable orbit comes close enough, so the planet falls in whole. With "any mass" selected, planet sizes are taken for ten million Suns.'})]})}];function Ci(){const{theme:o,toggle:t}=Ws(),e=Ni[0];return p.jsxs(p.Fragment,{children:[p.jsx("nav",{children:p.jsxs("div",{className:"nav-inner lab-nav",children:[p.jsx("a",{className:"brand",href:"../",children:"Naga Datha Saikiran"}),p.jsx("button",{id:"theme-toggle","aria-label":"Toggle dark mode",onClick:t,children:p.jsx("i",{className:o==="dark"?"fa-solid fa-moon":"fa-solid fa-sun"})})]})}),p.jsx("main",{className:"lab",children:p.jsxs("div",{className:"container wide",children:[p.jsxs("a",{className:"back-link",href:"../#about",children:[p.jsx("i",{className:"fa-solid fa-arrow-left"})," Back to portfolio"]}),p.jsxs("header",{className:"lab-header",children:[p.jsx("h1",{children:"Simulation"}),p.jsx("p",{children:"The real simulation behind the black hole theme on my homepage. It runs live in your browser, and the equations are below."})]}),p.jsxs("h2",{className:"lab-sim-title",children:[p.jsx("i",{className:e.icon})," ",e.title]}),p.jsx("p",{className:"lab-tagline",children:e.tagline}),p.jsx(Li,{}),p.jsxs("section",{className:"lab-physics",children:[p.jsx("h2",{className:"section-title",children:"The physics"}),e.physics]})]})})]})}$s(document.getElementById("root")).render(p.jsx(B.StrictMode,{children:p.jsx(Ci,{})}));
