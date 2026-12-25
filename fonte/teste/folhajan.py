import sys,glob
from PIL import Image
S,q,o=sys.argv[1:4];l=sorted(glob.glob(f'{S}/mao/j{q}_*.png'));w,h=300,230;W=Image.new('RGB',(5*w,(len(l)+4)//5*h))
for i,f in enumerate(l): W.paste(Image.open(f).convert('RGB').resize((w,h)),(i%5*w,i//5*h))
W.save(o)
