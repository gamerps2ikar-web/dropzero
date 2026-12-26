# as receitas: cada som do jogo com três jeitos diferentes. L = [(grupo, id, nome, quando toca, volume, extra, [(jeito, funcao)]*3)]
from som import *
import som as S
def g(n,a=0,b=None,fa=.0015,fb=.03):
    if n not in IDX: raise KeyError(n)
    return norm(pega(n,a,b,fa,fb))
TI=[('gunshot-1',0,.60),('gunshot-1',2.047,2.65),('gunshot-1',3.426,4.0),('gunshot-2',.003,.65),('gunshot-2',.695,1.38),('gunshot-2',1.41,2.08),('gunshot-2',2.117,2.77),('gunshot-2',2.799,3.34),('gunshot-3',.0,.68),('gunshot-3',.704,1.40),('gunshot-4',0,.43),('gunshot-4',.456,.80),('gunshot-4',.813,1.22),('gunshot-4',1.252,1.58),('gunshot-4',1.603,1.87)]
def T(i,k=1.): n,a,b=TI[i]; x=g(n,a,b); m=int(np.argmax(np.abs(x)>.18)); x=x[max(0,m-dur(.0012)):]; return norm(tom(fade(x,.0005,.05),k))
def env(x,t60,seg=0.): n=len(x); s=dur(seg); e=np.ones(n); e[s:]=cai(n-s,t60) if n>s else 1; return x*e
def tiro(i,j,k,drive,crack,corpo,bo,t60,sala,molh,mec=None,claro=9000,som2=.6,estouro=0.,pre=()):
    # i, j: dois tiros gravados; k: tom; bo: (nota de cima, de baixo, duração, força); sala: (duração do eco, brilho, rebatidas)
    a,b=T(i,k),T(j,k*.84); n=dur(.5)
    e=env(fx(rui(.5),260,3800,1)*3,t60*.8); m=sat(env(fx(a+0,260,2600),t60*.75),3.)
    l=[(env(pa(a,2200),t60*.6),0,crack*1.9),(m,0,corpo*.75),(sat(env(fx(a,110,4200),t60),drive),0,corpo),(sat(env(fx(b,110,2200),t60*1.3),drive*1.2),.0015,corpo*som2*.8),(boom(*bo[:3]),.0005,bo[3]*.5),(sat(boom(bo[0]*1.9,bo[1]*2.2,bo[2]*.6),2.),.0005,bo[3]*.32),(e,0,estouro)]
    x=pb(som(*l),claro*1.25,1); x=sino(sat(x,1.6),2600,3.5,.8); x=pa(x,55,1)
    if mec: x=som((x,0,1),*mec)
    return eco(x,lugar(*sala),1,molh) if molh else x
ABERTO=(1.5,2600,((.075,.5),(.16,.42),(.31,.30),(.52,.16)),.012); RUA=(.55,4200,((.028,.7),(.061,.5),(.098,.34)),.004); VALE=(2.6,1900,((.12,.45),(.27,.5),(.48,.36),(.81,.24)),.02)
CLA=lambda k=1.,v=.22,t=.045:(pa(tom(g('reload-3',.0,.16),k),900),t,v)
MOLA=lambda v=.10,t=.05:(pa(nota(3400,3250,.16,.18,(1,.5,.3)),2000),t,v)
# ---------- armas ----------
ak=[('Seco e forte',lambda:tiro(3,10,.86,3.2,.55,1.,(150,52,.20,.95),.24,RUA,.16,[CLA(.8,.20,.055)],8500)),('Campo aberto',lambda:tiro(8,0,.80,2.2,.8,1.,(135,48,.22,.7),.34,ABERTO,.50,[CLA(.8,.16,.06)],11000)),('Grave pesado',lambda:tiro(9,10,.68,4.5,.42,1.,(125,40,.30,1.35),.34,(.9,2400,((.05,.6),(.12,.4)),.008),.30,None,6500,.9,.25))]
m4=[('Seco e forte',lambda:tiro(5,6,1.08,2.6,.75,1.,(190,70,.13,.7),.18,RUA,.14,[CLA(1.15,.17,.038),MOLA(.06)],11500)),('Campo aberto',lambda:tiro(12,3,1.04,1.9,1.,.95,(170,62,.15,.5),.26,ABERTO,.46,[CLA(1.1,.13,.04)],13000)),('Grave pesado',lambda:tiro(7,4,.92,3.8,.55,1.,(165,55,.20,1.05),.24,(.7,2900,((.04,.6),(.09,.4)),.006),.26,[MOLA(.05)],8500,.8,.18))]
dmr=[('Seco e forte',lambda:tiro(4,0,.80,3.4,.75,1.,(150,48,.26,1.05),.30,RUA,.22,[CLA(.9,.22,.085)],10000)),('Campo aberto',lambda:tiro(2,8,.78,2.2,1.,.9,(130,44,.28,.75),.40,VALE,.52,[CLA(.9,.17,.09)],12000)),('Grave pesado',lambda:tiro(9,10,.60,4.6,.5,1.,(120,38,.36,1.4),.42,(1.2,2200,((.07,.6),(.15,.45)),.01),.34,None,7000,.95,.3))]
snp=[('Seco e forte',lambda:tiro(0,9,.66,4.2,.8,1.,(150,40,.42,1.35),.46,(.9,3200,((.06,.7),(.13,.5),(.22,.3)),.006),.34,None,9500,.9,.35)),('Eco longe na serra',lambda:tiro(0,2,.60,3.,1.1,.9,(120,36,.45,1.),.55,(3.4,2300,((.18,.6),(.39,.62),(.68,.45),(1.05,.32),(1.5,.2)),.03),.72,None,12000,.8,.3)),('Canhão',lambda:som((tiro(10,9,.48,5.5,.55,1.,(140,32,.60,1.8),.60,(1.8,1700,((.09,.6),(.21,.5)),.012),.42,None,6000,1.,.5),0,1),(pb(g('cinematic-slam-big'),260),0,.35)))]
sub=[('Seco e rápido',lambda:tiro(14,12,1.24,2.4,.65,1.,(210,95,.09,.55),.13,RUA,.10,[CLA(1.35,.20,.03)],10500)),('Campo aberto',lambda:tiro(13,6,1.18,1.9,.85,1.,(200,88,.10,.42),.18,ABERTO,.34,[CLA(1.3,.15,.032)],12500)),('Abafado e cheio',lambda:tiro(11,7,1.04,3.8,.35,1.,(180,76,.14,.95),.17,(.4,2500,((.03,.6),),.004),.16,[CLA(1.1,.18,.034)],6500,.8,.15))]
doze=[('Seco e forte',lambda:tiro(9,10,.62,4.8,.55,1.,(165,46,.26,1.3),.34,RUA,.24,None,8000,1.,.75)),('Campo aberto',lambda:tiro(1,8,.60,3.,.85,1.,(140,42,.30,1.),.46,ABERTO,.55,None,10500,1.,.7)),('Bem pesado',lambda:som((tiro(10,3,.50,6.,.4,1.,(150,36,.42,1.7),.46,(1.1,2000,((.06,.6),(.14,.4)),.008),.34,None,6000,1.,.95),0,1),(pb(g('impact-deep-hard'),400),0,.4)))]
pis=[('Seco e forte',lambda:tiro(6,5,1.22,2.6,.8,1.,(230,95,.10,.7),.14,RUA,.14,[CLA(1.4,.22,.04)],12000)),('Campo aberto',lambda:tiro(12,14,1.16,1.8,1.,.9,(210,85,.11,.45),.20,ABERTO,.44,[CLA(1.35,.16,.042)],13500)),('Grave pesado',lambda:tiro(7,11,.98,3.8,.5,1.,(190,70,.17,1.05),.20,(.6,2600,((.04,.6),),.005),.24,[CLA(1.2,.16,.045)],8000,.8,.2))]
desert=[('Seco e forte',lambda:tiro(8,0,.76,3.8,.85,1.,(190,52,.24,1.25),.28,RUA,.24,[CLA(1.,.26,.07),MOLA(.05,.075)],11000,.8,.3)),('Campo aberto',lambda:tiro(2,3,.72,2.4,1.05,1.,(170,48,.26,.95),.38,ABERTO,.56,[CLA(1.,.2,.075)],13000,.7,.25)),('Canhão de mão',lambda:tiro(9,10,.56,5.4,.55,1.,(160,38,.40,1.65),.42,(1.2,2100,((.07,.6),(.15,.4)),.009),.34,[CLA(.8,.18,.08)],7000,1.,.45))]
def abafa(i,k,cor,t60,mk,mv,extra=0): 
    a=T(i,k); s=env(fx(a,180,cor),t60); v=env(fx(rui(.3),500,cor*1.5,1)*3,t60*.9); return som((sat(s,1.8),0,.8),(v,0,.5),(boom(170,80,.08),0,.35),(pa(tom(g('reload-3',0,.16),mk),700),.028,mv),(pa(tom(g('mechanical-switch-light'),1.3),600),.006,mv*.5),(pa(g('casing-3',4.10,4.55),2500),.20,extra))
