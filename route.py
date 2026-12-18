"""Choose the better matched of two training domains. This is not a script identifier."""
import torch,random,numpy as np,cv2,os
from torch import nn
import train,hand
torch.manual_seed(478);random.seed(478);torch.set_num_threads(2)
cv2.setNumThreads(1)
def samples(items):
 return [cv2.resize(x,(256,32),interpolation=cv2.INTER_AREA) for _,x,_ in items]
a,b,_=train.split(train.dataset())
c,d,_=hand.get()
def make(x,y):
 n=min(len(x),len(y))
 return torch.from_numpy(np.stack(samples(random.sample(x,n))+samples(random.sample(y,n)))).float().unsqueeze(1)/255,torch.tensor([0]*n+[1]*n)
X,Y=make(a,c);V,T=make(b,d)
def layer(a,b):return nn.Sequential(nn.Conv2d(a,b,3,1,1),nn.BatchNorm2d(b),nn.ReLU(),nn.MaxPool2d(2))
net=nn.Sequential(layer(1,8),layer(8,16),layer(16,32),layer(32,48),nn.AdaptiveAvgPool2d(1),nn.Flatten(),nn.Linear(48,2))
opt=torch.optim.AdamW(net.parameters(),lr=.003)
best=-1
for e in range(7):
 net.train()
 for ids in torch.randperm(len(X)).split(64):
  x=X[ids]
  if random.random()<.5:x=(x+torch.randn_like(x)*.04).clamp(0,1)
  loss=nn.functional.cross_entropy(net(x),Y[ids])
  opt.zero_grad();loss.backward();opt.step()
 with torch.no_grad():
  net.eval()
  score=(net(V).argmax(-1)==T).float().mean().item()
 print(e,score,flush=True)
 if score>best:
  torch.onnx.export(net,V[:1],'model/route.onnx',input_names=['line'],output_names=['logits'],opset_version=17)
  best=score
