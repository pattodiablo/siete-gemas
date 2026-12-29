// El planeta del fondo y el "chasquido final" con que el jugador puede destruirlo.
// Para cambiar el gesto o los textos sin tocar nada más: TEXTOS, GESTO y REGLA.
import * as T from 'three';
export const REGLA={cada:3,intentos:3,vuelta:1.7,margen:.15};   // cada cuántas victorias; segundos que tarda el aro en cerrarse; margen de acierto (parte del radio)
export const TEXTOS={titulo:'¡Chasquido final!',boton:'¡Chasquear!',orden:'Toca cuando el aro llegue al borde del planeta',pronto:'¡Muy pronto!',tarde:'¡Muy tarde!',
 quedan:n=>n===1?'Queda un intento':`Quedan ${n} intentos`,logrado:'¡Planeta destruido!',resiste:'El planeta resistió',premio:'Almas llenas y un corazón de regalo',vuelve:n=>`Tendrás otra oportunidad en ${n} victorias`,
 fases:(n,t)=>`Victorias para destruir el planeta: ${n} de ${t}`,
 falta:n=>n===1?'Con una victoria más podrás destruir el planeta.':`Con ${n} victorias más podrás destruir el planeta.`};
// poses de la mano (los mismos nombres que LIBRE en juego.js): listo sostiene la tensión, suelta es el golpe
export const GESTO={listo:{i:.45,m:.75,a:.92,n:1,pu:1.5,ry:1.1,rx:-.05,y:.24,z:.8},suelta:{i:.08,m:1.12,a:1,n:1.05,pu:-.25,ry:.85,rx:.16,y:.42,z:1}};
// el planeta partiéndose, al final de la fila de fases
export const ICONO='<svg viewBox="0 0 64 64" aria-hidden="true"><path class="rayos" d="M32 1l5 12 10-8-1 12 13-3-7 11 11 6-11 5 8 11-13-3 1 13-10-8-6 13-6-13-10 8 1-13-13 3 8-11-11-5 11-6-7-11 13 3-1-12 10 8z" fill="#ff8a2a"/><circle cx="32" cy="32" r="16" fill="#2c6f86" stroke="#0b0812" stroke-width="3"/><path d="M20 27a13 13 0 0 1 14-8c-5 2-9 5-14 8z" fill="#8ff4e4"/><path d="M33 16l-4 9 7 5-6 7 4 11M36 30l10-3M30 37l-10 2" fill="none" stroke="#ffe27a" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="M17 38C6 45 7 50 20 46c12-3 28-13 34-20 5-6 1-8-7-4" fill="none" stroke="#0b0812" stroke-width="6" stroke-linecap="round"/><path d="M17 38C6 45 7 50 20 46c12-3 28-13 34-20 5-6 1-8-7-4" fill="none" stroke="#c3b0ff" stroke-width="3" stroke-linecap="round"/></svg>';

