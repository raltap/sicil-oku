"""Ottoman manuscript recognizer, adapted from our print network. Training data: OpenITI MAKHZAN, CC BY-NC-SA 4.0."""
from pathlib import Path
import os,sys,hashlib,pickle,time,random,unicodedata,json
import numpy as np, cv2,torch
import train as tr
from torch import nn
from torch.nn import functional as F
P=tr.P
abc='_ ابتثجحخدذرزسشصضطظعغفقكلمنهويءآپچژگڭةؤئ'
tr.abc=abc
tr.lut={t:i for i,t in enumerate(abc)}
def clean(s):
 s=unicodedata.normalize('NFKC',s).translate(str.maketrans('کىیأإٱۀ','كيياااه'))
 return ' '.join(''.join(c for c in s if c in abc and c!='_').split())
def get():
 import pyarrow.parquet as pq
 cache=P/'h.pkl'
 if cache.exists():
  with cache.open('rb') as f:return pickle.load(f)
 data=[];seen=set();held=set()
 for file in range(3):
  k=0
  for b in pq.ParquetFile(P/('hand%d.parquet'%file)).iter_batches(64):
   for r in b.to_pylist():
    i=file*10000+k;k+=1
    s=clean(r['text']);raw=r['image']['bytes']
    key=hashlib.sha256(raw).digest()
    if key in seen or not s or len(s)>110:continue
    if file==0:held.add(s)
    elif s in held:continue
    seen.add(key)
    im=cv2.imdecode(np.frombuffer(raw,np.uint8),0)
    h,w=im.shape
    shape=(int(min(920,max(32,round(w*60/h)))),32)
    x=cv2.resize(im,shape,interpolation=cv2.INTER_AREA)
    l,u=np.percentile(x,[3,85])
    x=np.clip((u-x.astype('float32'))*255/max(32,u-l),0,255).astype('uint8')[:,::-1].copy()
    if file and x.shape[1]//4<=len(s)+sum(a==b for a,b in zip(s,s[1:])):continue
    data.append((i,x,s))
 heldout=[r for r in data if r[0]<10000]
 val=[r for r in data if r[0]>=10000 and r[0]%23==1]
 reserved={r[2] for r in val}
 train=[r for r in data if r[0]>=10000 and r[2] not in reserved]
 out=(train,val,heldout)
 with cache.open('wb') as f:pickle.dump(out,f)
 return out
def run():
 torch.manual_seed(37);random.seed(37);torch.set_num_threads(2)
 train,val,held=get()
 print('split',len(train),len(val),len(held),flush=True)
 net=tr.Model()
 source=torch.load(P/'net.pt',weights_only=True,map_location='cpu')
 net.load_state_dict({k:v for k,v in source.items() if k.startswith('cnn.') or k.startswith('lstm.')},strict=False)
 net=net.cuda().to(memory_format=torch.channels_last)
 opt=torch.optim.AdamW(net.parameters(),lr=.0015,fused=True,weight_decay=.001)
 scaler=torch.amp.GradScaler('cuda',init_scale=128)
 best=9;epochs=24;bs=32
 sched=torch.optim.lr_scheduler.OneCycleLR(opt,.002,epochs=epochs,steps_per_epoch=(len(train)+bs-1)//bs,pct_start=.15,div_factor=3,cycle_momentum=False)
 for e in range(epochs):
  net.train();started=time.time()
  for step,b in enumerate(tr.batches(train,bs,True)):
   X,Y,L,T=tr.pack(b,True)
   opt.zero_grad(set_to_none=True)
   with torch.autocast('cuda'):out=net(X)
   loss=F.ctc_loss(out.float().log_softmax(-1).transpose(0,1),Y,L,T,zero_infinity=True)
   scaler.scale(loss).backward();scaler.unscale_(opt)
   nn.utils.clip_grad_norm_(net.parameters(),4.)
   scaler.step(opt);scaler.update();sched.step()
   if step%50==0:print(e,step,round(float(loss),3),round(time.time()-started,1),flush=True)
  err,preds=tr.test(net,val)
  print('EPOCH',e+1,round(time.time()-started,1),round(err,4),repr(preds[70]),flush=True)
  if err<best:
   best=err
   torch.save(net.state_dict(),P/'hand.tmp');os.replace(P/'hand.tmp',P/'hand.pt')
   (P/'handval.json').write_text(json.dumps(preds))
  if (P/'stop_hand').exists():break
def export():
 from rapidfuzz.distance.Levenshtein import distance
 net=tr.Model()
 net.load_state_dict(torch.load(P/'hand.pt',map_location='cpu',weights_only=True))
 net.eval();torch.set_num_threads(2)
 torch.onnx.export(net,torch.zeros((1,1,32,512)),'model/hand.onnx',input_names=['line'],output_names=['logits'],dynamic_axes={'line':{3:'width'},'logits':{1:'steps'}},opset_version=17)
 Path('model/hand.json').write_text(json.dumps(abc))
 if '--test' in sys.argv:
  rate,rows=tr.test(net.cuda(),get()[2])
  (P/'handtest.json').write_text(json.dumps(rows))
  print('CER with spaces',rate,'without',sum(distance(s.replace(' ',''),t.replace(' ','')) for _,s,t in rows)/sum(len(s.replace(' ','')) for _,s,t in rows))
if __name__=='__main__':export() if '--export' in sys.argv else run()
