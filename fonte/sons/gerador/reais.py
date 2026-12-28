# Sons de armas de verdade, passos por tipo de chão e danos com variação. Troca (ou põe) esses sons dentro do sons.mp3 que já existe; o resto fica como está.
# uso: python3 reais.py <sidekick-sounds> <freefirearmssfxlibrary> <sons.mp3> <sonsdados.js> [pasta para ouvir em wav]   (precisa de ../gse e ../fsfx, veja LEIA.md)
import sys,os,re,json,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from multiprocessing import Pool
import numpy as np, som as S
from som import *
SK,FF,MP,JS=sys.argv[1:5]; OUVE=sys.argv[5] if len(sys.argv)>5 else None
_a={}
def abre(p):
    if p not in _a: _a[p]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(R),'-f','f32le','-'],capture_output=True,check=True).stdout,dtype=np.float32).astype(np.float64)
    return _a[p].copy()
def sk(n): # um tiro solto: 'rifle/ak-47-near-shot1'
    return abre(f'{SK}/gun/{n}.flac')
def ff(n,a=0,b=None): # pedaço de uma faixa da biblioteca grande: 'AK-47/C_11'
    x=abre(f'{FF}/Master Tracks/{n}.wav'); return x[dur(a):dur(b) if b else None]
def comeca(x,lim=.15,antes=.001): # corta até o estalo
    a=np.abs(x); i=int(np.argmax(a>a.max()*lim)); return x[max(0,i-dur(antes)):]
def rabo(x,s,t60): # comprimento e queda
    x=x[:dur(s)]; return fade(x*cai(len(x),t60),.0003,min(.12,s*.3))
def aperta(x,r,tempo=.018): # compressor: levanta o eco da gravação, que na vida real fica 40 vezes mais baixo que o estalo
    from scipy.ndimage import uniform_filter1d
    # só desce: não levanta estalo solto no meio do eco
    e=np.maximum.accumulate(np.abs(x)[::-1])[::-1]; e=uniform_filter1d(e,dur(tempo),mode='nearest'); e=e/e.max(); return x*np.minimum(np.maximum(e,1e-4)**(-r),14)
def rms(x,a,b): y=x[dur(a):dur(b)]; return float(np.sqrt((y**2).mean()))+1e-9
def perto(n,m,k=1.,s=.8,t60=.9,eco_=.5,peso=.3,nota_=(130,46,.16),sobe=1.):
    # n: microfone perto (o estalo e o mecanismo); m: a mesma arma a média distância (o corpo e o eco do campo); k: tom; peso: grave por baixo
    a=comeca(pa(tom(n,k),45)); b=comeca(pa(tom(m,k),70)); a=sat(a,2.6*sobe)[:dur(s)]; b=norm(b)[:dur(s)]
    b=b*np.minimum(1,np.arange(len(b))/dur(.012)); g=rms(a,0,.03)/max(rms(b,.012+.02*i,.032+.02*i) for i in range(12)); b=b*np.exp(-np.arange(len(b))/dur(.35)) # entra logo depois do estalo e sempre mais baixo, para não bater duas vezes
    x=som((a,0,1.),(b,0,g*eco_),(boom(*nota_),0,peso)); return rabo(sat(aperta(x,.38),1.5),s,t60*2.6)
