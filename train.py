"""SicilOku line recognizer. All intermediate inputs and weights live under bench/."""
from pathlib import Path
import numpy as np, cv2, re, random, json, time, os, sys, hashlib
import torch
from torch import nn
import torch.nn.functional as F
cv2.setNumThreads(1)
P=Path('bench')
abc='_ abcçdefgğhıijklmnoöprsştuüvyzwxq0123456789'
lut={c:i for i,c in enumerate(abc)}
def clean(s):
 s=s.translate(str.maketrans('IİÂÎÛâîû','ıiaiua i u'.replace(' ',''))).lower()
 return ' '.join(''.join(c if c in lut and c!='_' else ' ' for c in s).split())
def preprocess(im):
 # match contrast and paper level independent of the scan's original color
 h,w=im.shape
 w=max(16,min(920,round(w*32/h)))
 gray=cv2.resize(im,(w,32),interpolation=cv2.INTER_AREA if h>32 else cv2.INTER_LINEAR)
 low,high=np.percentile(gray,[3,85])
 return np.clip((high-gray.astype('float32'))*(255/max(high-low,32)),0,255).astype('uint8')[:,::-1].copy()
def build():
 import pyarrow.parquet as pq
 f=pq.ParquetFile(P/'akis.parquet')
 seen=set();data=[];k=0
 for batch in f.iter_batches(128):
  for item in batch.to_pylist():
   i=k;k+=1;label=clean(item['text'])
   b=item['image']['bytes']
   key=hashlib.sha256(b).digest()
   if key in seen or len(label)<2 or len(label)>108:continue
   seen.add(key)
   img=cv2.imdecode(np.frombuffer(b,np.uint8),0)
   px=preprocess(img)
   if px.shape[1]<5*len(label):continue
   data.append((i,px,label))
 print('loaded',k,len(data),flush=True)
 import pickle
 with open(P/'lines.pkl','wb') as out:pickle.dump(data,out)
 return data
def dataset():
 if not (P/'lines.pkl').exists():return build()
 import pickle
 with open(P/'lines.pkl','rb') as inp:return pickle.load(inp)
def split(data):
 # reserve original benchmark and additional contiguous blocks. No exact target duplicates across splits.
 held=lambda i:any(start<=i<start+50 for start in (0,3000,6000,1600,4400,7100))
 val=lambda i:any(start<=i<start+64 for start in (750,3700,6700))
 reserved={s for i,x,s in data if held(i) or val(i)}
 return ([r for r in data if r[2] not in reserved],[r for r in data if val(r[0])],[r for r in data if held(r[0])])
class Model(nn.Module):
 def __init__(self):
  super().__init__()
  def conv(a,b,st=1):
   return nn.Sequential(nn.Conv2d(a,b,3,st,1,bias=False),nn.BatchNorm2d(b),nn.SiLU())
  self.cnn=nn.Sequential(conv(1,32),nn.MaxPool2d(2),conv(32,48),nn.MaxPool2d(2),conv(48,64),conv(64,64),nn.MaxPool2d((2,1)),nn.Dropout2d(.07),conv(64,96),conv(96,96),nn.MaxPool2d((2,1)),nn.Conv2d(96,160,(2,1),bias=False),nn.BatchNorm2d(160),nn.SiLU())
  self.lstm=nn.LSTM(160,160,2,bidirectional=True,batch_first=True,dropout=.2)
  self.out=nn.Sequential(nn.Dropout(.15),nn.Linear(320,len(abc)))
  self.out[1].bias.data[0]=1.6
 def forward(self,x):
  x=self.cnn(x).squeeze(2).transpose(1,2)
  y,_=self.lstm(x)
  return self.out(y)
