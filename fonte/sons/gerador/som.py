# caixa de ferramentas de som: lê as gravações, corta, muda o tom, soma camadas, põe eco e deixa todas no mesmo volume
import os,sys,glob,json,subprocess,hashlib,numpy as np
from scipy.signal import butter,sosfilt,sosfiltfilt,resample_poly,fftconvolve
from fractions import Fraction
R=48000; AQ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IDX={os.path.splitext(os.path.basename(p))[0]:p for p in glob.glob(AQ+'/fsfx/package/sounds/*/*.flac')}
for p in glob.glob(AQ+'/gse/package/public/sounds/*/*.mp3'): IDX.setdefault(os.path.splitext(os.path.basename(p))[0],p); IDX[os.path.basename(os.path.dirname(p))+'/'+os.path.splitext(os.path.basename(p))[0]]=p
_c={}
def le(n):
    if n not in _c:
        b=subprocess.run(['ffmpeg','-v','error','-i',IDX.get(n,n),'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout; _c[n]=np.frombuffer(b,dtype=np.float32).astype(np.float64)
    return _c[n].copy()
def dur(s): return int(s*R)
def fade(x,a=.001,b=.01):
    x=x.copy(); n=min(dur(a),len(x)//2); m=min(dur(b),len(x)//2)
    if n: x[:n]*=np.linspace(0,1,n)
    if m: x[-m:]*=np.linspace(1,0,m)**1.5
    return x
def pega(n,a=0,b=None,fa=.0015,fb=.02):
    x=le(n) if isinstance(n,str) else n; return fade(x[dur(a):dur(b) if b else None],fa,fb)
def tom(x,k): # k>1 mais agudo e mais curto
    f=Fraction(1/k).limit_denominator(60); return resample_poly(x,f.numerator,f.denominator)
def pb(x,f,o=2): return sosfilt(butter(o,min(f,R*.48),'low',fs=R,output='sos'),x)
def pa(x,f,o=2): return sosfilt(butter(o,f,'high',fs=R,output='sos'),x)
def fx(x,a,b,o=2): return pb(pa(x,a,o),b,o)
def sino(x,f,g,q=1.): # realça (ou tira) uma região: f em Hz, g em dB
    A=10**(g/40); w=2*np.pi*f/R; al=np.sin(w)/(2*q); b=[1+al*A,-2*np.cos(w),1-al*A]; a=[1+al/A,-2*np.cos(w),1-al/A]; return sosfilt(np.array([[b[0]/a[0],b[1]/a[0],b[2]/a[0],1,a[1]/a[0],a[2]/a[0]]]),x)
def norm(x,p=1.): m=np.abs(x).max(); return x*(p/m) if m>0 else x
def sat(x,g): return np.tanh(norm(x)*g)/np.tanh(g)
def som(*l): # cada camada: (som, quando em segundos, força)
    l=[(np.asarray(x),dur(t),g) for x,t,g in l]; o=np.zeros(max(len(x)+t for x,t,g in l))
    for x,t,g in l: o[t:t+len(x)]+=x*g
    return o
_r=np.random.default_rng(7)
def semente(s): global _r; _r=np.random.default_rng(int(hashlib.md5(str(s).encode()).hexdigest()[:8],16))
def rui(s): return _r.standard_normal(dur(s))*.33
def cai(n,t60): return 10**(-3*np.arange(n)/R/t60)
def boom(f0,f1,s,curva=.035,ataque=.0015): # estouro grave: a nota desce rápido, como num tiro de verdade
    t=np.arange(dur(s))/R; f=f1+(f0-f1)*np.exp(-t/curva); y=np.sin(2*np.pi*np.cumsum(f)/R)*np.exp(-t/(s*.28)); return fade(y,ataque,.02)
def nota(f0,f1,s,t60=None,harm=(1,),ataque=.003):
    t=np.arange(dur(s))/R; f=f0*(f1/f0)**(t/s); ph=2*np.pi*np.cumsum(f)/R; y=sum(a*np.sin(ph*(k+1)) for k,a in enumerate(harm)); return fade(y*cai(len(t),t60 or s*1.1),ataque,.02)
def lugar(s,claro=3500,batidas=(),antes=0.,denso=1.): # resposta de um lugar: rebatidas nas paredes e o rabo que vai escurecendo
    n=dur(s); t=np.arange(n)/R; h=np.zeros(n)
    for a,b in ((250,1.),(700,.95),(1600,.8),(3600,.62),(8000,.42)):
        if a<claro*1.6: h+=fx(_r.standard_normal(n),a*.6,a*1.7,1)*10**(-3*t/(s*b))*(min(1,claro/a)**.8)
    h*=denso*(1-np.exp(-t/.012)); h=norm(h,.08)
    for q,g in batidas:
        i=dur(q); m=dur(.004); b=pb(_r.standard_normal(m)*np.hanning(m),claro); 
        if i+m<n: h[i:i+m]+=norm(b,1)*g*.25
    return np.concatenate([np.zeros(dur(antes)),h])
def eco(x,h,seco=1.,molhado=.5):
    y=fftconvolve(x,h); y=y/(np.sqrt((y**2).sum())+1e-9)*np.sqrt((x**2).sum()); o=np.zeros(len(y)); o[:len(x)]=x*seco; return o+y*molhado
def forca(x): # volume percebido: o pedaço mais forte de 60 ms, com peso do ouvido
    y=pa(sino(x,2500,4,.7),240,2); w=min(len(y),dur(.06)); c=np.cumsum(np.concatenate([[0],y**2])); s=(c[w:]-c[:-w])/w; return float(np.sqrt(s.max())) if len(s) else 0.
def limita(x,teto=.93): # segura os picos sem estalar
    a=np.abs(x); w=dur(.0015)
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    e=maximum_filter1d(a,2*w+1); g=np.minimum(1,teto/np.maximum(e,1e-9)); return x*uniform_filter1d(g,w)
def tira(x,db=-52): # corta o silêncio do fim
    e=np.abs(x); i=np.where(e>e.max()*10**(db/20))[0]; return x[:i[-1]+1] if len(i) else x
def cheio(x): # alto-falante de celular quase não toca grave: põe por cima os harmônicos do grave, que o ouvido entende como grave
    b=pb(x,210,2); m=np.abs(b).max(); 
    if m<1e-6: return x
    X=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/R); q=float(X[f<200].sum()/X.sum()); h=fx(np.tanh(5*b/m)*m,300,1500,2); return x*(1-.35*q)+h*1.5*q
def pronto(x,vol=.2,fb=.03,max_s=None):
    x=cheio(x)
    x=pa(np.nan_to_num(x),28,2); x=tira(x); x=x[:dur(max_s)] if max_s else x; x=fade(x,.0008,fb); f=forca(x); x=x*(vol/f) if f else x; return limita(x)
def fatias(n,minimo=.12): # acha as batidas dentro de uma gravação
    x=le(n); w=dur(.004); e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same')); p=e.max(); r=[]; i=0
    k=np.where(e>p*.22)[0]; u=-10**9
    for j in k:
        if j-u>dur(minimo): r.append(max(0,j-dur(.003)))
        u=j if j-u>dur(minimo) else u
        if e[j]>p*.22 and j-u<dur(.03): pass
    r.append(len(x)); return [(r[i]/R,r[i+1]/R) for i in range(len(r)-1)]
