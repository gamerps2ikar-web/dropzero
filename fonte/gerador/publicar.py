# monta publicar/docs/ (o que vai para o ar: GitHub Pages ou Cloudflare, com caminhos relativos para servir nos dois) a partir de interface/. Rode depois de gerador/interface.py
import os,re,json,shutil,hashlib,subprocess,urllib.request
P='publicar/docs'; shutil.rmtree(P,ignore_errors=True); os.makedirs(P)
le=lambda f:open(f,encoding='utf-8').read()
def marca(fs): h=hashlib.sha256(); [h.update(open(f,'rb').read()) for f in sorted(fs)]; return h.hexdigest()[:10]
# 1. o que é pesado e quase nunca muda: boneco, mapa, fotos, three
pesado=['interface/js/three.min.js','interface/dados/boneco.json','interface/dados/leve.json']+['interface/dados/'+f for f in sorted(os.listdir('interface/dados')) if f.startswith('roupa_')]+['interface/img/'+f for f in os.listdir('interface/img')]
fontes='publicar/modelo/fontes'
if not os.path.exists(fontes+'/fontes.css'):
    os.makedirs(fontes,exist_ok=True); url=re.search(r'https://fonts\.googleapis\.com/css2[^"]*',le('interface/index.html')).group(0).replace('&amp;','&')
    pega=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'}),timeout=20).read()
    css=pega(url).decode(); sai=''
    for nome,bloco in re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',css,re.S):
        if nome!='latin': continue
        u=re.search(r'url\((https://fonts\.gstatic\.com/[^)]+)\)',bloco).group(1); a=hashlib.sha256(u.encode()).hexdigest()[:8]+'.woff2'
        if not os.path.exists(f'{fontes}/{a}'): open(f'{fontes}/{a}','wb').write(pega(u))
        sai+=bloco.replace(u,a)+'\n'
    assert sai.count('@font-face')>=2; open(fontes+'/fontes.css','w').write(sai)
pesado+=[f'{fontes}/{f}' for f in os.listdir(fontes)]+['publicar/node_modules/peerjs/dist/peerjs.min.js']
G='g/'+marca(pesado)
for f in pesado:
    d=f'{P}/{G}/'+(f'fontes/{os.path.basename(f)}' if f.startswith(fontes) else 'js/par.js' if f.endswith('peerjs.min.js') else f.split('/',1)[1]); os.makedirs(os.path.dirname(d),exist_ok=True); shutil.copyfile(f,d)
# os sons ficam numa pasta deles: trocar um som não faz ninguém baixar o boneco e o mapa de novo
SO='s/'+marca(['interface/dados/sons.mp3']); os.makedirs(f'{P}/{SO}'); shutil.copyfile('interface/dados/sons.mp3',f'{P}/{SO}/sons.mp3')
# 2. o código: um arquivo só, encolhido
T='publicar/.junta'; shutil.rmtree(T,ignore_errors=True); os.makedirs(T+'/js')
for f in os.listdir('interface/js'):
    if f!='three.min.js': open(f'{T}/js/{f}','w').write(re.sub(r"(['`])(dados|img)/",rf'\1{G}/\2/',le('interface/js/'+f).replace("'dados/sons.mp3'",f"'{SO}/sons.mp3'")))
open(T+'/js/tudo.js','w').write("import './lobby.js';\nimport './inicio.js';\n")
open(T+'/antes.js','w').write(le('interface/js/deitado.js')+'\n'+le('publicar/modelo/sala.js'))
open(T+'/tudo.css','w').write(re.sub(r'url\((["\']?)img/',rf'url(\1../../{G}/img/',re.sub(r'url\(([0-9a-f]{8}\.woff2)\)',rf'url(../../{G}/fontes/\1)',le(fontes+'/fontes.css'))+''.join(le('interface/'+c) for c in ('estilo.css','mapa.css','interface.css'))))
E='publicar/node_modules/.bin/esbuild'; alvo='--target=safari15,chrome90,firefox100'
subprocess.run([E,T+'/js/tudo.js','--bundle','--minify','--format=esm',alvo,'--outfile='+T+'/s/jogo.js','--log-level=warning'],check=True)
subprocess.run([E,T+'/antes.js','--minify',alvo,'--outfile='+T+'/s/antes.js','--log-level=warning'],check=True)
subprocess.run([E,T+'/tudo.css','--minify',alvo,'--outfile='+T+'/s/jogo.css','--log-level=warning'],check=True)
cod=[f'{T}/s/{f}' for f in ('jogo.js','antes.js','jogo.css')]; V='v/'+marca(cod); os.makedirs(f'{P}/{V}')
for f in cod: shutil.copy(f,f'{P}/{V}/')
# 3. a página
CN='publicar/CNAME'; CASA='https://'+open(CN).read().strip()+'/' if os.path.exists(CN) else 'https://gamerps2ikar-web.github.io/dropzero/' # com domínio próprio, a capa do link usa ele
s=le('interface/index.html')
def t(a,b,re_=False):
    global s; n=len(re.findall(a,s,re.S)) if re_ else s.count(a); assert n==1,(n,a); s=re.sub(a,lambda m:b,s,flags=re.S) if re_ else s.replace(a,b)
