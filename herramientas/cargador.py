# Arte de la pantalla de carga, sacado de los originales. Solo necesita Pillow.
#   python3 herramientas/cargador.py
# Escribe public/carga/*.webp y vuelve a dibujar las gemas dentro de index.html (entre las marcas GEMAS).
import math,os,re
from PIL import Image,ImageChops as Ch,ImageDraw,ImageEnhance,ImageFilter as Fi
os.chdir(os.path.dirname(os.path.abspath(__file__)));os.makedirs('../public/carga',exist_ok=True)
def guarda(im,n,q):
    p='../public/carga/'+n;im.save(p,quality=q,method=6,alpha_quality=80);print(n,im.size,os.path.getsize(p)//1024,'KB')

# --- guantelete: recorte de verde y séptimo engaste en el pulgar (mismas medidas que mano.py)
A=Image.open('originales/mano-dorso.jpg').convert('RGB');W,H=A.size
r,g,b=A.split();rb=Ch.lighter(r,b);alfa=Ch.subtract(g,rb).point(lambda v:max(0,min(255,int((60-v)*255/45))))
A=Image.merge('RGB',(r,Ch.darker(g,rb),b))
GX,GY,GS,GA=354,633,.66,math.radians(-16);co,si=math.cos(GA),math.sin(GA)
eng=A.transform((W,H),Image.AFFINE,(co/GS,-si/GS,444-(co*GX-si*GY)/GS,si/GS,co/GS,525-(si*GX+co*GY)/GS),Image.BICUBIC)
sale=lambda x,y:(GX+GS*(co*(x-444)+si*(y-525)),GY+GS*(-si*(x-444)+co*(y-525)))
m=Image.new('L',(W,H));ImageDraw.Draw(m).polygon([sale(*p) for p in[(447,466),(475,502),(474,549),(442,582),(412,549),(415,501)]],fill=255)
A.paste(eng,mask=m.filter(Fi.GaussianBlur(.7)));A.putalpha(alfa)
CX,CY,CW,CH=140,60,530,1050
guarda(A.crop((CX,CY,CX+CW,CY+CH)).resize((424,840),Image.LANCZOS),'mano.webp',72)

# --- el ser, en penumbra; el cuerpo se desvanece hacia abajo
s=Image.open('../public/ser.webp').convert('RGBA').crop((30,60,756,800));a=s.getchannel('A')
f=Image.linear_gradient('L').resize(s.size).point(lambda v:255 if v<130 else max(0,255-int((v-130)*2.1)))
s=ImageEnhance.Brightness(s.convert('RGB')).enhance(.62);s.putalpha(Ch.multiply(a,f));guarda(s.resize((545,555),Image.LANCZOS),'ser.webp',62)

# --- el cosmos, oscuro y apenas desenfocado
c=Image.open('../public/fondo.jpg').convert('RGB').resize((605,800),Image.LANCZOS).filter(Fi.GaussianBlur(.6))
guarda(ImageEnhance.Brightness(c).enhance(.5),'cosmos.webp',68)

# --- las siete gemas facetadas, en las coordenadas del recorte
CR=[[(357,462),(378,483),(385,513),(373,540),(353,522),(345,492)],[(446,482),(465,503),(463,540),(443,569),(423,543),(425,503)],[(537,518),(540,548),(525,577),(500,587),(493,560),(505,533)],[(462,625),(480,653),(475,683),(453,705),(437,683),(442,647)],[(557,595),(558,622),(545,647),(522,662),(517,630),(528,603)],[(456,748),(477,773),(477,803),(457,827),(437,807),(437,773)]]
CR.append([sale(*p) for p in CR[1]])
COL=[(235,30,55),(55,130,255),(35,205,90),(255,125,20),(165,65,245),(80,215,250),(255,215,50)]
hx=lambda c:'#%02x%02x%02x'%tuple(max(0,min(255,int(v))) for v in c)
def pol(ps,c,x=''):return'<path fill="%s" d="M%sz"%s/>'%(c,'L'.join('%d %d'%(round(x-CX),round(y-CY)) for x,y in ps),x)
def mez(p,q,k):return(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k)
o=[]
for p,c in zip(CR,COL):
    ct=(sum(x for x,_ in p)/6,sum(y for _,y in p)/6);q=[mez(ct,v,.55) for v in p]
    d=['<circle cx="%d" cy="%d" r="78" fill="%s"/>'%(ct[0]-CX,ct[1]-CY,'url(#h%d)'%len(o)),pol(p,hx([v*.5 for v in c]),' stroke="%s" stroke-width="4"'%hx([v*.25 for v in c]))]
    for i in range(6):
        j=(i+1)%6;mx,my=(p[i][0]+p[j][0])/2-ct[0],(p[i][1]+p[j][1])/2-ct[1];n=math.hypot(mx,my);t=.72-.42*(mx*.55+my*.83)/n
        d.append(pol([p[i],p[j],q[j],q[i]],hx([v*t*1.05+max(0,t-.7)*170 for v in c])))
    d+=[pol(q,hx([v*.95+38 for v in c])),pol([q[0],q[5],q[4],ct],hx([v*.85+100 for v in c])),pol([mez(ct,q[5],.75),mez(ct,q[0],.8),mez(ct,q[0],.45),mez(ct,q[5],.4)],'#fff')]
    o.append('<g>'+''.join(d)+'</g>')
defs='<defs>'+''.join('<radialGradient id="h%d"><stop stop-color="%s" stop-opacity=".85"/><stop offset=".4" stop-color="%s" stop-opacity=".3"/><stop offset="1" stop-color="%s" stop-opacity="0"/></radialGradient>'%(i,*[hx(c)]*3) for i,c in enumerate(COL))+'</defs>'
svg='<svg viewBox="0 0 %d %d" aria-hidden="true">%s%s</svg>'%(CW,CH,defs,''.join(o))
h=open('../index.html',encoding='utf-8').read()
h,n=re.subn(r'(<!--GEMAS-->).*?(<!--/GEMAS-->)',lambda k:k[1]+svg+k[2],h,flags=re.S);assert n==1,'faltan las marcas GEMAS en index.html'
open('../index.html','w',encoding='utf-8').write(h);print('gemas',len(svg)//1024,'KB')
