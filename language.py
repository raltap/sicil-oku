"""Produce word counts from the training split only. Save logits for local evaluation."""
from pathlib import Path
import sys,json,torch
from collections import Counter
import train
hand='--hand' in sys.argv
if hand:
 import hand as ht
 data=ht.get()
else:
 data=train.split(train.dataset())
prefix='hand' if hand else 'sicil'
counts=Counter(w for _,_,s in data[0] for w in s.split())
Path('model/'+prefix+'-words.json').write_text(json.dumps(counts,ensure_ascii=False,separators=(',',':')),encoding='utf8')
print('words',len(counts))
torch.set_num_threads(2)
net=train.Model().eval()
net.load_state_dict(torch.load('bench/'+('hand' if hand else 'net')+'.pt',map_location='cpu',weights_only=True))
with torch.no_grad():
 for g,part in [('val',data[1]),('test',data[2])]:
  if g=='test' and '--test' not in sys.argv:continue
  refs=[]
  with open('bench/'+prefix+g+'.bin','wb') as f:
   for i,x,label in part:
    z=torch.from_numpy(x).float()[None,None]/255.
    z=torch.nn.functional.pad(z,(0,(-x.shape[1])%4))
    logits=net(z)[0].numpy()
    logits.tofile(f)
    refs.append((i,label,int(logits.size)))
  Path('bench/'+prefix+g+'-offset.json').write_text(json.dumps(refs))
