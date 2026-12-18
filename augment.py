import json,pathlib
from PIL import Image,ImageOps,ImageEnhance
for i,_ in json.load(open('bench/refs.json')):
 im=Image.open('bench/%d.png'%i).convert('L')
 s=min(3,2800/max(im.size))
 im=im.resize((int(im.width*s),int(im.height*s)),Image.Resampling.BILINEAR)
 im=im.point(lambda x:1.2*(x-128)+128)
 ImageOps.expand(im,35,255).save('bench/zoom%d.png'%i)
