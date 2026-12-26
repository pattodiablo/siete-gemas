// Final de la partida: el guantelete se parte en sus piezas y cae. Para cambiar el ritmo basta con RITMO.
import * as T from 'three';
export const RITMO={tensa:.25,cruje:.35,resultado:1.15};   // segundos: se pone rígido; se abren las grietas; desde que se suelta hasta que sale el resultado
const GRAVEDAD=11,GROSOR=.07;
// placas en que se parte cada parte grande: puntos dentro de su caja (0 a 1 en x, y, z); cada triángulo se va con el más cercano
const PLACAS={
 m_palma:[[.22,.78,.5],[.5,.8,.5],[.78,.68,.5],[.2,.3,.5],[.52,.28,.5],[.82,.32,.5]],
 m_cuero:[[.2,.6,.5],[.52,.25,.5],[.8,.65,.5]],
 m_brazo:[[.25,.85,.9],[.75,.8,.9],[.3,.35,.9],[.75,.3,.9],[.5,.8,.1],[.5,.3,.1]]};
const RETRASO={m_palma:.2,m_cuero:.34,m_muneca:.4,m_brazo:.42};

export function creaDerrota({S,N,mano,gemas,borde,COL,brillo,chispas,poner,pose,lanzar,sombra,flash,espera,SON,calma,cadaCuadro,estallido}){
 const oscuro=new T.MeshLambertMaterial({color:0x3b3842,emissive:0x0c0a10}),piezas=[];
 // una pieza gira sobre su centro; `de` es el nodo del modelo del que sale
 function pieza(de,objs,espera,color){
  const o=new T.Group,d=new T.Group;objs.forEach(m=>d.add(m));const c=new T.Box3().setFromObject(d).getCenter(new T.Vector3);
  d.position.copy(c).negate();o.add(d);o.visible=false;S.add(o);piezas.push({o,de,c,espera,color,p:new T.Vector3,v:new T.Vector3,eje:new T.Vector3,giro:0,t:0})}
 // corta una cáscara en placas y les da grosor, para que al girar no se vean huecas
 function parte(nodo,puntos){
  const caja=new T.Box3,mallas=[];nodo.traverse(m=>{if(m.isMesh&&m.geometry.attributes.uv){m.geometry.computeBoundingBox();caja.union(m.geometry.boundingBox);mallas.push(m)}});
  const L=caja.getSize(new T.Vector3),sem=puntos.map(p=>new T.Vector3(...p).multiply(L).add(caja.min)),lotes=sem.map(()=>({cara:new Map,tri:[]})),m=new T.Vector3;
  for(const x of mallas){const g=x.geometry,A=g.attributes,ix=g.index,n=ix?ix.count:A.position.count;
   for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>{const j=ix?ix.getX(i+k):i+k,p=new T.Vector3().fromBufferAttribute(A.position,j),nn=new T.Vector3().fromBufferAttribute(A.normal,j);
     return{p,n:nn,q:p.clone().addScaledVector(nn,-GROSOR),u:[A.uv.getX(j),A.uv.getY(j)],k:p.toArray().map(a=>a.toFixed(3)).join()}});
    m.copy(t[0].p).add(t[1].p).add(t[2].p).divideScalar(3);let b=0;sem.forEach((s,k)=>{if(s.distanceToSquared(m)<sem[b].distanceToSquared(m))b=k});
    const l=lotes[b];l.tri.push(t);l.cara.has(x.material)||l.cara.set(x.material,[]);l.cara.get(x.material).push(t)}}
  const geo=(pos,nor,uv)=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(pos,3));if(nor)g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));else g.computeVertexNormals();if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g};
  return lotes.filter(l=>l.tri.length).map(l=>{const objs=[],todo=[],lados=new Map;
   const malla=(g,mat)=>{const x=new T.Mesh(g,mat);x.castShadow=x.receiveShadow=true;objs.push(x)};
   for(const[mat,tt]of l.cara){const pos=tt.flat().flatMap(v=>v.p.toArray());todo.push(...pos);malla(geo(pos,tt.flat().flatMap(v=>v.n.toArray()),tt.flat().flatMap(v=>v.u)),mat)}
   const den=[];for(const t of l.tri){den.push(...t[0].q,...t[2].q,...t[1].q);for(let k=0;k<3;k++){const a=t[k],b=t[(k+1)%3],r=b.k+'|'+a.k;lados.has(r)?lados.delete(r):lados.set(a.k+'|'+b.k,[a,b])}}
   for(const[a,b]of lados.values())den.push(...a.p,...a.q,...b.p,...b.p,...a.q,...b.q);
   const dentro=geo(den);malla(dentro,oscuro);todo.push(...den);objs.push(borde({geometry:geo(todo)}));return objs})}

 for(let d=0;d<5;d++)for(let j=1;j<4;j++){const k=`dedo${d}_${j}`;const b=N['bola_'+k].clone();b.material=oscuro;pieza(N[k],[N['m_'+k].clone(),b],(3-j)*.09+d*.015)}
 for(const k in PLACAS)parte(N[k],PLACAS[k]).forEach((objs,i)=>pieza(N[k],objs,RETRASO[k]+i*.025));
 pieza(N.m_muneca,N.m_muneca.children.length?N.m_muneca.children.map(m=>m.clone()):[N.m_muneca.clone()],RETRASO.m_muneca);
 gemas.forEach((g,i)=>{const m=N['cristal_'+i].clone();m.material=g.mat.clone();pieza(g.nodo,[m],i===5?.42:.16+i*.03,COL[i]);piezas.at(-1).mat=m.material});

 let turno=0;const q=new T.Quaternion,s=new T.Vector3,cen=new T.Vector3,az=(a,b)=>a+Math.random()*(b-a);
 function separa(){ // el guantelete del modelo se esconde y las piezas toman su lugar exacto
  mano.updateMatrixWorld(true);cen.set(0,.6,0).applyMatrix4(N.mano.matrixWorld);const e=mano.scale.x;
  for(const x of piezas){x.de.matrixWorld.decompose(x.p,q,s);x.o.quaternion.copy(q);x.o.scale.setScalar(e);x.p.add(s.copy(x.c).multiplyScalar(e).applyQuaternion(q));x.o.position.copy(x.p);x.o.visible=true;x.t=-x.espera;
   const f=x.p.clone().sub(cen),k=e/.9;x.f=f.clone().normalize();
   x.v.set(f.x*az(1,2.1)+az(-.7,.7),Math.max(0,f.y)*az(.7,1.3)+az(.2,1.5),az(.1,1.5)).multiplyScalar(k*(calma?.4:1));
   if(x.color)x.v.y+=1.6*k;x.eje.set(az(-1,1),az(-1,1),az(-1,1)).normalize();x.giro=az(3,9)*(calma?.15:1)}
  mano.visible=false}
 function cuadro(yo){let t=0,suelta=false;return dt=>{
  if(yo!==turno)return false;t+=dt;const u=Math.min(1,t/RITMO.cruje);let quedan=0;
  if(!suelta&&u>=1){suelta=true;flash('#ffd9a0',.45);lanzar();estallido(1.3)}
  for(const x of piezas){if(!x.o.visible)continue;quedan++;
   if(suelta&&(x.t+=dt)>0){x.v.y-=GRAVEDAD*dt;x.p.addScaledVector(x.v,dt);x.o.rotateOnWorldAxis(x.eje,x.giro*dt);
    if(x.mat){x.mat.color.setScalar(Math.max(.4,1.25-x.t*.9));if(!calma&&Math.random()<dt*22)chispas(x.p,x.color,1,.5)}
    if(x.p.y<-9)x.o.visible=false}
   const tb=calma||x.t>0?0:.022*u;x.o.position.copy(x.p).addScaledVector(x.f,.075*u);x.o.position.x+=az(-tb,tb);x.o.position.y+=az(-tb,tb)}
  if(suelta)sombra.material.opacity=Math.max(0,sombra.material.opacity-dt*2);
  return quedan>0}}

 return{
  // termina cuando toca mostrar el resultado; las últimas piezas siguen cayendo detrás. `rota` avisa que ya se soltó
  async rompe(rota){const yo=++turno;SON.quiebra();pose({i:-.1,m:-.12,a:-.1,n:-.08,pu:-.35,sp:.12,rx:.12,y:.22},300,17);brillo.forEach(b=>{b.m=1;b.pulso=1});
   await espera(RITMO.tensa);if(yo!==turno)return;separa();poner(0);brillo.forEach(b=>b.v=0);cadaCuadro(cuadro(yo));
   await espera(RITMO.cruje);rota?.();await espera(RITMO.resultado)},
  entera(){turno++;piezas.forEach(x=>x.o.visible=false);sombra.material.opacity=.8;mano.visible=true}}}
