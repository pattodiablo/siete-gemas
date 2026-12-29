import '@fontsource/grenze-gotisch/600.css';
import '@fontsource/grenze-gotisch/700.css';
import '@fontsource/alegreya-sans/500.css';
import '@fontsource/alegreya-sans/700.css';
import '@fontsource/alegreya-sans/800.css';
import './estilo.css';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SON,cargaFx,conecta} from './efectos.js';
import {REGLA,TEXTOS,ICONO,creaPlaneta,creaMomento,sitio,tinte} from './chasquido.js';
import {creaDerrota} from './derrota.js';
import {VILLANOS,creaTarjetas,cuantas} from './tarjetas.js';
// archivos de public/, con ruta relativa para que funcione en itch.io o en cualquier subcarpeta
const A=import.meta.env.BASE_URL;
const $=i=>document.getElementById(i),calma=matchMedia('(prefers-reduced-motion:reduce)').matches;
// ---------- pantalla de carga (vive en index.html): cada séptimo de la carga enciende una gema del guantelete
const carga=(()=>{const c=$('carga'),g=c.querySelectorAll('g'),hecho={mano:0,arte:0,fin:0},peso={mano:3,arte:2,fin:1};let n=0,mal=false,corre=false,avisa;
 const llena=new Promise(r=>avisa=r),meta=()=>1+Math.floor(Object.keys(peso).reduce((s,k)=>s+peso[k]*hecho[k],0)+1e-6);   // la primera es por el código, que ya llegó
 const sigue=()=>{if(mal||n>=meta()){corre=false;return}corre=true;g[n++].classList.add('si');c.style.setProperty('--p',n/7);c.setAttribute('aria-valuenow',n);if(n===7)setTimeout(avisa,280);else setTimeout(sigue,95)};
 const va=(k,v)=>{hecho[k]=Math.max(hecho[k],Math.min(1,v));if(!corre)sigue()};sigue();
 return{va,falla(t){mal=true;c.classList.add('mal');$('aviso').textContent=t},
  async cierra(){va('fin',1);await llena;c.classList.add('lista');await new Promise(r=>setTimeout(r,180));c.classList.add('fuera');setTimeout(()=>c.remove(),650)}}})();

const COL=[0xff2a48,0x3f8cff,0x2fe06a,0xff6410,0xb04dff,0x5fe6ff,0xffe04a].map(c=>new T.Color(c));
const R=new T.WebGLRenderer({canvas:$('c'),alpha:true,antialias:true});
R.toneMapping=T.NoToneMapping;
const S=new T.Scene(),cam=new T.PerspectiveCamera(30,756/1344,.1,60);cam.position.z=5/Math.tan(Math.PI/12);

// ---------- encuadre: qué trozo de la ilustración (en sus píxeles) se ve en esta pantalla
// El mundo no cambia nunca: solo se mueve la ventana. Vertical muestra la escena entera; horizontal recorta
// al ser y la mesa, pone las siete cartas en una fila y achica la mano para que quepa debajo, con el corte
// de la muñeca fuera de la pantalla.
const ENC={x:0,y:0,w:756,h:1344,ancho:false,mano:{x:0,y:0,s:.9}};
function encuadra(W,H){
 const a=W/H,E=ENC;E.ancho=a>1.1;
 if(E.ancho){E.h=1050;E.w=E.h*a;E.y=70}
 else{E.w=Math.max(720,1344*a);E.h=E.w/a;E.y=1344-E.h}   // en móviles alargados crece el cielo
 E.x=378-E.w/2;
 E.mano=E.ancho?{x:.1,y:.17,s:.6}:{x:0,y:0,s:.9};
 cam.setViewOffset(756,1344,E.x,E.y,E.w,E.h)}

// ---------- luz: sol lateral con sombras para dar volumen, y bordes turquesa y violeta
const dir=(c,i,x,y,z)=>{const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);S.add(l)};
S.add(new T.HemisphereLight(0xbfb4d8,0x2a1c30,.75));
const sol=new T.DirectionalLight(0xfff0dc,3.9);sol.position.set(-4.5,4.5,6);sol.target.position.set(0,-3.2,0);S.add(sol,sol.target);
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;sol.castShadow=true;sol.shadow.mapSize.set(1024,1024);sol.shadow.bias=-.002;sol.shadow.normalBias=.03;sol.shadow.radius=4;
Object.assign(sol.shadow.camera,{left:-3,right:3,top:3.2,bottom:-3.2,near:1,far:16});sol.shadow.camera.updateProjectionMatrix();
dir(0x40e0d0,1.6,-7,0,-2.5);dir(0xb060ff,2.4,7,1,-2);
const luz=new T.PointLight(0xffffff,0,8,1.6);S.add(luz);

// ---------- texturas de brillo
const radial=(stops)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([a,b])=>r.addColorStop(a,b));g.fillStyle=r;g.fillRect(0,0,128,128);return new T.CanvasTexture(c)};
const halo=radial([[0,'rgba(255,255,255,.9)'],[.18,'rgba(255,255,255,.38)'],[.5,'rgba(255,255,255,.1)'],[1,'rgba(255,255,255,0)']]);
const sombraT=radial([[0,'rgba(8,4,14,.75)'],[.5,'rgba(8,4,14,.45)'],[1,'rgba(8,4,14,0)']]);
const sprite=(m,o={})=>{const s=new T.Sprite(new T.SpriteMaterial({map:m,transparent:true,depthWrite:false,...o}));S.add(s);return s};
const ADD={blending:T.AdditiveBlending};
const sombra=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:sombraT,transparent:true,depthWrite:false,depthTest:false,opacity:.8}));sombra.position.set(.35,-3.6,-1.4);sombra.renderOrder=-5;S.add(sombra);
const estallido=sprite(halo,{...ADD,opacity:0,depthTest:false});
const onda=new T.Mesh(new T.RingGeometry(.86,1,48),new T.MeshBasicMaterial({color:0x8ff4ff,transparent:true,opacity:0,depthWrite:false,...ADD}));S.add(onda);

// ---------- partículas
const NP=140,pp=new Float32Array(NP*3),pc=new Float32Array(NP*3),pv=[],pg=new T.BufferGeometry();
for(let i=0;i<NP;i++)pv.push({v:new T.Vector3,t:0,c:COL[0]});
pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
const puntos=new T.Points(pg,new T.PointsMaterial({size:.2,map:halo,vertexColors:true,transparent:true,depthWrite:false,...ADD}));puntos.frustumCulled=false;S.add(puntos);
let pi=0;const chispas=(p,c,n,f)=>{for(let k=0;k<n;k++){const i=pi++%NP,q=pv[i];q.t=1;q.c=c;q.v.set(Math.random()-.5,Math.random()-.3,Math.random()*.6).normalize().multiplyScalar(f*(.4+Math.random()));p.toArray(pp,i*3)}};

// ---------- rayos entre gemas
const SEG=9,rayos=[];
for(let i=0;i<6;i++){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(SEG*6),3));const ix=[];for(let k=0;k<SEG-1;k++){const a=k*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}g.setIndex(ix);
 const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xc8f6ff,transparent:true,opacity:0,side:T.DoubleSide,depthTest:false,depthWrite:false,...ADD}));m.frustumCulled=false;m.renderOrder=5;S.add(m);rayos.push({m,t:0})}
const PAR=[[0,1],[1,2],[2,4],[4,3],[3,5],[3,6]];
function rayo(r,a,b){const p=r.m.geometry.attributes.position,d=b.clone().sub(a),n=new T.Vector3(-d.y,d.x,0).normalize();
 for(let k=0;k<SEG;k++){const u=k/(SEG-1),j=(k&&k<SEG-1)?(Math.random()-.5)*.26:0,w=.022*(1-Math.abs(u-.5));const q=a.clone().addScaledVector(d,u).addScaledVector(n,j);p.setXYZ(k*2,q.x+n.x*w,q.y+n.y*w,q.z+.08);p.setXYZ(k*2+1,q.x-n.x*w,q.y-n.y*w,q.z+.08)}p.needsUpdate=true}

// ---------- poses (cada valor es un resorte)
// i,m,a,n: curva de índice, medio, anular y meñique · pu: pulgar · sp: separación · rx,ry,rz: muñeca · x,y,z: posición
const LIBRE={i:.12,m:.17,a:.23,n:.28,pu:.18,sp:.025,rx:-.1,ry:.3,rz:0,x:0,y:0,z:0};
const PUNO={i:1,m:1,a:1,n:1,pu:1,sp:-.02,rx:.08,ry:.24,rz:0,x:0,y:.18,z:.2};
const ABIERTA={i:-.05,m:-.05,a:-.05,n:-.05,pu:-.5,sp:.08,rx:.0,ry:.16,rz:0,x:0,y:.12,z:.5};
const act={...LIBRE},vel={},meta={...LIBRE};for(const k in act)vel[k]=0;
let rig=120,amo=15;const pose=(p,r=120,a=15)=>{Object.assign(meta,LIBRE,p);rig=r;amo=a};

// ---------- estado y línea de tiempo
let luces=0,cola=[],reloj=0,sacudida=0,girando=false;
const brillo=COL.map((_,i)=>({v:0,m:0,pulso:0}));
const en=(t,f)=>cola.push({t:reloj+t,f});
const texto=()=>{};
const poner=n=>{luces=n;brillo.forEach((b,i)=>b.m=i<n?1:0);texto()};
const flash=(c,o)=>{if(calma)return;$('flash').style.background=c;fl=o};let fl=0;
const inicio=()=>{cola=[];sacudida=0};
const ACC={
 reposo(){inicio();poner(0);pose({})},
 pedir(){inicio();
  pose({i:-.05,m:-.05,a:.75,n:.85,pu:.55,rx:.26,y:.25},170,17);
  for(const t of[.28,.62]){en(t,()=>pose({i:.24,m:.22,a:.75,n:.85,pu:.55,rx:-.34,y:.12},420,26));
   en(t+.1,()=>{onda.userData.t=1;chispas(punta(),COL[5],6,1.2)});
   en(t+.17,()=>pose({i:-.02,m:-.02,a:.75,n:.85,pu:.55,rx:.18,y:.25},220,19))}
  en(1.25,()=>pose({}))},
 gana(){if(luces>=7){inicio();poner(0);pose({});return}inicio();
  const k=luces;pose({i:.32,m:.3,a:.34,n:.4,pu:.3,rx:-.1,y:-.1},150,16);
  en(.22,()=>{poner(k+1);brillo[k].pulso=1.6;chispas(pos(k),COL[k],22,2.6);sacudida=.5;pose({i:-.04,m:-.04,a:-.02,n:0,pu:-.1,sp:.07,rx:.1,y:.18},260,15)});
  en(.8,()=>pose({}))},
 guardar(){inicio();pose({...ABIERTA,y:.2},140,15);
  en(.35,()=>{brillo.forEach((b,i)=>{if(i<luces)b.pulso=1.2});pose(PUNO,200,17)});
  en(.72,()=>{sacudida=.7;const n=luces;for(let i=0;i<n;i++)chispas(pos(i),COL[i],9,1.8);poner(0);est=1;flash('#7fe9ff',.18)});
  en(1.7,()=>pose({}))},
 repetida(col='#ff1830',c=COL[0]){inicio();pose({i:-.1,m:-.1,a:-.1,n:-.1,pu:-.3,sp:.12,rx:.2,y:.2},300,14);sacudida=1.4;brillo.forEach((b,i)=>{if(i<luces)b.pulso=.8});flash(col,.75);
  en(.38,()=>{poner(0);lanzar();for(let i=0;i<7;i++)chispas(pos(i),c,7,2.6);sacudida=1.6});
  en(.5,()=>pose({i:.5,m:.42,a:.55,n:.62,pu:.45,sp:-.02,rx:-.42,rz:-.12,y:-.35},45,8));
  en(2.9,()=>pose({}))},
 siete(){inicio();const d=luces;pose({...PUNO,y:.3},150,16);
  for(let k=d;k<7;k++)en(.25+(k-d)*.12,()=>{poner(k+1);brillo[k].pulso=1.3;chispas(pos(k),COL[k],10,1.6);sacudida=.5});
  const t=.45+(7-d)*.12;
  en(t,()=>{pose(ABIERTA,300,15);brillo.forEach(b=>b.pulso=2.2);est=2.2;sacudida=1.1;flash('#fff2c8',.22);for(let i=0;i<7;i++)chispas(pos(i),COL[i],18,4)});
  en(t+2.6,()=>pose({sp:.05}))}
};
let est=0;

// ---------- modelo
let listo=false,mano,muneca,N={},gemas=[];
const v=new T.Vector3,q=new T.Quaternion,qq=new T.Quaternion,E=new T.Euler;
const pos=i=>gemas[i].nodo.getWorldPosition(new T.Vector3);
const punta=()=>new T.Vector3(0,.2,0).applyMatrix4(N.dedo2_3.matrixWorld);
const contorno=new T.MeshBasicMaterial({color:0x0b0812,side:T.BackSide});
function borde(m){const g=m.geometry,p=g.attributes.position,n=g.attributes.normal,s={},K=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(a=>a.toFixed(3)).join();
 for(let i=0;i<p.count;i++)(s[K(i)]??=new T.Vector3).add(v.fromBufferAttribute(n,i));
 const a=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){v.copy(s[K(i)]).normalize().multiplyScalar(.015);a[i*3]=p.getX(i)+v.x;a[i*3+1]=p.getY(i)+v.y;a[i*3+2]=p.getZ(i)+v.z}
 const h=new T.BufferGeometry();h.setAttribute('position',new T.BufferAttribute(a,3));if(g.index)h.setIndex(g.index);return new T.Mesh(h,contorno)}