def longe(x,s=1.3,t60=1.5,k=1.): x=comeca(pa(tom(x,k),60),.12); return rabo(pb(sat(aperta(x,.42),1.6),4200,1),s,t60*2.6)
AU,RI,PI_,RV,SH='automatic/','rifle/','pistol/','revolver/','shotgun/'
def arma(p,ns,ms,**o): return [lambda i=i,n=n,m=m:perto(sk(f'{p}-near-shot{n}'),sk(f'{p}-mid-shot{m}'),**o) for i,(n,m) in enumerate(zip(ns,ms))]
# cada arma do jogo com a gravação da arma mais parecida (o mesmo calibre sempre que dá)
TIROS={
 'ak':      ('ak',      arma(AU+'ak-47',(1,2,3),(1,2,1),s=.75,peso=.34,eco_=.55)),                                  # AK-47 de verdade
 'groza':   ('ak',      arma(AU+'ak-47',(4,2,3),(2,1,2),k=.86,s=.62,t60=.6,peso=.5,eco_=.34,nota_=(115,42,.18))),    # mesmo calibre, cano curto
 'an94':    ('ak',      arma(RI+'sks',(1,3,5),(1,2,3),k=1.10,s=.62,t60=.6,peso=.24,eco_=.45)),
 'parafal': ('ak',      arma(RI+'model-1894',(1,2,1),(1,2,2),k=.95,s=.85,peso=.55,eco_=.6,nota_=(125,40,.22))),
 'm4':      ('m4',      arma(RI+'ar-15',(1,2,1),(1,2,2),s=.70,t60=.75,peso=.26,eco_=.5)),                             # AR-15, a M4 civil
 'famas':   ('m4',      arma(RI+'ar-15',(2,1,2),(2,1,1),k=1.13,s=.55,t60=.5,peso=.18,eco_=.42)),
 'm7':      ('m4',      arma(RI+'marlin-336',(1,2,1),(1,2,2),k=1.06,s=.75,peso=.42,eco_=.5)),
 'sks':     ('precisao',arma(RI+'sks',(2,3,4),(1,2,3),s=.85,peso=.38,eco_=.6)),                                       # SKS de verdade
 'svd':     ('precisao',arma(RI+'mosin-nagant',(1,2,3),(1,2,3),s=1.05,t60=1.2,peso=.55,eco_=.62,nota_=(120,40,.24))), # 7,62x54R, o mesmo cartucho
 'm14':     ('precisao',arma(RI+'savage-10-300blk',(1,2,1),(1,2,2),k=.92,s=.9,peso=.5,eco_=.6)),
 'ac80':    ('precisao',arma(RI+'marlin-336',(2,1,2),(1,2,2),k=.88,s=1.,t60=1.1,peso=.6,eco_=.62,nota_=(118,38,.26))),
 'awm':     ('sniper',  arma(RI+'tikka',(1,2),(1,2),k=.86,s=1.8,t60=2.2,peso=.9,eco_=.85,nota_=(120,34,.42),sobe=1.3)),
 'kar98':   ('sniper',  arma(RI+'springfield-1917-3006',(1,2),(1,2),s=1.6,t60=2.,peso=.7,eco_=.8,nota_=(125,38,.34),sobe=1.2)),
 'mp40':    ('sub',     arma(AU+'carl-gustav-m45',(1,2,3),(1,2,3),s=.45,t60=.42,peso=.24,eco_=.36,nota_=(170,75,.09))), # submetralhadora 9 mm
 'miniuzi': ('sub',     arma(AU+'ppsh',(1,2,5),(1,2,4),k=1.06,s=.38,t60=.34,peso=.18,eco_=.3,nota_=(190,90,.08))),
 'thompson':('sub',     arma(PI_+'1911-45',(1,2,1),(1,3,3),k=.97,s=.48,t60=.45,peso=.36,eco_=.34,nota_=(160,62,.11))),  # .45, o mesmo cartucho
 'ump':     ('sub',     arma(PI_+'1911-45',(2,1,2),(3,1,1),k=1.12,s=.40,t60=.36,peso=.28,eco_=.26,nota_=(175,72,.09))),
 'm1014':   ('doze',    arma(SH+'nova',(1,2),(1,2),s=.95,t60=1.,peso=.7,eco_=.6,nota_=(135,42,.26))),                  # Benelli de verdade
 'spas12':  ('doze',    arma(SH+'mossberg',(1,2,1),(1,2,3),k=.93,s=1.05,t60=1.1,peso=.85,eco_=.65,nota_=(130,38,.30))),
 'mao12':   ('doze',    arma(SH+'charles-daly-12ga',(1,2),(1,2),k=.92,s=1.1,t60=1.2,peso=.95,eco_=.7,nota_=(125,36,.32))),
 'g18':     ('pistola', arma(PI_+'walther-ppq',(1,2,3),(1,2,1),s=.45,t60=.42,peso=.24,eco_=.36,nota_=(200,85,.09))),    # 9 mm
 'deagle':  ('desert',  arma(PI_+'1911-45',(1,2,2),(3,1,3),k=.76,s=.85,t60=.9,peso=.75,eco_=.6,nota_=(155,44,.24),sobe=1.3)),
 'm500':    ('desert',  arma(RV+'smith-wesson-642',(1,2),(1,2),k=.84,s=.95,t60=1.,peso=.85,eco_=.62,nota_=(145,40,.28),sobe=1.3)),
}
FAR={ # o mesmo grupo de armas ouvido de longe
 'longefuzil':('ak',[('AK-47/C_23',1.02),('AK-47/C_24',.77),('AR-15/D_25',.74),('AR-15/D_26',.41)],1.1,1.2,1.),
 'longepesado':('sniper',[('Mosin Nagant/M_23',1.0),('Mosin Nagant/M_25',9.38),('1917/B_21',1.81)],2.2,2.6,.94),
 'longesub':('sub',[('PPSh/P_12',1.27),('Carl Gustav M45_Swedish K/G_13',.23),('Carl Gustav M45_Swedish K/G_19',5.45)],.7,.7,1.),
 'longepistola':('pistola',[('1911/A_39',1.04),('1911/A_40',.98)],.8,.8,1.),
 'longedoze':('doze',[('Nova/O_15',1.09),('Mossberg/N_24',.83)],1.5,1.7,1.),
}
# ---------- mexer na arma ----------
def mec(n,a,b,k=1.,h=180): return norm(pa(tom(fade(ff(n,a,b),.002,.03),k),h))
def pano(k=1.,v=.12): return pb(norm(tom(le('cloth4'),k))[:dur(.3)],5000)*v
MEC={ # os tempos seguem a mão no jogo: o pente sai até 0,45 s, o novo encaixa em 0,46 e o resto vem depois
 'pente':   ('pente',lambda:som((mec('AR-15/D_5',1.50,1.92),0,.7),(pano(),.10,1.),(mec('AR-15/D_4',1.18,1.62),.47,1.))),
 'penteak': ('pente',lambda:som((mec('AK-47/C_11',.26,.66),0,.75),(pano(.9),.10,1.),(mec('AK-47/C_10',.17,.60),.47,1.))),
 'recpistola':('recpistola',lambda:som((mec('Walther PPQ/X_5',1.32,1.60),0,.65),(mec('Walther PPQ/X_4',2.97,3.24),.345,.85),(mec('Walther PPQ/X_17',1.10,1.50),.60,1.))),
 'recdoze': ('recdoze',lambda:som((fade(mec('Nova/O_3',1.50,1.83),.002,.02),0,.8),(fade(mec('Nova/O_3',6.86,7.18),.002,.02),.345,.8),(mec('Mossberg/N_15',1.10,1.75),.745,1.))),
 'ferrolho':('ferrolho',lambda:norm(mec('Tikka/W_16',.38,1.50))),
 'engatilhar':('engatilhar',lambda:mec('AR-15/D_14',.50,1.05)),
 'engatilhaak':('engatilhar',lambda:som((mec('AK-47/C_2',1.13,1.40),0,.6),(mec('AK-47/C_2',1.40,1.80),.17,1.))),
 'puxar':   ('puxar',lambda:som((pano(1.05,.5),0,1.),(mec('AR-15/D_20',.33,.60),.12,.5),(mec('AK-47/C_9',.33,.50),.13,.25))),
 'vazio':   ('vazio',lambda:mec('AK-47/C_7',.31,.60)),
}
def usp(n,a,k): # com silenciador: a gravação do .22 e do .300 abafados, e o mecanismo aparecendo
    x=comeca(norm(pa(tom(ff(n,a,a+.6),k),70)),.12); return rabo(som((sat(aperta(x,.3),1.8),0,1.),(boom(150,70,.09),0,.4),(mec('Walther PPQ/X_9',2.96,3.20,1.15,700),.035,.22)),.42,.8)
