# uma imagem só por aba (7 fotos por linha) para os cartões da vitrine. rode na pasta jogo-tiro, depois do fotos_skins.cjs
import re
from PIL import Image
for k,f in (('pele','lista'),('arma','armas'),('gelo','gelos')):
    s=open(f'skins/js/{f}.js').read(); ids=re.findall(r"^  (?:\{ inicial: true, \.\.\.)?s\('(\w+)', '",s,re.M); assert len(ids)==(29 if k=='pele' else 28),(k,len(ids))
    w,h=(256,368) if k=='pele' else (320,200); o=Image.new('RGBA',(w*7,h*-(-len(ids)//7)))
    for i,x in enumerate(ids): o.paste(Image.open(f'skins/img/{k}_{x}.webp').convert('RGBA').resize((w,h),Image.LANCZOS),(i%7*w,i//7*h))
    o.save(f'skins/img/{k}.webp',quality=84,method=6)
