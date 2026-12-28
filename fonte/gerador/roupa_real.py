# pinta a folha de textura da skin realista: farda no verde do jogo, bota e luva escuras, sem bandeira nem emblema de exército nenhum.
# uso: python3 gerador/roupa_real.py cabo <pasta do avatar>   (depois de gerador/roupa_real.mjs). Faz interface/img/rosto_cabo.webp (cor) e relevo_cabo.webp (relevo)
import sys,json,glob,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
ID,P=sys.argv[1:3]; R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'); M=json.load(open(P+'/mascara.json'))
abre=lambda k,t:Image.open(next(f for f in sorted(glob.glob(P+'/*.tga')) if f'_{k}_{t}' in f)).convert('RGB')
def mascara(l,t,gordo=9): # onde esses triângulos ficam na textura
    i=Image.new('L',(t,t)); d=ImageDraw.Draw(i)
    for a in l: d.polygon([(a[k]*t,(1-a[k+1])*t) for k in (0,2,4)],fill=255,outline=255)
    return np.asarray(i.filter(ImageFilter.MaxFilter(gordo)).filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)[...,None]/255
def degrade(l,c): # do escuro ao claro, passando por estas cores
    x=[a for a,_ in c]; C=np.array([[int(h[i:i+2],16) for i in (1,3,5)] for _,h in c],float); return np.stack([np.interp(l,x,C[:,k]) for k in range(3)],-1)
VERDE=[(0,'#0d110a'),(.16,'#1d2515'),(.30,'#333f22'),(.44,'#4d5b31'),(.58,'#6a7446'),(.74,'#8b8a5c'),(1,'#c2bd96')]
LONA=[(0,'#0b0d08'),(.2,'#1f2417'),(.4,'#363c28'),(.6,'#51563c'),(1,'#a5a68a')]
COURO=[(0,'#070605'),(.3,'#1b1613'),(.6,'#382e27'),(1,'#7d6c5e')]
LUVA=[(0,'#070807'),(.3,'#171a15'),(.6,'#31362c'),(1,'#7b8071')]
# bandeira, divisas, brasão e nome viram um retalho liso, como um velcro vazio (pontos numa folha de 1800)
SOME={'body':[[(274,955),(362,980),(352,1027),(266,1002)],[(268,1024),(338,1036),(326,1108),(248,1094)],[(1462,968),(1530,955),(1540,1008),(1474,1024)],[(1466,1032),(1540,1014),(1556,1102),(1482,1118)],[(850,645),(945,645),(945,672),(850,672)],[(1003,1668),(1050,1668),(1050,1714),(1003,1714)]],
 'helmet':[[(1094,1028),(1195,988),(1207,1022),(1106,1062)]]}
def apaga(k,x):
    t=x.shape[0]; r=np.random.default_rng(3)
    for q in SOME.get(k,[]):
        m=Image.new('L',(t,t)); ImageDraw.Draw(m).polygon([(a*t/1800,b*t/1800) for a,b in q],fill=255); c=np.asarray(m)>0; m=np.asarray(m.filter(ImageFilter.GaussianBlur(1.5)),dtype=np.float32)[...,None]/255
        cor=np.array([98,98,84.]) if k=='body' else np.median(x[c],0); x=x*(1-m)+(cor+r.normal(0,7,(t,t,1)))*m
    return x
def pinta(k):
    x=apaga(k,np.asarray(abre(k,'color'),dtype=np.float32).copy())
    if k=='head': return np.clip((x/255)**.94*255,0,255) # um pouco mais claro: o capacete já faz sombra
    l=(x@np.array([.3,.59,.11]))/255; s=x.max(-1)-x.min(-1); viva=np.clip((s-62)/40,0,1)[...,None]; y=degrade(l,VERDE)
    morno=np.clip((x[...,0]-x[...,2]-14)/16,0,1)[...,None]; y=y*(1-morno*.75)+degrade(l,LONA)*morno*.75 # as fitas e a lona do colete são lisas, sem camuflagem
    if k=='helmet': preto=np.clip((.24-l)/.08,0,1)[...,None]; y=y*(1-preto)+x*preto
    if k=='body':
        t=x.shape[0]; b=mascara(M['tris']['bota'],t); y=y*(1-b)+degrade(l,COURO)*b; b=mascara(M['tris']['luva'],t); y=y*(1-b)+degrade(l,LUVA)*b
        viva=viva*0
    return np.clip(y*(1-viva*.5)+x*viva*.5,0,255)
cor=np.zeros((1024,2048,3),np.float32); rel=np.full((1024,2048,3),(128,128,255),np.float32)
for k,(x,y,w,h,*u) in M['caixa'].items():
    for f,d in ((lambda:Image.fromarray(pinta(k).astype('u1')),cor),(lambda:abre(k,'normal'),rel)):
        i=f(); u0,u1=u or (0,1); i=i.crop((int(u0*i.width),0,int(u1*i.width),i.height)).resize((w,h),Image.LANCZOS); d[y:y+h,x:x+w]=np.asarray(i)
c=Image.fromarray(cor.astype('u1')).filter(ImageFilter.UnsharpMask(1.2,60,2)); c.save(f'{R}/interface/img/rosto_{ID}.webp',quality=84,method=6)
Image.fromarray(rel.astype('u1')).resize((1024,512),Image.LANCZOS).save(f'{R}/interface/img/relevo_{ID}.webp',quality=80,method=6)
c.save(P+'/folha.png'); print(*[f"{f} {os.path.getsize(f'{R}/interface/img/{f}')//1024} KB" for f in (f'rosto_{ID}.webp',f'relevo_{ID}.webp')])
