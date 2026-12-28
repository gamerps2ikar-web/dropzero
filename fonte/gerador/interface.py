# monta interface/index.html a partir do mapa: os botões da partida são os mesmos, a tela inicial entra por cima
import re,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from deitado import deitar
s=open('mapa/index.html').read(); L=open('interface/lobby.html').read()
s=re.sub(r'<title>.*?</title>','<title>Drop Zero</title>',s,count=1)
s=re.sub(r'(<meta name="claude:search" content=")[^"]*','\\1Drop Zero, um jogo de tiro 3D em terceira ou primeira pessoa para celular e computador, no estilo dos battle royale. Na tela inicial o boneco aparece num palco azul e gira com o dedo. Tem 32 armas para escolher, de fuzil a corpo a corpo, loja, skins, roleta, moedas, amigos com conversa e configurações de som, gráfico, botões, mira e acessibilidade. É sempre com a tela deitada. Jogar abre a partida de verdade: treino com boneco ou X1 contra pessoas convidadas.',s,count=1)
s=s.replace('<link rel="stylesheet" href="mapa.css">','<link rel="stylesheet" href="mapa.css"><link rel="stylesheet" href="interface.css"><script src="js/deitado.js"></script>',1)
for o in ('site/estilo.css','mapa/mapa.css'):
    d='interface/'+os.path.basename(o)
    if os.path.islink(d): os.unlink(d)
    open(d,'w').write(deitar(open(o).read()))
s=s.replace('<body>','<body class="lobby">',1).replace('<h1>Mapa do jogo</h1>','<h1>Drop Zero</h1>',1).replace('<h2>Montando o mapa</h2>','<div class="marca" role="img" aria-label="Drop Zero"><b>DROP</b><b>ZER<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="13.500"/><path d="M20 1v11M20 28v11M1 20h11M28 20h11"/><circle class="ponto" cx="20" cy="20" r="2.800"/></svg></b></div><h2>Preparando o jogo</h2>',1)
s=s.replace('<nav id="topo" aria-label="Opções">','<nav id="topo" aria-label="Opções"><button id="bPausa" aria-label="Pausar"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button><button id="bCamera" aria-label="Primeira pessoa" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg></button>',1)
s=s.replace('<div id="carga"',L+'\n<div id="carga"',1)
s=s.replace('<script type="module" src="js/inicio.js"></script>','<script type="module" src="js/lobby.js"></script>\n<script type="module" src="js/inicio.js"></script>',1)
s=re.sub(r'family=Saira[^"]*','family=Baloo+2:wght@600;800&family=Passion+One&display=swap',s,count=1)
s=s.replace('<button data-g="normal" aria-pressed="false">Normal</button>','<button data-g="normal" aria-pressed="false">Médio</button><button data-g="pesado" aria-pressed="false">Pesado</button>',1)
s=s.replace('<div id="zona"','<div id="luneta" hidden aria-hidden="true"></div><div id="enche" hidden aria-hidden="true"><i></i></div><div id="curando" hidden aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="27"/><circle class="vai" cx="32" cy="32" r="27"/><path class="kit" d="M24 25v-2.500a2.500 2.500 0 0 1 2.500-2.500h11a2.500 2.500 0 0 1 2.500 2.500V25M18.500 25h27a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-27a3 3 0 0 1-3-3V28a3 3 0 0 1 3-3zM32 29.500v11M26.500 35h11"/><path class="inala" d="M26 17h9v15h10.500v12H30.500a4.500 4.500 0 0 1-4.500-4.500zM26 23h9M41 32v12"/></svg><p><span></span> <b></b></p></div><div id="zona"',1)
s=s.replace('<div id="tiros">','<button id="bFaca" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M20.500 3.500 9.500 14.500M20.500 3.500v5L12 17l-2.500-2.500M7 13l4.500 4.500M8.500 16 4 20.500"/></svg><span>Katana</span></button>\n  <div id="tiros">',1)
tira=lambda i:re.search(r'\n? *<button id="'+i+r'".*?</button>',s,re.S).group(0)
aga,faca=tira('bAgacha'),tira('bFaca'); s=s.replace(aga,'',1).replace(faca,'',1)
REM='''\n    <button id="bKit" class="remedio" data-n="0" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M8.500 7V5.500A1.500 1.500 0 0 1 10 4h4a1.500 1.500 0 0 1 1.500 1.500V7"/><rect x="3" y="7" width="18" height="13" rx="2.500"/><path d="M12 10v7M8.500 13.500h7"/></svg><i aria-hidden="true">5</i><em>0</em><span>Kit médico</span></button>\n    <button id="bInala" class="remedio" data-n="0" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M8 3h5.500v9H20v7H10.500A2.500 2.500 0 0 1 8 16.500z"/><path d="M8 7h5.500M17 12v7"/></svg><i aria-hidden="true">6</i><em>0</em><span>Inalador</span></button>
    <button id="bGelo" class="remedio" data-n="0" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M3 20.500 4.500 7.500 7.500 5 9.500 8.500 9 20.500M9.500 8.500 11.500 3.500 14.500 6 15 20.500M14.800 9.500 17.500 6.500 20 9 21 20.500M2 20.500h20"/></svg><i aria-hidden="true">G</i><em>0</em><span>Parede de gelo</span></button>'''