// ---------- el planeta: una lámina ya partida en pedazos que encajan; uT los separa
const RADIO=308,ANCHO=1024,ALTO=760;                              // medidas del dibujo original
export function creaPlaneta(textura,kz,z){
 const k=kz(z),pos=[],uv=[],cen=[],az=[],bar=[],W=ANCHO/2,H=ALTO/2,P=[];
 // piedras: cada punto se queda con lo que le cae más cerca (Voronoi), más chicas dentro de la esfera
 for(let n=0;P.length<120&&n<6000;n++){const x=(Math.random()*2-1)*W,y=(Math.random()*2-1)*H,d=Math.hypot(x,y)<RADIO*1.05?40:88;if(P.every(p=>Math.hypot(p[0]-x,p[1]-y)>d))P.push([x,y])}
 for(const p of P){let q=[[-W,-H],[W,-H],[W,H],[-W,H]];
  for(const o of P)if(o!==p){const nx=o[0]-p[0],ny=o[1]-p[1],m=((o[0]+p[0])*nx+(o[1]+p[1])*ny)/2,f=v=>v[0]*nx+v[1]*ny-m,s=[];
   q.forEach((a,i)=>{const b=q[(i+1)%q.length],A=f(a),B=f(b);if(A<=0)s.push(a);if(A<0!==B<0&&A&&B){const t=A/(A-B);s.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}});q=s}
  const r=[Math.random(),Math.random(),Math.random()];
  q.forEach((a,i)=>{for(const[v,c]of[[p,1],[a,0],[q[(i+1)%q.length],0]]){pos.push(v[0]*k,v[1]*k,0);uv.push(v[0]/ANCHO+.5,v[1]/ALTO+.5);cen.push(p[0]*k,p[1]*k);az.push(...r);bar.push(c)}})}
 const g=new T.BufferGeometry(),at=(n,v,t)=>g.setAttribute(n,new T.Float32BufferAttribute(v,t));at('position',pos,3);at('uv',uv,2);at('aC',cen,2);at('aR',az,3);at('aB',bar,1);
 const u={uMap:{value:textura},uT:{value:0},uGrieta:{value:0},uCalor:{value:0},uR:{value:RADIO*k},uGiro:{value:new T.Matrix3},uA:{value:1},uZ:{value:z}};
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
  vertexShader:`attribute vec2 aC;attribute vec3 aR;attribute float aB;uniform float uT,uR,uZ;varying vec2 vU,vP;varying vec3 vR;varying float vB;
  void main(){vU=uv;vP=position.xy/uR;vB=aB;vR=aR;vec3 d=position-vec3(aC,0.);float e=1.-pow(1.-uT,2.2),l=length(aC)/uR;vec3 g=(aR-.5)*uT*13.;
   d.xz=mat2(cos(g.x),-sin(g.x),sin(g.x),cos(g.x))*d.xz;d.yz=mat2(cos(g.y),-sin(g.y),sin(g.y),cos(g.y))*d.yz;d.xy=mat2(cos(g.z),-sin(g.z),sin(g.z),cos(g.z))*d.xy;
   vec2 dir=normalize(aC+vec2(.001))*(.7+aR.x*2.1)/(.6+l*.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(vec3(aC+dir*e*uR*.95,uZ+aR.y*e*2.2)+d*(1.-.45*uT),1.);}`,
  fragmentShader:`uniform sampler2D uMap;uniform float uT,uGrieta,uCalor,uA;uniform mat3 uGiro;varying vec2 vU,vP;varying vec3 vR;varying float vB;
  float hz(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float rz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hz(i),hz(i+vec2(1,0)),f.x),mix(hz(i+vec2(0,1)),hz(i+vec2(1,1)),f.x),f.y);}
  void main(){vec4 t=texture2D(uMap,vU);float r=length(vP),dentro=1.-smoothstep(.95,.99,r);vec3 c=max(uGiro*t.rgb,vec3(0.));
   // las grietas pintadas se calientan con cada victoria
   float veta=smoothstep(.1,.42,t.g-t.r*.75)*dentro*(1.-smoothstep(.45,.95,r));c=mix(c,vec3(1.,.36,.07)*(.5+t.g*2.),veta*uCalor);
   // grietas nuevas: bordes de los pedazos, cada vez más
   float n=rz(vP*13.)*.6+rz(vP*31.)*.4,b=vB+(n-.5)*.17*(1.-step(.001,uT)),hay=smoothstep(0.,.3,uGrieta*1.5-length(vP-vec2(-.5,.05))*.62-(rz(vP*3.)-.5)*.7)*(1.-.8*smoothstep(0.,.3,uT));
   float g=.004+.035*uGrieta*n,l=(1.-smoothstep(g,g+fwidth(b)*1.5+.02,b))*hay*dentro,h=(1.-smoothstep(0.,.42,b))*hay*dentro;
   c+=vec3(1.,.34,.07)*h*h*h*.6*uGrieta+mix(vec3(1.,.42,.1),vec3(1.,.85,.55),uGrieta)*l;c+=vec3(1.,.5,.18)*uT*(1.-uT)*.7*dentro;
   gl_FragColor=vec4(c,t.a*uA*(1.-smoothstep(.5,.95,uT)));
   #include <colorspace_fragment>
  }`}));
 m.renderOrder=-19;m.frustumCulled=false;m.userData={z,u,base:{x:378,y:300,k:.6,g:0},foco:0};return m}