def pack(rows,aug=False):
 widths=[x.shape[1] for i,x,t in rows]
 W=((max(widths)+31)//32)*32
 X=np.zeros((len(rows),32,W),np.uint8)
 Y=np.zeros((len(rows),112),np.int32)
 lengths=[]
 for j,(_,img,s) in enumerate(rows):
  h,w=img.shape
  X[j,:,:w]=img
  Y[j,:len(s)]=[lut[c] for c in s];lengths.append(len(s))
 x=torch.from_numpy(X).to('cuda',non_blocking=True).unsqueeze(1).float().div_(255.)
 if aug:
  n=len(rows)
  def rnd(m):return torch.empty((n,1,1),device='cuda').uniform_(-m,m)
  a=torch.eye(2,3,device='cuda').unsqueeze(0).repeat(n,1,1)
  a[:,1,1]+=rnd(.10).flatten()
  a[:,0,1]=rnd(6/W).flatten()
  a[:,1,0]=rnd(.09).flatten()
  a[:,1,2]=rnd(.075).flatten()
  x=F.grid_sample(x,F.affine_grid(a,x.shape,align_corners=False),align_corners=False)
  x=(x*(1+rnd(.19).unsqueeze(-1))+rnd(.07).unsqueeze(-1)).clamp_(0,1)
  if random.random()<.25:
   # Small erasures mimic faded strokes
   mask=torch.rand(n,1,8,W//4,device='cuda')>.023
   x=x*F.interpolate(mask.float(),scale_factor=4)
 return x,torch.from_numpy(Y).to('cuda',non_blocking=True),torch.tensor([(w+3)//4 for w in widths],dtype=torch.int32),torch.tensor(lengths,dtype=torch.int32)
def decode(a):
 return ''.join(abc[k] for j,k in enumerate(a) if k and (not j or k!=a[j-1])).strip()
def batches(data,size,shuffle):
 o=sorted(data,key=lambda r:r[1].shape[1]+(random.uniform(-30,30) if shuffle else 0))
 bs=[o[i:i+size] for i in range(0,len(o),size)]
 if shuffle: random.shuffle(bs)
 return bs
@torch.no_grad()
def test(net,rows):
 from rapidfuzz.distance.Levenshtein import distance
 net.eval();ed=chars=0;preds=[]
 for batch in batches(rows,32,False):
  X,Y,L,T=pack(batch)
  with torch.autocast('cuda'):a=net(X).argmax(2).cpu().tolist()
  for (i,_,label),p,l in zip(batch,a,L):
   s=decode(p[:int(l)])
   preds.append((i,label,s))
   ed+=distance(label,s);chars+=len(label)
 return ed/chars,preds
def run():
 torch.manual_seed(17);random.seed(17)
 torch.set_num_threads(3);torch.backends.cudnn.allow_tf32=True
 train,val,testset=split(dataset())
 print('split',len(train),len(val),len(testset),flush=True)
 net=Model().cuda().to(memory_format=torch.channels_last)
 opt=torch.optim.AdamW(net.parameters(),lr=.002,weight_decay=.001,fused=True)
 scaler=torch.amp.GradScaler('cuda',init_scale=128)
 best=9;epochs=32;bs=48
 sched=torch.optim.lr_scheduler.OneCycleLR(opt,.003,epochs=epochs,steps_per_epoch=(len(train)+bs-1)//bs,pct_start=.095,div_factor=4,cycle_momentum=False)
 for e in range(epochs):
  net.train();started=time.time();losses=[]
  for step,b in enumerate(batches(train,bs,True)):
   X,Y,L,T=pack(b,True)
   opt.zero_grad(set_to_none=True)
   with torch.autocast('cuda'):
    out=net(X)
   loss=F.ctc_loss(out.float().log_softmax(-1).transpose(0,1),Y,L,T,zero_infinity=True)
   scaler.scale(loss).backward()
   scaler.unscale_(opt)
   nn.utils.clip_grad_norm_(net.parameters(),4.)
   scaler.step(opt);scaler.update();sched.step()
   losses.append(loss.detach())
   if step%50==0:print(e,step,round(float(loss),3),round(time.time()-started,1),flush=True)
  err,preds=test(net,val)
  print('EPOCH',e+1,round(time.time()-started,1),round(float(torch.stack(losses).mean()),4),round(err,4),repr(preds[75]),flush=True)
  if err<best:
   best=err
   torch.save(net.state_dict(),P/'net.tmp');os.replace(P/'net.tmp',P/'net.pt')
   (P/'val.json').write_text(json.dumps(preds))
  if (P/'stop').exists():break
if __name__=='__main__':run()