new GLTFLoader().load(A+'mano.glb',g=>{
 mano=new T.Group;const br=g.scene;mano.add(br);S.add(mano);
 const ms=[];br.traverse(o=>{N[o.name]=o;if(o.isMesh)ms.push(o)});
 for(const m of ms){const n=m.material.name,x=m.material;if(n==='cristal')continue;
  if(x.map)x.map.anisotropy=4;
  m.material=x.map?new T.MeshLambertMaterial({map:x.map,emissiveMap:x.map,emissive:0x4c4c4c,bumpMap:x.map,bumpScale:2.2}):new T.MeshLambertMaterial({color:n==='metal'?0x8b8b90:0x2c2220,emissive:n==='metal'?0x18181c:0x080606});
  m.castShadow=m.receiveShadow=true;if(x.map)m.add(borde(m))}
 muneca=N.mano;
 for(let i=0;i<7;i++){const c=N['cristal_'+i],mat=c.material=new T.MeshBasicMaterial({map:c.material.map,transparent:true});
  gemas.push({nodo:N['gema_'+i],mat,s:sprite(halo,{...ADD,color:COL[i],depthTest:false})})}
 for(const k in N)if(/^dedo\d_\d$/.test(k)||k==='mano')N[k].userData.b=N[k].quaternion.clone();
 const G=new T.TetrahedronGeometry(1);for(let i=0;i<22;i++){const m=new T.Mesh(G,new T.MeshLambertMaterial({color:i%3?0x9aa0ac:0x5b4a40,flatShading:true,emissive:0x15121c}));m.visible=false;S.add(m);trozos.push({m,v:new T.Vector3,w:new T.Vector3,t:0,e:.05+Math.random()*.1})}
 listo=true;carga.va('mano',1);window.dispatchEvent(new Event('mano-lista'));
},e=>carga.va('mano',e.loaded/(e.total||1.06e6)*.98),()=>carga.falla('No se pudo cargar la mano. Recarga la página.'));
const trozos=[];
const lanzar=()=>trozos.forEach((p,i)=>{p.t=1;p.m.visible=true;p.m.position.copy(pos(i%7)).add(v.set((Math.random()-.5)*.7,(Math.random()-.2)*1.2,.2));p.v.set((Math.random()-.5)*5,1+Math.random()*3.4,Math.random()*2.4);p.w.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(14)});

let gx=0,gy=0,tx=0,ty=0;
// ---------- cuadro a cuadro
const F=[.0,1.7,3.1,4.6],EJE=[-.08,.03,.15,.34].map(a=>new T.Vector3(Math.cos(a),-Math.sin(a),0));
function paso(dt){reloj+=dt;const t=reloj;
 const ya=cola.filter(c=>c.t<=t);cola=cola.filter(c=>c.t>t);ya.forEach(c=>c.f());
 const sub=Math.max(1,Math.ceil(dt/.008)),h=dt/sub;
 for(let s=0;s<sub;s++)for(const k in act){vel[k]+=((meta[k]-act[k])*rig-vel[k]*amo)*h;act[k]+=vel[k]*h}
 gx+=(tx-gx)*Math.min(1,dt*14);gy+=(ty-gy)*Math.min(1,dt*14);
 sacudida*=Math.exp(-dt*4);const viva=calma?.25:1,ner=viva*Math.max(0,luces-3)/4*(luces<7?1:.25),sk=calma?0:sacudida;
 const res=Math.sin(t*1.5)*viva,tem=k=>ner*.035*Math.sin(t*31+k*2.3)*(.6+.4*Math.sin(t*5+k));
 const EM=ENC.mano,ek=EM.s/.9;mano.scale.setScalar(EM.s);sol.position.x=EM.x-4.5;sol.position.y=EM.y+4.5;sol.target.position.set(EM.x,EM.y-3.2,0);
 mano.position.set(EM.x+act.x*ek+Math.sin(t*47)*.05*sk,EM.y-.42+act.y*ek+res*.03+Math.sin(t*53)*.05*sk,act.z);
 mano.rotation.set(gx+res*.01,gy+act.ry+Math.sin(t*.7)*.11*viva,act.rz+Math.sin(t*41)*.03*sk+tem(9)*.3);
 E.set(act.rx+res*.02,0,0);muneca.quaternion.copy(muneca.userData.b).multiply(qq.setFromEuler(E));
 ['i','m','a','n'].forEach((k,f)=>{const c=act[k]+(.03+.03*Math.sin(t*1.5-F[f]*.5))*(viva*(1-Math.min(1,Math.abs(act[k]))))+tem(f);
  [.62,1.75,1.25].forEach((g,j)=>{const o=N[`dedo${f+1}_${j+1}`];E.set(0,0,j?0:act.sp*(1.5-f));o.quaternion.copy(o.userData.b).multiply(qq.setFromEuler(E)).multiply(qq.setFromAxisAngle(EJE[f],-c*g))})});
 const pu=act.pu+(.03*Math.sin(t*1.3)*viva+tem(5));
 [[-.16,.02],[-.30,.20],[-.35,.62]].forEach(([y,z],j)=>{const o=N['dedo0_'+(j+1)],p=Math.max(0,pu);E.set(-.12*p,y*p,pu<0?-.18*pu:-z*pu);o.quaternion.copy(o.userData.b).multiply(qq.setFromEuler(E))});
 // trozos de armadura
 for(const p of trozos){if(p.t<=0)continue;p.t-=dt*.7;p.v.y-=6*dt;p.m.position.addScaledVector(p.v,dt);p.m.rotation.x+=p.w.x*dt;p.m.rotation.y+=p.w.y*dt;p.m.scale.setScalar(p.e*Math.min(1,Math.max(.001,p.t*3)));if(p.t<=0)p.m.visible=false}
 mano.updateMatrixWorld(true);
 // gemas
 const mz=new T.Color(0,0,0),cen=new T.Vector3;let tot=0;
 gemas.forEach((g,i)=>{const b=brillo[i];b.v+=(b.m-b.v)*Math.min(1,dt*10);b.pulso*=Math.exp(-dt*2.6);
  const e=b.v*(.8+.12*Math.sin(t*3+i))+b.pulso*.6;g.nodo.visible=b.v>.02;g.nodo.scale.setScalar(Math.max(.01,b.v*(1+b.pulso*.12)));g.mat.color.setScalar(.95+b.pulso*.35+.06*Math.sin(t*3+i));
  g.nodo.getWorldPosition(v);const n=new T.Vector3(0,0,1).applyQuaternion(g.nodo.getWorldQuaternion(q));const fr=Math.max(0,n.z);
  g.s.position.copy(v).addScaledVector(n,.12);g.s.scale.setScalar(.75+b.pulso*1.1+.1*b.v);g.s.material.opacity=Math.min(.62,e*.5)*fr;
  mz.addScaledVector?.(COL[i],e);mz.r+=COL[i].r*e;mz.g+=COL[i].g*e;mz.b+=COL[i].b*e;cen.addScaledVector(v,e+.001);tot+=e+.001});
 cen.divideScalar(tot);luz.position.copy(cen);luz.position.z+=1.1;luz.color.copy(mz).multiplyScalar(1/Math.max(tot,1));luz.intensity=tot*.22+est*1.2;
 // rayos
 rayos.forEach((r,i)=>{const[a,b]=PAR[i];r.t-=dt;const ok=brillo[a].v>.6&&brillo[b].v>.6;
  if(r.t<=0){r.t=.05+Math.random()*.06;r.on=ok&&Math.random()<(est>.1?1:.22+.5*luces/7)*(calma?.3:1);if(r.on)rayo(r,pos(a),pos(b))}
  r.m.material.opacity=r.on&&ok&&Math.cos(gy)>.2?.85:0});
 // efectos
 est*=Math.exp(-dt*1.9);estallido.position.copy(cen);estallido.position.z=-.8;estallido.scale.setScalar(4+est*5);estallido.material.opacity=Math.min(.95,est*.3);
 const o=onda.userData;if(o.t>0){if(o.t===1){onda.position.copy(punta());onda.position.y+=.06};o.t-=dt*2.2;onda.scale.set((1-o.t)*1.5+.1,((1-o.t)*1.5+.1)*.34,1);onda.material.opacity=Math.max(0,o.t)*.9}
 for(let i=0;i<NP;i++){const p=pv[i];p.t=Math.max(0,p.t-dt*1.25);p.v.y-=dt*1.6;pp[i*3]+=p.v.x*dt;pp[i*3+1]+=p.v.y*dt;pp[i*3+2]+=p.v.z*dt;pc[i*3]=p.c.r*p.t;pc[i*3+1]=p.c.g*p.t;pc[i*3+2]=p.c.b*p.t}
 pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
 sombra.position.x=EM.x+.4+act.x;sombra.position.y=EM.y-.42-3.18*ek+act.y*.6*ek;sombra.scale.set(4.2*ek,(5.4-act.m*1.6)*ek,1);
 fl*=Math.exp(-dt*4.5);$('flash').style.opacity=fl;
 juegoPaso(dt);R.render(S,cam)}
const talla=()=>{const m=$('marco'),W=m.clientWidth,H=m.clientHeight;if(!W||!H)return;encuadra(W,H);
 // tope de píxeles: a pantalla completa en un monitor grande no hace falta dibujar a doble resolución
 R.setPixelRatio(Math.min(devicePixelRatio,2,Math.max(1,Math.sqrt(4.5e6/(W*H)))));R.setSize(W,H,false);
 m.classList.toggle('ancho',ENC.ancho);m.style.setProperty('--u',W/ENC.w+'px');m.style.setProperty('--vy',ENC.y);decorado();if(mesaL&&ENC.ancho!==anchoPuesto)recoloca()};
// ---------- escenario: cielo, islas, rocas y mesa se colocan según la ventana; ninguno se deforma
let fondoL,mesaL,planeta,anchoPuesto=null,movido=false;const flotan=[];   // flotan: islas y rocas, con su propio vaivén
// las capas del escenario se crean centradas en el origen: x, y es su centro en píxeles de la ilustración; k, su tamaño
function coloca(m,x,y,k,g=0){const c=px(x,y,m.userData.z);m.scale.set(k,k,1);m.rotation.z=g;m.position.set(c.x,c.y,0)}
function decorado(){if(!fondoL)return;const E=ENC,A=E.ancho,izq=E.x,der=E.x+E.w;
 // cielo: cubre a lo ancho y desde arriba hasta detrás de la mesa; más abajo sigue en espejo
 const k=Math.max((E.w+130)/1344,(1000-E.y+60)/756);coloca(fondoL,378-(A?0:20)*k,E.y-60+756*k,k);
 const q=A?1.35:.95;coloca(mesaL,378,664+267*q,q);
 // planeta: asoma detrás de la capucha, con el anillo a los lados
 Object.assign(planeta.userData.base,A?{x:560,y:E.y+250,k:.92}:{x:440,y:250,k:.8});
 // islas: llenan el hueco que deja el ser a cada lado
 const libre=160-izq,g=Math.min(620,Math.max(250,libre*.74)),h=A?E.y+.36*E.h:330;
 const pon=(i,x,y,w)=>Object.assign(flotan[i].userData,{x,y,k:w/flotan[i].userData.w});
 pon(0,izq+Math.max(28,libre*.42),h,g);pon(1,der-Math.max(24,libre*.42),h-(A?10:20),g*.94);
 // rocas: lado (-1 izquierda, 1 derecha), distancia al borde en partes del hueco, altura y tamaño
 (A?[[-1,.05,.6,88],[1,.8,.47,76],[-1,.74,.6,50],[1,.9,.1,54],[-1,.08,.09,74],[1,.06,.66,96]]
   :[[-1,.72,.16,74],[1,.4,.36,66],[-1,.22,.38,46],[1,.8,.14,44],[-1,.3,.93,96],[1,.34,.95,86]])
  .forEach(([l,d,a,w],i)=>pon(i+2,l<0?izq+libre*d:der-libre*d,E.y+a*(A||i>3?E.h:672-E.y),w))}
function flota(t){const v=calma?0:1;for(const m of flotan){const u=m.userData;coloca(m,u.x+Math.sin(t*u.v*.6+u.f*2)*u.a*.4*v,u.y+Math.sin(t*u.v+u.f)*u.a*v,u.k,Math.sin(t*u.v*.7+u.f)*u.g*v)}
 if(planeta){const s=sitio(planeta,ENC,t,calma);coloca(planeta,s.x,s.y,s.k,s.g)}}
const obsM=new ResizeObserver(talla);obsM.observe($('marco'));
talla();
let ant=0;function bucle(ms){if(!(import.meta.env.DEV&&window.__parar)){requestAnimationFrame(bucle);const dt=Math.min(.05,(ms-ant)/1000);ant=ms;if(listo)paso(dt)}}