usp=[('Sopro curto',lambda:abafa(6,1.0,1900,.10,1.4,.34)),('Mecânico',lambda:abafa(12,1.1,2600,.08,1.15,.62,.07)),('Bem abafado',lambda:som((abafa(10,.62,620,.24,.9,.08),0,1),(boom(120,58,.16),0,.5)))]
SW=lambda n,k=1.,a=0,b=None:norm(tom(g(n,a,b),k))
lam=[('Corte no ar',lambda:som((SW('swish-hard',.85),0,1),(pa(SW('knifeSlice',1.2,.12,.40),1800),.01,.35))),('Lâmina que canta',lambda:som((SW('whoosh-fast-hard',1.1),0,.9),(nota(4200,3900,.45,.4,(1,.4,.5,.2)),.05,.10),(nota(6350,6000,.35,.3),.05,.05))),('Vento pesado',lambda:som((SW('whoosh-fast-medium',.72),0,1),(SW('swish-hard',.65),.02,.6)))]
paud=[('Vento grosso',lambda:som((SW('whoosh-fast-hard',.70),0,1),)),('Balanço rápido',lambda:som((SW('swish-medium',.6),0,1),(SW('swipe-fast-firm',.8),.02,.5))),('Bem pesado',lambda:som((pb(SW('whoosh-medium-hard',.95),2600),0,1),(SW('cloth3',.9),.02,.25)))]
bl=[('Corte seco',lambda:som((SW('chop',1.05),0,.8),(SW('knifeSlice',1.1,.10,.34),0,.55),(SW('impactPunch_medium_001'),.004,.5))),('Corte e metal',lambda:som((SW('impactPlate_light_001',1.3),0,.45),(SW('knifeSlice2',1.,0,.35),0,.6),(SW('impactSoft_medium_001'),0,.6))),('Pancada',lambda:som((SW('impact-medium-hard',.9),0,.8),(SW('chop',.8),0,.6),(SW('squish-4',1.,0,.2),.015,.25)))]
bp=[('Frigideira',lambda:som((SW('metalPot1',.95),0,.8),(SW('impactPunch_heavy_001'),0,.7),(nota(820,812,.6,.55,(1,.0,.45,.0,.25)),0,.22))),('Taco de madeira',lambda:som((SW('impactWood_heavy_002',.95),0,.9),(SW('impactPunch_heavy_003'),.003,.7),(SW('impact-heavy-hard'),0,.5))),('Soco pesado',lambda:som((SW('impactPunch_heavy_000',.9),0,.8),(SW('impact-heavy-hard',.85),0,.7),(SW('slap-1',.8),0,.35)))]
# ---------- mexer na arma ----------
CL=lambda n,k=1.,a=0,b=None,h=300:pa(SW(n,k,a,b),h)
pente=[('Metal curto',lambda:som((CL('mechanical-latch-light',1.1),0,.6),(CL('lever-1',.9),.03,.35),(CL('foley-plastic-slide',1.),.16,.35),(CL('mechanical-latch-heavy',1.2),.48,1.),(CL('lever-2',.9),.485,.7),(CL('reload-2',1.,1.0,1.33),.80,.75))),('Pesado de fuzil',lambda:som((CL('reload-4',.8,0,.2),0,.6),(CL('clothBelt',1.,.0,.35),.14,.25),(CL('mechanical-lock-heavy',1.4,.28),.46,1.),(CL('reload-3',.7),.47,.7),(CL('reload-1',.85),.78,.8))),('Leve e limpo',lambda:som((CL('click-latch-firm',.9),0,.7),(CL('cloth2',1.),.10,.18),(CL('click-latch-medium',.75),.44,.9),(CL('reload-3',1.15),.445,.4),(CL('mechanical-slider-light',1.3),.60,.45),(CL('click-latch-firm',.8),.86,.9)))]
cart=lambda k,v=.7:som((CL('mechanical-latch-light',k),0,.6),(CL('lever-1',k*1.1),.035,v))
rdoze=[('Dois cartuchos e bomba',lambda:som((cart(1.),0,.8),(cart(1.06),.34,.8),(CL('reload-2',.72,1.0,1.33),.74,1.))),('Bomba pesada',lambda:som((cart(.85),0,.7),(cart(.9),.32,.7),(CL('mechanical-slider-heavy',1.6,.25),.62,.7),(CL('mechanical-latch-heavy',.8),.80,1.),(CL('reload-4',.7),.92,.9))),('Curto e limpo',lambda:som((CL('click-clip-firm',.9),0,.8),(CL('click-clip-firm',.96),.28,.8),(CL('reload-1',.72),.58,1.)))]
ferro=[('Ferrolho seco',lambda:som((CL('lever-2',.85),0,.8),(CL('mechanical-slider-light',1.2),.08,.5),(CL('lever-1',.75),.36,.7),(CL('mechanical-latch-heavy',1.1),.56,1.),(CL('casing-3',1.,4.10,4.6,2000),.44,.18))),('Ferrolho pesado',lambda:som((CL('unlock-1',.7),0,.7),(CL('reload-4',.62),.42,.9),(CL('mechanical-lock-heavy',1.2,.28),.60,.9))),('Rápido',lambda:som((CL('reload-3',.8),0,.9),(CL('reload-2',.95,1.0,1.33),.16,1.)))]
puxa=[('Pano e metal',lambda:som((SW('cloth2',1.1),0,.6),(CL('mechanical-latch-light',1.2),.11,.7),(CL('reload-3',1.),.12,.4))),('Puxada forte',lambda:som((SW('whoosh-fast-soft',.9),0,.5),(SW('beltHandle1',1.1),.02,.5),(CL('reload-4',.95,0,.25),.12,.8))),('Lisinho',lambda:som((SW('foley-fabric-slide',1.3),0,.8),(CL('click-snap-firm',.8),.13,.6)))]
vazio=[('Clique seco',lambda:som((CL('mechanical-switch-light',.9),0,1.),)),('Clique de metal',lambda:som((CL('metalClick',1.1),0,1.),(CL('lever-1',1.4),0,.4))),('Clique duplo',lambda:som((CL('click-snap-firm',.8),0,1.),(CL('click-snap-firm',.65),.055,.7)))]
mira=[('Pano leve',lambda:som((SW('foley-fabric-touch',1.),0,.8),(CL('mechanical-switch-light',1.2),.05,.35))),('Encaixe',lambda:som((CL('mechanical-latch-light',1.3),0,.8),(SW('handleSmallLeather',1.2),0,.4))),('Sopro',lambda:som((SW('swipe-fast-soft',1.1),0,1.),))]
passa=[('Zunido',lambda:som((env(fx(rui(.32),1800,7000)*2,.22),.0,.5),(nota(3600,900,.26,.24,(1,.3)),0,.35),(env(pa(T(5,1.6),3500),.05),0,.7))),('Estalo no ar',lambda:som((env(pa(T(12,1.5),2600),.06),0,1.),(env(fx(rui(.4),700,3800)*2,.3),.004,.22))),('Sopro rápido',lambda:som((SW('whoosh-fast-hard',1.7),0,1.),(SW('swish-hard',1.6),.01,.6)))]
par=[('Lasca de pedra',lambda:som((SW('impactMining_001',1.2),0,.9),(SW('impact-light-hard'),0,.5),(env(pa(rui(.35),3000),.25),.01,.16))),('Reboco e pó',lambda:som((SW('impactSoft_heavy_001',1.2),0,.7),(env(fx(rui(.4),900,6000),.22),0,.7),(SW('impactPlank_medium_002',1.3),0,.35))),('Ricochete',lambda:som((SW('impactMetal_medium_001',1.5),0,.7),(nota(2900,1500,.42,.35,(1,.35,.2)),.01,.28),(env(pa(rui(.1),2500),.06),0,.5)))]
# ---------- movimento ----------
def passos(f,n=4,ritmo=.29): return som(*[(f(i),i*ritmo+(.008 if i%2 else 0),.94 if i%2 else 1.) for i in range(n)])
rua=[('Tênis no asfalto',lambda i:som((SW(f'footstep0{i*2}',1.05-.02*i),0,.9),(pa(SW(f'footstep_concrete_00{i}',1.2),200),0,.35))),('Bota pesada',lambda i:som((SW(f'footstep_concrete_00{i+1}',.9),0,.9),(SW(f'footstep0{i*2+1}',.82),.004,.6),(SW('cloth4',1.3,0,.12),.02,.12))),('Leve e macio',lambda i:som((pb(SW(f'footstep_carpet_00{i}',1.15),4000),0,1.),(pa(SW(f'footstep0{i+3}',1.3),1200),0,.18)))]
gra=[('Grama',lambda i:som((SW(f'footstep_grass_00{i}',1.05),0,.8),(fade(SW(f'leaves-{i+1}',1.1)[dur(.05):dur(.24)],.02,.12),0,.45))),('Terra e folha',lambda i:som((SW(f'footstep_carpet_00{i}',.85),0,.8),(fade(SW(f'leaves-{i+2}',.95)[dur(.10):dur(.30)],.02,.14),.01,.6))),('Areia fofa',lambda i:som((SW(f'footstep_snow_00{i}',1.15),0,.9),(env(fx(rui(.16),1500,6500),.13),.005,.35)))]
aga=[('Roupa',lambda:SW('cloth2',1.05)),('Roupa e mochila',lambda:som((SW('clothBelt2',1.2,0,.4),0,.8),(SW('foley-fabric-touch',.9),0,.6))),('Bem leve',lambda:SW('foley-fabric-slide',1.4))]
pulo=[('Impulso',lambda:som((SW('footstep02',.85),0,.8),(SW('cloth1',1.2,0,.3),.02,.4),(SW('swipe-fast-soft',.8),.03,.4))),('Com fôlego',lambda:som((SW('footstep01',.9),0,.7),(pb(SW('breath-2',1.1),3500),.02,.35),(SW('cloth4',1.1,0,.3),.02,.35))),('Sopro leve',lambda:som((SW('swipe-fast-firm',.9),0,.9),(SW('footstep_carpet_001'),0,.5)))]
cai_=[('Pé no chão',lambda:som((SW('footstep03',.8,.07),0,.8),(SW('footstep04',.75),.03,.7),(SW('impact-medium-soft',.9),0,.5),(SW('cloth3',1.1,0,.25),.02,.25))),('Queda pesada',lambda:som((SW('impact-heavy-firm',.9),0,.9),(SW('footstep05',.7),.005,.7),(SW('clothBelt',1.1,.0,.3),.03,.3))),('Pouso macio',lambda:som((SW('impactSoft_medium_002',1.2),0,.7),(SW('footstep_carpet_003',.95),.015,.9),(SW('cloth4',1.2,0,.2),.02,.35)))]
# ---------- gelo ----------
VI=lambda n,k=1.:norm(tom(g(n),k))
gmao=[('Cristal na mão',lambda:som((VI('impactGlass_light_002',1.3),0,.5),(SW('shimmer-short-soft',1.1),.0,.8),(env(pa(rui(.35),4500),.3),0,.10))),('Sopro frio',lambda:som((SW('breath-2',1.4),0,.4),(env(fx(rui(.5),3500,9000),.45),0,.35),(VI('impactGlass_medium_002',1.5),.03,.3))),('Estalinho',lambda:som((SW('ice-3',1.5,.30,.70),0,.9),(VI('impactGlass_light_000',1.6),0,.3)))]
gsobe=[('Gelo que estoura',lambda:som((SW('ice-1',1.15,.42,1.2),0,1.),(boom(140,55,.22),0,.6),(SW('shimmer-short-bright',.95),.05,.28))),('Muralha pesada',lambda:som((SW('ice-2',.82,.40,1.4),0,1.),(SW('impact-heavy-hard',.7),0,.7),(VI('impactGlass_heavy_001',.7),.02,.3),(boom(110,42,.35),0,.6))),('Mágica gelada',lambda:som((SW('ice-4',1.3),0,.8),(SW('reverse-whoosh-short-strong',1.3)[-dur(.14):],0,.3),(SW('shimmer-medium-sparkle',1.05,0,.8),.05,.40),(boom(170,70,.14),0,.5)))]
glasca=[('Lasca',lambda:som((VI('impactGlass_medium_001',1.2),0,.6),(SW('impactMining_002',1.5),0,.6),(env(pa(rui(.12),4000),.09),0,.3))),('Trinca',lambda:som((SW('ice-3',1.35,.38,.66),0,1.),(VI('impactGlass_light_003',1.1),0,.35))),('Batida dura',lambda:som((SW('impactPlate_light_002',1.4),0,.6),(VI('impactGlass_heavy_000',1.1),0,.6),(SW('impact-light-hard'),0,.5)))]
gqueb=[('Vidro grosso',lambda:som((VI('impactGlass_heavy_002',.9),0,.8),(SW('ice-1',1.1,.42,1.3),0,.9),*[(VI(f'impactGlass_light_00{i}',1.+.12*i),.07+.075*i,.42-.06*i) for i in range(5)])),('Desaba em pedaços',lambda:som((SW('ice-2',.95,.40,1.65),0,1.),(SW('impact-heavy-hard',.8),0,.7),*[(SW(f'impactMining_00{i}',1.1+.1*i),.10+.09*i,.4) for i in range(4)])),('Estilhaço brilhante',lambda:som((SW('appear-burst',1.15),0,.8),(VI('impactGlass_heavy_003',1.1),0,.7),(SW('shimmer-medium-bright',1.1,0,.9),.04,.32)))]
# ---------- acertos ----------
aco=[('Tec seco',lambda:som((SW('impact-light-hard',1.4),0,.8),(nota(1150,980,.06,.05,(1,.4)),0,.45),(CL('click-snap-firm',1.2),0,.4))),('Tum macio',lambda:som((SW('impactPunch_medium_002',1.3),0,.9),(SW('pop-small-in',1.),0,.4))),('Marca de vidro',lambda:som((nota(1900,1850,.10,.08,(1,.5,.25)),0,.6),(SW('impact-light-firm',1.3),0,.6)))]
aca=[('Tinido de metal',lambda:som((nota(2650,2630,.34,.30,(1,.0,.55,.0,.3)),0,.6),(nota(3970,3950,.22,.18),0,.25),(SW('impactMetal_light_002',1.5),0,.6),(SW('impact-light-hard',1.2),0,.5))),('Estalo forte',lambda:som((SW('impactMining_003',1.35),0,.8),(SW('impactPunch_medium_003',1.1),0,.7),(nota(2100,1500,.10,.09,(1,.5)),0,.5))),('Sino curto',lambda:som((nota(1568,1568,.32,.28,(1,.6,.2,.15)),0,.6),(nota(3136,3136,.26,.2,(1,.3)),.012,.35),(CL('click-snap-firm',1.1),0,.5)))]
aba=[('Batida e nota',lambda:som((SW('impact-heavy-hard'),0,.9),(nota(523,523,.30,.3,(1,.5,.25)),.02,.35),(nota(784,784,.42,.4,(1,.5,.25)),.10,.42))),('Moeda grave',lambda:som((SW('impact-medium-hard',.9),0,.8),(SW('data-number-land',.9),.02,.9),(SW('tone-ding-mid',.75,0,.7),.03,.35))),('Tambor',lambda:som((SW('boom-hit-medium',1.4),0,1.),(SW('impactPunch_heavy_002'),0,.6),(SW('impact-light-hard'),0,.5)))]
abc=[('Metal que quebra',lambda:som((aca[0][1](),0,.9),(SW('impact-heavy-hard'),.03,.8),(nota(1047,1047,.5,.45,(1,.5,.3)),.10,.45),(nota(1568,1568,.6,.5,(1,.4,.2)),.17,.40))),('Sino e tambor',lambda:som((SW('boom-hit-strong',1.4),0,.9),(SW('tone-ding-high',1.12,0,.8),.02,.55),(SW('impactMining_003',1.2),0,.6),(SW('shimmer-short-bright',1.),.08,.3))),('Pancada cheia',lambda:som((SW('impactMining_004',.95),0,.9),(SW('cinematic-slam-big',1.5,0,.9),0,.8),(SW('impactMetal_heavy_001',1.1),.01,.5)))]
tom_=[('Soco no corpo',lambda:som((SW('impactPunch_medium_000',.9),0,1.),(SW('impact-medium-hard',.8),0,.6))),('Tiro que pega',lambda:som((SW('impactSoft_heavy_002',1.),0,.8),(env(pa(T(12,1.2),1500),.05),0,.35),(SW('slap-1',.9),0,.4))),('Baque surdo',lambda:som((pb(SW('impact-heavy-firm'),900),0,1.),(SW('cloth3',1.2,0,.2),.01,.3)))]
col=[('Placa trincando',lambda:som((SW('impactPlate_heavy_002',1.1),0,.8),(SW('plastic-1',1.1,0,.5),.02,.35),(SW('impactMining_001',1.1),.01,.5))),('Metal amassado',lambda:som((SW('impactMetal_heavy_002',1.),0,.8),(SW('impactTin_medium_001',.9),.02,.6))),('Vidro e metal',lambda:som((VI('impactGlass_heavy_004',.95),0,.8),(SW('impactPlate_medium_003',1.1),0,.7),(VI('impactGlass_light_004',1.),.09,.3)))]
caiu=[('Joelho no chão',lambda:som((SW('impact-heavy-soft',.9),0,.9),(SW('dropLeather',.9),.03,.8),(pb(SW('gasp-2',.95),2500),.02,.25))),('Caindo a energia',lambda:som((SW('impact-heavy-firm',.9),0,.9),(SW('digital-power-down',.85,.05,.8),.04,.35),(SW('faller-1s-soft',1.2,0,.7),.02,.4))),('Coração batendo',lambda:som((SW('impact-heavy-soft'),0,.9),*[(pb(SW('impact-deep-soft',1.9,0,.4),420),t,v) for t,v in ((.32,.8),(.50,.55),(1.12,.7),(1.30,.5))]))]
leva=[('Sobe leve',lambda:som((SW('cloth1',1.),0,.4),(SW('notification-success-warm'),.05,.9))),('Energia voltando',lambda:som((SW('digital-power-up',1.3,0,.85),0,.7),(SW('notification-success-clear',.95),.42,.7))),('Três notas',lambda:som(*[(SW(f'tone-step-{n}',.9),t,.8) for n,t in ((1,0),(3,.10),(5,.20))],(SW('shimmer-short-soft'),.22,.4)))]
mor=[('Queda e apagão',lambda:som((SW('impact-heavy-hard',.8),0,.9),(SW('dropLeather',.75),.05,.7),(SW('faller-1s-strong',.8),.03,.4))),('Baque com eco',lambda:eco(som((SW('impact-heavy-soft',.8),0,1.),(SW('footstep05',.6),.10,.6)),lugar(1.4,1200),1,.5)),('Notas descendo',lambda:som((SW('impactPunch_heavy_004',.9),0,.8),(SW('notification-failure-fall',.8,0,1.1),.06,.7)))]
# ---------- itens ----------
pit=[('Pop e couro',lambda:som((SW('pop-medium-in'),0,.8),(SW('handleSmallLeather2',1.2),.01,.6))),('Encaixe com brilho',lambda:som((CL('click-clip-medium'),0,.7),(nota(990,1320,.12,.12,(1,.3)),.03,.35))),('Zíper e pano',lambda:som((SW('foley-fabric-touch',1.),0,.8),(SW('beltHandle2',1.2,0,.3),.02,.7)))]
par_=[('Metal na mão',lambda:som((CL('reload-4',.95),0,.9),(SW('clothBelt2',1.2,0,.3),0,.4))),('Pesado e curto',lambda:som((CL('mechanical-latch-heavy',.9),0,1.),(CL('reload-3',.8),.05,.7),(SW('impact-light-soft'),0,.4))),('Com aviso',lambda:som((CL('reload-3',1.),0,.7),(CL('mechanical-latch-light',1.),.06,.7),(nota(660,660,.10,.1,(1,.4)),.08,.25),(nota(990,990,.16,.15,(1,.4)),.15,.3)))]
moc=[('Zíper',lambda:som((SW('props-zip',1.1),0,1.),)),('Fivela e couro',lambda:som((SW('beltHandle1',1.),0,.8),(CL('metalLatch',1.),.12,.6))),('Pano rápido',lambda:som((SW('cloth4',1.1),0,.9),(CL('click-clip-soft'),.16,.6)))]
kit=[('Maleta e atadura',lambda:som((CL('metalLatch',1.1),0,.8),(CL('metalLatch',1.2),.10,.6),(SW('props-tape',1.),.30,.7),(SW('cloth1',.9),.85,.5))),('Rasga e enrola',lambda:som((SW('props-tape',.85),0,.8),(SW('foley-fabric-slide',1.),.45,.8),(SW('foley-fabric-slide',1.1),.80,.7),(SW('cloth3',1.),1.1,.4))),('Zíper e remédio',lambda:som((SW('props-zip',1.2),0,.7),(SW('dice-shake-1',1.2,0,.35),.40,.45),(SW('drink-2',1.,0,.6),.75,.5)))]
ina=[('Bombinha',lambda:som((CL('click-button-firm',.9),0,.7),(SW('spray-1',1.05,.10,.45),.03,.6),(pb(SW('breath-1',.9),5000),.26,.6))),('Puxada de ar',lambda:som((SW('spray-1',.9,.12,.45),0,.5),(SW('gasp-3',.95,.08,.7),.18,.5))),('Só o spray',lambda:som((CL('click-button-medium',.9),0,.6),(SW('spray-1',.9),.0,.9)))]
cur=[('Notas quentes',lambda:SW('notification-success-soft')),('Brilho',lambda:som((SW('shimmer-short-sparkle'),0,.6),(nota(784,1047,.25,.3,(1,.3)),0,.5))),('Respiro',lambda:som((pb(SW('breath-1',.85),3000),0,.5),(SW('tone-ding-mid',1.,0,.8),.10,.5)))]
# ---------- battle royale ----------
def roda(x,s,cruza=.35): # emenda o fim no começo, para tocar sem parar
    x=x[:dur(s+cruza)]; n=dur(cruza); a=x[:dur(s)].copy(); r=np.linspace(0,1,n); a[:n]=a[:n]*np.sqrt(r)+x[dur(s):dur(s)+n]*np.sqrt(1-r); return a
