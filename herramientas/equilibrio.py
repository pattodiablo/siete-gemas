import random
def run(th,h0,hs,heal,seven=2):
    lv=1;al=3;M=hp=h0;t=0
    while al and lv<30 and t<3000:
        d=[n for n in range(1,14) for _ in range(4)]+['m']*4+['v']*3;random.shuffle(d);h=[];ex=v=0
        while 1:
            r=sum(c in h for c in d)/len(d)
            if h and not v and (r>th or (sum(h)+ex)*len(h)>=hp): dm=(sum(h)+ex)*len(h);break
            c=d.pop();t+=3
            if c=='m':ex+=3
            elif c=='v':v+=1
            elif c in h:
                if v:v-=1
                else:al-=1;dm=0;break
            else:
                h.append(c)
                if len(h)==7:dm=seven*(sum(h)+ex)*7;break
        hp-=dm;t+=4
        if hp<=0:lv+=1;M=hp=h0+hs*(lv-1);al=min(3,al+1)
        elif dm:hp=min(M,hp+heal*M)
    return lv,t
for c in((120,60,.15),(120,60,.25),(120,80,.2),(150,60,.3)):
    print(c,[(th,)+tuple(round(sum(x)/400,1) for x in zip(*[run(th,*c) for _ in range(400)])) for th in(.03,.08,.14,.2,.26,.32,.4,1)])
