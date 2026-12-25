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
    assert 'orientation' not in s and not re.search(r'\d(vw|vh|dvh|vmin)\b',s); return s