// =====================================================================
//  JUEGO: escenario por capas, cartas, ser y reglas
// =====================================================================
const D=cam.position.z,V3=(x,y,z)=>new T.Vector3(x,y,z),kz=z=>(D-z)/D/134.4;
const px=(x,y,z=0)=>V3((x-378)*kz(z),(672-y)*kz(z),z);   // píxel de la ilustración -> mundo
const S0=new T.Scene();S.remove(sombra);S0.add(sombra);R.autoClear=false;
const TL=new T.TextureLoader(),tex=async u=>{const t=await TL.loadAsync(A+u);t.colorSpace=T.SRGBColorSpace;return t};
const suave=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const azar=a=>a[Math.random()*a.length|0];

// ---------- disolución: todas las capas del ser descartan los mismos puntos, así se van como una sola pieza
const DIS={value:0},DISC={value:new T.Color(0x7fe9ff)};
// y todas toman los colores del villano: SOM tiñe lo oscuro (la túnica) y LUZ lo claro (el hueso). El adorno ya viene con los suyos
const SOM={value:V3(1,1,1)},LUZ={value:V3(1,1,1)},IGUAL={value:V3(1,1,1)};
function disuelve(m,tono=true){m.onBeforeCompile=s=>{s.uniforms.uDis=DIS;s.uniforms.uCol=DISC;s.uniforms.uSom=tono?SOM:IGUAL;s.uniforms.uLuz=tono?LUZ:IGUAL;
 s.vertexShader='varying vec2 vPant;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n vPant=gl_Position.xy/gl_Position.w;');
 s.fragmentShader=`varying vec2 vPant;uniform float uDis;uniform vec3 uCol,uSom,uLuz;
 float hz(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}
 `+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 diffuseColor.rgb*=mix(uSom,uLuz,smoothstep(.04,.25,dot(diffuseColor.rgb,vec3(.3,.59,.11))));`).replace('#include <dithering_fragment>',`#include <dithering_fragment>
 if(uDis>0.){vec2 q=vPant*vec2(9.,16.);float n=rz(q)*.6+rz(q*2.7)*.4,u=n*.55+(1.-clamp(vPant.y*.5+.5,0.,1.))*.45,c=.1+uDis*.7;if(u<c||uDis>.995)discard;gl_FragColor.rgb+=uCol*smoothstep(.07,0.,u-c)*gl_FragColor.a;}`)};return m}
// ---------- capas pintadas (x,y,ancho,alto en píxeles de la ilustración)
function capa(t,x,y,w,h,z,orden,nx=1,ny=1){
 const g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position,b=[];
 for(let i=0;i<p.count;i++){const X=x+(p.getX(i)+.5)*w,Y=y+(.5-p.getY(i))*h;b.push([X,Y]);const q=px(X,Y,z);p.setXYZ(i,q.x,q.y,q.z)}
 const m=new T.Mesh(g,new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=orden;m.frustumCulled=false;m.userData={b,z};S0.add(m);return m}
const ser={lean:0,nod:0,giro:0,boca:0,bocaM:0,parp:0,garra:[0,0],golpe:0,ojo:0,ojoM:.12,m:{lean:0,nod:0,giro:0,gx:0,gy:0}};
let capas=[],garraD,bocaL,parpL,adornoL;const ojos=[[302,243],[449,238]].map(p=>({p,s:null}));
function deforma(X,Y,t){
 const alto=1-suave(430,700,Y),hombro=1-suave(520,760,Y),res=Math.sin(t*1.35);
 const cab=Math.exp(-(((X-378)/135)**2)-(((Y-300)/170)**2)),gar=Math.exp(-(((X-112)/75)**2)-(((Y-590)/85)**2));
 const c=ser.lean*alto,dx0=X-385,dy0=Y-640;
 let x=X+(-dy0*c)*1+cab*ser.giro*26+gar*ser.garra[0]+Math.sin(t*.8)*2.2*alto;
 let y=Y+dx0*c-res*3.4*hombro+cab*ser.nod*18+gar*(ser.garra[1]+Math.sin(t*1.9)*3)+ser.golpe*(-14)*alto;
 if(Y>385&&Y<520&&Math.abs(X-378)<110)y+=ser.boca*9*suave(385,440,Y)*(1-Math.abs(X-378)/110);
 return[x,y,cab*.55]}
function mueveSer(dt,t){
 const k=(a,b,v)=>a+(b-a)*Math.min(1,dt*v);
 ser.lean=k(ser.lean,ser.m.lean+Math.sin(t*.55)*.012,5);ser.nod=k(ser.nod,ser.m.nod,7);ser.giro=k(ser.giro,ser.m.giro+Math.sin(t*.43)*.35,4);
 ser.garra[0]=k(ser.garra[0],ser.m.gx,9);ser.garra[1]=k(ser.garra[1],ser.m.gy,9);ser.boca=k(ser.boca,ser.bocaM,ser.bocaM>ser.boca?34:20);ser.golpe*=Math.exp(-dt*5);ser.ojo=k(ser.ojo,ser.ojoM,5);
 const sac=calma?0:ser.golpe*7;
 for(const m of capas){const p=m.geometry.attributes.position,{b,z}=m.userData;for(let i=0;i<b.length;i++){let Y0=b[i][1];if(m===bocaL&&Y0>378&&Y0<482){const f=.12+.88*ser.boca,c=378+56*f;Y0=Y0<434?378+(Y0-378)*f:c+(Y0-434)*(482-c)/48}
   const[x,y,h]=deforma(b[i][0],Y0,t),q=px(x+Math.sin(t*60)*sac,y,z+h);p.setXYZ(i,q.x,q.y,q.z)}p.needsUpdate=true}
 bocaL.material.opacity=suave(.02,.16,ser.boca);
 ser.parp-=dt;if(ser.parp<-ser.espera){ser.parp=.13;ser.espera=1.6+Math.random()*3.6}parpL.visible=ser.parp>0||ser.golpe>.45;
 for(const o of ojos){const[x,y,h]=deforma(o.p[0],o.p[1],t);o.s.position.copy(px(x,y,-4+h));o.s.material.opacity=parpL.visible?0:ser.ojo*Math.max(0,1-DIS.value*2.2);o.s.scale.setScalar(.8+ser.ojo*.9)}
 garraD.position.y=.02*Math.sin(t*1.1)+(ser.tam>0?Math.max(0,Math.sin(ser.tam*26))*.07:0);ser.tam=Math.max(0,(ser.tam||0)-dt)}
ser.espera=2;

// ---------- cartas
const COLN=['#f6d58a','#8fd0ff'];
function lienzo(tipo){
 const c=document.createElement('canvas');c.width=280;c.height=392;const g=c.getContext('2d'),X=140,Y=196;
 const rr=(m,r)=>{g.beginPath();g.roundRect(m,m,280-2*m,392-2*m,r)};
 const[a,b,oro]=tipo==='mas'?['#0b3a2c','#1f7a4c','#b8f5a0']:tipo==='vida'?['#4a0a1e','#a81c40','#ffb0ac']:tipo==='eclipse'?['#050507','#3d3a40','#fff3dc']:tipo==='calavera'?['#0a0510','#4b1470','#e2a6ff']:tipo.startsWith?.('vortice')?['#04163f','#1467d8','#c4ecff']:tipo==='tributo'?['#02262a','#0e7f7c','#b4fff0']:tipo==='doble'?['#3a1500','#b8570f','#ffe27a']:tipo==='dorso'?['#1a0f33','#3b2168','#e9b75a']:['#0d1230','#2a2f63','#ffe1a0'];
 rr(3,26);g.fillStyle='#0a0713';g.fill();g.save();rr(9,21);g.clip();
 const gr=g.createRadialGradient(X,Y,20,X,Y,230);gr.addColorStop(0,b);gr.addColorStop(1,a);g.fillStyle=gr;g.fillRect(0,0,280,392);
 for(let i=0;i<26;i++){g.globalAlpha=.05+Math.random()*.07;g.fillStyle=i%2?'#ff8ad8':'#6fe6ff';g.beginPath();g.ellipse(Math.random()*280,Math.random()*392,20+Math.random()*60,8+Math.random()*24,Math.random()*3,0,7);g.fill()}
 g.globalAlpha=.8;g.fillStyle='#fff';for(let i=0;i<40;i++)g.fillRect(Math.random()*280,Math.random()*392,1.6,1.6);g.restore();
 g.strokeStyle=g.fillStyle=oro;g.lineWidth=5;rr(16,15);g.stroke();g.lineWidth=2;rr(25,9);g.stroke();
 for(const[sx,sy]of[[1,1],[-1,1],[1,-1],[-1,-1]]){g.save();g.translate(X+sx*-112,Y+sy*-168);g.scale(sx,sy);g.lineWidth=3;g.beginPath();g.moveTo(0,34);g.lineTo(0,0);g.lineTo(34,0);g.closePath();g.stroke();g.beginPath();g.arc(11,11,4,0,7);g.fill();g.restore()}
 g.lineWidth=2.5;g.globalAlpha=.75;g.beginPath();g.arc(X,Y,92,0,7);g.stroke();for(let i=0;i<28;i++){const q=i*Math.PI/14;g.beginPath();g.moveTo(X+97*Math.cos(q),Y+97*Math.sin(q));g.lineTo(X+(i%4?102:110)*Math.cos(q),Y+(i%4?102:110)*Math.sin(q));g.stroke()}g.globalAlpha=1;
 g.shadowColor=oro;g.shadowBlur=20;
 if(tipo==='dorso'){g.lineWidth=5;g.beginPath();for(let i=0;i<8;i++){const q=(i*3%7)*Math.PI*2/7-Math.PI/2;g.lineTo(X+84*Math.cos(q),Y+84*Math.sin(q))}g.stroke();g.beginPath();g.ellipse(X,Y,40,24,0,0,7);g.fill();g.shadowBlur=0;g.fillStyle='#1a0f33';g.beginPath();g.ellipse(X,Y,8,21,0,0,7);g.fill()}
 else if(tipo==='vida'){g.beginPath();g.moveTo(X,Y+58);g.bezierCurveTo(X-110,Y-14,X-58,Y-86,X,Y-34);g.bezierCurveTo(X+58,Y-86,X+110,Y-14,X,Y+58);g.lineWidth=11;g.stroke();g.globalAlpha=.35;g.fill()}
 else if(tipo==='eclipse'){ // luna negra con corona de luz y un destello en el borde
  const co=g.createRadialGradient(X,Y,46,X,Y,90);co.addColorStop(0,'#fffaf0');co.addColorStop(.25,'#ffe2b0cc');co.addColorStop(1,'#ffe2b000');g.fillStyle=co;g.shadowBlur=0;
  g.beginPath();for(let i=0;i<48;i++){const q=i*Math.PI/24,d=i%2?56:i%4?78:90;g.lineTo(X+d*Math.cos(q),Y+d*Math.sin(q))}g.closePath();g.fill();
  g.shadowColor='#fff';g.shadowBlur=22;g.fillStyle='#050507';g.beginPath();g.arc(X,Y,52,0,7);g.fill();g.shadowBlur=0;g.strokeStyle='#fffaf0';g.lineWidth=3;g.stroke();
  g.fillStyle='#fff';g.shadowBlur=20;g.beginPath();for(let i=0;i<8;i++){const q=i*Math.PI/4,d=i%2?5:24;g.lineTo(X+37+d*Math.cos(q),Y-37+d*Math.sin(q))}g.closePath();g.fill();
  g.fillStyle=oro;g.shadowColor=oro;g.shadowBlur=8;g.font='700 50px "Grenze Gotisch",serif';g.textAlign='center';g.fillText('Eclipse',X,346)}
 else if(tipo.startsWith?.('vortice')){ // remolino de tres brazos, uno por carta; en el centro, las que faltan
  for(let b=0;b<3;b++){const q0=b*Math.PI*2/3-.5,P=(u,l)=>{const q=q0+u*3.3,d=36+u*56,a=(1-u)*15*l;return[X+(d+a)*Math.cos(q),Y+(d+a)*Math.sin(q)]};
   g.beginPath();for(let i=0;i<=24;i++)g.lineTo(...P(i/24,1));for(let i=24;i>=0;i--)g.lineTo(...P(i/24,-1));g.closePath();g.fill()}
  g.shadowBlur=0;g.fillStyle='#04102e';g.beginPath();g.arc(X,Y,43,0,7);g.fill();g.fillStyle='#fff';g.shadowBlur=14;g.font='700 92px "Grenze Gotisch",serif';g.textAlign='center';g.textBaseline='alphabetic';
  const n=tipo[7]||'3',m=g.measureText(n);g.fillText(n,X,Y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2);
  g.fillStyle=oro;g.shadowBlur=8;g.font='700 50px "Grenze Gotisch",serif';g.fillText('Vórtice',X,346)}
 else if(tipo==='tributo'){ // copa rebosante para el ser
  g.beginPath();g.moveTo(X-50,Y-30);g.bezierCurveTo(X-48,Y+26,X-22,Y+34,X-9,Y+38);g.lineTo(X-9,Y+56);g.quadraticCurveTo(X-30,Y+60,X-34,Y+70);g.lineTo(X+34,Y+70);g.quadraticCurveTo(X+30,Y+60,X+9,Y+56);g.lineTo(X+9,Y+38);g.bezierCurveTo(X+22,Y+34,X+48,Y+26,X+50,Y-30);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle='#02262a';g.beginPath();g.ellipse(X,Y-30,50,13,0,0,7);g.fill();g.lineWidth=5;g.stroke();g.fillStyle='#ff5a78';g.beginPath();g.ellipse(X,Y-28,40,8,0,0,7);g.fill();
  for(const[x,y,e]of[[0,-52,1],[-24,-58,.6],[23,-64,.7]]){g.save();g.translate(X+x,Y+y);g.scale(e,e);g.beginPath();g.moveTo(0,-20);g.bezierCurveTo(16,2,10,14,0,14);g.bezierCurveTo(-10,14,-16,2,0,-20);g.fill();g.restore()}
  g.fillStyle=oro;g.shadowBlur=8;g.font='700 50px "Grenze Gotisch",serif';g.textAlign='center';g.fillText('Tributo',X,346)}
 else if(tipo==='calavera'){
  g.beginPath();g.arc(X,Y-14,56,Math.PI*.86,Math.PI*2.14);g.lineTo(X+30,Y+34);g.lineTo(X+30,Y+62);g.lineTo(X-30,Y+62);g.lineTo(X-30,Y+34);g.closePath();g.fill();
  g.shadowBlur=0;g.fillStyle='#160722';for(const l of[-1,1]){g.beginPath();g.ellipse(X+l*24,Y-8,15,18,l*.25,0,7);g.fill()}
  g.beginPath();g.moveTo(X,Y+12);g.lineTo(X+9,Y+29);g.lineTo(X-9,Y+29);g.closePath();g.fill();for(const l of[-15,0,15])g.fillRect(X+l-2,Y+42,4,20);
  g.fillStyle=oro;g.shadowBlur=8;g.font='700 46px "Grenze Gotisch",serif';g.textAlign='center';g.fillText('Calavera',X,346)}
 else{const s=tipo==='mas'?'+3':tipo==='doble'?'×2':String(tipo);g.font=`700 ${s.length>1?158:186}px "Grenze Gotisch",serif`;g.textAlign='center';g.textBaseline='alphabetic';const m=g.measureText(s);const y=Y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;g.fillStyle=tipo==='mas'?'#e6ffd2':tipo==='doble'?'#fff6c8':'#fff0c4';g.fillText(s,X,y);g.shadowBlur=0;g.lineWidth=2;g.strokeStyle='#5a3510';g.strokeText(s,X,y)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
const TC={},cara=t=>TC[t]??=lienzo(t);
const GC=new T.PlaneGeometry(1,1.4);
const brilloT=(()=>{const c=document.createElement('canvas');c.width=128;c.height=170;const g=c.getContext('2d');g.shadowColor='#fff';g.shadowBlur=26;g.fillStyle='#fff';for(let i=0;i<2;i++){g.beginPath();g.roundRect(28,28,72,114,8);g.fill()}return new T.CanvasTexture(c)})();
function nuevaCarta(tipo){
 const o=new T.Group,mt=t=>new T.MeshBasicMaterial({map:t,transparent:true,alphaTest:.4});
 const f=new T.Mesh(GC,mt(cara(tipo))),d=new T.Mesh(GC,mt(cara('dorso')));f.position.z=.012;d.position.z=-.012;d.rotation.y=Math.PI;
 const b=new T.Mesh(new T.PlaneGeometry(1.78,2.1),new T.MeshBasicMaterial({map:brilloT,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,...ADD}));b.position.z=-.002;b.scale.set(1,1,1);
 o.add(f,d,b);o.userData={tipo,b,bm:0,bc:new T.Color(0xffc45a)};S.add(o);vivas.add(o);return o}
const vivas=new Set,quita=o=>{S.remove(o);vivas.delete(o);o.children.forEach(m=>m.material.dispose())};
const TILT=-.92,FILA=[[213,776],[323,776],[433,776],[543,776],[262,886],[378,886],[494,886]];
const Q=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
const lugar=i=>{const[x,y]=ENC.ancho?[378+(i-3)*102,768]:FILA[i];return{p:px(x,y,-1.1),q:Q(TILT,0,(x-378)*-.00042),s:(ENC.ancho?100:i<4?98:108)*kz(-1.1)}};
// cuantas más hay, más se juntan, para que la columna no llegue a los botones
const lugarEx=i=>({p:px((ENC.ancho?790:662)+(i%2)*10,770+i*Math.min(56,(ENC.ancho?130:210)/Math.max(1,aparte().length-1)),-1.05+i*.03),q:Q(TILT,0,-.12+(i%2)*.07),s:82*kz(-1.05)});
// cartas sin número: van en una columna a la derecha
const aparte=()=>[...J.dobles,...J.extra];
const ordena=()=>Promise.all(aparte().map((o,i)=>va(o,lugarEx(i),.32,{arco:.25})));
// corazones guardados: dos lugares fijos (bajo el mazo, o entre Atacar y la mano en horizontal)
const lugarR=i=>{const[x,y]=xyR(i);return{p:px(x,y,-1.08),q:Q(TILT,0,.05-i*.1),s:86*kz(-1.08)}},xyR=i=>ENC.ancho?[163+i*98,900]:[92+i*8,884+i*88];
const mazoBase=()=>px(ENC.ancho?-40:96,ENC.ancho?790:784,-1.1),MAZO={p:mazoBase(),q:Q(TILT,Math.PI,.16),s:98*kz(-1.1)};
// el Vórtice flota sobre el mazo mientras saca sus cartas
const lugarV=()=>({p:px(ENC.ancho?-40:96,ENC.ancho?640:652,-.7),q:Q(-.25,0,-.06),s:112*kz(-.7)});
// al pasar de vertical a horizontal cambian de sitio las ranuras, el mazo y las cartas ya jugadas
const ranuras=[],ranurasR=[],pila=[],muestra=[];
function recoloca(){anchoPuesto=ENC.ancho;movido=J.ocupado;const b=mazoBase();MAZO.p.copy(b).add(V3(0,.17,.14));
 ranuras.forEach((m,i)=>pon(m,lugar(i)));pila.forEach((m,i)=>m.position.copy(b).add(V3(0,i*.03,i*.02)));
 J.mano.forEach((o,i)=>pon(o,lugar(i)));aparte().forEach((o,i)=>pon(o,lugarEx(i)));muestra.forEach((o,i)=>pon(o,lugar(i)));
 ranurasR.forEach((m,i)=>pon(m,lugarR(i)));J.reserva.forEach((o,i)=>o&&pon(o,lugarR(i)));if(J.vortice)pon(J.vortice,lugarV())}
const FRENTE={p:px(378,622,1.4),q:Q(-.06,Math.PI,.05),s:182*kz(1.4)};

// ---------- animador: todo avanza con el reloj del juego
let tw=[],esperas=[];
const facil=u=>u<.5?4*u*u*u:1-(-2*u+2)**3/2,sale=u=>1-(1-u)**3,rebote=u=>1+2.3*(u-1)**3+1.3*(u-1)**2;
const anima=(d,f,e=facil)=>new Promise(r=>tw.push({t:0,d,f,e,r}));
const espera=s=>new Promise(r=>esperas.push({t:s,r}));
const va=(o,a,d,{arco=0,e=facil,giro=0}={})=>{const p=o.position.clone(),q0=o.quaternion.clone(),s=o.scale.x;return anima(d,u=>{o.position.lerpVectors(p,a.p,u);o.position.z+=Math.sin(Math.PI*u)*arco;o.quaternion.slerpQuaternions(q0,a.q,u);if(giro)o.rotateZ(Math.sin(Math.PI*u)*giro);o.scale.setScalar(s+(a.s-s)*u)},e)};
const pon=(o,a)=>{o.position.copy(a.p);o.quaternion.copy(a.q);o.scale.setScalar(a.s)};

// ---------- sonido: los efectos están en efectos.js; aquí, la salida de audio y las voces del ser
cargaFx(A);
let AC=null,sal,vozSal,son=true;try{son=localStorage.getItem('sg-son')!=='0'}catch{}
function audio(){if(AC)return AC.state==='suspended'&&AC.resume();try{AC=new(window.AudioContext||webkitAudioContext);sal=AC.createGain();sal.gain.value=son?.8:0;const c=AC.createDynamicsCompressor();sal.connect(c).connect(AC.destination);vozSal=AC.createGain();vozSal.gain.value=son?1:0;vozSal.connect(c);cargaVoces();conecta(AC,sal)}catch{AC=null}}
// voces reales (CC0, "Goofy Sounds for Scary Monsters" de Christopher Hahn), procesadas para sonar a un solo ser
const VOCES={risa:4,mofa:4,duda:4,dolor:4,panico:3,rabia:3,muerte:2,aburrido:2,sorbo:2},ARCH={},BUF={},ultima={};
for(const k in VOCES)for(let i=1;i<=VOCES[k];i++)ARCH[k+i]=fetch(`${A}voz/${k+i}.mp3`).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
async function cargaVoces(){for(const k in ARCH){const a=await ARCH[k];if(!a||BUF[k])continue;try{const b=await AC.decodeAudioData(a.slice(0)),d=b.getChannelData(0),h=b.sampleRate/50|0,e=[];let mx=0;for(let i=0;i+h<=d.length;i+=h){let q=0;for(let n=i;n<i+h;n++)q+=d[n]*d[n];q=Math.sqrt(q/h);e.push(q);mx=Math.max(mx,q)}BUF[k]={b,e:e.map(q=>q/mx)}}catch{}}}
let voz=null;
function suena(k){if(!AC)return false;const n=VOCES[k],op=[];for(let i=1;i<=n;i++)if(BUF[k+i]&&(n<2||ultima[k]!==i))op.push(i);if(!op.length)return false;
 const i=ultima[k]=azar(op),{b,e}=BUF[k+i],o=AC.createBufferSource(),g=AC.createGain(),v=.95+Math.random()*.1;if(voz){try{voz.g.gain.setTargetAtTime(0,AC.currentTime,.03);voz.o.stop(AC.currentTime+.15)}catch{}}
 o.buffer=b;o.playbackRate.value=v;g.gain.value=1.25;o.connect(g).connect(vozSal);o.start();voz={o,g,e,v,t:0};return true}
const pintaSon=()=>$('son').classList.toggle('no',!son);pintaSon();
$('son').onclick=()=>{audio();son=!son;if(sal){sal.gain.value=son?.8:0;vozSal.gain.value=son?1:0}pintaSon();try{localStorage.setItem('sg-son',son?'1':'0')}catch{}};

// ---------- habla: globo, boca y sílabas al mismo tiempo
let habla=null;const globo=$('globo'),pg_=globo.firstElementChild;
const VOZ={inicio:'risa',otra:'risa',poco:'mofa',medio:'duda',mucho:'duda',pierde:'risa',dano:'dolor',poquito:'mofa',vida:'duda',pregunta:'duda',lleno:'mofa',llenoAlma:'mofa',salva:'rabia',mas:'mofa',doble:'rabia',eclipse:'risa',calavera:'risa',tributo:'sorbo',vortice:'risa',librado:'rabia',siete:'panico',ense1:'mofa',enseX:'duda',ense2:'risa',baraja:'mofa',mazo:'mofa',corta:'duda',cortado:'risa',ocio:'aburrido',casi:'duda',cura:'sorbo',herido:'rabia',sube:'rabia',derrota:'muerte'},dicho={};
function di(k,{dura=1.7}={}){const op=FR[k].filter(t=>FR[k].length<2||t!==dicho[k]),txt=dicho[k]=azar(op);const oye=suena(VOZ[k]);
 habla={txt,oye,i:0,t:0,dura:dura+txt.length*.028,fin:0};pg_.textContent=txt;globo.classList.add('si')}
const calla=()=>{habla=null;ser.bocaM=0;globo.classList.remove('si')};
function hablaPaso(dt){
 // la mandíbula sigue el volumen real de la voz
 if(voz){voz.t+=dt*voz.v;const i=voz.t*50|0;if(i>=voz.e.length){voz=null;ser.bocaM=0}else{const a=Math.max(voz.e[i],voz.e[i+1]||0);ser.bocaM=a<.13?0:Math.min(1,.18+a*1.05)}}
 if(!habla)return;const h=habla;h.fin+=dt;
 if(!h.oye){h.t-=dt;if(h.i<h.txt.length&&h.t<=0){const c=h.txt[h.i++].toLowerCase().normalize('NFD')[0];ser.bocaM='ao'.includes(c)?.95:'eiu'.includes(c)?.5:0;h.t=.05}else if(h.i>=h.txt.length)ser.bocaM=0}
 if(h.fin>h.dura)calla()}
const FR={ense1:['Cada número distinto enciende una gema.'],enseX:['Y cada gema multiplica tu golpe.'],ense2:['Pero si un número se repite… ¡pierdes la ronda!'],
 baraja:['Barajo yo. No parpadees.','Que las estrellas se revuelvan…','Mezclo tu suerte, mortal.'],mazo:['Mazo nuevo. Suerte nueva… o no.','Se acaba el mazo. ¡Barajo otro!','Mazo nuevo. Olvida lo que contaste.'],corta:['Ahora tú: toca donde quieras partir el mazo.'],
 cortado:['¿Justo ahí? Qué mal lugar.','Tú lo partiste. Luego no llores.','Mmm… interesante corte.'],otra:['¿Otra vez tú? Me encanta.'],derrota:['¡Nooo… mi capucha…!'],inicio:['Siete gemas. Un mazo. ¿Te atreves, mortal?'],
 poco:['Una carta… qué valiente.','Vas bien. Sospechosamente bien.','Mmm… sigue, sigue.','Eso lo saca hasta mi abuela.'],
 medio:['¿Otra… mortal?','Yo que tú… pediría otra.','¿Escuchas eso? Es tu suerte huyendo.','Te tiembla el guante.'],
 mucho:['No lo hagas… o hazlo. ¡Hazlo!','Una más y serás leyenda. O ceniza.','Ni yo quiero mirar.'],
 pierde:['¡JA JA JA! ¡Repetida!','¡Ay, qué pena! …No.','Tu alma huele a principiante.','¡Eso fue hermoso! Para mí.'],
 dano:['¡Auch! ¡Mi cráneo bueno!','¡Eso dolió, insecto!','¡Llevo mil años con esta capucha!','Cosquillas… ¡AUCH!'],
 poquito:['¿Eso es todo? ¡Cobarde!','Me picó un mosquito.'],
 vida:['¿Un corazón? Qué cursi.','Bah. Una vida extra. Tramposo.'],pregunta:['¿Gastas tu corazón… o te rindes?','Un corazón por tu ronda. ¿Trato?'],lleno:['No te cabe otro. ¡Qué lástima!'],llenoAlma:['No te cabe otro… llévate un alma.'],salva:['¡NO! ¡Ese corazón te salvó!','¡Trampa! ¡Trampa cósmica!'],mas:['Un regalito. No te acostumbres.','Más tres. Qué generoso soy.'],
 doble:['¿Todo por dos? ¡Qué descaro!','¡El doble! Eso me va a doler.'],eclipse:['¡Eclipse! Atacas con lo que llevas.','Se apagó tu cielo. Hasta aquí llegaste.'],calavera:['¡La Calavera! Perdiste de una sola.','¡JA! Mi carta favorita. Ronda perdida.'],
 tributo:['¿Para mí? Qué amable. ¡Más vida!','Tu tributo me fortalece, mortal.','¡Salud! Sabe a tu mala suerte.'],
 vortice:['¡El Vórtice! Tres cartas, sin soltarte.','Tres cartas te arrastran. ¡Aguanta!','Ya no decides tú. Decide el Vórtice.'],librado:['¿Saliste entero? ¡Imposible!','El Vórtice te escupió. Qué asco.','Tres cartas y sigues ahí… ¡bah!'],
 siete:['¡¿LAS SIETE?! ¡IMPOSIBLE!'],ocio:['¿Te dormiste, mortal?','Tengo toda la eternidad. ¿Tú?','La carta no muerde. Yo sí.'],
 casi:['¿Ese planeta? Es mío. Ni lo mires.','Una derrota más y… nada. Olvida el planeta.'],
 cura:['Golpe flojo. Me curo.','Con eso ni me hieres. Me curo.','Un rasguño… ya se cerró.'],
 herido:['¡Agh! ¡Esta herida no se cierra!','¡Me heriste! ¡No puedo curarme!'],
 sube:['Bien… ahora voy en serio.','Eso era el calentamiento.','¡Basta! ¡Segundo cráneo!']};

// ---------- reglas
const J={nivel:1,vidaMax:120,vida:120,almas:3,mazo:[],mano:[],extra:[],dobles:[],reserva:[null,null],ocupado:true,mejor:1,quieto:0,listo:false,venc:0,planetas:0,vort:false,debe:0,vortice:null};   // venc: victorias desde el último chasquido, aunque sean de partidas distintas. Si se guardaron de más, falta una
try{J.mejor=+localStorage.getItem('sg-mejor')||1;J.venc=Math.min(REGLA.cada-1,+localStorage.getItem('sg-venc')||0);J.planetas=+localStorage.getItem('sg-planetas')||0}catch{}
// el villano de turno: uno por planeta, siempre en el mismo orden. ?villano=2 o ?tarjeta=2 en la dirección fuerzan otro, sin guardar nada
const URLP=new URLSearchParams(location.search);let prueba=null;{const n=+(URLP.get('villano')||URLP.get('tarjeta'));if(n)prueba=(Math.trunc(Math.abs(n))-1)%VILLANOS.length}
const cual=()=>prueba??J.planetas%VILLANOS.length,ADT={},adorno=i=>i?ADT[i]??=tex(`villanos/${VILLANOS[i].id}-adorno.webp`).catch(()=>{delete ADT[i];return null}):Promise.resolve(null);   // el primero no lleva adorno
async function viste(){const i=cual(),v=VILLANOS[i],t=await adorno(i);SOM.value.set(...v.som);LUZ.value.set(...v.luz);for(const o of ojos)o.s.material.color.set(v.ojo);
 adornoL.visible=!!t;if(t&&adornoL.material.map!==t)adornoL.material.map=t}
const guardaPlaneta=()=>{try{localStorage.setItem('sg-venc',J.venc);localStorage.setItem('sg-planetas',J.planetas)}catch{}};
function baraja(){const m=[];for(let n=1;n<=13;n++)for(let i=0;i<4;i++)m.push(n);for(let i=0;i<4;i++)m.push('mas');for(let i=0;i<2;i++)m.push('vida');for(let i=0;i<3;i++)m.push('doble','eclipse','tributo','vortice');m.push('calavera');for(let i=m.length-1;i>0;i--){const k=Math.random()*(i+1)|0;[m[i],m[k]]=[m[k],m[i]]}J.mazo=m}
const nums=()=>J.mano.map(c=>c.userData.tipo),suma=()=>nums().reduce((a,b)=>a+b,0)+J.extra.length*3,por2=()=>2**J.dobles.length,total=()=>suma()*Math.max(1,J.mano.length)*por2();
// la ronda más larga posible: siete números (o seis y la carta que la termina), todas las que van aparte y una más por cada corazón
const alcanza=()=>{const n=t=>J.mazo.filter(c=>c===t).length;return J.mazo.length>=7+n('mas')+n('doble')+n('tributo')+n('vortice')+2*n('vida')+guardados()};
const guardados=()=>J.reserva.filter(Boolean).length;
const riesgo=()=>{const h=new Set(nums());return J.mazo.filter(c=>c==='calavera'||h.has(c)).length/Math.max(1,J.mazo.length)};
const SVGA='<svg viewBox="0 0 34 40"><path d="M17 2C9 9 4 16 4 24a13 13 0 0 0 26 0C30 16 25 9 17 2z" fill="#49d9e8" stroke="#0b0812" stroke-width="3"/><path d="M17 14c-4 4-6 8-6 12a6 6 0 0 0 12 0c0-4-2-8-6-12z" fill="#e8fdff"/></svg>';
$('almas').innerHTML=SVGA.repeat(3);
const gemasTxt=n=>n===1?'1 gema':n+' gemas',GEMA=i=>`<svg class="gema" viewBox="0 0 24 32"><path d="M12 2l9 9v11l-9 8-9-8V11z" fill="#${COL[i].getHexString()}" stroke="#0b0812" stroke-width="2.5"/><path d="M12 6l-5 6v8l5-4z" fill="#fff" opacity=".6"/></svg>`;
$('gemas').innerHTML=COL.map((_,i)=>GEMA(i)).join('');
// fases: un círculo por victoria y, al final de la fila, el planeta a punto de estallar
$('fases').innerHTML='<i></i>'.repeat(REGLA.cada)+ICONO;
function fases(n=J.venc){const f=$('fases');[...f.children].forEach((c,i)=>c.classList.toggle('si',i<n));f.classList.toggle('casi',n===REGLA.cada-1);f.classList.toggle('lista',n>=REGLA.cada);f.setAttribute('aria-label',TEXTOS.fases(Math.min(n,REGLA.cada),REGLA.cada))}
async function ganaFase(n){fases(n);SON.gema(Math.min(6,n-1));await espera(n<REGLA.cada?.45:1.1)}
function pinta(){fases();[...$('almas').children].forEach((s,i)=>s.classList.toggle('no',i>=J.almas));$('almas').setAttribute('aria-label',`Te quedan ${J.almas} almas`);
 const v=Math.max(0,J.vida)/J.vidaMax;$('barra').style.transform=$('golpe').style.transform=`scaleX(${v})`;$('cuanto').textContent=`Nivel ${J.nivel} · ${Math.max(0,J.vida)}`;
 const r=riesgo(),n=J.mano.length,x=por2()*(J.siete?2:1),d=total()*(J.siete?2:1),lleno=d>0&&d>=J.vida,G=$('guardar');
 // el botón es un medidor: se llena según la vida que le queda al ser; lleno quiere decir que el golpe lo derrota
 $('poder').textContent=d;[...$('gemas').children].forEach((g,i)=>g.classList.toggle('si',i<n));G.style.setProperty('--carga',Math.min(1,d/Math.max(1,J.vida)));G.classList.toggle('con',d>0);G.classList.toggle('lleno',lleno);
 G.setAttribute('aria-label',`Atacar: ${n?`${suma()} por ${gemasTxt(n)}${x>1?` por ${x}`:''}, `:''}${d} de daño${lleno?', lo derrotas':''}`);{const n=guardados();$('riesgo').textContent=n?`tienes ${n} ♥`:''}
 {const c=cura(d),t=!d?'':lleno?'¡lo derrotas!':c?`se cura +${c}`:'no se cura';G.classList.toggle('hiere',d>0&&!c);if(t)$('efecto').textContent=t;G.setAttribute('aria-label',G.getAttribute('aria-label')+(t&&!lleno?`, ${t}`:''))}
 $('pedir').disabled=J.ocupado;$('pedir').classList.toggle('vort',J.vort);$('verbo').textContent=J.vort?'Vórtice':'Pedir';if(J.vort)$('riesgo').textContent=J.debe>1?`faltan ${J.debe}`:J.debe?'falta 1':'¡la última!';
 G.disabled=J.ocupado||!total();
 J.r=r;ser.ojoM=.1+Math.min(.5,n?r*1.3:0)}
// al encenderse la gema k, su multiplicador sale de ella y vuela hasta su lugar en el botón Atacar
function multiplica(k){
 const e=$('porgema'),m=$('marco').getBoundingClientRect(),b=$('gemas').children[k].getBoundingClientRect(),p=pos(k).project(cam),x=(p.x+1)/2*m.width,y=(1-p.y)/2*m.height;
 e.innerHTML=`<b>×${k+1}</b><span>${gemasTxt(k+1)}</span>`;e.style.cssText=`left:${x}px;top:${y}px;--c:#${COL[k].getHexString()};--dx:${b.width?b.left+b.width/2-m.left-x:0}px;--dy:${b.width?b.top+b.height/2-m.top-y:0}px`;
 for(const[o,c]of[[e,'si'],[$('poder'),'sumando']]){o.classList.remove(c);void o.offsetWidth;o.classList.add(c)}}
