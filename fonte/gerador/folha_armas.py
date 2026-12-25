# folha com a foto e o nome das 32 armas -> estilos/armas.jpg
from PIL import Image, ImageDraw, ImageFont
import glob, sys
A = '/home/user/volei/jogo-tiro/estilos/'
achou = ['/home/user/volei/jogo-tiro/estilos/f/l2.ttf']
F = lambda t: ImageFont.truetype(achou[0], t) if achou else ImageFont.load_default(t)
G = [('Fuzis', 'ak:AK an94:AN94 famas:FAMAS groza:Groza m4a1:M4A1 m7:M7 parafal:Parafal scar:SCAR xm8:XM8'), ('Fuzis de precisão', 'ac80:AC80 m14:M14 sks:SKS svd:SVD'), ('Snipers', 'awm:AWM kar98:Kar98k'), ('Submetralhadoras', 'ump:UMP thompson:Thompson mp40:MP40'), ('Escopetas', 'm1014:M1014 spas12:SPAS12 mao12:Escopeta_de_mão'), ('Pistolas', 'deagle:Desert_Eagle g18:G18 m500:M500 miniuzi:Mini_Uzi usp:USP'), ('Corpo a corpo', 'taco:Taco katana:Katana facao:Facão frigideira:Frigideira foice:Foice faca:Faca')]
L, CW, CH, M = 1200, 376, 236, 24; h = 30
for _, l in G: h += 84 + -(-len(l.split()) // 3) * (CH + 12)
W = Image.new('RGB', (L, h + 10), '#12297f'); d = ImageDraw.Draw(W); y = 24
for t, l in G:
    d.text((M + 4, y), t, font=F(52), fill='#ffe52e'); y += 72
    for k, x in enumerate(l.split()):
        i, n = x.split(':'); X = M + k % 3 * (CW + 12); Y = y + k // 3 * (CH + 12); d.rounded_rectangle((X, Y, X + CW, Y + CH), 22, fill='#2f6fe0'); d.rounded_rectangle((X, Y + CH - 54, X + CW, Y + CH), 22, fill='#1b3fa6'); d.rectangle((X, Y + CH - 54, X + CW, Y + CH - 30), fill='#1b3fa6')
        f = Image.open(A + 'armas/' + i + '.png'); f = f.crop(f.getbbox()); r = min(340 / f.width, 160 / f.height); f = f.resize((int(f.width * r), int(f.height * r)), Image.LANCZOS); W.paste(f, (X + (CW - f.width) // 2, Y + 10 + (166 - f.height) // 2), f); d.text((X + CW / 2, Y + CH - 27), n.replace('_', ' '), font=F(34), fill='white', anchor='mm')
    y += -(-len(l.split()) // 3) * (CH + 12) + 12
W.save(A + 'armas.jpg', quality=90); W.resize((600, W.height // 2)).save(sys.argv[1])