def helice(hz,n,s,ru): t=np.arange(dur(s))/R; p=2*np.pi*np.cumsum(hz*(1+.004*np.sin(2*np.pi*.7*t)))/R; y=sum(np.sin(p*k+k*k)*(.9**k)/k**.6 for k in range(1,n)); r=fx(_ru(s),250,2600,1)*(1+.6*np.sin(p)); return norm(y)*.7+norm(r)*ru
def _ru(s): return S._r.standard_normal(dur(s))
avi=[('Avião a hélice',lambda:roda(pb(helice(78,14,3.6,.30),3200)+norm(pb(tom(g('airplane-1',2,9),1.5)[:dur(3.6)],900))*.5,3.)),('Cargueiro grande',lambda:roda(norm(tom(g('airplane-2',1,7),1.25)[:dur(3.6)])*.8+pb(helice(52,18,3.6,.35),1800)*.6,3.)),('Helicóptero',lambda:roda(norm(g('helicopter-1',6,9.6))+pb(norm(g('helicopter-3',3,6.6)),500)*.7,3.))]
def vento(s,a,b,lento,uivo): 
    n=dur(s); t=np.arange(n)/R; m=.72+.28*np.sin(2*np.pi*lento*t+1)*np.sin(2*np.pi*lento*.37*t); w=fx(_ru(s),a,b,1); u=sum(sosfilt(butter(2,[f*.96,f*1.04],'band',fs=R,output='sos'),_ru(s))*v for f,v in uivo); return norm(w)*m+norm(u)*.18*(1.4-m)
