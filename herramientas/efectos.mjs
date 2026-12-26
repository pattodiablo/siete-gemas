// Fabrica los efectos de sonido de public/fx/ con modelos físicos sencillos: vidrio, cuerda, coro, papel, golpe y sala.
// No usa grabaciones ajenas: todo sale de este archivo. Necesita ffmpeg.   Uso: node herramientas/efectos.mjs [nombre…]
import {spawnSync} from 'node:child_process';
import {mkdirSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const SR=44100,PI2=Math.PI*2,FUERA=fileURLToPath(new URL('../public/fx/',import.meta.url));mkdirSync(FUERA,{recursive:true});
let sem=1;const az=()=>{sem=(sem+0x6D2B79F5)|0;let t=Math.imul(sem^sem>>>15,1|sem);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const entre=(a,b)=>a+az()*(b-a),ruido=()=>az()*2-1,db=x=>10**(x/20),semi=n=>2**(n/12);

// pista estéreo
const pista=d=>({L:new Float64Array(d*SR|0),R:new Float64Array(d*SR|0)});
const pan=p=>[Math.cos((p+1)*Math.PI/4),Math.sin((p+1)*Math.PI/4)];
// curva por tramos [[t,v],…]
const curva=(P,exp)=>{let i=0;return t=>{while(i<P.length-2&&t>=P[i+1][0])i++;while(i>0&&t<P[i][0])i--;const[a,x]=P[i],[b,y]=P[i+1]||P[i],u=b>a?Math.min(1,Math.max(0,(t-a)/(b-a))):1;return exp?x*(y/x)**u:x+(y-x)*u}};

// modos resonantes: cada parcial es un par desafinado (así late, como un cristal de verdad) con su propio lugar en el estéreo
const VIDRIO=[[1,1,1],[2.003,.22,.7],[2.76,.36,.55],[4.07,.12,.36],[5.42,.17,.27],[8.93,.07,.13]];
const MADERA=[[1,1,.075],[2.31,.55,.045],[3.87,.32,.03],[6.2,.16,.018]];
function modos(p,t0,f,M,{v=.3,dur=1,a=.002,lugar=0,ancho=.5,des=.0014}={}){
 for(const[r,am,d]of M){const fr=f*r*(1+ruido()*.002);if(fr>15000)continue;
  for(const s of[-1,1]){const w=PI2*fr*(1+s*des*entre(.6,1.4))/SR,ph=az()*PI2,[gl,gr]=pan(Math.max(-1,Math.min(1,lugar+s*ancho))),T=d*dur,n0=t0*SR|0,n=Math.min(p.L.length-n0,T*7*SR|0);
   for(let i=0;i<n;i++){const t=i/SR,e=v*am*.5*Math.exp(-t/T)*Math.min(1,t/a),x=Math.sin(w*i+ph)*e;p.L[n0+i]+=x*gl;p.R[n0+i]+=x*gr}}}}

// ruido con filtro móvil (pasabanda, pasabajos o pasaaltos); los dos canales son distintos para que suene ancho
function aire(p,t0,d,f,env,{v=.3,q=.8,tipo='b',grano=0,ancho=1}={}){
 const fc=Array.isArray(f)?curva(f,true):()=>f,en=curva(env),n0=t0*SR|0,n=Math.min(d*SR|0,p.L.length-n0),st=[[0,0],[0,0]];let gr=0,gv=1;
 for(let i=0;i<n;i++){const t=i/SR,g=Math.tan(Math.PI*Math.min(16000,fc(t))/SR),k=1/q,a1=1/(1+g*(g+k)),e=en(t)*v,c=ruido();
  if(grano&&--gr<=0){gr=SR/(grano*entre(.5,1.8));gv=entre(.15,1)}
  for(const ch of[0,1]){const s=st[ch],x=ch?c*(1-ancho)+ruido()*ancho:c,v3=x-s[1],b=a1*(s[0]+g*v3),l=s[1]+g*b;s[0]=2*b-s[0];s[1]=2*l-s[1];
   const y=(tipo==='b'?b*k:tipo==='l'?l:x-k*b-l)*e*(grano?gv:1);(ch?p.R:p.L)[n0+i]+=y}}}

// golpe grave: el tono cae y se satura para que también se oiga en el parlante de un celular
function golpe(p,t0,f1,f2,d,{v=.5,sat=2,cae=.04,a=.002}={}){let ph=0;const n0=t0*SR|0,n=Math.min(d*6*SR|0,p.L.length-n0);
 for(let i=0;i<n;i++){const t=i/SR;ph+=PI2*(f2+(f1-f2)*Math.exp(-t/cae))/SR;const x=Math.tanh(Math.sin(ph)*sat*Math.exp(-t/d/1.6)+.18*Math.exp(-t/d))-Math.tanh(.18*Math.exp(-t/d)),y=x*v*Math.exp(-t/d)*Math.min(1,t/a);p.L[n0+i]+=y;p.R[n0+i]+=y}}

// cuerda pulsada (Karplus-Strong): suena a arpa o laúd
function cuerda(p,t0,f,{v=.3,dur=1.2,brillo=.5,lugar=0}={}){
 const N=SR/f-(1-brillo)*.5,L=Math.ceil(N)+2,b=new Float64Array(L),n0=t0*SR|0,[gl,gr]=pan(lugar),g=10**(-3/(f*dur)),h=.5+brillo*.5;let lp=0;
 const ex=new Float64Array(L);for(let i=0;i<L;i++){lp+=(ruido()-lp)*(.18+brillo*.5);ex[i]=lp}const pk=Math.max(1,L*.21|0);for(let i=0;i<L;i++)b[i]=ex[i]-ex[(i-pk+L)%L];
 let w=0,z=0,dc=0;const ni=Math.floor(N),fr=N-ni,n=Math.min(dur*1.3*SR|0,p.L.length-n0);
 for(let i=0;i<n;i++){const y0=b[(w-ni+L)%L],y1=b[(w-ni-1+L)%L],y=y0*(1-fr)+y1*fr,s=(y*h+z*(1-h))*g;z=y;b[w]=s;w=(w+1)%L;dc+=(s-dc)*.002;const o=(s-dc)*v*2.2*Math.min(1,i/40)*Math.min(1,(n-i)/2000);p.L[n0+i]+=o*gl;p.R[n0+i]+=o*gr}}

// coro: varias gargantas ligeramente desafinadas, con vibrato propio, pasadas por las resonancias de una vocal
const A_=[[720,1,9],[1120,.55,11],[2550,.22,14]],U_=[[320,1,7],[760,.3,10],[2300,.05,14]];
function coro(p,t0,d,f,env,{v=.2,vocal=A_,voces=6,des=.006,desliza=1}={}){
 const n0=t0*SR|0,n=Math.min(d*SR|0,p.L.length-n0),fil=vocal.map(([q,a,k])=>[PI2*q/SR,a,k]);
 for(let j=0;j<voces;j++){const en=curva(env),x=new Float64Array(n),fj=f*(1+ruido()*des),vv=entre(4.4,5.8),vp=az()*PI2,[gl,gr]=pan(-.85+1.7*j/Math.max(1,voces-1));let ph=az(),der=0;
  for(let i=0;i<n;i++){const t=i/SR;der+=(ruido()*.012-der)*.0006;const fi=fj*desliza**(t/d)*(1+.0045*Math.sin(PI2*vv*t+vp)+der),dt=fi/SR;ph+=dt;if(ph>=1)ph-=1;
   let s=2*ph-1;if(ph<dt){const u=ph/dt;s-=u+u-u*u-1}else if(ph>1-dt){const u=(ph-1)/dt;s-=u*u+u+u+1}x[i]=(s+ruido()*.09)*en(t)}
  for(const[w,a,k]of fil){const al=Math.sin(w)/(2*k/2.2),a0=1+al,c=-2*Math.cos(w)/a0,e=(1-al)/a0,b0=al/a0;let x1=0,x2=0,y1=0,y2=0;
   for(let i=0;i<n;i++){const y=b0*(x[i]-x2)-c*y1-e*y2;x2=x1;x1=x[i];y2=y1;y1=y;const o=y*a*v/Math.sqrt(voces);p.L[n0+i]+=o*gl;p.R[n0+i]+=o*gr}}}}

// astillas: lluvia de pedacitos resonantes, cada vez más separados
function astillas(p,t0,d,n,f1,f2,{v=.12,dur=.05,M=[[1,1,1],[2.71,.5,.6],[4.6,.25,.4]],pot=2.2}={}){for(let i=0;i<n;i++){const u=(i+az())/n,t=t0+d*u**pot;modos(p,t,f1*(f2/f1)**az(),M,{v:v*entre(.3,1)*(1-u*.75),dur:dur*entre(.5,2),a:.0006,lugar:ruido()*.8,ancho:.12})}}

// sala de piedra: ocho retardos cruzados que pierden brillo en cada vuelta
function sala(p,{mezcla=.25,cola=1.4,brillo=.45,pre=.012}={}){
 const T=[1423,1637,1811,2017,2239,2467,2707,2953],B=T.map(n=>new Float64Array(n)),I=T.map(()=>0),Z=T.map(()=>0),G=T.map(n=>10**(-3*n/SR/cola)),N=p.L.length,P=pre*SR|0,oL=new Float64Array(N),oR=new Float64Array(N);
 for(let i=0;i<N;i++){const xl=i>=P?p.L[i-P]:0,xr=i>=P?p.R[i-P]:0,o=[];let s=0;for(let k=0;k<8;k++){const y=B[k][I[k]];Z[k]+=(y-Z[k])*brillo;o[k]=Z[k]*G[k];s+=o[k]}s*=.25;
  for(let k=0;k<8;k++){B[k][I[k]]=(k%2?xr:xl)*.5+o[k]-s;I[k]=(I[k]+1)%T[k]}oL[i]=o[0]-o[2]+o[4]-o[6]+.4*o[1];oR[i]=o[1]-o[3]+o[5]-o[7]+.4*o[0]}
 for(let i=0;i<N;i++){p.L[i]+=oL[i]*mezcla;p.R[i]+=oR[i]*mezcla}return p}

// acabado: quita retumbe y filo, ajusta el pico, recorta el silencio final
function acaba(p,pico,{alto=38,filo=11000}={}){let mx=0;
 for(const c of[p.L,p.R]){const kh=1-Math.exp(-PI2*alto/SR),kl=1-Math.exp(-PI2*filo/SR);let h=0,l=0;for(let i=0;i<c.length;i++){h+=(c[i]-h)*kh;l+=(c[i]-h-l)*kl;c[i]=l;mx=Math.max(mx,Math.abs(l))}}
 let fin=0;for(const c of[p.L,p.R])for(let i=0;i<c.length;i++){const x=c[i]/mx*1.25;c[i]=Math.tanh(x)/Math.tanh(1.25)*pico;if(Math.abs(c[i])>pico*.004)fin=Math.max(fin,i)}
 const n=Math.min(p.L.length,fin+2000),b=new Float32Array(n*2),e=Math.min(n,.12*SR|0);for(let i=0;i<n;i++){const g=Math.min(1,(n-i)/e)**2;b[i*2]=p.L[i]*g;b[i*2+1]=p.R[i]*g}return b}

const G3=196,ESC=[0,2,4,7,9,12,14];
const HAZ={
 // un nudillo sobre la mesa de madera
 toque:[3,i=>{const p=pista(.6);modos(p,0,[172,158,186][i],MADERA,{v:.6,a:.0008,ancho:.15});golpe(p,0,120,72,.05,{v:.4,sat:1.4});aire(p,0,.03,1900,[[0,1],[.004,.5],[.03,0]],{v:.55,tipo:'l'});return acaba(sala(p,{mezcla:.12,cola:.5}),.42)}],
 // carta que se desliza sobre el paño y se posa
 carta:[4,i=>{const d=.2+i*.02,p=pista(.6);aire(p,0,d,[[0,1500],[d*.6,3600+i*250],[d,2600]],[[0,0],[.03,.7],[d*.55,1],[d*.85,.35],[d,0]],{v:.5,q:.6,grano:420,ancho:.6});aire(p,0,d,700,[[0,0],[d*.4,1],[d,0]],{v:.16,grano:160});
  aire(p,d*.86,.05,1300,[[0,0],[.002,1],[.012,.4],[.05,0]],{v:.55,tipo:'l'});modos(p,d*.86,210,MADERA,{v:.1,dur:.7});return acaba(sala(p,{mezcla:.08,cola:.4}),.3,{alto:120,filo:8500})}],
 // el cartón se dobla y cae con un chasquido
 vira:[3,i=>{const p=pista(.6),t=.1+i*.008;aire(p,0,.04,[[0,3600],[.04,2200]],[[0,0],[.001,1],[.01,.3],[.04,0]],{v:.5,q:.8});aire(p,.015,t,[[0,900],[t,2600]],[[0,0],[t*.6,.5],[t,.2]],{v:.3,grano:300});
  aire(p,t,.05,[[0,2700],[.05,1300]],[[0,0],[.0012,1],[.012,.35],[.05,0]],{v:.9,q:.7});modos(p,t,240+i*15,MADERA,{v:.3,dur:.6});return acaba(sala(p,{mezcla:.1,cola:.45}),.36,{alto:110,filo:9000})}],
 // una carta suelta del barajado
 tic:[5,i=>{const p=pista(.16);aire(p,0,.03,[[0,2300+i*320],[.03,1500]],[[0,0],[.0008,1],[.006,.4],[.03,0]],{v:.7,q:.9});modos(p,0,410+i*37,MADERA,{v:.13,dur:.3});return acaba(sala(p,{mezcla:.06,cola:.25}),.2,{alto:160,filo:8000})}],
 // siete copas de cristal, una por gema; cada una deja más destellos que la anterior
 gema:[7,k=>{const f=G3*2*semi(ESC[k]),p=pista(3);aire(p,0,.02,4200,[[0,0],[.001,1],[.02,0]],{v:.05});modos(p,0,f,VIDRIO,{v:.5,dur:.62,a:.003});modos(p,0,f/2,[[1,1,1],[2,.2,.5]],{v:.2,dur:.45,a:.012});
  for(let i=0;i<3+k;i++)modos(p,.07+i*.055+entre(0,.02),G3*8*semi(ESC[(i*3+k)%7]),[[1,1,1],[2.76,.25,.5]],{v:.045,dur:.16,lugar:ruido()*.8});
  if(k>2)coro(p,0,1.3,f/2,[[0,0],[.18,1],[.5,.7],[1.3,0]],{v:.05*(k-2),vocal:U_});return acaba(sala(p,{mezcla:.42,cola:1.7}),.34,{alto:90,filo:9500})}],
 // +3: tres notas de arpa con una gota de cristal
 mas:[1,()=>{const p=pista(2.4);[7,12,16].forEach((n,i)=>{cuerda(p,i*.085,G3*semi(n+5),{v:.34,dur:1.3,brillo:.45,lugar:-.4+i*.4});modos(p,i*.085,G3*2*semi(n+5),VIDRIO,{v:.1,dur:.28,lugar:-.4+i*.4})});return acaba(sala(p,{mezcla:.32,cola:1.2}),.36,{alto:90,filo:9000})}],
 // corazón: arpa lenta, coro cálido y un latido debajo
 vida:[1,()=>{const p=pista(3);[0,4,7,12].forEach((n,i)=>cuerda(p,i*.09,G3*semi(n),{v:.3,dur:1.8,brillo:.3,lugar:-.5+i*.33}));[0,7,16].forEach(n=>coro(p,.03,1.9,G3*semi(n),[[0,0],[.35,1],[.8,.8],[1.9,0]],{v:.17,vocal:n?A_:U_}));golpe(p,0,105,62,.12,{v:.22,a:.008});modos(p,.36,G3*4,VIDRIO,{v:.09,dur:.5});return acaba(sala(p,{mezcla:.38,cola:1.7}),.38,{alto:60,filo:8000})}],
 // ×2: la misma frase dos veces, la segunda una octava arriba y con cristal
 doble:[1,()=>{const p=pista(2.8);aire(p,0,.5,[[0,500],[.42,3800],[.5,3000]],[[0,0],[.38,1],[.5,0]],{v:.16,q:.7});[0,7,12,16].forEach((n,i)=>{for(const o of[0,1])cuerda(p,i*.05+o*.24,G3*semi(n+12*o),{v:.32,dur:1.4,brillo:.4+o*.2,lugar:(o?1:-1)*(.15+i*.15)})});
  modos(p,.42,G3*4,VIDRIO,{v:.3,dur:.6});modos(p,.42,G3*6,VIDRIO,{v:.14,dur:.45,lugar:.4});golpe(p,.42,140,98,.14,{v:.25});return acaba(sala(p,{mezcla:.34,cola:1.5}),.42,{alto:70,filo:9500})}],
 // eclipse: gong enorme que florece y un coro oscuro que se hunde
 eclipse:[1,()=>{const p=pista(4);golpe(p,0,120,58,.3,{v:.45,a:.004});for(let i=0;i<26;i++){const r=1+i*.39+ruido()*.12;modos(p,0,73.4*r,[[1,1,1]],{v:.34/(1+i*.16),dur:1.3/(1+i*.13),a:.004+i*.011,ancho:.6,des:.003})}
  [0,3,6].forEach(n=>coro(p,.05,2.6,110*semi(n),[[0,0],[.5,1],[1.3,.7],[2.6,0]],{v:.17,vocal:U_,desliza:.9,voces:5}));aire(p,0,1.8,[[0,2600],[1.8,170]],[[0,0],[.05,1],[.5,.5],[1.8,0]],{v:.16,q:.6});return acaba(sala(p,{mezcla:.45,cola:2.4,brillo:.35}),.55,{filo:7000})}],
 // latido: pum-pum de pecho
 late:[2,i=>{const p=pista(.75),t=.17;golpe(p,0,118-i*6,54,.075,{v:.7,sat:2.6,cae:.022,a:.004});aire(p,0,.09,260,[[0,0],[.006,1],[.09,0]],{v:.7,tipo:'l'});golpe(p,t,96,48,.09,{v:.48,sat:2.2,cae:.025,a:.005});aire(p,t,.09,200,[[0,0],[.008,1],[.09,0]],{v:.5,tipo:'l'});return acaba(sala(p,{mezcla:.12,cola:.6,brillo:.2}),.62,{alto:34,filo:2400})}],
 // perder: las gemas se quiebran, cae un golpe y el coro se desploma
 pierde:[1,()=>{const p=pista(3.2);aire(p,0,.35,[[0,5200],[.35,1800]],[[0,0],[.001,1],[.03,.35],[.35,0]],{v:.5,tipo:'h',q:.7});astillas(p,0,.09,26,1500,6500,{v:.32,dur:.06,pot:1});astillas(p,.05,1.3,60,1900,7500,{v:.15,dur:.045,pot:1.9});
  golpe(p,.01,150,44,.32,{v:.75,sat:2.6,cae:.06});[0,1,6].forEach(n=>coro(p,.05,1.7,147*semi(n),[[0,0],[.08,1],[.7,.7],[1.7,0]],{v:.26,desliza:.48,des:.014}));aire(p,.05,1.4,[[0,900],[1.4,110]],[[0,0],[.1,1],[1.4,0]],{v:.35,q:.6});return acaba(sala(p,{mezcla:.36,cola:1.9,brillo:.4}),.62,{filo:8500})}],
 // el ataque se carga: energía que sube hasta 0,62 s y sale disparada
 carga:[1,()=>{const p=pista(2.2),t=.62;aire(p,0,t+.06,[[0,260],[t,3400]],[[0,0],[.3,.35],[t,1],[t+.06,0]],{v:.4,q:1.1});aire(p,0,t,[[0,90],[t,420]],[[0,0],[t,1]],{v:.5,q:1.4});for(let i=0;i<26;i++){const u=(i/26)**.65;modos(p,u*t,G3*2*semi(ESC[i%7]+(u>.6?12:0)),[[1,1,1],[2.76,.3,.5]],{v:.05+.1*u,dur:.1,a:.006,lugar:Math.sin(i*2.1)*.8})}
  coro(p,0,t+.1,98,[[0,0],[t,1],[t+.1,0]],{v:.3,desliza:2.02});aire(p,t,.55,[[0,3800],[.2,1500],[.55,500]],[[0,0],[.015,1],[.2,.4],[.55,0]],{v:.5,q:.7});golpe(p,t,130,70,.1,{v:.35});return acaba(sala(p,{mezcla:.26,cola:1}),.46,{filo:8500})}],
 // el golpe llega al ser: retumbe, piedra que cruje y escombros
 impacto:[2,i=>{const p=pista(2.6);golpe(p,0,190-i*20,43+i*3,.34,{v:.95,sat:3.2,cae:.045});aire(p,0,.5,[[0,2800],[.08,900],[.5,140]],[[0,0],[.0015,1],[.05,.55],[.5,0]],{v:.95,tipo:'l',q:.8});aire(p,0,.05,2300,[[0,0],[.001,1],[.05,0]],{v:.5,q:.6});
  astillas(p,.03,1,34,260,1500,{v:.2,dur:.022,M:MADERA.map(([r,a,d])=>[r,a,d*13]),pot:1.8});aire(p,.06,1.1,[[0,600],[1.1,180]],[[0,0],[.05,1],[1.1,0]],{v:.3,grano:45,q:.7});return acaba(sala(p,{mezcla:.34,cola:1.5,brillo:.35}),.8,{filo:7500})}],
 // siete gemas: glissando de arpa, coro mayor y campanas
 siete:[1,()=>{const p=pista(4.4),N=[0,2,4,7,9,12,14,16,19,21,24,26,28,31];N.forEach((n,i)=>cuerda(p,i*.042,G3*semi(n),{v:.24,dur:1.7,brillo:.5,lugar:-.7+i*.1}));const t=.6;[0,7,12,16,19].forEach((n,i)=>coro(p,.12,3,G3*semi(n),[[0,0],[.5,1],[1.4,.85],[3,0]],{v:.15,voces:5}));coro(p,.12,3,G3/2,[[0,0],[.5,1],[1.4,.8],[3,0]],{v:.2,vocal:U_,voces:4});
  golpe(p,t,130,49,.32,{v:.45});[0,4,7,12,16,19,24].forEach((n,i)=>modos(p,t+i*.075,G3*4*semi(n)/(n>12?2:1),VIDRIO,{v:.16,dur:.75,lugar:Math.sin(i*2)*.7}));return acaba(sala(p,{mezcla:.42,cola:2.3}),.55,{alto:45,filo:9500})}],
 // el ser se deshace en ceniza
 disuelve:[1,()=>{const p=pista(2.8);aire(p,0,1.7,[[0,3400],[1.7,420]],[[0,0],[.25,1],[1,.7],[1.7,0]],{v:.4,q:.6,grano:70});aire(p,0,1.6,[[0,500],[1.6,160]],[[0,0],[.4,1],[1.6,0]],{v:.35,q:.8});for(let i=0;i<34;i++){const u=i/34;modos(p,.05+u*1.35,G3*8*semi(-ESC[i%7]-u*22),[[1,1,1],[2.76,.3,.5]],{v:.07*(1-u*.4),dur:.13,a:.004,lugar:ruido()*.9})}coro(p,.1,1.7,196,[[0,0],[.4,1],[1.7,0]],{v:.1,vocal:U_,desliza:.5});return acaba(sala(p,{mezcla:.4,cola:1.6}),.36,{filo:8500})}],
 // las cartas giran en el aire: aleteo que se acelera durante 1,1 s
 remolino:[1,()=>{const p=pista(1.7),d=1.1;let t=0;while(t<d){const u=t/d;aire(p,t,.05,[[0,1300+1500*u],[.05,900+900*u]],[[0,0],[.008,1],[.05,0]],{v:.22+.45*u,q:.7,ancho:.8});t+=1/(9+30*u)}aire(p,0,d+.05,[[0,240],[d,2100]],[[0,0],[d,1],[d+.05,0]],{v:.38,q:.9});coro(p,0,d+.08,98,[[0,0],[d,1],[d+.08,0]],{v:.18,vocal:U_,desliza:2});return acaba(sala(p,{mezcla:.24,cola:.8}),.36,{filo:8500})}],
 // chasquido de los dedos del guantelete: roce, golpe seco de metal y un eco enorme
 chasquido:[1,()=>{const p=pista(2.8),t=.05;aire(p,0,t,[[0,1500],[t,4200]],[[0,0],[t*.8,1],[t,0]],{v:.3,grano:500});aire(p,t,.05,[[0,3000],[.05,1500]],[[0,0],[.0008,1],[.009,.35],[.05,0]],{v:1.1,q:.8});modos(p,t,620,MADERA,{v:.55,dur:.5,a:.0005});modos(p,t,1870,[[1,1,1],[1.51,.6,.7],[2.63,.4,.5]],{v:.16,dur:.16,a:.0006});golpe(p,t,170,60,.09,{v:.55});
  modos(p,t,G3*4,VIDRIO,{v:.1,dur:.7,a:.01});return acaba(sala(p,{mezcla:.5,cola:2.2,brillo:.5}),.72,{alto:50,filo:10000})}],
 // el planeta: 0,95 s de crujidos que crecen y el estallido, con escombros que se alejan
 estalla:[1,()=>{const p=pista(5.2),t=.95;aire(p,0,t,[[0,90],[t,520]],[[0,0],[t,1]],{v:.6,q:1.1,grano:60});for(let i=0;i<30;i++){const u=(i/30)**.55;modos(p,u*t,entre(180,900),MADERA,{v:.1+.3*u,dur:.8,lugar:ruido()*.7})}coro(p,0,t+.05,98,[[0,0],[t,1],[t+.05,0]],{v:.3,desliza:2.4});
  golpe(p,t,210,34,.75,{v:1.1,sat:3.4,cae:.09});golpe(p,t+.12,120,30,.9,{v:.6,sat:3,cae:.12});aire(p,t,2.4,[[0,5200],[.12,1500],[2.4,90]],[[0,0],[.002,1],[.15,.6],[.8,.28],[2.4,0]],{v:1.1,tipo:'l',q:.7});aire(p,t,.07,2600,[[0,0],[.001,1],[.07,0]],{v:.7,q:.6});
  astillas(p,t+.03,2.6,90,240,2400,{v:.24,dur:.03,M:MADERA.map(([r,a,d])=>[r,a,d*13]),pot:1.7});astillas(p,t+.05,2.2,50,1900,6500,{v:.09,dur:.07,pot:1.8});[0,7,12,16].forEach(n=>coro(p,t+.25,2.6,G3*semi(n),[[0,0],[.7,1],[1.4,.7],[2.6,0]],{v:.11,voces:4}));
  return acaba(sala(p,{mezcla:.42,cola:2.6,brillo:.4}),.86,{alto:32,filo:8500})}],
 // el guantelete se parte: 0,6 s de crujidos de metal, el quiebre y las piezas que caen tintineando
 quiebra:[1,()=>{const p=pista(3.6),t=.6,HIERRO=[[1,1,1],[1.51,.6,.7],[2.63,.45,.5],[4.1,.25,.3]];for(let i=0;i<16;i++){const u=(i/16)**.6;modos(p,u*t,entre(260,1100),HIERRO,{v:.08+.2*u,dur:.05,a:.0006,lugar:ruido()*.6});aire(p,u*t,.03,2400,[[0,0],[.001,1],[.03,0]],{v:.12+.25*u})}aire(p,0,t,[[0,140],[t,700]],[[0,0],[t,1]],{v:.3,q:1.2,grano:80});
  golpe(p,t,170,46,.28,{v:.8,sat:2.8,cae:.05});aire(p,t,.3,[[0,4200],[.3,900]],[[0,0],[.001,1],[.04,.4],[.3,0]],{v:.7,q:.7});astillas(p,t,.12,14,320,1500,{v:.3,dur:.13,M:HIERRO,pot:1});astillas(p,t+.1,1.5,30,420,2600,{v:.17,dur:.11,M:HIERRO,pot:1.3});
  for(let i=0;i<7;i++)modos(p,t+.25+i*.13+entre(0,.05),G3*8*semi(-ESC[i]),VIDRIO,{v:.06,dur:.2,lugar:ruido()*.8});golpe(p,t+.95,110,50,.16,{v:.4,sat:2});return acaba(sala(p,{mezcla:.3,cola:1.5,brillo:.4}),.62,{alto:40,filo:8500})}],
};

const pide=process.argv.slice(2);let total=0;
for(const[k,[n,f]]of Object.entries(HAZ)){if(pide.length&&!pide.includes(k))continue;
 for(let i=0;i<n;i++){sem=[...k].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7)+i*977;const b=f(i),out=`${FUERA}${k}${i+1}.mp3`;
  const r=spawnSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',SR,'-ac','2','-i','-','-codec:a','libmp3lame','-q:a','5',out],{input:Buffer.from(b.buffer)});if(r.status)throw Error(String(r.stderr||r.error));
  const pk=b.reduce((m,x)=>Math.max(m,Math.abs(x)),0),kb=statSync(out).size/1024;total+=kb;console.log(`${k+(i+1)}`.padEnd(12),(b.length/2/SR).toFixed(2)+' s','pico',pk.toFixed(2),kb.toFixed(1)+' KB')}}
console.log('total',total.toFixed(0),'KB');
