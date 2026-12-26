// Efectos de sonido: archivos de public/fx/, fabricados con herramientas/efectos.mjs.
// Se cargan y decodifican antes del primer toque para que ninguno llegue tarde.
export const FX={toque:3,carta:4,vira:3,tic:5,gema:7,mas:1,vida:1,doble:1,eclipse:1,late:2,pierde:1,carga:1,impacto:2,siete:1,disuelve:1,remolino:1,chasquido:1,estalla:1,quiebra:1};
const listos={},ultimo={};let ac=null,salida=null;
export function cargaFx(base){
 const O=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!O)return;const dec=new O(2,1,44100);
 for(const k in FX)for(let i=1;i<=FX[k];i++)fetch(`${base}fx/${k+i}.mp3`).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>new Promise((ok,no)=>dec.decodeAudioData(a,ok,no))).then(b=>{listos[k+i]=b}).catch(()=>{})}
export const conecta=(contexto,nodo)=>{ac=contexto;salida=nodo};
// v: volumen; i: variante fija. Sin i, elige una distinta a la anterior y le cambia apenas el tono
export function fx(k,{v=1,i=0}={}){
 if(!ac)return;let r=1;
 if(!i){const n=FX[k];do i=1+Math.random()*n|0;while(n>1&&i===ultimo[k]);ultimo[k]=i;if(n>1)r=.96+Math.random()*.08}
 const b=listos[k+i];if(!b)return;const o=ac.createBufferSource(),g=ac.createGain();o.buffer=b;o.playbackRate.value=r;g.gain.value=v;o.connect(g).connect(salida);o.start()}
export const SON={toque:()=>fx('toque'),carta:()=>fx('carta'),vira:()=>fx('vira'),tic:()=>fx('tic',{v:.7+Math.random()*.3}),gema:k=>fx('gema',{i:k+1}),mas:()=>fx('mas'),vida:()=>fx('vida'),doble:()=>fx('doble'),eclipse:()=>fx('eclipse',{v:.8}),
 late:r=>fx('late',{v:Math.min(1,.5+r*.7)}),pierde:()=>fx('pierde'),carga:()=>fx('carga'),impacto:(v=1)=>fx('impacto',{v}),siete:()=>fx('siete'),disuelve:()=>fx('disuelve'),remolino:()=>fx('remolino'),chasquido:()=>fx('chasquido'),estalla:()=>fx('estalla'),quiebra:()=>fx('quiebra')};
