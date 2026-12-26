import cv2,numpy as np
from scipy.ndimage import distance_transform_edt
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));U='originales/';S_='../public/'
S=cv2.imread(U+'ser.jpg');O=cv2.imread(U+'escena-puno.jpg');F=cv2.imread(U+'escena-sin-mano.jpg');H,W=S.shape[:2];print(S.shape)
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
# --- mesa limpia
M=F.copy()
def clon(sx,sy,w,h,cx,cy,fl=None):
    global M
    s=M[sy:sy+h,sx:sx+w].copy();s=s if fl is None else cv2.flip(s,fl);m=np.full((h,w),255,np.uint8);M=cv2.seamlessClone(s,M,m,(cx,cy),cv2.NORMAL_CLONE)
SRC=[(556,822,182,112),(6,826,172,112)]
for i,(cx,cy) in enumerate(((258,887),(465,878),(142,772),(278,774),(425,768),(565,763))):
    s=SRC[i%2];clon(*s,cx,cy,[None,1,0,-1][i%4])
clon(178,668,150,42,410,688,1) if False else None
def pega(src,x,y):
    global M
    h,w=src.shape[:2];m=np.zeros((h,w),np.float32);m[:,12:-12]=1;m[-10:]=0;m=cv2.GaussianBlur(m,(0,0),5)[...,None];m[:20]=np.maximum(m[:20],m[20:21]);d=M[y:y+h,x:x+w];M[y:y+h,x:x+w]=(d*(1-m)+src*m).astype(np.uint8)
b0=M[662:722,182:308].copy()
pega(b0,300,662);pega(cv2.flip(b0,1),408,662)
edge=[(0,716),(48,692),(86,680),(180,672),(330,666),(426,666),(576,672),(670,680),(708,692),(756,716)]
# garra y manga que tapaban la mesa a la derecha, y borde superior
pega(cv2.flip(M[650:752,0:176],1),580,650);M[664:745,700:756]=cv2.flip(M[664:745,0:56],1)
tm=mk(edge+[(756,1344),(0,1344)])
# contorno inferior de la mesa: bajo el borde de piedra se ve el espacio, se mantiene todo junto
rgba(M,cv2.GaussianBlur(tm,(0,0),.9),'mesa.webp')
# --- fondo: quita al ser
bm=mk([(215,60),(560,60),(570,380),(640,470),(756,600),(756,1344),(0,1344),(0,640),(40,500),(130,480),(215,380)])
hole=cv2.dilate(((al>10)|(bm>0)&(np.mgrid[0:H,0:W][0]>655)).astype(np.uint8),np.ones((15,15),np.uint8))
hole|=mk([(300,470),(500,470),(510,700),(300,700)])>0
sm_=cv2.resize(O,(W//4,H//4),interpolation=cv2.INTER_AREA);hs=cv2.resize(hole,(W//4,H//4),interpolation=cv2.INTER_NEAREST)
fi=cv2.inpaint(sm_,hs,9,cv2.INPAINT_TELEA);fi=cv2.resize(cv2.GaussianBlur(fi,(0,0),3),(W,H),interpolation=cv2.INTER_CUBIC)
# nebulosa pintada donde estaba el ser: color de alrededor muy suavizado + nubes + estrellas
rg=np.random.default_rng(11)
def nub(o0,o1):
    n=np.zeros((H,W),np.float32)
    for o in range(o0,o1):n+=cv2.resize(rg.random((2**o+2,2**o//2+2)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)*.55**(o-o0)
    return (n-n.min())/(n.max()-n.min())
lo=cv2.GaussianBlur(cv2.resize(fi,(W//4,H//4)),(0,0),26);lo=cv2.resize(lo,(W,H),interpolation=cv2.INTER_CUBIC).astype(np.float32)
Yg=np.mgrid[0:H,0:W][0]
wx,wy=(nub(2,5)-.5)*170,(nub(2,5)-.5)*170;gX,gY=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
n1,n2,n3=[cv2.remap(nub(2,9),gX+wx,gY+wy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT) for _ in range(3)]
c=lambda x,a_,b_:np.clip((x-a_)/(b_-a_),0,1)[...,None]
neb=lo*.42+np.array([34,12,14],np.float32);neb+=c(n1,.42,.85)*np.array([112,92,30]);neb+=c(n2,.5,.9)*np.array([120,40,118]);neb*=1-.55*c(n3,.45,.8)
neb+=(np.exp(-((gX-385)/150)**2-((gY-330)/230)**2)*c(n1+n2,.7,1.3)[...,0])[...,None]*np.array([90,70,95])
st=np.zeros((H,W,3),np.float32)
for _ in range(620):
    x,y=rg.integers(0,W),rg.integers(0,700);q=rg.random();cv2.circle(st,(int(x),int(y)),1 if q<.93 else 2,[(255,235,215),(255,210,235),(215,240,255)][rg.integers(3)] if q>.35 else (120,105,105),-1,cv2.LINE_AA)
st=cv2.GaussianBlur(st,(0,0),.6)+cv2.GaussianBlur(st,(0,0),3)*.7
fi=np.clip(neb+st,0,255).astype(np.uint8)
ww=cv2.GaussianBlur(hole*255,(0,0),11)[...,None]/255.;BG=(O*(1-ww)+fi*ww).astype(np.uint8);cv2.imwrite(S_+'fondo.jpg',BG[:1000],[1,88])
def comp(b,i,a):a=a[...,None]/255.;return (b*(1-a)+i*a).astype(np.uint8)
x=comp(comp(BG,C,al),M,cv2.GaussianBlur(tm,(0,0),.9));x=comp(x,C,np.minimum(hm,al))
y=comp(comp(BG,AB,al),M,tm);z=CE.copy();cv2.imwrite('vista-previa.jpg',cv2.hconcat([x,y,cv2.vconcat([BG[:800],cv2.resize(z[190:480,240:520],(756,544))])]))