t(r'<meta name="claude:search"[^>]*>\n','<meta name="description" content="Drop Zero: jogo de tiro 3D para celular e computador.">\n<meta property="og:type" content="website"><meta property="og:site_name" content="Drop Zero"><meta property="og:title" content="Drop Zero: jogo de tiro 3D"><meta property="og:description" content="De graça, abre direto no navegador do celular ou do computador. Chame os amigos para o X1."><meta property="og:url" content="@CASA@"><meta property="og:image" content="@CASA@icones/capa.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">\n'.replace('@CASA@',CASA),True)
t(r'<link rel="preconnect"[^\n]*\n<link rel="stylesheet" href="https://fonts[^\n]*\n','',True)
t(r'<link rel="stylesheet" href="estilo\.css">.*?</script>',f'''<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icones/icone-192.png"><link rel="apple-touch-icon" href="icones/icone-180.png">
<meta name="dz-par" content="{G}/js/par.js"><meta name="theme-color" content="#0c1646"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Drop Zero"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="stylesheet" href="{V}/jogo.css"><link rel="preload" href="{G}/js/three.min.js" as="script"><link rel="modulepreload" href="{V}/jogo.js"><link rel="preload" href="{G}/dados/boneco.json" as="fetch" crossorigin><link rel="preload" href="{G}/dados/leve.json" as="fetch" crossorigin><link rel="preload" href="{G}/dados/roupa_noob.json" as="fetch" crossorigin>
<script src="{V}/antes.js"></script>''',True)
t('<script src="js/three.min.js"></script>',f'<script src="{G}/js/three.min.js"></script>')
t('<script type="module" src="js/lobby.js"></script>\n',''); t('src="js/inicio.js"',f'src="{V}/jogo.js"')
from datetime import datetime,timedelta,timezone
t('<meta name="dz-par"','<meta name="dz-versao" content="'+datetime.now(timezone(timedelta(hours=-3))).strftime('%d/%m %H:%M')+'"><meta name="dz-par"')
# faltou um arquivo (página antiga guardada, internet que caiu): busca a página nova e recarrega sozinho, no máximo 3 vezes por minuto
t('<link rel="manifest"',"""<style>html.falta body{visibility:hidden}html.falta{background:#1c68e4}html.falta:after{content:"Atualizando o jogo...";position:fixed;left:0;right:0;top:45%;text-align:center;color:#fff;font:700 20px system-ui,sans-serif}</style>
<script>function faltou(){var d=document.documentElement;if(d.className.indexOf('falta')>=0)return;d.className+=' falta';var n=[],a=Date.now();try{n=JSON.parse(sessionStorage.dzFalta||'[]').filter(function(t){return a-t<60000})}catch(e){}var v=function(){location.reload()};var vai=function(){try{n.push(Date.now());sessionStorage.dzFalta=JSON.stringify(n)}catch(e){}try{fetch(location.href,{cache:'reload'}).then(v,function(){setTimeout(vai,4000)})}catch(e){v()}};setTimeout(vai,n.length<3?300+n.length*1500:20000)}</script>
<link rel="manifest\"""")
for f in ('jogo.css"','antes.js"','jogo.js"','three.min.js"'):
    k=re.findall(r'<(?:link rel="stylesheet"|script)[^>]*'+re.escape(f)+'>',s); assert len(k)==1,(f,k); t(k[0],k[0][:-1]+' onerror="faltou()">')
s=re.sub(r'(src=")img/',rf'\1{G}/img/',s); assert 'src="js/' not in s and 'googleapis' not in s and 'claude' not in s.lower(),re.findall('.{40}claude.{20}',s,re.I)
open(P+'/index.html','w').write(s)
json.dump({'name':'Drop Zero','short_name':'Drop Zero','lang':'pt-BR','start_url':'./','scope':'./','display':'fullscreen','display_override':['fullscreen','standalone'],'orientation':'landscape','background_color':'#1c68e4','theme_color':'#0c1646','icons':[{'src':'icones/icone-192.png','sizes':'192x192','type':'image/png'},{'src':'icones/icone-512.png','sizes':'512x512','type':'image/png'},{'src':'icones/icone-cheio-512.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open(P+'/manifest.webmanifest','w'),ensure_ascii=False,indent=1)
shutil.copytree('publicar/modelo/icones',P+'/icones')
open(P+'/_headers','w').write('/g/*\n  Cache-Control: public, max-age=31536000, immutable\n/s/*\n  Cache-Control: public, max-age=31536000, immutable\n/v/*\n  Cache-Control: public, max-age=31536000, immutable\n/icones/*\n  Cache-Control: public, max-age=86400\n/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n')
open(P+'/.nojekyll','w').close(); os.path.exists(CN) and shutil.copy(CN,P+'/CNAME'); shutil.rmtree(T); print(G,V); os.system(f'du -sh {P}; ls -la {P}/{V}')