const cifra=(t,v)=>{const c=$('cifra');c.textContent=t;c.classList.toggle('cura',!!v);c.classList.remove('si');void c.offsetWidth;c.classList.add('si')};
const halo2=(o,c,m)=>{o.userData.bc.set(c);o.userData.bm=m};
const libre=()=>{J.ocupado=false;if(movido)recoloca();J.quieto=0;pinta()};

async function voltea(c,{s}=FRENTE){
 SON.vira();const q0=c.quaternion.clone(),q1=Q(-.06,0,-.03),qm=Q(-.06,Math.PI/2,0);
 await anima(.26,u=>{u<.5?c.quaternion.slerpQuaternions(q0,qm,u*2):c.quaternion.slerpQuaternions(qm,q1,u*2-1);c.scale.setScalar(s*(1+.18*Math.sin(Math.PI*u)))});}
async function pedir(){
 if(J.ocupado)return;J.ocupado=true;audio();calla();SON.toque();ACC.pedir();pinta();await espera(.32);await roba()}
// saca una carta y la resuelve; la pide el jugador o el Vórtice
async function roba(){
 const forzada=J.vort,r=J.r=riesgo();if(forzada){J.debe--;tira()}pinta();
 ser.m.gx=-6;ser.m.gy=62;ser.m.lean=-.03;await espera(.14);
 const tipo=J.mazo.pop(),c=nuevaCarta(tipo);pon(c,MAZO);SON.carta();ser.m.gx=26;ser.m.gy=-26;ser.m.giro=0;
 await va(c,FRENTE,.42,{arco:1.2,e:sale});ser.m.gx=ser.m.gy=0;ser.m.lean=0;
 // suspenso: más riesgo, más largo
 if(r>.1){ser.m.nod=.5;const lat=r>.3?2:1;for(let i=0;i<lat;i++){SON.late(r);halo2(c,0xff5a4a,.35+r);const p=c.position.clone();await anima(.3+r*.35,u=>{c.position.copy(p);if(!calma)c.position.x+=Math.sin(u*40)*.03*(r*2);c.scale.setScalar(FRENTE.s*(1+.06*Math.sin(Math.PI*u)))})}}
 await voltea(c);
 ser.m.nod=0;const rep=typeof tipo==='number'&&J.mano.find(o=>o.userData.tipo===tipo);
 halo2(c,rep?0xff2030:tipo==='eclipse'?0xfff0d0:tipo==='tributo'?0x3fffe0:tipo==='vortice'?0x4fb4ff:tipo==='calavera'?0xb04dff:tipo==='doble'?0xffa030:tipo==='mas'?0x5dff8a:tipo==='vida'?0xff6a86:0xffc45a,1);
 if(rep||tipo==='calavera')return pierde(c,rep);
 if(tipo==='eclipse')return eclipsa(c);
 if(tipo==='tributo')return tributa(c);
 if(tipo==='vortice')return arrastra(c);
 await espera(.26);
 if(tipo==='mas'){J.extra.push(c);SON.mas();await ordena();di('mas')}
 else if(tipo==='doble'){J.dobles.push(c);SON.doble();cifra('×2');await ordena();di('doble')}
 else if(tipo==='vida')await corazon(c);
 else{const k=J.mano.length;J.mano.push(c);const v=va(c,lugar(k),.4,{arco:.6});if(k<6){ACC.gana();await espera(.2);SON.gema(k)}pinta();multiplica(k);await v;if(k===6){halo2(c,0xffc45a,.3);return siete()}
  if(forzada){if(!J.debe)di('librado')}else if(k===0||Math.random()<.62)di(k<2?'poco':k<4?'medio':'mucho')}
 if(tipo!=='vida')halo2(c,0xffc45a,0);sigue()}
