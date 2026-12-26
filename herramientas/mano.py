import cv2,numpy as np,bpy,math
from scipy.spatial import Delaunay
from scipy.ndimage import distance_transform_edt
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('tmp',exist_ok=True);AQ=os.getcwd();U='originales/'
A=cv2.imread(U+'mano-dorso.jpg');B=np.roll(cv2.imread(U+'mano-palma.jpg')[:,::-1],5,1)
HH,WW=A.shape[:2];yy,xx=np.mgrid[0:HH,0:WW].astype(np.float32)
def key(i):
    f=i.astype(int);g=f[...,1]-np.maximum(f[...,0],f[...,2]);m=(g<28).astype(np.uint8)*255
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((3,3),np.uint8));n,l,s,_=cv2.connectedComponentsWithStats(m);return (l==1+np.argmax(s[1:,4])).astype(np.uint8)*255
MA=key(A);MB=key(B)
def bleed(i,m):
    e=cv2.erode(m,np.ones((3,3),np.uint8));ix=distance_transform_edt(e==0,return_distances=False,return_indices=True);return i[ix[0],ix[1]]
FA=bleed(A,MA);FB=bleed(B,MB)
# séptimo engaste, copiado del azul sobre la placa del pulgar
def mk(p):
    m=np.zeros((HH,WW),np.uint8);cv2.fillPoly(m,[np.array(p,np.int32)],255);return m
GX,GY,GS,GA=354,633,.66,math.radians(-16)
dx,dy=xx-GX,yy-GY;sx=(math.cos(GA)*dx-math.sin(GA)*dy)/GS+444;sy=(math.sin(GA)*dx+math.cos(GA)*dy)/GS+525
OUT=[(447,466),(475,502),(474,549),(442,582),(412,549),(415,501)]
fr=cv2.remap(FA,sx,sy,cv2.INTER_AREA);fm=cv2.GaussianBlur(cv2.remap(mk(OUT),sx,sy,cv2.INTER_LINEAR),(0,0),.7)[...,None]/255.
FA=(FA*(1-fm)+fr*fm).astype(np.uint8)
CR=[[(357,462),(378,483),(385,513),(373,540),(353,522),(345,492)],[(446,482),(465,503),(463,540),(443,569),(423,543),(425,503)],[(537,518),(540,548),(525,577),(500,587),(493,560),(505,533)],[(462,625),(480,653),(475,683),(453,705),(437,683),(442,647)],[(557,595),(558,622),(545,647),(522,662),(517,630),(528,603)],[(456,748),(477,773),(477,803),(457,827),(437,807),(437,773)]]
CR.append([(GX+GS*(math.cos(GA)*(x-444)+math.sin(GA)*(y-525)),GY+GS*(-math.sin(GA)*(x-444)+math.cos(GA)*(y-525))) for x,y in CR[1]])
def sharp(i,k,f):
    c=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_LANCZOS4);cv2.imwrite(f,cv2.addWeighted(c,1.4,cv2.GaussianBlur(c,(0,0),1.5),-.4,0),[1,90])
CX0,CX1,CY0,CY1=130,690,60,1110
sharp(FA[CY0:CY1,CX0:CX1],1.8,'tmp/t_frente.jpg');sharp(FB[CY0:CY1,CX0:CX1],1,'tmp/t_palma.jpg')
# cristales pintados por facetas
GX0,GX1,GY0,GY1=330,570,450,840;Z=4;gi=np.zeros(((GY1-GY0)*Z,(GX1-GX0)*Z,3),np.uint8)
COL=[(235,30,55),(55,130,255),(35,205,90),(255,125,20),(165,65,245),(80,215,250),(255,215,50)]
for c,co in zip(CR,COL):
    p=np.array(c,float);ct=p.mean(0);co=np.array(co[::-1],float);q=ct+(p-ct)*.55;t=lambda a:((np.array(a)-(GX0,GY0))*Z).astype(np.int32)
    cv2.fillPoly(gi,[t(ct+(p-ct)*1.15)],(co*.3).tolist())
    for i in range(6):
        j=(i+1)%6;m=(p[i]+p[j])/2-ct;m/=np.hypot(*m);s=.62-.42*(m@np.array((.55,.83)));cc=np.clip(co*s*1.05+max(0,s-.7)*170,0,255)
        cv2.fillPoly(gi,[t([p[i],p[j],q[j],q[i]])],cc.tolist(),cv2.LINE_AA)
    cv2.fillPoly(gi,[t(q)],np.clip(co*.95+38,0,255).tolist(),cv2.LINE_AA)
    cv2.fillPoly(gi,[t([q[0],q[5],q[4],ct])],np.clip(co*.85+100,0,255).tolist(),cv2.LINE_AA)
    cv2.fillPoly(gi,[t([ct+(q[5]-ct)*.75,ct+(q[0]-ct)*.8,ct+(q[0]-ct)*.45,ct+(q[5]-ct)*.4])],(255,255,255),cv2.LINE_AA)
    for i in range(6):cv2.line(gi,t(p[i]).tolist(),t(q[i]).tolist(),(co*.45).tolist(),2,cv2.LINE_AA)
    cv2.polylines(gi,[t(p)],True,(co*.22).tolist(),5,cv2.LINE_AA)
