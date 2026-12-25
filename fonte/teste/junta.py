import sys
from PIL import Image
S,n=sys.argv[1:3]
for m,c in (('em-pe',5),('deitado',2)):
    I=[Image.open(f'{S}/{n}{i}_{m}.png') for i in range(5)]; w,h=I[0].size; o=Image.new('RGB',(w*c,h*-(-5//c)),'white'); [o.paste(i,(k%c*w,k//c*h)) for k,i in enumerate(I)]; o.save(f'{S}/{n}_{m}.png')