que=[('Vento forte',lambda:roda(vento(3.6,140,2600,.9,((620,1),(910,.6))),3.)),('Vento com assobio',lambda:roda(vento(3.6,300,5200,1.4,((1250,1.4),(1800,1.))),3.)),('Ronco grave',lambda:roda(vento(3.6,60,1100,.7,((330,1),)),3.))]
asa=[('Tecido abrindo',lambda:som((SW('whoosh-medium-hard',.9),0,.7),(SW('cloth1',.7),.10,1.),(SW('impact-medium-soft',.8),.14,.7),(SW('wing_flap-1',.9,0,.6),.18,.35))),('Estalo de lona',lambda:som((SW('whip-1',.75),0,.6),(SW('impactSoft_heavy_003',.9),.01,.9),(SW('leaves-3',.8,0,.6),.05,.25),(SW('cloth3',.7),.06,.7))),('Sopro com molas',lambda:som((SW('move-zoom-out',.9),0,.8),(CL('mechanical-latch-heavy',1.),.05,.6),(SW('cloth4',.8),.06,.7)))]
zav=[('Sirene curta',lambda:som(*[(eco(pb(nota(440,587,.55,2.,(1,.7,.5,.35,.2),.04),2600),lugar(1.,2000),1,.35),t,.8) for t in (0,.62)])),('Alerta de rádio',lambda:som((SW('digital-radio',1.,0,.35),0,.3),(SW('notification-alert-clear',.85),.22,.9),(SW('notification-alert-clear',.85),.80,.9))),('Trompa grave',lambda:eco(pb(sat(nota(98,98,1.1,2.4,(1,.9,.8,.6,.5,.35,.25),.05),2.),1500),lugar(1.8,1400),1,.4))]
zda=[('Choque elétrico',lambda:som((SW('electric-1',1.,0,.45),0,.8),(SW('impact-light-soft'),0,.6))),('Queimando',lambda:som((env(fx(rui(.5),900,5200),.4),0,.7),(SW('impactPunch_medium_004',.9),0,.6))),('Chiado de estática',lambda:som((SW('digital-static',1.,0,.4),0,.6),(SW('impact-medium-soft'),0,.7)))]
con=[('Relógio de madeira',lambda:som(*[(SW('data-tick',.6),t,.9) for t in (0,)],*[(SW('impactWood_light_001',1.2),t,.7) for t in (0,.7,1.4)])),('Bipe',lambda:som(*[(nota(880,880,.10,.2,(1,.3)),t,.8) for t in (0,.7,1.4)])),('Tambor marcando',lambda:som(*[(SW('impact-deep-firm',1.5,0,.5),t,.9) for t in (0,.7,1.4)],*[(CL('click-snap-medium',.9),t,.4) for t in (0,.7,1.4)]))]
com=[('Buzina de largada',lambda:eco(pb(sat(som(*[(nota(f,f,.75,2.,(1,.8,.6,.4,.3),.01),0,1.) for f in (349,440,523)]),1.8),3200),lugar(1.1,2400),1,.3)),('Impacto e subida',lambda:som((SW('reverse-whoosh-short-strong',1.),0,.6),(SW('cinematic-drum-big',1.3,0,1.4),len(g('reverse-whoosh-short-strong'))/R*.92,1.),(SW('impact-heavy-hard'),len(g('reverse-whoosh-short-strong'))/R*.92,.7))),('Toque curto',lambda:som((SW('sting-bold-short',1.1),0,1.),))]
def metal(f,s,t60,br=2600): # sopro de metais (trompete) feito de notas somadas, com o ataque que abre
    n=dur(s); t=np.arange(n)/R; vib=1+.004*np.sin(2*np.pi*5.4*t)*np.minimum(1,t/.35); y=0
    for det in (.997,1.,1.004):
        p=2*np.pi*np.cumsum(f*det*vib)/R; y=y+sum(np.sin(p*k+det*k)*(1/k**.85)*np.exp(-max(0,f*k-br)/2600)*(1-np.exp(-t/(.012*k**.6))) for k in range(1,16) if f*k<15000)
    return fade(y*cai(n,t60),.006,.06)