cv2.imwrite('tmp/t_cristal.jpg',gi,[1,92])
# ---------- piezas
REG=dict(dedo1=[(270,100),(366,100),(366,280),(376,380),(372,400),(340,432),(300,432),(289,412),(268,330)],dedo2=[(385,60),(490,60),(486,300),(478,388),(462,422),(435,442),(410,422),(387,396),(384,360),(392,200)],dedo3=[(500,100),(600,100),(585,300),(566,360),(558,412),(553,427),(520,442),(495,422),(478,402),(479,375),(497,330),(498,200)],dedo4=[(600,215),(680,215),(680,330),(655,400),(622,462),(600,482),(570,457),(557,437),(557,408),(570,395),(590,350),(603,290)],dedo0=[(135,340),(235,340),(262,425),(290,470),(298,500),(294,525),(320,583),(314,623),(335,667),(332,702),(318,692),(290,672),(200,565),(135,450)])
CUT=dict(dedo1=([(283,207),(288,213),(300,196),(315,206),(330,196),(352,212),(358,206)],[(280,281),(300,264),(318,257),(336,261),(354,270),(362,268)]),dedo2=([(396,181),(407,179),(430,168),(443,181),(457,168),(480,181)],[(392,252),(407,255),(425,240),(441,234),(460,243),(474,255),(482,252)]),dedo3=([(508,216),(522,209),(543,202),(556,219),(570,205),(585,218)],[(500,272),(520,280),(535,272),(553,269),(568,279),(576,291),(584,291)]),dedo4=([(603,298),(620,297),(636,295),(647,307),(657,297),(668,311)],[(590,345),(605,358),(625,354),(643,353),(652,366),(664,366)]),dedo0=([(160,447),(177,441),(190,437),(214,437),(222,430),(256,429)],[(208,562),(222,555),(235,537),(253,531),(268,525),(286,478),(296,466)]))
PAL=[(294,427),(303,422),(305,415),(329,364),(371,408),(395,400),(437,354),(473,408),(483,416),(533,382),(552,435),(565,447),(608,433),(615,467),(615,493),(610,503),(610,533),(597,593),(587,627),(577,657),(575,690),(562,687),(523,698),(455,732),(400,702),(347,687),(333,667),(313,623),(320,583),(292,523),(298,500),(292,457)]
OTR=dict(palma=PAL,cuero=[(296,400),(340,400),(372,358),(396,358),(440,400),(470,368),(488,368),(520,410),(555,403),(574,403),(605,470),(612,540),(585,700),(322,706),(318,600),(290,510)],muneca=[(312,675),(595,672),(596,735),(560,790),(345,790),(312,735)],brazo=[(300,733),(340,722),(378,715),(400,740),(427,758),(455,738),(483,758),(507,740),(532,715),(590,728),(660,1120),(240,1120)])
reg={}
for k,p in REG.items():
    m=mk(p)&MA;a,b=[np.interp(xx[0],*zip(*c))[None] for c in CUT[k]]
    reg[k+'_3']=np.where(yy<a,m,0).astype(np.uint8);reg[k+'_2']=np.where((yy>=a)&(yy<b),m,0).astype(np.uint8);reg[k+'_1']=np.where(yy>=b,m,0).astype(np.uint8)
for k,p in OTR.items():reg[k]=mk(p)&MA
def poly(m):
    c,_=cv2.findContours(m,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);c=cv2.approxPolyDP(max(c,key=cv2.contourArea),1.0,True)[:,0];return [tuple(map(float,q)) for q in c]