# ---------- passos: seis tipos de chão, quatro pisadas de cada, e a roupa e o equipamento por cima ----------
def g(n,k=1.,a=0,b=None): return norm(tom(pega(n,a,b,.001,.03),k))
def salto(k,v=.35): return (norm(boom(110*k,52*k,.07)),0,v) # o peso do corpo no calcanhar
PISO={
 'rua':    lambda i:som((g(f'footstep_concrete_00{i}',.92),0,.9),(g(f'footstep0{i*2+1}',.88),.004,.5),salto(1.)),
 'grama':  lambda i:som((g(f'footstep_grass_00{i}',.92),0,.9),(fade(g(f'leaves-{i%3+1}',1.05)[dur(.08):dur(.26)],.02,.12),.01,.30),salto(.85,.3)),
 'madeira':lambda i:som((g(f'footstep_wood_00{i}',.90),0,.9),(pb(g(f'impactWood_light_00{i}',.62),900),.002,.35),salto(1.2,.45)),
 'areia':  lambda i:som((pb(g(f'footstep_snow_00{i}',1.10),7000),0,.9),(fx(g(f'footstep_carpet_00{i}',.8),90,1600),0,.5),salto(.8,.22)),
 'metal':  lambda i:som((g(f'footstep_concrete_00{i+1}',.85),0,.7),(pa(g(f'impactMetal_light_00{i}',.52),160)*1.,.002,.38),(pb(g(f'impactTin_medium_00{i}',.6),1400),0,.3),salto(1.1,.4)),
 'agua':   lambda i:som((fade(g(f'splash-{i+1}',1.15)[:dur(.34)],.001,.2),0,.8),(g(f'footstep_concrete_00{i}',.8),0,.35),salto(.9,.25)),
}
def comum(f): return lambda:pa(f(),60)
def leve(f): return lambda:pb(f(),3800,1) # andando devagar: a sola encosta mais macio
TRAPO=[lambda i=i:som((norm(tom(le(f'cloth{i%4+1}'),1.15))[:dur(.20)],0,.8),(pa(g(n,1.3,0,.12),1200),.03,.18)) for i,n in enumerate(('metalClick','beltHandle1','metalLatch','handleSmallLeather'))]
# ---------- danos ----------
def bala(i): return som((g(f'impactPunch_heavy_00{i}',.88),0,1.),(pb(g(f'impactSoft_heavy_00{i}',.8),1800),0,.7),(pa(g('slap-1',.8+.06*i),900),.002,.28),(fade(S.pb(g('squish-1',1.05-.05*i)[:dur(.12)],3500),.002,.08),.012,.22),(boom(120,50,.10),0,.45))
DANO={
 'tomei': ('tomei',[lambda i=i:bala(i) for i in range(4)]),
 'corpo': ('corpo',[lambda i=i:som((g(f'impactPunch_medium_00{i}',1.12),0,1.),(g('impact-light-hard',1.25+.05*i),0,.45)) for i in range(4)]),
 'cabeca':('cabeca',[lambda i=i:som((g(f'impactMetal_light_00{i}',1.35),0,.55),(g(f'impactPunch_medium_00{i}',1.05),0,.7),(g(f'impactMining_00{i}',1.4),0,.5),(nota(2500+60*i,2480+60*i,.25,.22,(1,0,.5)),0,.28)) for i in range(3)]),
 'colete':('colete',[lambda i=i:som((g(f'impactPlate_heavy_00{i}',.95),0,.9),(g(f'impactMining_00{i+1}',.95),.01,.6),(pa(g('plastic-1',1.+.08*i,0,.5),500),.03,.35),(boom(130,55,.12),0,.4)) for i in range(3)]),
 'caiu':  ('caiu',[lambda i=i:som((g(f'impactSoft_heavy_00{i+1}',.75),0,1.),(g('dropLeather',.85+.1*i),.10,.8),(norm(le('cloth3'))[:dur(.4)],.05,.35),(boom(100,42,.18),0,.6)) for i in range(2)]),
}
FEITO=[]
for i,(como,l) in TIROS.items(): FEITO+=[(f'{i}{n}',como,f) for n,f in enumerate(l)]
for i,(como,l,s,t,k) in FAR.items(): FEITO+=[(f'{i}{n}',como,lambda f=f,a=a,s=s,t=t,k=k:longe(ff(f,max(0,a-.03),a+s+.3),s,t,k)) for n,(f,a) in enumerate(l)]
FEITO+=[(f'silenciada{n}','silenciada',lambda a=a:usp(*a)) for n,a in enumerate((('Ruger 10.22/Q_0',3.02,.78),('Ruger 10.22/Q_0',4.07,.78),('Ruger 10.22/Q_0',5.26,.78)))]
FEITO+=[(i,c,f) for i,(c,f) in MEC.items()]
for i,f in PISO.items():
    c=i if i in ('rua','grama') else 'rua'
    for n in range(4): FEITO+=[(f'{i}{n}',c+str(n),comum(lambda f=f,n=n:f(n))),(f'anda{i}{n}','anda'+c+str(n),leve(lambda f=f,n=n:f(n)))]