def fanfarra(ns,extra,sala=(1.6,3200)): x=som(*[(sat(som(*[(metal(f,d,d*2.4),0,1.) for f in fs]),1.3),t,v) for fs,t,d,v in ns],*extra); return eco(x,lugar(*sala),1,.32)
vit=[('Trompetes e palmas',lambda:som((fanfarra([((523,392),0,.15,.7),((523,392),.16,.15,.7),((523,392),.32,.15,.75),((698,523,349),.48,.42,.9),((587,440),.92,.18,.75),((784,587,392,196),1.12,1.5,1.)],[(SW('cinematic-drum-big',1.3,0,1.),t,.9) for t in (.48,1.12)]),0,1.),(SW('celebration-applause-big',1.,.2,3.8),1.1,.35),(SW('shimmer-long-bright'),1.12,.22))),('Épico com tambor',lambda:som((SW('riser-1s-strong'),0,.4),(SW('cinematic-slam-massive',1.2,0,2.4),1.12,.9),(fanfarra([((392,294,196),1.12,.35,.8),((466,349,233),1.50,.35,.85),((587,440,294,147),1.88,1.7,1.)],[(SW('cinematic-drum-big',1.2,0,1.2),1.88,1.)],(2.2,2600)),0,1.),(SW('crowd-1',1.,3,6),1.8,.3))),('Alegre e brilhante',lambda:som((SW('sting-bright-long',1.05),0,1.),(SW('celebration-fireworks',1.1,.6,3.),.6,.35),(SW('celebration-popper'),.5,.4),(SW('notification-success-flourish'),.05,.45)))]
der=[('Notas tristes',lambda:SW('notification-failure-minor',.85)),('Metais descendo',lambda:fanfarra([((392,311),0,.28,.8),((349,277),.30,.28,.8),((294,233,147),.60,1.2,1.)],[(SW('impact-deep-soft'),.60,.8)],(1.8,1800))),('Grave e curto',lambda:som((SW('boom-drop-medium',1.3,0,1.6),0,1.),(SW('tone-ding-low',.6,0,1.1),.03,.35)))]
# ---------- menu ----------
bot=[('Pop redondo',lambda:SW('pop-small-in',.9)),('Clique limpo',lambda:SW('click-tap-firm')),('Toque de vidro',lambda:som((SW('click-hover-firm',1.),0,.7),(nota(1480,1480,.07,.06,(1,.3)),0,.4)))]
vol_=[('Pop que desce',lambda:SW('pop-small-out',.8)),('Clique grave',lambda:SW('click-tap-medium',.75)),('Sopro curto',lambda:SW('swipe-fast-soft',1.4))]
nao=[('Duas batidas',lambda:SW('notification-failure-knock')),('Negado',lambda:SW('digital-denied',1.05)),('Nota abafada',lambda:SW('notification-failure-pluck'))]
comp=[('Caixa registradora',lambda:SW('money-register',1.05)),('Moedas',lambda:som((SW('handleCoins',1.),0,.9),(SW('notification-success-bubble',1.,0,.5),.12,.35))),('Pop e moeda',lambda:som((SW('pop-medium-in'),0,.7),(SW('money-coin-stack',1.1,0,.7),.03,.8)))]
def giro(n,a,b,som1): 
    t=0;l=[]
    for i in range(n): l.append((som1(i),t,.9)); t+=a+(b-a)*(i/n)**2.2
    return som(*l)