// la ronda continúa: con otra carta del Vórtice, si faltan, o con el turno del jugador
const sigue=()=>{if(J.debe)return roba();J.vort=false;libre()};

// Vórtice: saca tres cartas seguidas y no deja atacar hasta que termina. Otro Vórtice vuelve a contar desde tres.
// Se corta si la ronda acaba antes: carta repetida, Calavera, Eclipse o la séptima gema
async function arrastra(c){
 SON.remolino();flash('#4fb4ff',.3);chispas(c.position.clone(),COL[1],26,3);ser.m.nod=-.3;di('vortice',{dura:1.5});await espera(.75);
 const viejo=J.vortice;J.vortice=c;J.vort=true;J.debe=3;pinta();if(viejo)traga(viejo);
 await va(c,lugarV(),.5,{arco:.6,giro:.06});halo2(c,0x4fb4ff,.7);ser.m.nod=0;await espera(.35);sigue()}
// cada tirón baja la cuenta de la carta; con el último, el Vórtice se cierra
function tira(){const c=J.vortice;SON.vira();chispas(c.position.clone(),COL[1],12,2.2);if(!J.debe){J.vortice=null;return traga(c)}
 c.children[0].material.map=cara('vortice'+J.debe);const q=c.quaternion.clone(),s=lugarV().s;anima(.45,u=>{c.quaternion.copy(q);if(!calma)c.rotateZ(-Math.PI*2*u);c.scale.setScalar(s*(1+.16*Math.sin(Math.PI*u)))})}
