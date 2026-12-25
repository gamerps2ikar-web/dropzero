import sys,glob
from PIL import Image
S,o=sys.argv[1:3];l=sorted(glob.glob(S+'/mao/'+(sys.argv[3] if len(sys.argv)>3 else 'marcha')+'_*.png'));W=Image.new('RGB',(8*230,(len(l)+7)//8*250))
for i,f in enumerate(l): W.paste(Image.open(f).convert('RGB'),(i%8*230,i//8*250))
W.save(o)