rol=[('Catraca de roleta',lambda:giro(22,.05,.26,lambda i:CL('impactWood_light_000',1.5+.05*(i%2)))),('Estalo de plástico',lambda:giro(22,.05,.26,lambda i:CL('click-rocker-firm',1.1+.04*(i%2)))),('Bolinha de vidro',lambda:giro(22,.05,.26,lambda i:som((VI('impactGlass_light_001',1.8),0,.35),(CL('click-tap-firm',1.4),0,.7))))]
pre=[('Brilho e notas',lambda:som((SW('notification-success-flourish'),0,.9),(SW('shimmer-medium-sparkle'),.15,.4))),('Festa',lambda:som((SW('celebration-popper'),0,.8),(SW('notification-success-fanfare'),.08,.8),(SW('celebration-confetti',1.,0,1.4),.1,.3))),('Prêmio grande',lambda:som((SW('boom-hit-medium',1.3),0,.6),(SW('sting-bright-short'),0,1.),(SW('shimmer-medium-bright'),.2,.3)))]
msg=[('Bolha e nota',lambda:SW('notification-message-in-soft')),('Sininho',lambda:SW('notification-message-in-clear')),('Pop duplo',lambda:som((SW('pop-small-in',.9),0,.8),(SW('pop-small-in',1.2),.09,.8)))]
ami=[('Duas notas subindo',lambda:SW('notification-success-pluck',1.1,0,.8)),('Toque de porta',lambda:som((SW('notification-attention-soft'),0,.8),(nota(784,784,.25,.25,(1,.4)),.24,.35))),('Bolha alegre',lambda:SW('notification-success-bubble'))]
# ---------- opção D: jeito de jogo de tiro de celular, seco, no meio do som, curto e bem na cara (feito por mim, sem copiar arquivo de jogo nenhum) ----------
SALA=(.28,3000,((.018,.6),(.041,.4)),.003)
def cel(i,j,k,t60,bo,mec=None,claro=7200,mv=.10):
    a,b=T(i,k),T(j,k*.9); c=sat(env(fx(a,420,2400),t60*.8),4.5); d=sat(env(fx(b,170,1100),t60),3.); x=som((env(pa(a,2600),t60*.35),0,1.1),(c,0,1.),(d,.001,.7),(sat(boom(*bo[:3]),1.8),0,bo[3]*.42)); x=pa(pb(sino(sat(x,2.2),1500,4,.8),claro,1),110,2)
    return eco(som((x,0,1),*(mec or [])),lugar(*SALA),1,mv)
