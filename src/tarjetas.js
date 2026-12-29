// Tarjetas coleccionables: al destruir un planeta, el jugador se queda con la de su villano.
// Los villanos (nombre, historia, colores) están en villanos.json; sus dibujos, en public/villanos/ (herramientas/villanos.py).
import VILLANOS from './villanos.json';
export {VILLANOS};
const N=VILLANOS.length;
// no se guarda nada aparte: los villanos salen siempre en el mismo orden, así que los planetas destruidos dicen qué tarjetas hay
export const cuantas=(i,planetas)=>Math.floor((planetas+N-1-i)/N);
export const TEXTOS={nueva:'¡Tarjeta nueva!',repetida:n=>`Ya la tenías: ahora son ${n}`,sigue:'Continuar',ver:'Ver colección',titulo:'Villanos derrotados',cuenta:n=>`${n} de ${N}`,volver:'Volver',cerrar:'Cerrar',
 vacia:'Destruye el planeta de un villano para quedarte con su tarjeta.',completa:'¡Colección completa!',falta:'Sin descubrir',nacio:'Nació en',destruido:'planeta destruido',muestra:'Muestra: así se ve con todas las tarjetas'};

// base: ruta de public/; planetas(): cuántos ha destruido; dorso(): imagen del reverso; espera: reloj del juego
export function creaTarjetas({marco,base,planetas,dorso,espera,SON,audio}){
 const e=document.createElement('div');e.id='tarjetas';e.hidden=true;e.setAttribute('role','dialog');e.setAttribute('aria-modal','true');marco.append(e);
 let cierra=null,muestra=false,previo=null,atras=null;
 const veces=i=>muestra?1:cuantas(i,planetas()),arte=i=>`${base}villanos/${VILLANOS[i].id}.webp`;
 const nodo=(html)=>{const t=document.createElement('template');t.innerHTML=html.trim();return t.content.firstElementChild};
 const boton=(txt,f,clase='')=>{const b=nodo(`<button class="tb ${clase}">${txt}</button>`);b.onclick=()=>{audio();SON.toque();f()};return b};
 function carta(i,n){const v=VILLANOS[i];
  const c=nodo(`<div class="tarjeta" style="--g:${v.gema}"><div class="gira"><article class="frente"><header><h2>${v.nombre}</h2><b>${v.tipo}</b></header><div class="arte"><img src="${arte(i)}" alt="${v.nombre} frente a los restos de ${v.planeta}" draggable="false"></div><div class="datos"><p class="cuna">${TEXTOS.nacio} <b>${v.planeta}</b>, ${TEXTOS.destruido}</p><p class="historia">${v.historia}</p><footer><i></i>${i+1} de ${N}${n>1?`<b>×${n}</b>`:''}</footer></div><span class="reflejo"></span></article><div class="dorso"></div></div></div>`);
  c.querySelector('.dorso').style.backgroundImage=`url(${dorso()})`;
  // se inclina hacia el dedo o el ratón y el brillo la recorre
  c.onpointermove=p=>{const b=c.getBoundingClientRect(),x=(p.clientX-b.left)/b.width-.5,y=(p.clientY-b.top)/b.height-.5;c.style.setProperty('--rx',`${-y*14}deg`);c.style.setProperty('--ry',`${x*18}deg`);c.style.setProperty('--bx',`${50+x*90}%`)};
  c.onpointerleave=c.onpointerup=()=>['--rx','--ry','--bx'].forEach(k=>c.style.removeProperty(k));return c}
 function muestraVista(clase,nombre,hijos){e.className=clase;e.setAttribute('aria-label',nombre);e.replaceChildren(...hijos);if(e.hidden){previo=document.activeElement;e.hidden=false}e.scrollTop=0;e.querySelector('.tb:not(.dos)')?.focus({preventScroll:true})}
 function sale(){e.hidden=true;e.replaceChildren();muestra=false;atras=null;previo?.focus?.({preventScroll:true});const r=cierra;cierra=null;r?.()}
 const barra=(...b)=>{const d=nodo('<nav></nav>');d.append(...b);return d};
 function detalle(i){atras=lista;muestraVista('detalle',VILLANOS[i].nombre,[carta(i,veces(i)),barra(boton(TEXTOS.volver,lista))])}
 function lista(){atras=sale;const tengo=VILLANOS.filter((_,i)=>veces(i)>0).length,g=nodo('<div class="album"></div>');
  VILLANOS.forEach((v,i)=>{const n=veces(i),b=nodo(n?`<button class="mini" style="--g:${v.gema}"><img src="${arte(i)}" alt="" draggable="false"><b>${v.nombre}</b><small>${v.planeta}</small>${n>1?`<em>×${n}</em>`:''}</button>`
    :`<div class="mini no" style="--g:${v.gema}"><span aria-hidden="true">?</span><b>${TEXTOS.falta}</b><small>${i+1} de ${N}</small></div>`);
   if(n)b.onclick=()=>{audio();SON.vira();detalle(i)};g.append(b)});
  muestraVista('lista',TEXTOS.titulo,[nodo(`<header><h1>${TEXTOS.titulo}</h1><p>${muestra?TEXTOS.muestra:tengo===N?TEXTOS.completa:tengo?TEXTOS.cuenta(tengo):TEXTOS.vacia}</p></header>`),g,barra(boton(TEXTOS.cerrar,sale))])}
 // lo que pasa aquí encima no le llega al juego: ni toques, ni rueda, ni teclas
 for(const k of['pointerdown','pointermove','pointerup','wheel'])e.addEventListener(k,x=>x.stopPropagation(),{passive:true});
 addEventListener('keydown',k=>{if(e.hidden)return;k.stopPropagation();
  if(k.code==='Escape'){k.preventDefault();if(!k.repeat)atras?.()}
  else if(k.code==='Tab'){const f=[...e.querySelectorAll('button')],i=f.indexOf(document.activeElement);k.preventDefault();f[(i+(k.shiftKey?-1:1)+f.length)%f.length]?.focus()}},true);
 return{
  get abierta(){return!e.hidden},precarga:i=>{new Image().src=arte(i)},
  abre(todas=false){if(!e.hidden)return Promise.resolve();muestra=todas;const p=new Promise(r=>cierra=r);lista();return p},
  // la entrega: sale girando de la explosión. Termina cuando el jugador sigue
  async entrega(i,n=1){const im=new Image();im.src=arte(i);await Promise.race([im.decode().catch(()=>{}),espera(2)]);
   const fin=new Promise(r=>cierra=r),b=barra(boton(TEXTOS.ver,lista,'dos'),boton(TEXTOS.sigue,sale));atras=sale;
   muestraVista('entrega',TEXTOS.nueva,[nodo(`<div class="rayos" style="--g:${VILLANOS[i].gema}"></div>`),nodo(`<h1>${n>1?TEXTOS.repetida(n):TEXTOS.nueva}</h1>`),carta(i,n),b]);
   SON.remolino();espera(1.15).then(()=>{if(!e.hidden)SON.siete()});return fin}}}
