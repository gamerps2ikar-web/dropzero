# deixa um estilo só para tela deitada: tira o que é da tela em pé e mede pela página (que pode estar girada), não pela tela
import re
def deitar(s):
    while True:
        m=re.search(r'@media\s*\(orientation:portrait\)\s*\{',s)
        if not m: break
        i=m.end(); n=1
        while n: n+={'{':1,'}':-1}.get(s[i],0); i+=1
        s=s[:m.start()]+s[i:]
    s=re.sub(r'@media\s*(\([^)]*\)) and \(orientation:landscape\)',r'@container \1',s); s=re.sub(r'@media\s*\(orientation:landscape\) and (\([^)]*\))',r'@container \1',s)
    s=re.sub(r'env\(safe-area-inset-(\w)\w*(?:,0px)?\)',r'var(--s-\1)',s)
    s=re.sub(r'(?<=\d)d?vh\b','cqh',s); s=re.sub(r'(?<=\d)vw\b','cqw',s); s=re.sub(r'(?<=\d)vmin\b','cqmin',s)
    s=re.sub(r'touch-action:pan-[xy](?! )','touch-action:pan-x pan-y',s)
    assert 'orientation' not in s and not re.search(r'\d(vw|vh|dvh|vmin)\b',s)
    # medidas que existem também no Safari do iOS 15 (sem cqw/cqh nem @container): a página já sabe o tamanho dela em --p-w e --p-h, e as classes w900, w700 e h480 vêm de deitado.js
    return antigo(s)
def antigo(s):
    s=re.sub(r'(?<![\w.])(\d*\.?\d+)cq([wh])\b',lambda m:f'calc(var(--p-{m[2]})*{float(m[1])/100:g})',s)
    s=re.sub(r'(?<![\w.])(\d*\.?\d+)cqmin\b',lambda m:f'calc(min(var(--p-w),var(--p-h))*{float(m[1])/100:g})',s)
    while True:
        m=re.search(r'@container\s*\(max-(width|height):(\d+)px\)\s*\{',s)
        if not m: break
        k=f"{m[1][0]}{m[2]}"; assert k in ('w900','w700','h480'),k; i=m.end(); n=1
        while n: n+={'{':1,'}':-1}.get(s[i],0); i+=1
        d=re.sub(r'([^{}]+)(\{[^{}]*\})',lambda r:','.join(f':where(html.{k}) {x.strip()}' for x in corta(r[1]))+r[2],s[m.end():i-1]); s=s[:m.start()]+d+s[i:]
    assert not re.search(r'\dcq|@container',s); return s
def corta(s): # separa seletores nas vírgulas que não estão dentro de :is( )
    p,n,a=[],0,''
    for c in s:
        n+={'(':1,')':-1}.get(c,0)
        if c==',' and not n: p.append(a); a=''
        else: a+=c
    return p+[a]