const traga=c=>{const s=c.scale.x;return anima(.4,u=>{c.rotateZ(-.22);c.scale.setScalar(s*(1-u)+.001)}).then(()=>quita(c))};
function cierraVortice(){J.vort=false;J.debe=0;if(J.vortice){traga(J.vortice);J.vortice=null}}

// Corazón: se guarda solo y no se pierde al atacar ni al caer. Si los dos lugares están llenos, devuelve un alma
async function corazon(c){
 SON.vida();const i=J.reserva.indexOf(null);
 if(i>=0){J.reserva[i]=c;di('vida');SON.carta();await va(c,lugarR(i),.42,{arco:.5});halo2(c,0xff6a86,.35);return}
 const falta=J.almas<3;di(falta?'llenoAlma':'lleno');await espera(.5);chispas(c.position.clone(),COL[falta?5:0],22,2.6);
 const s=c.scale.x;await anima(.3,u=>c.scale.setScalar(s*(1-u)+.001));quita(c);if(falta){J.almas++;pinta()}}
// se detiene hasta que el jugador responda; true es el botón dorado
const elige=(si,siNota,no,noNota)=>new Promise(r=>{const M=$('marco'),fin=v=>()=>{audio();boton();luego=null;$('luego').hidden=true;M.classList.remove('eligiendo');SON.toque();calla();r(v)};
 M.classList.add('eligiendo');boton(si,fin(true));$('sigue').innerHTML=`${si}<small>${siNota}</small>`;luego=fin(false);$('luego').innerHTML=`${no}<small>${noNota}</small>`;$('luego').hidden=false});
// hace falta un corazón: el que se gastaría late y el juego pregunta
async function preguntaCorazon(){const h=J.reserva.findLast(Boolean);if(!h)return null;
 halo2(h,0xff6a86,1);SON.late(.6);ser.m.nod=.4;await espera(.35);di('pregunta',{dura:99});
 const si=await elige('Usar ♥','sigues en la ronda','No usar',J.almas>1?'pierdes la ronda':'pierdes la partida');ser.m.nod=0;halo2(h,0xff6a86,.35);
 if(!si)return null;J.reserva[J.reserva.indexOf(h)]=null;return h}

// Tributo: el ser se bebe la carta y gana vida, incluso por encima de su máximo. No ocupa lugar y la ronda sigue
const TRIBUTO=.15;
async function tributa(c){
 await espera(.45);di('tributo');ser.m.nod=-.35;ser.m.lean=.03;SON.carta();
 await va(c,{p:px(378,430,-1),q:Q(-.3,0,.5),s:24*kz(-1)},.5,{arco:.5,giro:.02});quita(c);
 const mas=Math.round(J.vidaMax*TRIBUTO),boca=px(378,430,-1);J.vida+=mas;J.vidaMax=Math.max(J.vidaMax,J.vida);
 SON.vida();cifra('+'+mas,1);flash('#3fffe0',.22);chispas(boca,COL[5],16,2.4);chispas(boca,COL[2],10,1.8);pinta();
 await espera(.7);ser.m.nod=0;ser.m.lean=0;sigue()}

// Eclipse: obliga a atacar con el poder que haya. Sin poder, la ronda termina sin golpe y sin perder un alma
async function eclipsa(c){
 cierraVortice();
 SON.eclipse();flash('#fff0d0',.4);chispas(c.position.clone(),COL[6],26,3);const hay=[...J.mano,...aparte()];hay.forEach(o=>halo2(o,0xfff0d0,1));di('eclipse',{dura:.9});
 await espera(1.35);const lista=total()?[c]:[c,...hay];if(!total()){J.dobles=[]}
 await Promise.all(lista.map(o=>{const s=o.scale.x;return anima(.25,u=>o.scale.setScalar(s*(1-u)+.001)).then(()=>quita(o))}));
 if(total())return descarga(1);await finRonda()}

// número repetido (rep es la carta que ya estaba) o Calavera (sin rep)
async function pierde(c,rep){
 if(rep)halo2(rep,0xff2030,1);
 const h=await preguntaCorazon();
 if(h){SON.vida();halo2(h,0xff6a86,1);await va(h,{p:FRENTE.p.clone().add(V3(.25,-.2,.3)),q:Q(0,0,.2),s:FRENTE.s*.8},.4,{arco:.8});SON.impacto();flash('#ff8aa0',.4);chispas(c.position.clone(),COL[0],30,3.4);
  const a=c.scale.x,b=h.scale.x;await anima(.28,u=>{c.scale.setScalar(a*(1-u)+.001);h.scale.setScalar(b*(1-u)+.001);c.rotateZ(.2);h.rotateZ(-.2)});quita(c);quita(h);if(rep)halo2(rep,0xffc45a,0);ordena();di('salva');ser.golpe=.4;return sigue()}
 cierraVortice();
 if(rep){SON.pierde();ACC.repetida()}else{SON.pierde();ACC.repetida('#8a2be2',COL[4]);[...J.mano,...aparte()].forEach(o=>halo2(o,0xb04dff,1))}
 ser.m.lean=.05;ser.m.nod=-.6;ser.ojoM=.95;J.almas--;pinta();ser.ojoM=.95;
 await espera(.85);di(rep?'pierde':'calavera',{dura:1});
 const todas=[c,...J.mano,...aparte()];J.mano=[];J.extra=[];J.dobles=[];
 await espera(.2);
 await Promise.all(todas.map((o,i)=>{const p=o.position.clone(),v=V3((Math.random()-.5)*3,1.5+Math.random()*2,1+Math.random()),g=(Math.random()-.5)*.3,s=o.scale.x;return espera(i*.03).then(()=>anima(.85,u=>{o.position.set(p.x+v.x*u,p.y+v.y*u-9*u*u,p.z+v.z*u);o.rotateZ(g);o.rotateX(g*.6);o.scale.setScalar(s*(1-.3*u))},u=>u))}));todas.forEach(quita);
 await espera(.5);ser.m.lean=0;ser.m.nod=0;
 if(J.almas<=0)return fin();
 await finRonda()}

// Herida: un golpe que quita al menos dos tercios de la vida que le queda no lo deja curarse; uno más flojo, sí.
// La marca del botón Atacar está en ese punto. cura(d) es lo que recuperará tras un golpe de d, antes de darlo
const HERIDA=2/3,CURA=.25;
const cura=d=>d>=J.vida*HERIDA?0:Math.min(J.vidaMax-J.vida+d,Math.round(J.vidaMax*CURA));
$('guardar').style.setProperty('--herida',HERIDA);
async function descarga(mult){
 const n=J.mano.length,poder=total()*mult,or=[];for(let i=0;i<n;i++)or.push([pos(i),COL[i]]);if(!or.length)or.push([punta(),COL[2]]);
 SON.carga();if(mult===1){ACC.guardar();await espera(.62)}else{ACC.guardar();await espera(.62)}
 const todas=[...J.mano,...aparte()];J.siete=false;J.mano=[];J.extra=[];J.dobles=[];
 todas.forEach(o=>{const s=o.scale.x,p=o.position.clone();halo2(o,0x9ff0ff,1);anima(.4,u=>{o.scale.setScalar(s*(1-u)+.001);o.position.set(p.x,p.y+u*.6,p.z)}).then(()=>quita(o))});
 const cabeza=px(378,330,-2.5);
 await Promise.all(or.map(([p,c],i)=>{const s=sprite(halo,{...ADD,color:c,depthTest:false}),lado=(i%2?1:-1)*(1+Math.random()*1.6);s.scale.setScalar(1.1);return espera(i*.05).then(()=>anima(.42,u=>{s.position.lerpVectors(p,cabeza,u);s.position.x+=Math.sin(Math.PI*u)*lado;if(Math.random()<.7)chispas(s.position,c,1,.5)},u=>u*u)).then(()=>{S.remove(s);ser.golpe=Math.min(1.3,ser.golpe+.35);chispas(cabeza,c,8,3)})}));
 SON.impacto();flash('#ffe9b0',Math.min(.34,.14+poder/250));ser.golpe=1.2;ser.m.lean=.07;const mas=cura(poder);J.vida-=poder;cifra('-'+poder);pinta();
 di(mas?'poquito':'dano');await espera(1.15);ser.m.lean=0;
 if(J.vida<=0)return sube();
 if(!mas){cifra('¡Herido!');ser.golpe=.6;ser.m.nod=.5;SON.quiebra();flash('#ff5a3c',.2);chispas(cabeza,COL[0],22,2.6);di('herido',{dura:1.1});await espera(.8);ser.m.nod=0}
 else{J.vida+=mas;cifra('+'+mas,1);pinta();SON.vida();for(let i=0;i<4;i++)chispas(cabeza.clone().add(V3((Math.random()-.5)*2,-.6,0)),COL[2],5,1.6);di('cura',{dura:1.1});await espera(.5)}
 await finRonda()}
// entre una ronda y otra: si el mazo no alcanza para la siguiente, el ser baraja uno nuevo
async function finRonda(){if(!alcanza()){await espera(.7);di('mazo');await mazoNuevo()}libre()}
// botón Atacar
async function guardar(){if(J.ocupado||!total())return;J.ocupado=true;audio();calla();pinta();await descarga(1)}
async function siete(){cierraVortice();J.siete=true;pinta();SON.siete();ACC.siete();J.mano.forEach((o,i)=>halo2(o,COL[i],1));ser.golpe=.5;di('siete',{dura:.8});cifra('¡7 gemas! ×2');await espera(2);await descarga(2)}
const TINTE=[0xffffff,0xffc9b0,0xb9e4ff,0xe2b8ff,0xffb0b8,0xc8ffd0];
const callaVoz=(t=.25)=>{if(!voz)return;const x=voz;try{x.g.gain.setTargetAtTime(0,AC.currentTime,t/3);x.o.stop(AC.currentTime+t*2)}catch{}voz=null;ser.bocaM=0};
async function sube(){di('derrota',{dura:3});ser.m.nod=.9;ser.m.lean=-.05;ser.golpe=.4;
 await espera(1.15);DISC.value.set(0x7fe9ff);SON.disuelve();
 let cae=0;await anima(1.25,u=>{DIS.value=u;if(u>cae){cae+=.07;chispas(px(230+Math.random()*300,120+u*520,-2),COL[5],4,1.5)}if(u>.62&&habla)calla();if(u>.7)callaVoz(.3)},u=>u);
 DIS.value=1;calla();callaVoz(.1);ser.boca=0;await espera(.35);
 J.venc++;guardaPlaneta();await ganaFase(Math.min(J.venc,REGLA.cada));let regalo=false;if(J.venc>=REGLA.cada){regalo=await chasquido();J.venc=0;const i=cual();if(regalo)J.planetas++;guardaPlaneta();if(regalo){prueba=null;pintaAlbum();adorno(cual());await tarjetas.entrega(i,Math.max(1,cuantas(i,J.planetas)));await viste()}}
 if(regalo)amanece();await mazoNuevo();   // con el ser fuera de escena
 J.nivel++;J.vidaMax=120+60*(J.nivel-1);J.vida=J.vidaMax;J.almas=regalo?3:Math.min(3,J.almas+1);if(J.nivel>J.mejor){J.mejor=J.nivel;try{localStorage.setItem('sg-mejor',J.mejor)}catch{}}
 const c=new T.Color(TINTE[(J.nivel-1)%TINTE.length]);[...capas,garraD].forEach(m=>m.material.color.copy(c));ser.m.nod=0;ser.m.lean=0;ser.lean=0;ser.nod=0;pinta();
 cifra('Nivel '+J.nivel);SON.siete();if(!regalo)amanece();DISC.value.set(0xffa04a);await anima(1.05,u=>{DIS.value=1-u},u=>u);DIS.value=0;ser.ojoM=1;await espera(.1);di(J.venc===REGLA.cada-1?'casi':'sube');await espera(.6);
 if(regalo){await espera(.8);const c=nuevaCarta('vida');pon(c,MAZO);SON.carta();await va(c,FRENTE,.42,{arco:1.2,e:sale});await voltea(c);halo2(c,0xff6a86,1);await corazon(c)}
 libre()}
