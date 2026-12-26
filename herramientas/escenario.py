# Fondo, islas, rocas, mesa y planeta, a partir de las imágenes sueltas de originales/. Necesita Pillow, numpy y scipy.
#   python3 herramientas/escenario.py
# Escribe public/fondo.webp, isla-izq.webp, isla-der.webp, rocas.webp, mesa.webp y planeta.webp, e imprime sus medidas,
# que son las que usa el escenario en src/juego.js.
import os,sys,site
sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image
from scipy import ndimage as nd
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def guarda(im,n,q):
    p='../public/'+n;im.save(p,quality=q,method=6,alpha_quality=90);print(n,im.size,os.path.getsize(p)//1024,'KB')

def limpia(n,minimo=60):
    """Quita el velo casi transparente que rodea al dibujo y las motas sueltas, y extiende el color
    del borde hacia afuera para que no quede un filo claro al reducir la imagen."""
    a=np.array(Image.open('originales/'+n+'.png').convert('RGBA')).astype(np.float32);al=a[...,3]
    et,k=nd.label(al>127);tam=nd.sum(al>127,et,range(1,k+1));firme=np.isin(et,[i+1 for i,t in enumerate(tam) if t>=minimo])
    al=np.clip((al-70)/(235-70),0,1)*255*nd.binary_dilation(firme,iterations=2)
    # el color se toma dos píxeles adentro: el filo original trae un resto claro del recorte
    dentro=nd.binary_erosion(al>250,iterations=1);ix=nd.distance_transform_edt(~dentro,return_distances=False,return_indices=True)
    borde=nd.distance_transform_edt(al>0)<2.5
    rgb=a[...,:3];rgb=np.where((borde|(al<250))[...,None],rgb[ix[0],ix[1]],rgb)
    im=Image.fromarray(np.dstack([rgb,al]).round().astype(np.uint8));return im,firme

Image.open('originales/fondo.png').convert('RGB').save('../public/fondo.webp',quality=84,method=6)
print('fondo.webp',os.path.getsize('../public/fondo.webp')//1024,'KB')
for o,n,q in(('isla-izquierda','isla-izq.webp',80),('isla-derecha','isla-der.webp',80),('mesa','mesa.webp',86)):
    im,_=limpia(o);c=im.getchannel('A').getbbox();m=(c[0]-2,c[1]-2,c[2]+2,c[3]+2);print(o,'recorte',m);guarda(im.crop(m),n,q)

# las seis rocas, cada una centrada en su casilla de una lámina de 3 x 2
L=256;im,firme=limpia('rocas');et,k=nd.label(nd.binary_dilation(firme,iterations=6));cajas=nd.find_objects(et)
cajas=sorted([c for i,c in enumerate(cajas) if (et[c]==i+1).sum()>5000],key=lambda c:(c[0].start>400,c[1].start));assert len(cajas)==6
hoja=Image.new('RGBA',(L*3,L*2))
for i,(y,x) in enumerate(cajas):
    r=im.crop((x.start,y.start,x.stop,y.stop));e=(L-8)/max(r.size);r=r.resize((round(r.width*e),round(r.height*e)),Image.LANCZOS)
    hoja.paste(r,(i%3*L+(L-r.width)//2,i//3*L+(L-r.height)//2))
guarda(hoja,'rocas.webp',80)

# el planeta conserva su resplandor transparente: solo se recorta arriba y abajo, con la esfera al centro (radio 308 de 1024 de ancho)
Image.open('originales/planeta.png').convert('RGBA').crop((0,131,1024,891)).resize((860,638),Image.LANCZOS).save('../public/planeta.webp',quality=70,method=6,alpha_quality=70)
print('planeta.webp',os.path.getsize('../public/planeta.webp')//1024,'KB')