BATE=lambda k,v,t:(pa(tom(g('reload-3',0,.16),k),800),t,v)
D_={
'ak':lambda:cel(9,3,.92,.15,(210,80,.12,.55),[BATE(.95,.18,.05)],6400),
'm4':lambda:cel(5,12,1.12,.115,(240,105,.09,.42),[BATE(1.2,.17,.036)],8200),
'precisao':lambda:cel(4,8,.88,.19,(195,70,.17,.6),[BATE(.9,.2,.075)],6800,.14),
'sniper':lambda:som((cel(0,9,.70,.34,(170,50,.32,.8),None,6800,.30),0,1),(fx(g('cinematic-slam-big',0,.8),120,900),0,.12)),
'sub':lambda:cel(14,6,1.30,.085,(270,130,.07,.36),[BATE(1.4,.2,.028)],8800),
'doze':lambda:som((cel(9,10,.66,.24,(185,58,.22,.8),None,6200,.18),0,1),(env(fx(rui(.4),350,3200,1),.2),0,.55)),
'pistola':lambda:cel(12,5,1.26,.10,(280,130,.08,.38),[BATE(1.45,.24,.036)],9000),
'desert':lambda:cel(8,9,.84,.19,(220,72,.18,.7),[BATE(1.05,.28,.065)],7200,.14),
'silenciada':lambda:som((sat(env(fx(T(6,1.15),260,2300),.075),2.2),0,1),(pa(tom(g('reload-3',0,.16),1.3),800),.026,.5),(nota(520,300,.05,.05),0,.25)),
'pente':lambda:som((CL('lever-1',1.),0,.8),(CL('mechanical-latch-light',1.25),.01,.6),(CL('lever-2',.82),.36,1.),(CL('mechanical-latch-heavy',1.35),.365,.8),(CL('reload-3',.85),.66,.9),(CL('reload-3',1.05),.76,1.)),
'recdoze':lambda:som((cart(1.1),0,.9),(cart(1.1),.26,.9),(CL('reload-3',.62),.58,1.),(CL('reload-3',.75),.72,1.)),
'ferrolho':lambda:som((CL('lever-1',.8),0,.9),(CL('reload-3',.7),.13,1.),(CL('reload-3',.85),.34,1.),(CL('lever-2',.75),.42,.8)),
'puxar':lambda:som((SW('cloth2',1.3),0,.4),(CL('lever-1',1.),.09,.8),(CL('reload-3',1.1),.10,.7)),
'corpo':lambda:som((SW('impactPunch_medium_001',1.6),0,.7),(CL('click-snap-firm',1.),0,.6),(nota(720,560,.06,.05,(1,.4)),0,.4)),
'cabeca':lambda:som((nota(3150,3120,.20,.17,(1,.45,.2)),0,.55),(nota(4730,4700,.14,.11),0,.25),(SW('impactPlate_light_001',1.5),0,.8),(SW('impact-light-hard',1.1),0,.6)),
'abate':lambda:som((SW('impact-heavy-hard',1.1),0,.8),(CL('lever-2',.8),0,.5),(nota(880,870,.34,.3,(1,.5,.2)),.04,.45)),
'headshot':lambda:som((nota(3150,3120,.35,.3,(1,.45,.2)),0,.5),(SW('impactPlate_medium_001',1.2),0,.8),(SW('impact-heavy-hard'),.0,.9),(nota(1175,1165,.5,.42,(1,.5,.25)),.06,.45)),
'tomei':lambda:som((SW('impactPunch_medium_003',1.05),0,.9),(SW('impact-medium-hard',1.),0,.6),(SW('cloth4',1.3,0,.12),.01,.2)),
'gelosobe':lambda:som((SW('whoosh-fast-medium',1.1),0,.35),(SW('ice-4',1.45),.03,.8),(SW('impact-heavy-hard',.9),.09,.8),(VI('impactGlass_heavy_001',1.05),.09,.45)),
'geloquebra':lambda:som((VI('impactGlass_heavy_000',.95),0,.8),(SW('ice-3',1.2,.36,.85),0,.9),(SW('impact-medium-hard'),0,.6),*[(VI(f'impactGlass_light_00{i}',1.25+.1*i),.06+.06*i,.4-.07*i) for i in range(4)]),
'item':lambda:som((CL('lever-1',1.2),0,.6),(SW('beltHandle1',1.4,0,.2),0,.6)),
'arma':lambda:som((CL('lever-2',.9),0,.8),(CL('reload-3',.95),.08,1.)),
'pulo':lambda:som((SW('footstep01',1.),0,.8),(SW('cloth4',1.3,0,.25),.01,.5)),
'pouso':lambda:som((SW('footstep02',.85),0,.9),(SW('footstep05',.8),.035,.8),(SW('impact-medium-hard',.8),0,.35)),
}
DR=lambda i:som((SW(f'footstep0{(i*3+1)%10}',1.12),0,.9),(CL(f'footstep_concrete_00{i}',1.5,0,None,500),0,.6))
DG=lambda i:som((SW(f'footstep0{i+5}',.95),0,.6),(fade(SW(f'leaves-{i+1}',1.3)[dur(.05):dur(.20)],.01,.09),0,.7))
# andando: calcanhar e depois a ponta do pé, mais devagar e mais baixo que correndo
def anda(f,sep=.075): return lambda i:som((f(i),0,.8),(pb(f((i+2)%4),3800),sep,.42))
def lento(f,ritmo=.52): return lambda:passos(anda(f),4,ritmo)
arrasta=lambda f:lambda i:som((pb(f(i),2600),0,.7),(SW('foley-fabric-slide',1.2),.0,.55),(pb(f((i+1)%4),2200),.10,.35))
eng=[('Puxa e solta',lambda:som((CL('mechanical-slider-light',1.5),0,.5),(CL('lever-1',.8),.10,.8),(CL('reload-3',.8),.26,1.),(CL('mechanical-latch-heavy',1.2),.27,.7))),('Pesado de fuzil',lambda:som((CL('reload-4',.72,0,.2),0,.9),(CL('reload-1',.9,.18),.25,1.))),('Curto e limpo',lambda:som((CL('click-latch-firm',.9),0,.8),(CL('mechanical-lock-light',1.3,.18),.14,1.))),('Estilo Free Fire',lambda:som((CL('reload-3',.82),0,.9),(CL('lever-2',.85),.02,.5),(CL('reload-3',1.02),.17,1.),(CL('lever-1',.95),.175,.6)))]
rpi=[('Pente e ferrolho',lambda:som((CL('click-latch-firm',1.),0,.7),(CL('mechanical-latch-light',1.2),.32,1.),(CL('lever-1',1.1),.325,.6),(CL('reload-3',1.2),.62,1.))),('Metal pesado',lambda:som((CL('lever-1',.9),0,.7),(CL('mechanical-lock-heavy',1.6,.30),.34,1.),(CL('reload-4',1.1),.60,.9))),('Leve',lambda:som((CL('click-clip-medium',1.),0,.8),(CL('click-latch-medium',.95),.30,.9),(CL('click-snap-firm',.75),.55,.9))),('Estilo Free Fire',lambda:som((CL('lever-2',1.15),0,.8),(CL('lever-1',.95),.28,1.),(CL('reload-3',1.3),.50,1.)))]
CP=lambda n,a,b,k=1.:pa(SW(n,k,a,b),1500)
def quica(hz,n,ts,v0): return som(*[(nota(hz*(1+.03*i),hz*(1+.03*i)*.995,.16,.12/(1+.35*i),(1,.0,.5,.0,.28),.0008),t,v0*.62**i) for i,t in zip(range(n),ts)],*[(env(pa(rui(.03),4000),.02),t,.5*v0*.6**i) for i,t in zip(range(n),ts)])
cap=[('Gravada no chão',lambda:som((CP('casing-3',4.10,4.68),0,1.),)),('Latão quicando',lambda:quica(4300,5,(0,.13,.22,.285,.33),.8)),('Pesada, de sniper',lambda:som((quica(2700,4,(0,.17,.29,.37),.8),0,1.),(CP('casing-3',4.10,4.6,.75),0,.5))),('Estilo Free Fire',lambda:som((quica(5200,3,(0,.10,.165),.8),0,1.),))]
E4=[('Pé firme',lento(rua[0][1])),('Bota',lento(rua[1][1])),('Bem macio',lento(rua[2][1])),('Estilo Free Fire',lento(DR,.48))]
G4=[('Grama',lento(gra[0][1])),('Terra e folha',lento(gra[1][1])),('Areia fofa',lento(gra[2][1])),('Estilo Free Fire',lento(DG,.48))]
A4=[('Quase sem som',lambda:passos(arrasta(rua[2][1]),4,.60)),('Roupa arrastando',lambda:passos(arrasta(rua[0][1]),4,.60)),('Na folha seca',lambda:passos(arrasta(gra[1][1]),4,.60))]
PS=lambda l:[(n,lambda f=f:passos(f)) for n,f in l]
L=[
('Tiros','ak','AK e fuzis pesados','AK, AN94, Groza e Parafal',.26,{'rajada':[6,.125]},ak),
('Tiros','m4','Fuzis leves','M4A1, SCAR, XM8, M7 e FAMAS',.25,{'rajada':[7,.10]},m4),
('Tiros','precisao','Fuzis de precisão','SKS, SVD, M14 e AC80',.27,{'rajada':[3,.30]},dmr),
('Tiros','sniper','Snipers','AWM, M82B, M24 e Kar98k',.29,{},snp),
('Tiros','sub','Submetralhadoras','UMP, Thompson, MP40 e Mini Uzi',.23,{'rajada':[9,.075]},sub),
('Tiros','doze','Escopetas','M1014, SPAS12 e Escopeta de mão',.29,{'rajada':[2,.60]},doze),
('Tiros','pistola','Pistola G18','G18',.23,{'rajada':[4,.13]},pis),
('Tiros','desert','Desert Eagle e M500','As pistolas fortes, de um tiro',.28,{'rajada':[2,.45]},desert),
('Tiros','silenciada','USP silenciada','Tiro com silenciador',.15,{'rajada':[3,.22]},usp),
('Tiros','passaperto','Bala passando perto','Quando erram um tiro em você',.13,{},passa),
('Tiros','parede','Bala na parede','Tiro que acerta o cenário',.13,{},par),
('Arma na mão','pente','Recarregar','Trocar o pente',.13,{},pente),
('Arma na mão','recdoze','Recarregar a doze','Cartuchos e bomba',.14,{},rdoze),
('Arma na mão','ferrolho','Ferrolho da sniper','Depois de cada tiro',.13,{},ferro),
('Arma na mão','puxar','Trocar de arma','Puxar a arma',.11,{},puxa),
('Arma na mão','vazio','Sem bala','Apertar com o pente vazio',.09,{},vazio),
('Arma na mão','mirar','Mirar','Abrir a mira',.08,{},mira),
('Arma na mão','lamina','Golpe de lâmina','Katana, facão, foice e faca',.13,{},lam),
('Arma na mão','pancada','Golpe de taco','Taco e frigideira no ar',.13,{},paud),
('Arma na mão','laminapega','Lâmina acertou','Golpe que pega no oponente',.18,{},bl),
('Arma na mão','pancadapega','Taco acertou','Pancada que pega no oponente',.19,{},bp),
('Movimento','rua','Passos na rua','Correndo no chão duro',.10,{},PS(rua)),
('Movimento','grama','Passos na grama','Correndo na grama e na terra',.10,{},PS(gra)),
('Movimento','agachar','Agachar','Descer e levantar',.07,{},aga),
('Movimento','pulo','Pular','Sair do chão',.10,{},pulo),
('Movimento','pouso','Cair no chão','Fim do pulo ou da queda',.13,{},cai_),
('Gelo','gelomao','Gelo na mão','Puxar o gelo',.10,{},gmao),
('Gelo','gelosobe','Colocar o gelo','A parede aparecendo',.20,{},gsobe),
('Gelo','gelotiro','Tiro no gelo','Bala batendo na parede de gelo',.13,{},glasca),
('Gelo','geloquebra','Gelo quebrando','Quando a parede acaba',.20,{},gqueb),
('Acertos','corpo','Acertei o corpo','Junto do número amarelo',.13,{'rajada':[4,.12]},aco),
('Acertos','cabeca','Acertei a cabeça','Junto do número vermelho',.16,{},aca),
('Acertos','abate','Abate','Matou sem ser na cabeça',.20,{},aba),
('Acertos','headshot','Headshot','Matou com capa',.22,{},abc),
('Acertos','tomei','Tomei tiro','Você levou dano',.17,{},tom_),
('Acertos','colete','Colete quebrou','Colete ou capacete acabou',.18,{},col),
('Acertos','caiu','Fui derrubado','Caiu esperando o parceiro',.18,{},caiu),
('Acertos','levantado','Fui levantado','O parceiro salvou',.14,{},leva),
('Acertos','morri','Morri','Fim da vida',.18,{},mor),
('Itens','item','Pegar item','Munição, gelo e kit',.11,{},pit),
('Itens','arma','Pegar arma','Arma do chão',.14,{},par_),
('Itens','mochila','Abrir a mochila','Abrir e fechar',.10,{},moc),
('Itens','kit','Kit médico','Enquanto usa o kit',.12,{},kit),
('Itens','inalador','Inalador','Enquanto usa o inalador',.11,{},ina),
('Itens','curou','Vida recuperada','Quando a cura termina',.12,{},cur),
('Battle Royale','aviao','Avião','Voando em cima do mapa',.15,{'roda':1},avi),
('Battle Royale','queda','Queda livre','Vento caindo do céu',.13,{'roda':1},que),
('Battle Royale','asa','Abrir a asa','Perto do chão',.18,{},asa),
('Battle Royale','zonaaviso','Aviso da zona','A zona vai fechar',.15,{},zav),
('Battle Royale','zonadano','Fora da zona','Perdendo vida na zona',.13,{},zda),
('Battle Royale','contagem','Contagem','3, 2, 1',.13,{},con),
('Battle Royale','comecou','Começou','Início da partida ou do round',.19,{},com),
('Battle Royale','vitoria','Vitória','Tela de campeão',.20,{},vit),
('Battle Royale','derrota','Derrota','Perdeu a partida',.16,{},der),
('Menu','botao','Botão','Tocar em qualquer botão',.08,{},bot),
('Menu','voltar','Voltar','Fechar ou voltar',.07,{},vol_),
('Menu','nao','Não pode','Sem moeda, sem vaga',.10,{},nao),
('Menu','compra','Comprar','Loja e lojinha',.13,{},comp),
('Menu','roleta','Roleta girando','Enquanto roda',.09,{},rol),
('Menu','premio','Ganhou prêmio','Roleta parou',.15,{},pre),
('Menu','mensagem','Mensagem','Chegou conversa nova',.11,{},msg),
('Menu','amigo','Amigo entrou','Alguém entrou na sala',.12,{},ami),
# os números de 1 a 62 já foram para ele: som novo entra sempre no fim da lista
('Movimento','andarua','Andando na rua','Passo devagar, no chão duro',.085,{},E4),
('Movimento','andagrama','Andando na grama','Passo devagar, na grama e na terra',.085,{},G4),
('Movimento','andaagachado','Andando agachado','Passo escondido',.06,{},A4),
('Arma na mão','engatilhar','Engatilhar','Puxar o ferrolho depois do pente',.13,{},eng),
('Arma na mão','recpistola','Recarregar a pistola','Trocar o pente da pistola',.12,{},rpi),
('Tiros','capsula','Cápsula saindo','A bala vazia caindo no chão',.09,{},cap),
]
D_['rua']=lambda:passos(DR); D_['grama']=lambda:passos(DG)
L=[(*l[:6],[*l[6],('Estilo Free Fire',D_[l[1]])] if l[1] in D_ else l[6]) for l in L]
