# Los villanos: a partir de las capas del ser hace, para cada uno, su adorno (la capa que lleva puesta en el juego)
# y la ilustración de su tarjeta (retrato y planeta destruido). Colores, nombres e historias: src/villanos.json.
#   python3 herramientas/villanos.py            los hace todos
#   python3 herramientas/villanos.py bragor     solo ese
# Si una tarjeta tiene ilustración propia en originales/tarjetas/<id>.png (o .jpg), usa esa en vez de componerla.
import cv2,json,os,sys,numpy as np
os.chdir(os.path.dirname(os.path.abspath(__file__)))
PUB='../public/';SAL=PUB+'villanos/';os.makedirs(SAL,exist_ok=True)
W,H,Q=756,700,2                                   # el adorno cubre esta parte del ser; se pinta al doble y se reduce
TW,TH=720,640                                     # ilustración de la tarjeta
VIL=json.load(open('../src/villanos.json'))
lee=lambda f:cv2.cvtColor(cv2.imread(f,-1),cv2.COLOR_BGRA2RGBA).astype(np.float32)/255
lin=lambda c:np.clip(c,0,1)**2.2
srgb=lambda c:np.clip(c,0,1)**(1/2.2)
suave=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
azul=lambda f,a=1:np.array(f,np.float32)*a
def ruido(w,h,s,sem=1):
    r=np.random.default_rng(sem).normal(0,1,(h,w)).astype(np.float32);r=cv2.GaussianBlur(r,(0,0),s);return r/r.std()
def hexa(h):return lin(np.array([int(h[i:i+2],16)for i in(1,3,5)],np.float32)/255)
SER=lee(PUB+'ser.webp')
CUERPO=cv2.resize(SER[:H],(W*Q,H*Q),interpolation=cv2.INTER_CUBIC)[...,3].clip(0,1)