// cada villano tiene el suyo: el mismo dibujo con los colores girados tantos grados (la cuenta se repite en herramientas/villanos.py)
export function tinte(m,grados){const q=grados*Math.PI/180,c=Math.cos(q),s=Math.sin(q),a=[.299,.587,.114],K=[.168,.330,-.497,-.328,.035,.292,1.25,-1.05,-.203];
 m.userData.u.uGiro.value.set(...K.map((k,i)=>a[i%3]*(1-c)+(i%4?0:c)+s*k))}
// a la espera va detrás del ser; en el chasquido viene al centro. Radio del planeta en píxeles de la ilustración
const centro=E=>E.ancho?{x:378,y:E.y+355,r:235}:{x:378,y:Math.max(372,(E.y+640)/2+60),r:252};
export function sitio(m,E,t,calma){const{base:b,foco:f}=m.userData,c=centro(E),v=calma?0:1,s=1+(m.userData.pulso||0);
 return{x:b.x+(c.x-b.x)*f+Math.sin(t*.21)*5*v,y:b.y+(c.y-b.y)*f+Math.sin(t*.34)*6*v,k:(b.k+(c.r/RADIO-b.k)*f)*s,g:Math.sin(t*.13)*.03*v}}

// ---------- el momento: tres intentos para chasquear cuando el aro toca el borde. Devuelve si lo destruyó
export function creaMomento(G){
 const{S0,planeta:p,kz,px,anima,espera}=G,u=p.userData.u,z=p.userData.z;
 const mk=(a,b,c,o)=>{const m=new T.Mesh(new T.RingGeometry(a,b,96),new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));m.renderOrder=o;m.visible=false;m.frustumCulled=false;S0.add(m);return m};
 const meta=mk(.985,1.03,0xffd76a,-10.7),aro=mk(.97,1.02,0x9ff4ff,-10.6);
 const onda=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({map:G.radial([[0,'rgba(255,255,255,0)'],[.55,'rgba(255,190,120,.04)'],[.86,'rgba(255,205,150,.45)'],[.94,'rgba(255,245,225,1)'],[1,'rgba(255,255,255,0)']]),transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));onda.renderOrder=-10.8;onda.visible=false;onda.frustumCulled=false;S0.add(onda);
 const nucleo=new T.Sprite(new T.SpriteMaterial({map:G.halo,color:0xffb060,transparent:true,opacity:0,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}));nucleo.renderOrder=-10.9;nucleo.visible=false;S0.add(nucleo);
 const donde=()=>{const s=G.sitio(),c=px(s.x,s.y,z);return{...s,c,R:s.k*RADIO*kz(z)}};
 const chispa=(c,n,f,r=1)=>{const s=donde(),a=Math.random()*Math.PI*2;G.chispas(px(s.x+Math.cos(a)*s.k*RADIO*r,s.y+Math.sin(a)*s.k*RADIO*r,-2),c,n,f)};
 let intento=null;
 // el aro se cierra una y otra vez, sin prisa: solo cuenta el intento cuando el jugador chasquea
 const apunta=()=>new Promise(r=>{let t=0;meta.visible=aro.visible=true;const vive={si:true};
  intento=()=>{if(!vive.si||t<.25)return;vive.si=false;intento=null;r(aro.userData.r-1)};
  vive.paso=dt=>{t+=dt;const f=(t%REGLA.vuelta)/REGLA.vuelta,s=donde(),q=2.15-1.6*f;aro.userData.r=q;const cerca=Math.abs(q-1)<REGLA.margen;
   for(const[m,e]of[[aro,q],[meta,1]]){m.position.copy(s.c);m.scale.setScalar(s.R*e)}
   aro.material.color.set(cerca?0xfff0a0:0x9ff4ff);aro.material.opacity=Math.min(1,f*8,(1-f)*8);meta.material.opacity=cerca?1:.55;return vive.si};G.cadaCuadro(vive.paso)});
 const pulsa=()=>intento?.();
 async function momento(){
  const orden=t=>G.orden(t);p.renderOrder=-11;G.toca(pulsa);G.cifra(TEXTOS.titulo);G.SON.siete();
  G.pose(GESTO.listo,90,15);
  for(let i=0;i<7;i++)espera(.25+i*.11).then(()=>{G.poner(i+1);G.brillo[i].pulso=1.2;G.chispas(G.pos(i),G.COL[i],7,1.6)});
  await anima(1.25,v=>{p.userData.foco=v});await espera(.35);
  let gana=false;orden(TEXTOS.orden);G.boton(TEXTOS.boton,e=>{if(!e?.detail)pulsa()});
  for(let n=REGLA.intentos;n&&!gana;n--){
   const d=await apunta();gana=Math.abs(d)<=REGLA.margen;G.boton(TEXTOS.boton,()=>{});
   G.SON.chasquido();G.pose(GESTO.suelta,620,30);G.brillo.forEach(b=>b.pulso=1.3);
   if(gana)break;
   aro.visible=meta.visible=false;await espera(.12);G.SON.impacto(.6);G.tiembla(.35);for(let i=0;i<8;i++)chispa(G.COL[3],3,2);
   const g0=u.uGrieta.value;orden(`${d>0?TEXTOS.pronto:TEXTOS.tarde}${n>1?' '+TEXTOS.quedan(n-1):''}`);
   await anima(.45,v=>{u.uGrieta.value=g0+.17*v;p.userData.pulso=.05*Math.sin(Math.PI*v)});await espera(.35);
   if(n>1){G.pose(GESTO.listo,110,15);G.boton(TEXTOS.boton,e=>{if(!e?.detail)pulsa()});await espera(.3)}}
  G.boton();G.toca(null);aro.visible=meta.visible=false;
  if(gana)await estalla(orden);
  else{G.poner(0);G.pose({});G.cifra(TEXTOS.resiste);orden(TEXTOS.vuelve(REGLA.cada));await espera(1.5);orden('');const g0=u.uGrieta.value;await anima(1,v=>{p.userData.foco=1-v;u.uGrieta.value=g0*(1-v);u.uCalor.value*=1-v})}
  p.renderOrder=-19;return gana}
 async function estalla(orden){
  orden('');G.flash('#fff6dc',.35);await espera(.4);                       // un respiro de silencio antes de que se parta
  G.SON.estalla();const g0=u.uGrieta.value;nucleo.visible=true;const c0=u.uCalor.value;
  const luz=(o,e)=>{const s=donde();nucleo.position.copy(s.c);nucleo.scale.setScalar(s.R*e);nucleo.material.opacity=o};
  await anima(.95,v=>{u.uGrieta.value=g0+(1-g0)*v;u.uCalor.value=c0+(1-c0)*v;p.userData.pulso=-.07*v+(G.calma?0:Math.random()*.02*v);G.tiembla(.3*v);luz(.55*v*v,2.4+1.4*v);if(Math.random()<.5)chispa(G.COL[3],2,1.4,Math.random())},v=>v);
  // ¡bum!
  G.flash('#fff0d0',.95);G.tiembla(1.5);G.poner(0);G.estallido(2);G.pose({i:-.05,m:-.05,a:-.05,n:-.05,pu:-.4,sp:.1,rx:.1,y:.1},260,14);p.userData.pulso=0;G.cifra(TEXTOS.logrado);
  for(let i=0;i<7;i++)chispa(G.COL[i%2?3:6],14,5,.5);onda.visible=true;espera(1.1).then(()=>{orden(TEXTOS.premio);G.pose({})});
  await anima(2.6,v=>{u.uT.value=v;const s=donde(),e=1-(1-v)**3;onda.position.copy(s.c);onda.rotation.z=.42;onda.scale.set(s.R*(1+e*4.6),s.R*(.32+e*1.5),1);onda.material.opacity=.9*(1-v)**2;luz(.95*(1-v)**2.2,4+5*e)},v=>v);
  onda.visible=nucleo.visible=false;u.uA.value=0;u.uT.value=u.uGrieta.value=u.uCalor.value=0;p.userData.foco=0;await espera(.35);orden('')}
 return momento}
