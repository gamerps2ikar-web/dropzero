import sys,glob
from PIL import Image
S=sys.argv[1]
for m,c in (('em-pe',5),('deitado',3)):
    I=[Image.open(f) for f in sorted(glob.glob(f'{S}/t*_{m}.png'))]; w,h=I[0].size; o=Image.new('RGB',(w*c,h*-(-len(I)//c)),'white'); [o.paste(i,(k%c*w,k//c*h)) for k,i in enumerate(I)]; o.save(f'{S}/T_{m}.png')