FEITO+=[(f'trapo{n}','rua0',f) for n,f in enumerate(TRAPO)]
for i,(c,l) in DANO.items(): FEITO+=[(f'{i}{n}',c,f) for n,f in enumerate(l)]
VELHO=eval(re.sub(r'(\w+):\[',r'"\1":[',re.search(r'SONS = (\{.*?\});',open(JS).read()).group(1))); BY=open(MP,'rb').read()
REF=os.path.join(os.path.dirname(os.path.abspath(__file__)),'volumes.json') # o volume que cada som tinha: os novos entram iguais, e rodar de novo dá o mesmo resultado
def solta(b): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-f','mp3','-i','-','-ac','1','-ar',str(R),'-f','f32le','-'],input=b,capture_output=True).stdout,dtype=np.float32).astype(np.float64)
if not os.path.exists(REF): json.dump({k:round(S.forca(solta(BY[o:o+n])),4) for k,(o,n) in VELHO.items()},open(REF,'w'),indent=0)
VOL=json.load(open(REF))
def um(q):
    i,c,f=FEITO[q]; S.semente(i); x=S.pronto(f(),VOL[c]*(.55 if i.startswith('trapo') else 1.),fb=.03)
    b=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(); taxa='80k' if i[:5]=='longe' or i[:4]=='anda' else '96k'
    m=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',taxa,'-ar','44100','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=b,capture_output=True,check=True).stdout
    if OUVE: open(f'{OUVE}/{i}.mp3','wb').write(m)
    return i,m,len(x)/R,float(np.abs(x).max()),S.forca(x)
if __name__=='__main__':
    if OUVE: os.makedirs(OUVE,exist_ok=True)
    with Pool(4) as p: novos=p.map(um,range(len(FEITO)),chunksize=4)
    sai={'ak','m4','precisao','sniper','sub','doze','pistola','desert','silenciada'}|set(DANO)|{i for i,*_ in novos}
    P=[(k,BY[o:o+n]) for k,(o,n) in VELHO.items() if k not in sai]+[(i,m) for i,m,*_ in novos]
    o=0; T=[]
    with open(MP,'wb') as a:
        for i,b in P: a.write(b); T.append(f'{i}:[{o},{len(b)}]'); o+=len(b)
    open(JS,'w').write('// feito por sons/gerador/reais.py: onde cada som começa e quanto ocupa dentro de dados/sons.mp3\nexport const TAMANHO = '+str(o)+', SONS = {'+', '.join(T)+'};\n')
    for i,m,d,pk,f in novos: print(f'{i:14s} {d:5.2f}s pico {pk:.2f} volume {f:.3f} {len(m)}')
    print(len(P),'sons',o,'bytes')