DT=lambda m:cv2.distanceTransform(m,cv2.DIST_L2,5)
RF={'0':(38,38),'1':(35,38),'2':(38,41),'3':(35,38),'4':(29,32)}
ARCO=62*np.clip(np.sqrt(np.clip(1-((xx-450)/190)**2,0,1))-.5,0,1)
SPK=[((337,410),46,32),((435,409),54,36),((518,432),50,32),((590,474),44,27)]
def alt(n):
    if n[:4]=='dedo':d=DT(mk(REG[n[:5]])&MA);R,T=RF[n[4]]
    else:
        m=reg[n]
        if n=='brazo':m=MA.copy();m[:700]=m[735];m[1040:]=m[1000]
        d=DT(m);R,T={'palma':(26,20),'cuero':(75,56),'muneca':(120,68),'brazo':(140,92)}[n]
    h=np.sqrt(np.maximum(0,1-(1-np.minimum(d,R)/R)**2))*T
    if n=='palma':
        h+=np.minimum(d,110)*.10+ARCO
        for (x,y),r,z in SPK:h+=np.clip(1.05-(np.abs(xx-x)+np.abs(yy-y))/r,0,1)*z
    return h
S_=.58;W=lambda x,y,z:(((x-445)*S_+27)/134.4,-z*S_/134.4,(672-(y-725)*S_-1258)/134.4)
bpy.ops.wm.read_factory_settings(use_empty=True);col=bpy.context.scene.collection
def mat(n,img=None,c=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;q=m.node_tree.nodes['Principled BSDF'];q.inputs['Roughness'].default_value=.7
    if c:q.inputs['Base Color'].default_value=c
    if img:
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(AQ+'/'+img);t.image.pack();m.node_tree.links.new(t.outputs[0],q.inputs['Base Color'])
    return m
MF=mat('frente','tmp/t_frente.jpg');MB_=mat('palma','tmp/t_palma.jpg');MG=mat('cristal','tmp/t_cristal.jpg');MO=mat('oscuro',c=(.02,.014,.012,1));MM=mat('metal',c=(.16,.16,.17,1))
def dens(pl,s):
    o=[]
    for a,c in zip(pl,pl[1:]+pl[:1]):
        n=max(1,round(math.dist(a,c)/s));o+=[(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n) for i in range(n)]
    return o
def rel(name,pl,h,zo,par,piv,st,ff=1,bk=.9,mats=None,box=(CX0,CX1,CY0,CY1),zb=None):
    bd=dens(pl,st);nb=len(bd);ca=np.array(pl,np.float32);x0,y0=ca.min(0);x1,y1=ca.max(0)
    inn=[(x+(st/2 if r%2 else 0),y) for r,y in enumerate(np.arange(y0+st/2,y1,st*.87)) for x in np.arange(x0,x1,st) if cv2.pointPolygonTest(ca,(float(x+(st/2 if r%2 else 0)),float(y)),True)>st*.42]
    if name=='m_palma':
        for (x,y),r,z in SPK:inn=[p for p in inn if math.dist(p,(x,y))>st*.7]+[(x,y)]
    if bk:
        rm=np.zeros((HH,WW),np.uint8);cv2.fillPoly(rm,[ca.astype(np.int32)],255);ri=[]
        for e,sp in((3,st*1.0),(9,st*1.1)):
            em=(DT(rm)>e).astype(np.uint8)*255
            if em.any():ri+=dens(poly(em),sp)
        inn=ri+[p for p in inn if cv2.pointPolygonTest(ca,(float(p[0]),float(p[1])),True)>9+st*.45]
    pts=np.array(bd+inn);tri=[t for t in Delaunay(pts).simplices if cv2.pointPolygonTest(ca,tuple(map(float,pts[t].mean(0))),False)>0]
    hz=cv2.remap(h.astype(np.float32),pts[:,0].astype(np.float32),pts[:,1].astype(np.float32),cv2.INTER_LINEAR).ravel();n=len(pts);pw=W(*piv);V=[];UV=[];F=[];M=[]
    bx0,bx1,by0,by1=box
    sil=DT(MA) if name!='m_palma' else None
    if sil is not None:ss=cv2.GaussianBlur(sil,(0,0),2);gx=cv2.Sobel(ss,cv2.CV_32F,1,0);gy=cv2.Sobel(ss,cv2.CV_32F,0,1)
    def add(p,z):
        V.append(tuple(q-r for q,r in zip(W(p[0],p[1],z),pw)));u,v=p
        if sil is not None:
            a,b=min(HH-1,int(round(v))),min(WW-1,int(round(u)));k=max(0,10-sil[a,b]);l=math.hypot(gx[a,b],gy[a,b])+1e-3;u+=gx[a,b]/l*k;v+=gy[a,b]/l*k
        UV.append(((u-bx0)/(bx1-bx0),1-(v-by0)/(by1-by0)))
    for p,z in zip(pts,hz):add(p,zo+z*ff)
    for t in tri:
        a,c,d=pts[t];cr=(c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);F.append(tuple(map(int,t if cr<0 else t[::-1])));M.append(0)
    zb=zo if zb is None else zb
    if bk:
        for p,z in zip(pts,hz):add(p,zb-z*bk)
        for f in F[:]:F.append(tuple(i+n for i in f[::-1]));M.append(1)
    if bk or zb!=zo:
        o=len(V)
        for i in range(nb):add(pts[i],zo+hz[i]*ff)
        for i in range(nb):add(pts[i],zb-hz[i]*bk)
        ar=sum(bd[i][0]*bd[(i+1)%nb][1]-bd[(i+1)%nb][0]*bd[i][1] for i in range(nb))
        for i in range(nb):
            j=(i+1)%nb
            if hz[i]+hz[j]<.5 and zb==zo:continue
            q=(o+i,o+j,o+nb+j,o+nb+i);F.append(q if ar>0 else q[::-1]);M.append(2)
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],F)
    for m in mats or [MF,MB_,MO]:me.materials.append(m)
    uv=me.uv_layers.new()
    for p,mi in zip(me.polygons,M):
        p.material_index=mi;p.use_smooth=True
        for l in p.loop_indices:uv.data[l].uv=UV[me.loops[l].vertex_index]
    ob=bpy.data.objects.new(name,me);col.objects.link(ob);ob.parent=par
