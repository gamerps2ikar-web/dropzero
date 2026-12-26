# uso: faznovas.py <pasta mp3> <novos.mp3> <dados.json velho> <dados.js da página>
import sys,os,json; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, som as S, faz, receitas as Q, novas
from multiprocessing import Pool
MP,PAC,VELHO,JS=sys.argv[1:5]; faz.OUT=MP
def um(a):
    q,k=a; i=Q.L[q][1]; l=Q.L[q]; Q.L[q]=l[:6]+([None]*4+novas.N[i],); return faz.um((q,k))
if __name__=='__main__':
    T=[(q,4+k) for q in range(len(Q.L)) if Q.L[q][1] in novas.N for k in range(5)]
    with Pool(4) as p: r=p.map(um,T,chunksize=1)
    D=json.load(open(VELHO)); P=bytearray(); M={}
    for a in r:
        print(*(a[:-1] if a[2]!='ERRO' else a))
        b=open(f'{MP}/{a[0]}-{a[1]}.mp3','rb').read(); M.setdefault(a[0],[]).append([a[2],a[3],a[-1],len(P),len(b)]); P+=b
    open(PAC,'wb').write(P); C={}
    for c in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'escolhidos.txt')).read().split(): C[D[int(c[:-1])-1]['id']]='ABCDEFGHI'.index(c[-1])
    for n,d in enumerate(D):
        d['n']=n+1
        if d['id'] in M: d.update(op=M[d['id']],arq='novos',l0=4)
        else: d['ja']=C[d['id']]
    open(JS,'w').write('window.SONS='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n'); print(len(M),'sons',len(r),'jeitos',len(P))
