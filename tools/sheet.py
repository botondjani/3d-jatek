import sys
from PIL import Image
n=sys.argv[2].split(','); ims=[Image.open(f'shots/{x}.png').convert('RGB') for x in n]; w,h=ims[0].size; c=2; r=(len(n)+1)//2
o=Image.new('RGB',(w*c,h*r)); [o.paste(i,((k%c)*w,(k//c)*h)) for k,i in enumerate(ims)]; o.save(sys.argv[1])