def emp(n,par,piv,pp):
    e=bpy.data.objects.new(n,None);col.objects.link(e);e.parent=par;e.location=[a-c for a,c in zip(W(*piv),W(*pp) if pp else (0,0,0))];return e
def ball(par,r,m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r*S_/134.4);o=bpy.context.object;o.parent=par;o.data.materials.append(m);o.name='bola_'+par.name
    for p in o.data.polygons:p.use_smooth=True
bp=(450,820,0);br=emp('brazo',None,bp,None);hb=alt('brazo');rel('m_brazo',poly(reg['brazo']),hb,6,br,bp,28,zb=-6)
rel('m_muneca',poly(reg['muneca']),alt('muneca'),0,br,bp,24)
mp=(445,722,0);mn=emp('mano',br,mp,bp);hp=alt('palma');rel('m_palma',poly(reg['palma']),hp,17,mn,mp,15,1,0,zb=0)
rel('m_cuero',poly(reg['cuero']),alt('cuero'),0,mn,mp,20,.25)
PIV=dict(dedo1=[(334,418),(318,286),(318,205)],dedo2=[(437,415),(441,263),(442,175)],dedo3=[(520,425),(547,292),(552,209)],dedo4=[(595,452),(630,370),(640,300)],dedo0=[(300,640),(250,530),(213,438)])
for k in PIV:
    par,pp=mn,mp;z=dict(dedo0=-34,dedo1=-6,dedo2=4,dedo3=1,dedo4=-12)[k];h=alt(k+'_1')
    for j in(1,2,3):
        n=f'{k}_{j}';pv=(*PIV[k][j-1],z);e=emp(n,par,pv,pp);rel('m_'+n,poly(reg[n]),h,z,e,pv,13,1,1)
        ball(e,RF[k[4]][1]*(.55 if j==1 else .9),MO if j==1 else MM);par,pp=e,pv
for i,c in enumerate(CR):
    ct=np.array(c).mean(0);hh,zo,par,pp=(hb,6,br,bp) if i==5 else (hp,17,mn,mp);z=zo+float(hh[int(ct[1]),int(ct[0])]);pv=(ct[0],ct[1],z);e=emp(f'gema_{i}',par,pv,pp)
    q=ct+(np.array(c)-ct)*.55;P=[*map(tuple,c),*map(tuple,q)]
    pw=W(*pv);V=[tuple(a-b for a,b in zip(W(x,y,z+(1.5 if t<6 else 15)),pw)) for t,(x,y) in enumerate(P)]
    F=[(a,(a+1)%6,6+(a+1)%6,6+a) for a in range(6)]+[tuple(range(6,12))]
    F=[f[::-1] for f in F]
    me=bpy.data.meshes.new('c');me.from_pydata(V,[],F);me.materials.append(MG);uv=me.uv_layers.new()
    for p in me.polygons:
        for l in p.loop_indices:x,y=P[me.loops[l].vertex_index];uv.data[l].uv=((x-GX0)/(GX1-GX0),1-(y-GY0)/(GY1-GY0))
    ob=bpy.data.objects.new(f'cristal_{i}',me);col.objects.link(ob);ob.parent=e
bpy.ops.export_scene.gltf(filepath=AQ+'/../public/mano.glb',export_format='GLB',export_image_format='JPEG')
