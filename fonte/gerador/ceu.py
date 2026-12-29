# céu HDRI -> img/ceu.webp (celular bom e computador) e img/ceu_p.webp (aparelho fraco), mais a luz ambiente (9 números de harmônicos) que vai em mapa/js/ceu.js
# fonte: "Kloofendal 48d Partly Cloudy (Pure Sky)", Poly Haven, licença CC0. uso: python3 gerador/ceu.py <hdr.exr ou .npy com o brilho de verdade> <8k.png com o detalhe> <pasta de saída>
import sys,math,numpy as np
from PIL import Image; from scipy.ndimage import gaussian_filter,map_coordinates
Image.MAX_IMAGE_PIXELS=None; A,B,S=sys.argv[1:4]
if A.endswith('.npy'): H=np.load(A)
else: import OpenEXR; H=OpenEXR.File(A).channels()['RGB'].pixels.astype('f4')
DIR=np.array([-.50,.78,-.42]); DIR/=np.linalg.norm(DIR); ELEV=math.degrees(math.asin(DIR[1])) # o sol do jogo (mapa.js)
h,w,_=H.shape; H=np.nan_to_num(H,nan=60,posinf=60).astype('f8'); y,x=np.unravel_index(H.sum(-1).argmax(),(h,w)); 
# o meio do sol: média dos pontos muito claros
m=H.sum(-1)>60; yy,xx=np.nonzero(m); SU=(xx.mean()+.5)/w; SE=90-(yy.mean()+.5)/h*180; print('sol na foto: giro',SU*360,'altura',SE,'| no jogo',ELEV)
for _ in range(2): # buraco preto que a compressão deixou no meio do sol
    H[max(0,y-4):y+5,max(0,x-4):x+5]=np.maximum(H[max(0,y-4):y+5,max(0,x-4):x+5],14)
HC=np.minimum(H,14)
D=np.asarray(Image.open(B).convert('RGB').resize((4096,2048),Image.LANCZOS)).astype('f8')/255; L=D**2.2+1e-3
bl=lambda a,s:np.stack([gaussian_filter(a[...,k],s,mode=('nearest','wrap')) for k in range(3)],-1)
G=np.stack([map_coordinates(HC[...,k],np.meshgrid((np.arange(2048)+.5)/8-.5,(np.arange(4096)+.5)/8-.5,indexing='ij'),order=1,mode='grid-wrap') for k in range(3)],-1)
R=L*bl(G,9)/bl(L,9) # detalhe do 8K com o brilho do HDR
def amostra(E,U,a): hh,ww,_=a.shape; return np.stack([map_coordinates(a[...,k],[(90-E)/180*hh-.5,(U%1)*ww-.5],order=1,mode='grid-wrap') for k in range(3)],-1)
def faz(W,Hh):
    e=90-(np.arange(Hh)+.5)/Hh*90; u=(np.arange(W)+.5)/W; k=np.where(e<ELEV,e/ELEV,(90-e)/(90-ELEV)); e2=e+(SE-ELEV)*np.sin(k*math.pi/2); E,U=np.meshgrid(e2,u-.5+SU,indexing='ij'); return amostra(E,U,R)
def tempero(c): # um pouco mais de cor, para combinar com o mapa
    l=(c*[.2126,.7152,.0722]).sum(-1,keepdims=True); return np.maximum(0,l+(c-l)*1.22)*np.array([.97,1.03,1.05])
c=tempero(faz(4096,1024)); v=np.sqrt(c/(c+1)); im=Image.fromarray((np.clip(v,0,1)*255+.5).astype('u1'))
im.save(S+'/ceu.webp',quality=90,method=6); im.resize((2048,512),Image.LANCZOS).save(S+'/ceu_p.webp',quality=88,method=6)
# luz ambiente: céu (sem o sol, que é outra luz) em cima, chão embaixo
p=c[::8,::8]; hh,ww,_=p.shape; e=np.radians(90-(np.arange(hh)+.5)/hh*90); az=((np.arange(ww)+.5)/ww-.5)*2*math.pi+math.atan2(DIR[0],-DIR[2])
E,Z=np.meshgrid(e,az,indexing='ij'); d=np.stack([np.sin(Z)*np.cos(E),np.sin(E),-np.cos(Z)*np.cos(E)],-1); dw=np.cos(E)*(math.pi/2/hh)*(2*math.pi/ww); p=np.minimum(p,2.2)
def base(d): x,y,z=d[...,0],d[...,1],d[...,2]; return [0*x+.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)]
d2=d*[1,-1,1]; lin=lambda s:np.array([((int(s[i:i+2],16)/255+.055)/1.055)**2.4 for i in (1,3,5)])
ceu=lin('#d9ecff')*1.72; terra=lin('#c2aa7c')*1.72; lum=np.array([.2126,.7152,.0722]) # as cores de antes (pecas.js, LUZ): o brilho geral continua o mesmo
Eu=(p*(d[...,1]*dw)[...,None]).sum((0,1)); g=(ceu@lum)/(Eu@lum); print('ganho',g,'luz de cima',Eu*g,'antes',ceu)
cor=.5+.5*(ceu/(Eu*g)); p=p*g*cor; sh=np.array([(p*(b*dw)[...,None]).sum((0,1)) for b in base(d)])+np.array([(b*dw).sum()*terra/math.pi for b in base(d2)])
print('SH',np.round(sh,4).tolist()); hz=c[-60:-6].mean((0,1)); print('horizonte',hz)
import os; print([(f,os.path.getsize(S+'/'+f)>>10) for f in ('ceu.webp','ceu_p.webp')])
t=c*1.25; t=t*(1+t*.12)/(1+t*.55); Image.fromarray((np.clip(t,0,1)**(1/2.2)*255).astype('u1')).resize((1600,400)).save('/tmp/claude-0/s/990073700625/scratchpad/hdri/fim.png') if os.path.isdir('/tmp/claude-0/s/990073700625/scratchpad/hdri') else 0
