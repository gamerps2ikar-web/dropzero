import sys,os,json,subprocess,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, som as S
from receitas import L
from multiprocessing import Pool
OUT=sys.argv[1]; SO=sys.argv[2].split(',') if len(sys.argv)>2 else None; os.makedirs(OUT,exist_ok=True)
def um(a):
    q,k=a; gr,i,nome,qd,vol,ex,op=L[q]; S.semente(i+str(k))
    try:
        x=op[k][1]()
        if ex.get('roda'): x=S.pa(np.concatenate([x,x,x]),28); n=len(x)//3; x=x[n:2*n]; x=S.limita(x*(vol/S.forca(x))); x=np.concatenate([x,x[:S.dur(.25)]])
        else: x=S.pronto(x,vol)
        p=f'{OUT}/{i}-{k+1}.mp3'; b=(np.clip(x,-1,1)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(S.R),'-ac','1','-i','-','-c:a','libmp3lame','-b:a','96k','-ar','44100','-write_xing','0','-id3v2_version','0',p],input=b,check=True)
        e=np.abs(x); nb=44; y=S.pa(x[:n] if ex.get('roda') else x,120); w=np.array_split(np.abs(y),nb); pk=np.array([q.max() for q in w])**.7; ON=[int(round(v*99)) for v in pk/pk.max()]; X=np.abs(np.fft.rfft(x))**2; f=np.fft.rfftfreq(len(x),1/S.R); return i,k+1,op[k][0],round(len(x)/S.R,2),round(float(e.max()),2),round(S.forca(x),3),round(float(np.mean(e>.9))*100,2),int((X*f).sum()/X.sum()),round(float(X[f<150].sum()/X.sum()),2),int(e.argmax()/S.R*1000),os.path.getsize(p),ON
    except Exception as z: return i,k+1,'ERRO',repr(z)[:200]
if __name__=='__main__':
    T=[(q,k) for q in range(len(L)) for k in range(len(L[q][6])) if not SO or L[q][1] in SO]; t=time.time()
    with Pool(4) as p: r=p.map(um,T,chunksize=1)
    tot=0
    for a in r:
        print(*a[:-1] if a[2]!='ERRO' else a); tot+=a[-2] if a[2]!='ERRO' else 0
    if not SO:
        D={}; [D.setdefault(a[0],[]).append([a[2],a[3],a[-1]]) for a in r]
        import re,unicodedata; nomeia=lambda g: re.sub('[^a-z]+','-',unicodedata.normalize('NFD',g.lower()).encode('ascii','ignore').decode()); PC={}
        for g,i,*_ in L:
            for k in range(len(D[i])): b=open(f'{OUT}/{i}-{k+1}.mp3','rb').read(); c=PC.setdefault(nomeia(g),bytearray()); D[i][k]+=[len(c),len(b)]; c+=b
        os.makedirs(OUT+'/../pacotes',exist_ok=True); [open(f'{OUT}/../pacotes/{n}.mp3','wb').write(c) for n,c in PC.items()]
        json.dump([dict(g=g,arq=nomeia(g),id=i,nome=n,quando=q,op=D[i],**ex) for g,i,n,q,v,ex,o in L],open(OUT+'/../dados.json','w'),ensure_ascii=False,separators=(',',':'))
    print('total',len(r),round(tot/1e6,2),'MB',round(time.time()-t),'s')