# ---------- pincel: esferas a lo largo de una curva, con volumen y luz como la del ser (turquesa a la izquierda, violeta a la derecha)
class Lienzo:
    def __init__(s):
        h,w=H*Q,W*Q;s.z=np.full((h,w),-1e9,np.float32);s.n=np.zeros((h,w,3),np.float32);s.c=np.zeros((h,w,3),np.float32);s.b=np.zeros((h,w),np.float32);s.luz=np.zeros((h,w),np.float32)
    def bola(s,x,y,z,r,col,brillo=.25,luz=0):
        x,y,z,r=x*Q,y*Q,z*Q,r*Q
        x0,x1,y0,y1=int(max(0,x-r)),int(min(W*Q,x+r+2)),int(max(0,y-r)),int(min(H*Q,y+r+2))
        if x0>=x1 or y0>=y1:return
        Y,X=np.mgrid[y0:y1,x0:x1].astype(np.float32);dx,dy=(X-x)/r,(Y-y)/r;d=dx*dx+dy*dy;hz=np.sqrt(np.clip(1-d,0,1));zz=z+hz*r
        m=(d<1)&(zz>s.z[y0:y1,x0:x1])
        for A,v in((s.z,zz),(s.n,np.dstack([dx,dy,hz])),(s.b,brillo),(s.luz,luz)):A[y0:y1,x0:x1][m]=v[m]if isinstance(v,np.ndarray)else v
        s.c[y0:y1,x0:x1][m]=col
    def tubo(s,P,r0,r1,col,punta=None,anillos=0,hondo=.14,z=0,z1=None,forma=1,brillo=.25,luz=0):
        """P: puntos de control (Bézier); de radio r0 a r1; anillos: surcos como los de un cuerno"""
        P=np.array(P,np.float32);n=len(P)-1;pasos=int(max(60,np.abs(np.diff(P,axis=0)).sum()*1.6));from_=np.array(col,np.float32);to=np.array(punta if punta is not None else col,np.float32)
        from math import comb
        for i in range(pasos+1):
            t=i/pasos;p=sum(comb(n,k)*t**k*(1-t)**(n-k)*P[k]for k in range(n+1));r=r0+(r1-r0)*t**forma
            su=0
            if anillos:su=abs(np.sin(t**.85*anillos*np.pi))**.5;r*=1-hondo*(1-su)*(1-t)
            c=from_+(to-from_)*suave(.25,1,t);c=c*(1-.5*(1-su)*(1-t))if anillos else c
            s.bola(p[0],p[1],z+((z1 if z1 is not None else z)-z)*t,max(.7,r),c,brillo,luz)
    def placa(s,pts,n,col,z=0,brillo=.6,luz=0):
        m=np.zeros(s.z.shape,np.uint8);cv2.fillPoly(m,[np.round(np.array(pts)*Q*16).astype(np.int32)],1,shift=4);m=(m>0)&(z*Q>s.z)
        n=np.array(n,np.float32);s.z[m]=z*Q;s.n[m]=n/np.linalg.norm(n);s.c[m]=col;s.b[m]=brillo;s.luz[m]=luz
    def pinta(s,borde=2.6,sem=3):
        a=(s.z>-1e8).astype(np.float32);n=s.n;h,w=a.shape
        L=np.array([-.45,-.62,.64]);k=np.clip((n*L).sum(2),0,1);esp=np.clip((n*np.array([-.27,-.4,.875])).sum(2),0,1)**26
        R=ruido(w,h,2.2,sem)*.6+ruido(w,h,7,sem+1)*.5
        k=np.clip(k+R*.055,0,1);k=.16+.95*k*k                      # la pincelada ensucia la luz
        c=s.c*k[...,None]*(1+.10*R[...,None])
        c+=np.array([.10,.62,.66])*(np.clip(-n[...,0]-.55,0,1)*1.5)[...,None]*(1-n[...,2:3])+np.array([.36,.16,.62])*(np.clip(n[...,0]-.5,0,1)*1.5)[...,None]*(1-n[...,2:3])
        c+=(esp*s.b)[...,None]*(s.c*.5+.5);c+=s.c*s.luz[...,None]
        # cambios bruscos de profundidad: línea oscura, como el entintado del ser
        z=np.where(a>0,s.z,np.nan);zz=np.nan_to_num(z,nan=-60);e=np.abs(cv2.Laplacian(cv2.GaussianBlur(zz.astype(np.float32),(0,0),1),cv2.CV_32F));c*=1-.6*np.clip((e-1.5)/7,0,1)[...,None]*(1-np.clip(s.luz,0,1))[...,None]
        g=cv2.dilate(a,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(borde*Q)*2+1,)*2));g=cv2.GaussianBlur(g,(0,0),1);aa=cv2.GaussianBlur(a,(0,0),.9)[...,None]
        tinta=np.array([.006,.004,.012]);return np.dstack([srgb(c*aa+tinta*(1-aa)),g])
def sobre(a,b):
    A=b[...,3:]+a[...,3:]*(1-b[...,3:]);return np.dstack([(b[...,:3]*b[...,3:]+a[...,:3]*a[...,3:]*(1-b[...,3:]))/np.maximum(A,1e-4),A])