// ---------- chasquido final: cada REGLA.cada victorias, con el ser fuera de escena (el resto está en chasquido.js)
let temblor=0,momento=null,tocaEn=null;const cuadros=new Set;
const orden=t=>{const o=$('orden');if(t)o.textContent=t;o.classList.toggle('si',!!t)};
const calor=()=>.8*Math.min(1,J.venc/(REGLA.cada-1))**1.5;    // las grietas del planeta anuncian cuánto falta
async function chasquido(){const M=$('marco');M.classList.add('previo','climax');for(const o of ojos)o.s.visible=false;
 tarjetas.precarga(cual());const gano=await momento();for(const o of ojos)o.s.visible=true;M.classList.remove('previo','climax');return gano}
// el planeta (o uno nuevo, si el anterior estalló) aparece en su sitio con las grietas al día
function amanece(){const u=planeta.userData.u,a=u.uA.value,c=u.uCalor.value;tinte(planeta,VILLANOS[cual()].giro);anima(1.6,v=>{u.uA.value=a+(1-a)*v;u.uCalor.value=c+(calor()-c)*v})}
// ?chasquido en la dirección lo muestra al empezar, sin premio y sin gastar victorias
async function ensayo(){J.ocupado=true;pinta();$('marco').classList.add('previo');await pulsa('Probar');di('derrota',{dura:1.4});await espera(1);SON.disuelve();await anima(1.1,u=>{DIS.value=u},u=>u);DIS.value=1;calla();callaVoz(.1);
 for(let n=1;n<=REGLA.cada;n++)await ganaFase(n);
 if(await chasquido())await tarjetas.entrega(cual());fases();amanece();await anima(1,u=>{DIS.value=1-u},u=>u);DIS.value=0;ser.ojoM=1}
// ?mazo en la dirección muestra los dos barajados cortos al empezar: entre rondas y al vencer al ser
async function ensayoMazo(){J.ocupado=true;pinta();$('marco').classList.add('previo');await pulsa('Probar');di('mazo');await mazoNuevo();await espera(.9);
 di('derrota',{dura:1.4});await espera(1);SON.disuelve();await anima(1.1,u=>{DIS.value=u},u=>u);DIS.value=1;calla();callaVoz(.1);await mazoNuevo();await anima(1,u=>{DIS.value=1-u},u=>u);DIS.value=0;ser.ojoM=1}
// ?derrota en la dirección muestra el final de la partida al empezar; "Otra vez" sigue con una partida normal
async function ensayoFin(){J.ocupado=true;pinta();$('marco').classList.add('previo');await pulsa('Probar');J.almas=0;pinta();await fin()}
// ?tarjeta en la dirección entrega una tarjeta al empezar, sin guardarla (?tarjeta=4, la del cuarto villano); ?coleccion enseña la colección completa
async function ensayoTarjeta(){J.ocupado=true;pinta();$('marco').classList.add('previo');await pulsa('Ver tarjeta');await tarjetas.entrega(cual())}
const tarjetas=creaTarjetas({marco:$('marco'),base:A,planetas:()=>J.planetas,dorso:()=>dorsoURL??=cara('dorso').image.toDataURL(),espera,SON,audio});let dorsoURL;
const pintaAlbum=()=>{const n=Math.min(J.planetas,VILLANOS.length);$('album').lastElementChild.textContent=n||'';$('album').setAttribute('aria-label',`Colección de villanos: ${n} de ${VILLANOS.length}`)};pintaAlbum();
$('album').onclick=$('verCol').onclick=()=>{audio();SON.vira();tarjetas.abre()};
// se acabaron las almas: el guantelete se parte y cae (derrota.js), y luego sale el resultado. Cuando ya se soltó, un toque lo adelanta
let derrota=null;
async function fin(){calla();callaVoz(.4);inicio();pinta();ser.m.nod=-.5;ser.ojoM=.95;
 await new Promise(r=>derrota.rompe(()=>tocaEn=r).then(r));tocaEn=null;ser.m.nod=0;const f=$('fin');f.querySelector('h1').textContent='El mazo gana';f.querySelector('p').textContent=`Llegaste al nivel ${J.nivel}. Tu mejor marca es el nivel ${Math.max(J.mejor,J.nivel)}. ${TEXTOS.falta(REGLA.cada-J.venc)}`;f.classList.add('si')}
function nueva(){if(!$('fin').classList.contains('si'))return;derrota.entera();inicio();act.y=-6;vel.y=0;pose({},60,13);   // la mano vuelve entera, desde abajo
 J.reserva.forEach(o=>o&&quita(o));Object.assign(J,{nivel:1,vidaMax:120,vida:120,almas:3,reserva:[null,null]});[...capas,garraD].forEach(m=>m.material.color.set(0xffffff));baraja();$('fin').classList.remove('si');pinta();di('otra');prepara()}

// ---------- antes de jugar: explicación (solo la primera vez), barajado y corte del mazo
const NB=18;                                  // cartas que se ven al barajar; el mazo de verdad es J.mazo
let baza=[],corte=null,fase=null,luego=null,prisa=1;     // fase: qué hace el botón dorado en este momento; luego, el de la izquierda
const boton=(txt,f)=>{fase=f;const b=$('sigue');b.hidden=!f;if(f)b.textContent=txt};
const pulsa=txt=>new Promise(r=>boton(txt,()=>{audio();boton();r()}));
const primera=()=>{try{return!localStorage.getItem('sg-visto')}catch{return false}};
// ?vortice en la dirección deja un Vórtice como primera carta de la primera partida
let probarVortice=new URLSearchParams(location.search).has('vortice');
async function prepara(){
 J.ocupado=true;pinta();$('marco').classList.add('previo');
 if(primera()){await explica();try{localStorage.setItem('sg-visto','1')}catch{}}
 // el navegador no deja sonar nada hasta el primer toque: por eso el primer barajado lo pide el jugador
 else if(AC?.state!=='running')await pulsa('Barajar');
 await baraja3D();await parte();if(probarVortice){probarVortice=false;const m=J.mazo,i=m.indexOf('vortice'),u=m.length-1;[m[i],m[u]]=[m[u],m[i]]}$('marco').classList.remove('previo');libre()}

// dos números distintos encienden gemas y el tercero repite: se ve lo que pasa sin gastar un alma
async function explica(){
 let fuera=false;const toque=pulsa('Saltar').then(()=>fuera=true),pausa=s=>Promise.race([espera(s),toque]);
 const saca=async(n,a=FRENTE)=>{const c=nuevaCarta(n);muestra.push(c);pon(c,MAZO);SON.carta();await va(c,a,.42,{arco:1.2,e:sale});await voltea(c,a);return c};
 const demo=async()=>{
  di('ense1',{dura:99});await pausa(.5);
  for(const[k,n]of[4,9].entries()){if(fuera)return;const c=await saca(n);halo2(c,0xffc45a,1);if(fuera)return;ACC.gana();SON.gema(k);multiplica(k);if(k)di('enseX',{dura:99});await va(c,lugar(k),.4,{arco:.6});halo2(c,0xffc45a,0);await pausa(k?1.6:.8)}
  if(fuera)return;const c=await saca(4,{...FRENTE,p:px(555,800,.6),s:165*kz(.6)}); // más abajo, para que el globo no la tape
  if(fuera)return;
  halo2(c,0xff2030,1);halo2(muestra[0],0xff2030,1);SON.pierde();ACC.repetida();di('ense2',{dura:99});ser.m.nod=-.6;await pausa(1.4);ser.m.nod=0;if(!fuera)$('sigue').textContent='Entendido'};
 const d=demo();await toque;await d;calla();ser.m.nod=0;ACC.reposo();
 const m=muestra.splice(0);await Promise.all(m.map(o=>{const s=o.scale.x;return anima(.22,u=>o.scale.setScalar(s*(1-u)+.001)).then(()=>quita(o))}))}

// el mazo flota sobre la mesa, entre el ser y la mano. dx, dy en píxeles de la ilustración
const mesaB=()=>ENC.ancho?{y:752,w:112,paso:36}:{y:795,w:128,paso:29};
const enMesa=(j,dx=0,dy=0,rz=0)=>{const m=mesaB();return{p:px(378+dx,m.y+dy-j*1.3,-1+j*.014),q:Q(-.35,0,rz),s:m.w*kz(-1)}};
const enMazo=j=>{const f=j/(NB-1)*5;return{p:mazoBase().add(V3(0,f*.03,f*.02)),q:Q(TILT,0,.16),s:MAZO.s}};
const enFila=(l,a,d,cada,o,ruido)=>Promise.all(l.map((c,i)=>espera(i*cada*prisa).then(()=>{ruido?.();return va(c,a(i),d*prisa,o)})));
// las cartas del mazo pasan al centro de la mesa
async function alCentro(){
 for(let j=0;j<NB;j++){const c=nuevaCarta('dorso');pon(c,enMazo(j));baza.push(c)}pila.forEach(m=>m.visible=false);
 SON.carta();ser.m.gx=20;ser.m.gy=-20;await enFila(baza,j=>enMesa(j),.36,.008,{arco:.8})}
// dos montones que se entreveran carta por carta
async function entrevera(v){
  const h=NB/2;SON.vira();ser.m.gx=v?-14:22;ser.m.gy=v?24:-24;
  await Promise.all(baza.map((c,j)=>va(c,j<h?enMesa(j,-105,0,.17):enMesa(j-h,105,0,-.17),.22*prisa,{arco:.2})));
  baza=baza.map((_,j)=>baza[(j>>1)+(j%2?h:0)]);
  await enFila(baza,j=>enMesa(j),.17,.032,{arco:.35},SON.tic);SON.toque()}
async function alMazo(){SON.carta();await enFila(baza,enMazo,.34,.01,{arco:.7});pila.forEach(m=>m.visible=true);baza.forEach(quita);baza=[]}
// barajado corto, sin corte: al vencer al ser y entre rondas. Un toque lo acelera
async function mazoNuevo(){baraja();prisa=.72;await alCentro();await entrevera(0);ser.m.gx=ser.m.gy=0;await alMazo()}
async function baraja3D(){
 baraja();prisa=1;di('baraja',{dura:1.4});await alCentro();for(let v=0;v<(calma?1:2);v++)await entrevera(v);
 if(!calma){ // remolino: las cartas orbitan como una galaxia y vuelven al montón
  SON.remolino();ser.m.gx=0;ser.m.gy=-40;ser.m.nod=-.35;
  await anima(1.15*prisa,u=>{const r=Math.sin(Math.PI*u);baza.forEach((c,j)=>{const a=j/NB*Math.PI*2+u*Math.PI*3,e=enMesa(j,Math.cos(a)*235*r,Math.sin(a)*82*r,u*Math.PI*2);e.p.z+=Math.sin(a)*.5*r;e.s*=1-.22*r;pon(c,e);halo2(c,COL[j%7],r*.55);if(Math.random()<.05)chispas(e.p,COL[j%7],1,.6)})});
  baza.forEach(c=>halo2(c,0xffc45a,0));SON.impacto(.55);sacudida=.3}
 ser.m.gx=ser.m.gy=ser.m.nod=0}

// el jugador elige el punto: las cartas se abren en abanico y se separan bajo su dedo
const hueco=c=>{const m=mesaB();return 378+(c-NB/2)*m.paso};
const enAbanico=(j,c)=>{const m=mesaB(),n=(j-(NB-1)/2)/((NB-1)/2),d=j<c?c-1-j:j-c,cerca=Math.max(0,1-d/3);
 const a=enMesa(0,(j-(NB-1)/2)*m.paso+(j<c?-24:24),n*n*22-cerca*12,-n*.1+(j<c?1:-1)*cerca*.05);a.p.z+=j*.014;return a};