s=s.replace('<p id="recado"','<p id="pegou" role="status"></p><div id="abate" hidden role="status"><b></b><span></span></div><p id="recado"',1)
assert s.count('id="abate"')==1
rec='\n    <button id="bRecarrega"><svg viewBox="0 0 24 24"><path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.800 3.200v4.300h-4.300"/><path d="M10 15.500v-5c0-1.200.8-2.200 2-3 1.200.8 2 1.800 2 3v5z"/></svg><span>Recarregar</span></button>\n    <button id="bDeita" aria-pressed="false"><svg viewBox="0 0 24 24"><circle cx="18.800" cy="9.500" r="2.300"/><path d="M16 13.500 9.500 14 2.500 17M16 13.500l2 3.500h3.500M2.500 20.500h19"/></svg><span>Deitar</span></button>\n    <button id="bOlho" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M3.200 12.500A9 9 0 0 1 18.500 5.700M20.800 11.500A9 9 0 0 1 5.500 18.300M18.900 2.300v3.700h-3.700M5.100 21.700V18h3.700"/><circle cx="12" cy="12" r="2.600"/></svg><span>Olhadinha</span></button>'
s=re.sub(r'(<div id="tiros">.*?)(\n  </div>)',lambda m:m.group(1)+aga+rec+REM+m.group(2),s,count=1,flags=re.S); s=re.sub(r'(<div id="acoes">)(.*?)(\n  </div>)',lambda m:'<div id="acoes" role="group" aria-label="Suas armas">'+m.group(2)+'\n    '+faca.strip()+m.group(3),s,count=1,flags=re.S)
for i,n in (('bArma',1),('bPistola',3),('bFaca',4)): s=re.sub(r'<button id="'+i+r'" aria-pressed="false"><svg.*?</svg>',f'<button id="{i}" class="carta" aria-pressed="false"><img alt=""><i aria-hidden="true">{n}</i>',s,count=1,flags=re.S)
arma=tira('bArma'); s=s.replace(arma,arma+arma.replace('id="bArma"','id="bArma2"').replace('<i aria-hidden="true">1<','<i aria-hidden="true">2<'),1); assert s.count('id="bArma2"')==1 # secundária
assert s.count('class="carta"')==4
assert s.count('id="bFaca"')==1 and s.count('id="luneta"')==1
assert s.count('Baloo+2')==1 and s.count('data-g="pesado"')==1
assert s.count("interface.css")==1 and s.count("js/lobby.js")==1 and s.count('id="lobby"')==1 and s.count("id=\"bPausa\"")==1
tiro2=tira('bTiro').strip().replace('id="bTiro"','id="bTiro2"').replace('>Atirar<','>Atirar 2<'); s=s.replace('<div id="tiros">',tiro2+'\n  <div id="tiros">',1); assert s.count('id="bTiro2"')==1 and s.count('id="bTiro"')==1
s=s.replace('<button id="cPadrao">Voltar ao padrão</button>','<button id="cLiga">Desativar</button><button id="cPadrao">Padrão</button>',1); assert s.count('id="cLiga"')==1
s=s.replace('<button id="bCamera"','<button id="bMochila" aria-label="Mochila"><svg viewBox="0 0 24 24"><path d="M8 7V5.500A2.500 2.500 0 0 1 10.500 3h3A2.500 2.500 0 0 1 16 5.500V7M5 20.500V11a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v9.500zM8.500 20.500V15h7v5.500M9.500 11h5"/></svg></button><button id="bCamera"',1); assert s.count('id="bMochila"')==1
s=s.replace('<button id="bCamera"','<button id="bGestos" aria-label="Gestos"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.400"/><path d="M4.500 4 8.500 10h7l4-6M8.500 10v5L7 21.500M15.500 10v5l1.500 6.500M8.500 15h7"/></svg></button><button id="bCamera"',1); assert s.count('id="bGestos"')==1
s=s.replace('<p id="pegou"','<div id="gestos" role="group" aria-label="Gestos" hidden></div><p id="pegou"',1); assert s.count('id="gestos"')==1
open('interface/index.html','w').write(s)
