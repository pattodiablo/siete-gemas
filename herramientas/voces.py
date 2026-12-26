# Pack CC0: https://stormyman.itch.io/goofy-sounds-for-scary-monsters  -> descomprimir en herramientas/pack-voces/
import subprocess,numpy as np,json,os
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pack-voces'))
# clave: [(archivo, inicio, fin, semitonos)]
SEL=dict(
 risa=[('Dracula_Laughing',0,2.1,-3),('Narrator_Laughing',0,1.8,-5),('Zombie_Laughing',0,1.75,-1),('Dragon_Laughing',0,1.35,-6)],
 mofa=[('Zombie_Taunt',0,1.1,-1),('Dracula_Laughing',0,1.08,-3),('Dracula_Grunt',0,.5,-5),('Narrator_Taunt',0,.85,-3)],
 duda=[('Zombie_Sad',0,.95,-4),('Zombie_BadPet',0,1.15,-1),('Zombie_Grunt',0,.45,-1),('Zombie_GoodPet',0,1.6,-3)],
 dolor=[('Zombie_Hurt',0,.5,-3),('Dracula_Hurt',0,.65,-7),('Narrator_Hurt',0,.7,-2),('Zombie_Dyeing',0,.8,-2)],
 panico=[('Zombie_Scared',0,1.8,-4),('Narrator_Scared',0,1.5,-5),('Zombie_Surprised',0,.7,-3)],
 rabia=[('Zombie_Anger',0,1.65,0),('Dracula_Anger',0,2.1,-3),('Zombie_Attack',0,.7,-1)],
 muerte=[('Narrator_Dyeing',0,1.45,-2),('Dragon_Dyeing',0,2.4,-6)],
 aburrido=[('Dracula_Sleeping',0,2.5,-2),('Zombie_Sleeping',0,2.45,-4)],
 sorbo=[('Dracula_Eating',.4,1.9,-3),('Narrator_Eating',0,1.25,-3)])
def ff(f,a,b,st,extra=''):
    r=2**(st/12);t=(1/r)**.55;t2=t
    fl=f'asetrate={SR*r:.1f},aresample={SR},'+(f'atempo={t2:.4f}' if t2<=2 else f'atempo=2,atempo={t2/2:.4f}')
    o=subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-to',str(b),'-i',f,'-af',f'aresample={SR},'+fl+extra,'-ac','1','-f','f32le','-'],capture_output=True);return np.frombuffer(o.stdout,np.float32).copy()
rng=np.random.default_rng(5);n=int(SR*1.1);ir=rng.normal(0,1,n)*np.exp(-np.arange(n)/SR*5.2);ir=sosfilt(butter(2,[180,2600],'band',fs=SR,output='sos'),ir);ir[:int(.022*SR)]=0
for d,g in((.031,.8),(.053,.6),(.087,.45),(.131,.3)):ir[int(d*SR)]+=g*6
ir/=np.sqrt((ir**2).sum())
inf={};out='../../public/voz/'
for k,L in SEL.items():
    for i,(f,a,b,st) in enumerate(L):
        p=f"{f.split('_')[0]}/{f}_CH_1.flac";x=ff(p,a,b,st);s=ff(p,a,b,st-12);m=min(len(x),int(len(x)))
        x=x/np.abs(x).max();e=int(.03*SR);x[-e:]*=np.linspace(1,0,e)
        s=np.interp(np.linspace(0,1,len(x)),np.linspace(0,1,len(s)),s);s=sosfilt(butter(3,420,fs=SR,output='sos'),s);s/=np.abs(s).max()+1e-6
        y=np.tanh(2.1*(x+.42*s))/.97;y=sosfilt(butter(2,70,'high',fs=SR,output='sos'),y);y=sosfilt(butter(1,6200,fs=SR,output='sos'),y)
        y=np.concatenate([y,np.zeros(int(.75*SR))]);w=fftconvolve(y,ir)[:len(y)];y=y+.30*w
        h=int(.02*SR);fr=np.array([np.sqrt(np.mean(y[j:j+h]**2)) for j in range(0,len(y)-h,h)]);l=np.sqrt(np.mean(fr[fr>fr.max()*.25]**2));y*=.17/l;pk=np.abs(y).max();y=np.where(np.abs(y)>.8,np.sign(y)*(.8+.18*np.tanh((np.abs(y)-.8)/.18)),y)
        y[-int(.2*SR):]*=np.linspace(1,0,int(.2*SR))
        fn=f'{k}{i+1}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','80k',out+fn],input=y.astype(np.float32).tobytes());inf[fn]=(f,round(len(y)/SR,2),round(float(pk),2),os.path.getsize(out+fn))
[print(a,*b) for a,b in inf.items()];print(sum(v[3] for v in inf.values()))
