# junta os sons escolhidos num arquivo só para o jogo. uso: jogo.py <pasta dos mp3> <sons.mp3> <sonsdados.js>
import sys,os,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, som as S, receitas as Q
from som import *
MP,SAI,JS=sys.argv[1:4]
LISTA=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'escolhidos.txt')).read().split()
VOL={i:v for g,i,n,q,v,e,o in Q.L}; NOME=[l[1] for l in Q.L]
FORA={'rua','grama','andarua','andagrama','roleta','contagem'} # estes são uma sequência na página; no jogo toca um de cada vez
def mp3(x,q='96k'):
    b=(np.clip(x,-1,1)*32767).astype('<i2').tobytes(); return subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',q,'-ar','44100','-write_xing','0','-id3v2_version','0','-f','mp3','-'],input=b,capture_output=True,check=True).stdout
P=[]
for c in LISTA:
    i,k=NOME[int(c[:-1])-1],'ABCDEFGHIJKL'.index(c[-1])+1
    if i in FORA: continue
    P.append((i,open(f'{MP}/{i}-{k}.mp3','rb').read()))
um=lambda i,f,semente=None:(S.semente(semente or i),P.append((i,mp3(S.pronto(f(),VOL[i.rstrip('0123456789')])))))
esc={NOME[int(c[:-1])-1]:'ABCDEFGHIJKL'.index(c[-1]) for c in LISTA}
assert esc['rua']==2 and esc['grama']==3 and esc['andarua']==3 and esc['andagrama']==3 and esc['roleta']==0 and esc['contagem']==1
for n in range(4):
    for i,f in (('rua',Q.rua[2][1]),('grama',Q.DG),('andarua',Q.anda(Q.DR)),('andagrama',Q.anda(Q.DG))): um(i+str(n),lambda f=f,n=n:f(n))
um('roleta',lambda:Q.CL('impactWood_light_000',1.5)); um('contagem',lambda:nota(880,880,.10,.2,(1,.3)))
o=0; T=[]
with open(SAI,'wb') as a:
    for i,b in P: a.write(b); T.append(f'{i}:[{o},{len(b)}]'); o+=len(b)
open(JS,'w').write('// feito por sons/gerador/jogo.py: onde cada som começa e quanto ocupa dentro de dados/sons.mp3\nexport const TAMANHO = '+str(o)+', SONS = {'+', '.join(T)+'};\n'); print(len(P),o)
