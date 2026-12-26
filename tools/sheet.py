import sys
from PIL import Image
o,*n=sys.argv[1:]; im=[Image.open(f'shots/{x}.png').convert('RGB') for x in n]; c=2; w,h=im[0].size; r=(len(im)+1)//c
s=Image.new('RGB',(w*c,h*r)); [s.paste(i,((k%c)*w,(k//c)*h)) for k,i in enumerate(im)]; s.save(f'shots/{o}.png')
