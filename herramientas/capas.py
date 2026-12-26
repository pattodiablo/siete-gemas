# Capas del ser (cuerpo, boca, párpados y garra). El fondo, las islas y la mesa salen de escenario.py.
import cv2,numpy as np
from scipy.ndimage import distance_transform_edt
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));U='originales/';S_='../public/'
S=cv2.imread(U+'ser.jpg');O=cv2.imread(U+'escena-puno.jpg');H,W=S.shape[:2];print(S.shape)
def mk(p):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(p,np.int32)],255);return m
# --- ser: recorte de verde
f=S.astype(int);g=f[...,1]-np.maximum(f[...,0],f[...,2]);al=np.clip((70-g)/50.,0,1);hard=(g<14).astype(np.uint8)
ix=distance_transform_edt(cv2.erode(hard,np.ones((3,3),np.uint8))==0,return_distances=False,return_indices=True);C=S[ix[0],ix[1]]
al=(cv2.GaussianBlur((al*255).astype(np.uint8),(0,0),.6))
# alineación de la cabeza con la ilustración original
gs,go=[cv2.cvtColor(i,cv2.COLOR_BGR2GRAY) for i in(S,O)]
t=gs[200:335,250:510];r=cv2.matchTemplate(go[185:350,235:525],t,cv2.TM_CCOEFF_NORMED);_,v,_,p=cv2.minMaxLoc(r);dx,dy=p[0]-15,p[1]-15;print('match',v,dx,dy)
O2=np.roll(O,(-dy,-dx),(0,1))
mb=mk([(300,322),(345,335),(410,335),(455,322),(470,345),(468,400),(452,440),(430,452),(425,470),(330,474),(322,448),(300,420),(292,360)])
w=cv2.GaussianBlur(mb,(0,0),5)[...,None]/255.
AB=(C*(1-w)+O2*w).astype(np.uint8)
# párpados
CE=C.copy()
for (cx,cy,a,b,rot) in((302,243,27,17,8),(449,238,27,17,-8)):
    m=np.zeros((H,W),np.uint8);cv2.ellipse(m,(cx,cy),(a,b),rot,0,360,255,-1);wm=cv2.GaussianBlur(m,(0,0),2)[...,None]/255.
    yy,xx=np.mgrid[0:H,0:W];v=np.clip((yy-(cy-b))/(2*b),0,1)[...,None];sk=np.array([62,78,92])*(1.35-.8*np.abs(v-.42)*1.6)
    nz=cv2.GaussianBlur(np.random.default_rng(2).normal(0,1,(H,W)).astype(np.float32),(0,0),1.6)[...,None]*28
    CE=(CE*(1-wm)+np.clip(sk+nz,0,255)*wm).astype(np.uint8)
    cv2.ellipse(CE,(cx,cy+1),(a-2,8),rot,10,170,(14,12,16),3,cv2.LINE_AA);cv2.ellipse(CE,(cx,cy-3),(a-4,7),rot,190,350,(40,48,56),1,cv2.LINE_AA)
def rgba(i,a,fn,box=None):
    o=np.dstack([i,a]);o=o if box is None else o[box[1]:box[3],box[0]:box[2]];cv2.imwrite(S_+fn,o,[cv2.IMWRITE_WEBP_QUALITY,90])
rgba(C[:1000],al[:1000],'ser.webp')
CB=(270,300,490,500);EB=(262,212,490,272)
sb=cv2.GaussianBlur(mb,(0,0),4);rgba(AB,np.minimum(sb,al),'boca.webp',CB)
eb=np.zeros((H,W),np.uint8);[cv2.ellipse(eb,(x,y),(34,23),q,0,360,255,-1) for x,y,q in((302,243,8),(449,238,-8))];rgba(CE,cv2.GaussianBlur(eb,(0,0),2),'parpados.webp',EB)
hm=mk([(598,700),(612,660),(640,640),(680,638),(720,665),(748,715),(735,742),(690,740),(660,695),(625,712)]);rgba(C,np.minimum(cv2.GaussianBlur(hm,(0,0),1),al),'garra.webp',(590,625,756,750))