def detras(im):im=im.copy();im[...,3]*=1-CUERPO;return im
def sombra_sobre_ser(im,d=7,o=.6):
    """la sombra que el adorno deja en la capucha"""
    m=cv2.GaussianBlur(im[...,3],(0,0),d*Q);m=np.roll(m,(d*Q,d*Q//2),(0,1))*CUERPO*o;return sobre(np.dstack([np.zeros(im.shape[:2]+(3,),np.float32),m]),im)
def resplandor(im,L,col,s=9,o=.8):
    m=np.clip(cv2.GaussianBlur((L.luz>0).astype(np.float32),(0,0),s*Q)*1.6,0,1)*o;return sobre(np.dstack([np.broadcast_to(srgb(col),im.shape[:2]+(3,)),m]).astype(np.float32),im)
esp=lambda P:[(756-x,y)for x,y in P]

# ---------- los adornos
def bragor():
    L=Lienzo();hueso,punta=azul([.42,.25,.15]),azul([.05,.025,.03])
    for f in(lambda P:P,esp):
        L.tubo(f([(270,172),(190,215),(80,215),(62,96)]),39,3,hueso,punta,anillos=13,hondo=.2,z=20,z1=40,forma=.9)
        L.tubo(f([(264,240),(215,262),(178,262),(160,222)]),17,2,hueso*.8,punta,anillos=6,z=16,z1=24)
        for d,r in((0,8),(15,6)):                                # dos aros de hierro en la base, con remaches
            for q in np.linspace(-.62*np.pi,.62*np.pi,90):x,y=f([(236-d+17*np.cos(q),187+(45-d*.1)*np.sin(q))])[0];L.bola(x,y,52,r,azul([.16,.14,.17]),.9)
        for q in(-1.3,-.65,0,.65,1.3):x,y=f([(236+17*np.cos(q),187+45*np.sin(q))])[0];L.bola(x,y,60,4,azul([.6,.36,.14]),1)
    return sombra_sobre_ser(L.pinta())
def zarzal():
    rng=np.random.default_rng(5);A,B=Lienzo(),Lienzo();cor,cl=azul([.17,.10,.05]),azul([.34,.24,.11])
    ramas=[([(285,140),(215,120),(190,40),(120,30)],17,3),([(222,92),(160,110),(120,100),(72,130)],10,2),([(196,62),(200,30),(232,18),(238,4)],8,2),([(150,40),(110,60),(80,50),(48,72)],7,1.5),([(120,108),(96,90),(84,96),(70,84)],5,1.5),([(278,170),(225,190),(200,180),(150,206)],11,2)]
    hojas=[]
    for f,s in((lambda P:P,0),(esp,1)):
        for P,a,b in ramas:
            P=[(x+rng.normal(0,5),y+rng.normal(0,5))for x,y in P];L=A;L.tubo(f(P),a,b,cor,cl,anillos=int(a*.8)+3,hondo=.2,z=10)
            for _ in range(7):
                t=rng.uniform(.45,1);n=3;from math import comb
                p=sum(comb(n,k)*t**k*(1-t)**(n-k)*np.array(P[k])for k in range(4));hojas.append((*f([p])[0],rng.uniform(0,6.28),rng.uniform(9,17)))
    # enredadera que cruza la capucha
    ved=[(236,300),(250,190),(330,96),(420,96),(505,190),(522,300)];A.tubo(ved,7,6,cor,cor*1.2,anillos=30,hondo=.25,z=30)
    from math import comb
    for t in np.linspace(.03,.97,19):
        p=sum(comb(5,k)*t**k*(1-t)**(5-k)*np.array(ved[k])for k in range(6));hojas.append((p[0],p[1],rng.uniform(0,6.28),rng.uniform(11,18)))
    for x,y,q,r in hojas:
        c=azul([.07,.30,.05])*rng.uniform(.7,1.5)+azul([.10,.05,0])*rng.uniform(0,1);d=np.array([np.cos(q),np.sin(q)]);o=np.array([-d[1],d[0]]);p=np.array([x,y])
        for l in(-1,1):A.placa([p,p+d*r*.5+o*l*r*.42,p+d*r*1.05+o*l*r*.3,p+d*r*1.7],(o[0]*l*.5-.1,o[1]*l*.5-.3,.8),c*(1.25 if l<0 else .8),z=52+rng.uniform(0,6),brillo=.1)
    for x,y in((300,118),(462,122),(236,232),(150,40),(612,44)):
        for i in range(5):q=i*1.257+x;A.bola(x+7*np.cos(q),y+7*np.sin(q),62,6,azul([.62,.10,.30]),.2)
        A.bola(x,y,70,4.5,azul([.9,.7,.15]),.3)
    return sombra_sobre_ser(A.pinta(2.2),5,.5)
def talasor():
    A,B=Lienzo(),Lienzo();piel,pa=azul([.03,.17,.26]),azul([.10,.42,.48])
    # aletas a los lados de la capucha
    for f in(lambda P:P,esp):
        V=[(120,92),(84,160),(82,232),(110,300),(158,346)];o=[(262,150),(244,192),(238,236),(240,280),(248,318)]
        for i in range(4):
            med=((V[i][0]+V[i+1][0])/2+22,(V[i][1]+V[i+1][1])/2);s=f([(0,0)])[0][0]>0
            B.placa(f([o[i],V[i],med,V[i+1],o[i+1]]),((.25 if s else -.25),-.35+.2*i,.8),azul([.02,.16,.26])*((.6 if s<=0 else 1.1)-.1*i),z=-5,brillo=.04 if s<=0 else .4)
        for a,b in zip(o,V):B.tubo(f([a,((a[0]+b[0])/2,(a[1]+b[1])/2-8),b]),8,1.6,piel,pa,z=4)
    # barba de tentáculos bajo la mandíbula
    T=[([(300,452),(258,540),(300,600),(222,640),(196,585)],21),([(456,452),(498,540),(456,600),(534,640),(560,585)],21),([(330,478),(296,560),(352,610),(300,680),(262,655)],22),([(426,478),(460,560),(404,610),(456,680),(494,655)],22),([(378,486),(350,570),(410,620),(372,692),(338,670)],24)]
    from math import comb
    for j,(P,r) in enumerate(T):
        A.tubo(P,r,3,piel,pa,anillos=16,hondo=.05,z=10+j*9);n=4
        for t in np.linspace(.1,.86,12):
            p,q=[sum(comb(n,k)*u**k*(1-u)**(n-k)*np.array(P[k])for k in range(5))for u in(t,t+.01)];d=q-p;d/=np.linalg.norm(d);rr=r+(3-r)*t;c=p+np.array([-d[1],d[0]])*rr*.45
            A.bola(*c,10+j*9+rr*.75,rr*.30,azul([.42,.62,.55]),.4);A.bola(*c,10+j*9+rr*.98,rr*.15,azul([.03,.10,.14]),0)
    a=A.pinta();q=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(q,[np.int32([(290,400),(306,440),(324,478),(348,499),(410,499),(434,478),(450,440),(466,400)])*Q],1);a[...,3]*=1-cv2.GaussianBlur(q.astype(np.float32),(0,0),1.5)
    return sobre(detras(B.pinta()),sombra_sobre_ser(a,8,.7))
def vexis():
    A,B=Lienzo(),Lienzo();oro=azul([.50,.27,.07]);lila=azul([.55,.16,.95])
    # rayos detrás de la capucha, con un ojo en la punta de cinco
    for i,q in enumerate(np.linspace(-172,-8,13)):
        q=np.radians(q);l=1 if i%2==0 else .8;c=np.array([378,235]);d=np.array([np.cos(q)*1.1,np.sin(q)*.86]);a,b=c+d*150,c+d*(240*l)
        B.tubo([a,(a+b)/2,b],9,2,oro,z=0,brillo=.9)
        if i%2==0 and 0<i<12:ojo(B,*b,15,lila,oro)
    P=[(378+190*np.cos(q)*1.02,235+190*np.sin(q)*.84)for q in np.radians(np.linspace(-185,5,420))]
    for x,y in P:B.bola(x,y,-3,6,oro,.9)
    ojo(A,378,134,37,lila,oro,vertical=True);im=sombra_sobre_ser(A.pinta());return sobre(resplandor(detras(B.pinta()),B,lila,6,.6),resplandor(im,A,lila,12,.55))
def ojo(L,x,y,r,col,oro,vertical=False):
    kx,ky=(.72,1.05)if vertical else(1.05,.72)
    for q in np.linspace(0,2*np.pi,70):
        s=1+.22*abs(np.sin(q if not vertical else q+np.pi/2))**8*0;L.bola(x+r*kx*np.cos(q)*s,y+r*ky*np.sin(q)*s,18,r*.17,oro,.9)
    for i in range(14):
        f=i/14;L_=azul([.75,.68,.72]);k=1-f
        th=np.linspace(0,2*np.pi,28);L.placa([(x+r*kx*k*np.cos(t),y+r*ky*k*np.sin(t))for t in th],(-.2*k,-.3*k,1),L_*(.55+.45*f),z=10+f*4,brillo=.2)
    th=np.linspace(0,2*np.pi,28)
    for k,c,l in((.62,col*.25,.2),(.54,col,.9),(.40,col*1.5,1.3)):L.placa([(x+r*k*.95*np.cos(t),y+r*k*.95*np.sin(t))for t in th],(0,-.2,1),c,z=15+(1-k)*3,luz=l)
    a,b=(.10,.5)if vertical else(.10,.42);L.placa([(x+r*a*np.cos(t),y+r*b*np.sin(t))for t in th],(0,0,1),azul([.004,0,.01]),z=19,brillo=0)
    L.bola(x-r*.2,y-r*.24,20,r*.09,azul([1,1,1]),1,1)
def cristal(L,x,y,q,l,a,z=0):
    d=np.array([np.cos(q),np.sin(q)]);o=np.array([-d[1],d[0]]);p=np.array([x,y]);izq=o[0]<0;C=azul([.20,.58,.82])
    e,f,g=p-o*a,p+o*a*.15,p+o*a;h=p+d*l*.72;E,F,G=h-o*a*1.12,h+o*a*.2,h+o*a*1.12;T=p+d*l+o*a*.1;s=-1 if izq else 1
    # caras largas y de la punta, cada una con su luz
    L.placa([e,E,F,f],(-o[0]*.8-.1,-o[1]*.8-.2,.6),C*1.15,z,.8,.12);L.placa([f,F,G,g],(o[0]*.8,o[1]*.8,.6),C*.62,z,.5,.08)
    L.placa([E,T,F],(-o[0]*.6-.3,-.6,.6),C*1.7+.12,z,.9,.25);L.placa([F,T,G],(o[0]*.6,-.2,.6),C*.9,z,.5,.15)
    for A_,B_,r in((f,F,.9),(F,T,1.1),(E,F,.8),(F,G,.7)):L.tubo([A_,(A_+B_)/2,B_],r,r,azul([.8,1,1]),z=z+1,luz=.5)
def glaciel():
    A,B=Lienzo(),Lienzo();r=np.radians
    for x,y,q,l,a in((300,130,-122,125,17),(456,130,-58,125,17),(250,190,-150,130,17),(506,190,-30,130,17),(345,110,-103,105,15),(411,110,-77,105,15),(236,250,-172,95,13),(520,250,-8,95,13)):cristal(B,x,y,r(q),l,a,z=l/10)
    for x,y,q,l,a in((378,150,-90,92,16),(334,150,-108,62,12),(422,150,-72,62,12),(296,166,-126,50,10),(460,166,-54,50,10)):cristal(A,x,y,r(q),l,a,z=20+l/10)
    for s in(1,-1):
        for dx,dy,q,l,a in((-190,470,-128,86,15),(-160,458,-104,104,17),(-212,500,-152,72,12),(-134,470,-82,60,11)):cristal(A,378+dx*s,dy,r(q)if s>0 else np.pi-r(q),l,a,z=20+l/10)
    # carámbanos en el borde de la capucha
    for x in np.linspace(292,464,11):y=183+abs(x-378)*.12;l=16+16*abs(np.sin(x*7));A.tubo([(x,y),(x+.5,y+l*.6),(x,y+l)],5,.8,azul([.35,.75,.95]),azul([.8,1,1]),z=16,brillo=1,luz=.15)
    im=sombra_sobre_ser(A.pinta(1.8),6,.5);return sobre(detras(B.pinta(1.8)),im)
def midario():
    A=Lienzo();oro,cl=azul([.60,.32,.05]),azul([.95,.62,.16]);arco=lambda x:176-((x-378)/140)**2*34
    for x in np.linspace(238,518,230):
        for dy,r in((-26,6),(6,7)):A.bola(x,arco(x)+dy,20+22*np.sqrt(max(0,1-((x-378)/142)**2)),r,oro,1)
        A.bola(x,arco(x)-10,8+22*np.sqrt(max(0,1-((x-378)/142)**2)),14,oro*.62,.6)
    for i,x in enumerate((254,316,378,440,502)):
        y=arco(x)-26;h=(70,78,96,78,70)[i];dx=(x-378)*.22;w=27
        for s in(-1,1):A.placa([(x,y+6),(x+s*w,y+6),(x+s*w*.42+dx*.4,y-h*.42),(x+dx,y-h)],(s*.55,-.35,.7),oro*(1.35 if s<0 else .75),z=14,brillo=1)
        A.tubo([(x,y),(x+dx*.5,y-h*.5),(x+dx,y-h)],3,2,cl,z=18,brillo=1);A.bola(x+dx,y-h-4,24,8,cl,1)
        g=[azul(c)for c in([.05,.5,.16],[.06,.2,.75],[.75,.03,.07],[.06,.2,.75],[.05,.5,.16])][i];A.bola(x,arco(x)-10,46,12.5,cl*.7,1);A.bola(x,arco(x)-10,54,9.5,g,1.3,.25)
    # collar de monedas
    for x0,y0,h,n in((378,470,92,15),(378,480,140,17)):
        for i,u in enumerate(np.linspace(-1,1,n)):
            x=x0+u*(118+h*.2);y=y0+h*(1-u*u);
            for k,c in((13.5,oro*.45),(11.2,oro*1.05),(8,oro*.6)):th=np.linspace(0,2*np.pi,26);A.placa([(x+k*np.cos(t),y+k*1.04*np.sin(t))for t in th],(-.25+(.25 if k==8 else 0),-.45,.8),c*.9,z=20+(14-k)*.3+(i%2)*3,brillo=.12)
            A.tubo([(x-4,y-3),(x,y-6),(x+4,y-3)],1.4,1.4,cl,z=27+(i%2)*3)
    return sombra_sobre_ser(A.pinta(2.2),7,.65)
ADORNO={f.__name__:f for f in(bragor,zarzal,talasor,vexis,glaciel,midario)}

# ---------- color: la misma cuenta que el sombreador del juego (tono() en juego.js y el planeta en chasquido.js)
def tono(rgb,v):
    c=lin(rgb);l=(c*np.array([.3,.59,.11])).sum(2);f=suave(.04,.25,l)[...,None];return srgb(c*(np.array(v['som'])*(1-f)+np.array(v['luz'])*f)).astype(np.float32)
def gira(rgb,g):
    q=np.radians(g);c,s=np.cos(q),np.sin(q);a=np.array([.299,.587,.114]);M=np.tile(a,(3,1))+c*(np.eye(3)-np.tile(a,(3,1)))+s*np.array([[.168,.330,-.497],[-.328,.035,.292],[1.25,-1.05,-.203]])
    return srgb(np.clip(lin(rgb)@M.T,0,1)).astype(np.float32)

# ---------- la ilustración: el planeta hecho pedazos detrás del villano
def estallado(v,cx,cy,R,sem):
    rng=np.random.default_rng(sem);pl=lee(PUB+'planeta.webp');pl[...,:3]=np.clip(gira(pl[...,:3],v['giro'])*1.25,0,1);h,w=pl.shape[:2]
    RP=258*w/860;ox,oy=w/2,h/2;S=R/RP;im=np.zeros((TH,TW,4),np.float32);gema=hexa(v['gema'])
    pts=[]
    while len(pts)<85:
        p=rng.uniform(-1.08,1.08,2)
        if np.hypot(*p)<1.05 and all(np.hypot(*(p-o))>.15 for o in pts):pts.append(p)
    pts=np.array(pts);sub=cv2.Subdiv2D((-9000,-9000,18000,18000));[sub.insert((float(p[0]*1000),float(p[1]*1000)))for p in pts];car,cen=sub.getVoronoiFacetList([])
    orden=sorted(range(len(car)),key=lambda i:-np.hypot(*cen[i]))
    for i in orden:
        c=np.array(cen[i])/1000;l=np.hypot(*c);poly=np.array(car[i])/1000;poly=np.clip(poly,-1.2,1.2)
        lejos=.035+.42*max(0,(c[0]*.75-c[1]*.65)+.35)**1.5*rng.uniform(.55,1.3)+.07*l;d=c/(l+.01)*lejos+np.array([.1,-.08])*lejos
        gi=rng.normal(0,.22+.75*lejos);es=1-.32*min(1,lejos)*rng.uniform(.3,1.2);cg,sg=np.cos(gi)*es,np.sin(gi)*es
        M=np.array([[cg*S,-sg*S],[sg*S,cg*S]]);src=np.array([ox,oy])+c*RP;dst=np.array([cx,cy])+(c+d)*R;A=np.hstack([M,(dst-M@src)[:,None]])
        K=[(p-c)@np.array([[cg,sg],[-sg,cg]])*R+dst for p in poly];m=np.zeros((TH,TW),np.uint8);cv2.fillConvexPoly(m,cv2.convexHull(np.round(np.array(K)*16).astype(np.int32)),255,cv2.LINE_AA,4);m=m.astype(np.float32)/255
        g=cv2.warpAffine(pl,A,(TW,TH),flags=cv2.INTER_AREA);disc=np.hypot(*np.moveaxis(np.mgrid[0:h,0:w][::-1].astype(np.float32)-np.array([ox,oy])[:,None,None],0,0))<RP*.985
        dm=cv2.warpAffine(disc.astype(np.float32),A,(TW,TH));m=m*dm
        # grosor de roca encendida por el lado que mira al centro
        a=np.roll(m,(int(-d[1]*16+4),int(-d[0]*16)),(0,1));roca=np.dstack([np.broadcast_to(srgb(np.array([.10,.05,.06])+gema*.30),(TH,TW,3)),a]);im=sobre(im,roca.astype(np.float32))
        fil=np.clip(m-cv2.erode(m,np.ones((3,3))),0,1)[...,None];col=np.clip(g[...,:3]*rng.uniform(.85,1.2)+fil*(.25+.5*srgb(gema)),0,1);im=sobre(im,np.dstack([col,m]).astype(np.float32))
    return im
def tarjeta(v,ador,sem):
    fondo=cv2.cvtColor(cv2.imread(PUB+'fondo.webp'),cv2.COLOR_BGR2RGB).astype(np.float32)/255;f=cv2.resize(fondo,None,fx=TH*1.25/fondo.shape[0],fy=TH*1.25/fondo.shape[0],interpolation=cv2.INTER_CUBIC);x0=(f.shape[1]-TW)*(sem*37%100)//100;f=f[60:60+TH,x0:x0+TW]
    gema=hexa(v['gema']);c=lin(gira(f,v['giro']*.6))*.55+gema*.02;Y,X=np.mgrid[0:TH,0:TW].astype(np.float32);cx,cy,R=492,226,190;d=np.hypot(X-cx,Y-cy)
    c+=gema*(np.exp(-(d/170)**2)*.9+np.exp(-(d/330)**2)*.28)[...,None]+(np.exp(-(d/60)**2)*.7)[...,None]
    # onda de choque
    q=np.radians(-24);u,w=(X-cx)*np.cos(q)+(Y-cy)*np.sin(q),-(X-cx)*np.sin(q)+(Y-cy)*np.cos(q);e=np.hypot(u,w/.34)/390;c+=(np.exp(-((e-1)/.022)**2)*.75+np.where(e<1,np.exp(-((e-1)/.16)**2),0)*.16)[...,None]*(gema*.5+.5)
    im=np.dstack([srgb(c),np.ones((TH,TW))]).astype(np.float32);p=estallado(v,cx,cy,R,sem);g=cv2.GaussianBlur(p[...,3],(0,0),10)[...,None]*gema*.25;im[...,:3]=srgb(lin(im[...,:3])+g);im=sobre(im,p)
    ch=np.random.default_rng(sem+9);cap=np.zeros((TH,TW),np.float32)
    for _ in range(130):a,l=ch.uniform(0,6.28),abs(ch.normal(0,240))+70;cv2.circle(cap,(int(cx+l*np.cos(a)),int(cy+l*np.sin(a)*.8)),int(ch.integers(1,3)),float(ch.uniform(.3,1)),-1,cv2.LINE_AA)
    im[...,:3]=np.clip(srgb(lin(im[...,:3])+(cap+cv2.GaussianBlur(cap,(0,0),4)*2)[...,None]*(gema*.7+.3)),0,1)
    # el villano: retrato de busto, algo a la izquierda
    s=SER.copy();s[...,:3]=tono(s[...,:3],v)
    if ador is not None:s[:H]=sobre(s[:H],ador)
    k=.92;M=np.float32([[k,0,286-378*k],[0,k,58-0*k]]);s[...,:3]*=s[...,3:];s=cv2.warpAffine(s,M,(TW,TH),flags=cv2.INTER_AREA);s[...,:3]/=np.maximum(s[...,3:],1e-3)
    n=cv2.GaussianBlur(s[...,3],(0,0),16)[...,None]*.55;im[...,:3]*=1-n
    bo=np.clip(s[...,3]-np.roll(cv2.GaussianBlur(s[...,3],(0,0),5),(2,-7),(0,1)),0,1)[...,None];s[...,:3]=srgb(lin(s[...,:3])+bo*gema*.9)   # la explosión lo recorta a contraluz
    im=sobre(im,s)
    for x,y in((302,243),(449,238)):
        ex,ey=286+(x-378)*k,58+y*k;d=np.hypot(X-ex,Y-ey);im[...,:3]=srgb(lin(im[...,:3])+hexa(v['ojo'])*(np.exp(-(d/9)**2)*1.1+np.exp(-(d/30)**2)*.45)[...,None])
    vi=1-.55*suave(.55,1.25,np.hypot((X-TW/2)/(TW/2),(Y-TH*.45)/(TH*.6)));im[...,:3]*=vi[...,None];return im[...,:3]
def guarda(f,im,q):cv2.imwrite(f,cv2.cvtColor((np.clip(im,0,1)*255+.5).astype(np.uint8),cv2.COLOR_RGBA2BGRA if im.shape[2]==4 else cv2.COLOR_RGB2BGR),[cv2.IMWRITE_WEBP_QUALITY,q]);print(f,os.path.getsize(f)//1024,'KB')
for i,v in enumerate(VIL):
    k=v['id']
    if sys.argv[1:]and k not in sys.argv[1:]:continue
    a=None
    if k in ADORNO:a=ADORNO[k]().astype(np.float32);a[...,:3]*=a[...,3:];a=cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA);a[...,:3]/=np.maximum(a[...,3:],1e-3);guarda(SAL+k+'-adorno.webp',a,86)
    propia=next((f for e in('png','jpg','webp')if os.path.exists(f:=f'originales/tarjetas/{k}.{e}')),None)
    if propia:
        im=cv2.cvtColor(cv2.imread(propia),cv2.COLOR_BGR2RGB).astype(np.float32)/255;e=max(TW/im.shape[1],TH/im.shape[0]);im=cv2.resize(im,None,fx=e,fy=e,interpolation=cv2.INTER_AREA);y,x=0,(im.shape[1]-TW)//2;im=im[y:y+TH,x:x+TW]
    else:im=tarjeta(v,a,i+1)
    guarda(SAL+k+'.webp',im,84)