function apunta(X){if(!corte)return;corte.suyo=true;const m=mesaB();ponCorte(Math.round((X-378)/m.paso+NB/2))}
function ponCorte(c){c=Math.min(NB-1,Math.max(1,c));if(c===corte.c)return;corte.c=c;SON.tic()}
function cortePaso(dt){
 // mientras no toque nada, el hueco pasea para invitarlo
 if(!corte.suyo&&!calma)corte.c=Math.round(NB/2+Math.sin((corte.t+=dt)*1.3)*5);
 const c=corte.c,k=1-Math.exp(-dt*13);baza.forEach((o,j)=>{const a=enAbanico(j,c);o.position.lerp(a.p,k);o.quaternion.slerp(a.q,k);o.scale.setScalar(o.scale.x+(a.s-o.scale.x)*k);halo2(o,0xffd27a,j===c||j===c-1?.75:0)});
 // el índice del guantelete sigue el hueco
 const ek=ENC.mano.s/.9;pose({i:-.04,m:.8,a:.88,n:.92,pu:.6,y:.12,x:((hueco(c)-378)*kz(0)-ENC.mano.x)/ek+.42},90,16)}
async function parte(){
 SON.carta();di('corta',{dura:99});corte={c:NB/2,t:0,suyo:calma};await pulsa('Partir aquí');
 const c=corte.c;corte=null;calla();SON.vira();SON.toque();flash('#ffe9b0',.2);sacudida=.6;for(let i=0;i<5;i++)chispas(px(hueco(c),mesaB().y-70+i*35,-.5),COL[6],5,1.8);
 inicio();pose({i:-.05,m:-.05,a:-.05,n:-.05,pu:.3,rx:-.35,y:.3},260,17);en(.45,()=>pose({}));
 // J.mazo se roba por el final: ese extremo es la parte de arriba, a la derecha del abanico
 const n=J.mazo.length,k=Math.min(n-1,Math.max(1,Math.round(n*c/NB)));J.mazo=[...J.mazo.slice(k),...J.mazo.slice(0,k)];
 const abajo=baza.slice(0,c),arriba=baza.slice(c);baza.forEach(o=>halo2(o,0xffc45a,0));
 await Promise.all([...abajo.map((o,j)=>va(o,enMesa(j,-110,0,.08),.28)),...arriba.map((o,j)=>va(o,enMesa(j,110,0,-.08),.28))]);
 di('cortado',{dura:1.1});
 // lo de abajo pasa encima
 baza=[...arriba,...abajo];await Promise.all([...arriba.map((o,j)=>va(o,enMesa(j),.3)),...abajo.map((o,j)=>va(o,enMesa(arriba.length+j),.42,{arco:1.1}))]);
 SON.toque();await espera(.12);await alMazo()}
{const M=$('marco'),X=e=>{const b=M.getBoundingClientRect();return{x:ENC.x+(e.clientX-b.left)/b.width*ENC.w,y:ENC.y+(e.clientY-b.top)/b.height*ENC.h}};let baja=null;
 const zona=e=>{const p=X(e);return!e.target.closest('button')&&p.y>620&&p};
 M.addEventListener('pointerdown',e=>{if(tocaEn&&!e.target.closest('#son'))return tocaEn();baja=null;if(!fase&&baza.length)prisa=.4;const p=zona(e);if(p){baja=corte;if(corte)apunta(p.x)}});
 M.addEventListener('pointermove',e=>{const p=corte&&zona(e);if(p)apunta(p.x)});
 M.addEventListener('pointerup',e=>{if(corte&&baja===corte&&zona(e))fase?.();baja=null})}
$('sigue').onclick=e=>fase?.(e);
$('luego').onclick=()=>luego?.();
$('pedir').onclick=pedir;$('guardar').onclick=guardar;$('otra').onclick=nueva;
addEventListener('keydown',e=>{
 if(corte&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){e.preventDefault();corte.suyo=true;ponCorte(corte.c+(e.code==='ArrowLeft'?-1:1));return}
 if(e.repeat)return;if(!fase&&tocaEn&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();return tocaEn()}
 if(luego&&(e.code==='ArrowLeft'||e.code==='ArrowRight')){e.preventDefault();return e.code==='ArrowRight'?fase():luego()}
 if(fase){if((e.code==='Space'||e.code==='Enter')&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();fase()}return}
 if(e.code==='Space'||e.code==='ArrowRight'){e.preventDefault();$('fin').classList.contains('si')?nueva():pedir()}if(e.code==='Enter'||e.code==='ArrowLeft'){if(document.activeElement?.tagName==='BUTTON')return;e.preventDefault();guardar()}});

// dentro de un portal, la rueda y las flechas no deben mover la página que contiene el juego
addEventListener('wheel',e=>e.preventDefault(),{passive:false});
addEventListener('keydown',e=>{if(e.code==='ArrowUp'||e.code==='ArrowDown')e.preventDefault()});

// ---------- cuadro del juego (lo llama paso(), después de mover la mano)
let mirX=0,mirY=0,cx=0,cy=0;addEventListener('pointermove',e=>{mirX=e.clientX/innerWidth-.5;mirY=e.clientY/innerHeight-.5});
function juegoPaso(dt){
 const t=reloj;esperas=esperas.filter(e=>(e.t-=dt)>0||(e.r(),false));
 tw=tw.filter(a=>{a.t+=dt;const u=Math.min(1,a.t/a.d);a.f(a.e(u));if(u>=1){a.r();return false}return true});
 if(corte)cortePaso(dt);hablaPaso(dt);for(const f of cuadros)if(!f(dt))cuadros.delete(f);flota(t);if(J.listo){mueveSer(dt,t);if(!J.ocupado&&!tarjetas.abierta){J.quieto+=dt;if(J.quieto>9){J.quieto=-6;di('ocio');ser.tam=.5}}}
 for(const o of vivas){const b=o.userData.b.material;b.color.copy(o.userData.bc);b.opacity+=((o.userData.bm*(.8+.2*Math.sin(t*7)))-b.opacity)*Math.min(1,dt*10)}
 const m=calma?0:1;cx+=((mirX*.9+Math.sin(t*.31)*.22)*m-cx)*Math.min(1,dt*2.5);cy+=((-mirY*.5+Math.sin(t*.23)*.12)*m-cy)*Math.min(1,dt*2.5);
 temblor*=Math.exp(-dt*2.6);const tb=calma?0:temblor*.12;cam.position.set(cx+Math.sin(t*61)*tb,cy+Math.sin(t*73)*tb,D);cam.lookAt(0,0,0);R.clear();R.render(S0,cam);R.clearDepth()}

// ---------- arranque
const haceRanura=corazon=>{const c=document.createElement('canvas');c.width=200;c.height=280;const g=c.getContext('2d');g.strokeStyle='#1b1016';g.lineWidth=9;g.beginPath();g.roundRect(10,10,180,260,18);g.stroke();g.strokeStyle='#e9b75a';g.lineWidth=3.5;g.globalAlpha=.75;g.stroke();g.globalAlpha=.2;g.fillStyle='#120a14';g.fill();g.globalAlpha=.55;g.lineWidth=4;g.beginPath();if(corazon){g.strokeStyle='#ff8a96';g.lineWidth=7;g.globalAlpha=.8;g.moveTo(100,182);g.bezierCurveTo(22,130,58,78,100,116);g.bezierCurveTo(142,78,178,130,100,182)}else{g.moveTo(100,104);g.lineTo(124,140);g.lineTo(100,176);g.lineTo(76,140)}g.closePath();g.stroke();const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t},ranura=haceRanura();
const manoLista=new Promise(r=>listo?r():addEventListener('mano-lista',r,{once:true}));
(async()=>{let pintadas=0;try{
 const letra=Promise.race([document.fonts.load('700 100px "Grenze Gotisch"','0123456789+'),new Promise(r=>setTimeout(r,1800))]).catch(()=>{});
 const[f,s,b,p,me,ga,ii,id,ro,pl]=await Promise.all(['fondo.webp','ser.webp','boca.webp','parpados.webp','mesa.webp','garra.webp','isla-izq.webp','isla-der.webp','rocas.webp','planeta.webp'].map(async u=>{const t=await tex(u);carga.va('arte',++pintadas/10);return t}));await Promise.all([letra,manoLista]);
 const suelta=(t,w,h,z,orden)=>capa(t,378-w/2,672-h/2,w,h,z,orden);
 // el cielo mide el doble de alto: la mitad de abajo repite la de arriba en espejo y queda casi toda tras la mesa
 f.wrapT=T.MirroredRepeatWrapping;fondoL=suelta(f,1344,1512,-7,-20);{const u=fondoL.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setY(i,u.getY(i)*2-1)}
 planeta=creaPlaneta(pl,kz,-6.8);S0.add(planeta);tinte(planeta,VILLANOS[cual()].giro);planeta.userData.u.uCalor.value=calor();
 momento=creaMomento({S0,planeta,kz,px,anima,espera,halo,radial,SON,COL,brillo,chispas,pos,poner,flash,cifra,boton,orden,calma,pose:(...a)=>{inicio();pose(...a)},sitio:()=>sitio(planeta,ENC,reloj,calma),
  tiembla:v=>temblor=Math.max(temblor,v),estallido:v=>est=v,toca:f=>tocaEn=f,cadaCuadro:f=>cuadros.add(f)});
 derrota=creaDerrota({S,N,mano,gemas,borde,COL,brillo,chispas,poner,pose,lanzar,sombra,flash,espera,SON,calma,cadaCuadro:f=>cuadros.add(f),estallido:v=>est=v});
 mesaL=suelta(me,1238,535,-2,-10);
 // lo que flota: v velocidad, a píxeles que sube y baja, g giro, f desfase; el tinte lo aleja
 const flotante=(t,w,h,z,orden,tinte,u)=>{const m=suelta(t,w,h,z,orden);m.material.color.set(tinte);Object.assign(m.userData,{w,...u});flotan.push(m);return m};
 flotante(ii,732,680,-5.4,-17,0xc9c6ea,{v:.5,a:9,g:.012,f:0});flotante(id,730,943,-5.4,-17,0xc9c6ea,{v:.43,a:10,g:.01,f:2});
 for(let i=0;i<6;i++){const lejos=i===2||i===3,m=flotante(ro,256,256,lejos?-6.4:-4.6,lejos?-18:-16,lejos?0x8c88c0:0xb9b4dc,{v:.6+i*.09,a:lejos?6:13,g:.1,f:i*1.7}),u=m.geometry.attributes.uv;
  for(let k=0;k<u.count;k++)u.setXY(k,(u.getX(k)+i%3)/3,(u.getY(k)+(i<3?1:0))/2)}
 decorado();
 const cuerpo=capa(s,0,0,756,1000,-4,-15,20,26);bocaL=capa(b,270,300,220,200,-4,-14,8,32);parpL=capa(p,262,212,228,60,-4,-13,6,2);adornoL=capa(null,0,0,756,700,-4,-12.9,20,18);adornoL.visible=false;capas=[cuerpo,bocaL,parpL,adornoL];
 garraD=capa(ga,590,625,166,125,-1.9,-8);
 for(const m of[...capas,garraD])disuelve(m.material,m!==adornoL);
 for(const o of ojos){o.s=sprite(halo,{...ADD,color:0xff7a2a,depthTest:false,opacity:0});S.remove(o.s);S0.add(o.s);o.s.renderOrder=-12}
 await viste();
 FILA.forEach((_,i)=>{const a=lugar(i),m=new T.Mesh(GC,new T.MeshBasicMaterial({map:ranura,transparent:true,depthTest:false,depthWrite:false}));pon(m,a);m.renderOrder=-7;S0.add(m);ranuras.push(m)});
 {const t=haceRanura(true);for(let i=0;i<2;i++){const m=new T.Mesh(GC,new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));m.renderOrder=-7;S0.add(m);ranurasR.push(m)}}
 for(let i=0;i<6;i++){const m=new T.Mesh(GC,new T.MeshBasicMaterial({map:cara('dorso'),transparent:true,alphaTest:.4,color:i<5?0x8a7a98:0xffffff}));pon(m,{p:MAZO.p.clone().add(V3(0,i*.03,i*.02)),q:Q(TILT,0,.16+(i%2)*.02),s:MAZO.s});S.add(m);pila.push(m)}
 recoloca();for(let n=1;n<=13;n++)R.initTexture(cara(n));for(const k of['mas','vida','doble','eclipse','calavera','tributo','vortice','vortice2','vortice1'])R.initTexture(cara(k));
 poner(0);baraja();await carga.cierra();J.listo=true;const ver=URLP;if(ver.has('derrota'))return ensayoFin();if(ver.has('chasquido'))await ensayo();else if(ver.has('mazo'))await ensayoMazo();else if(ver.has('tarjeta'))await ensayoTarjeta();else if(ver.has('coleccion'))await tarjetas.abre(true);else if(!primera())di('inicio',{dura:2.6});prepara()
}catch(e){console.error(e);carga.falla('No se pudo cargar el juego. Recarga la página.')}})();
if(import.meta.env.DEV)window.__juego={tarjetas,chasquido,pose,poner,planeta:()=>planeta,sube,fin,ENC,J,R,ser,di,BUF,audio,DIS,paso,pedir,guardar,avanza:async s=>{for(let i=0;i<s*40;i++){paso(.025);await new Promise(r=>setTimeout(r,0))}},pinta,get corte(){return corte},get baza(){return baza}};
requestAnimationFrame(bucle);
