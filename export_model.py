import sys,json,torch
from train import P,abc,Model,split,dataset,test
from pathlib import Path
from rapidfuzz.distance.Levenshtein import distance
net=Model()
net.load_state_dict(torch.load(P/'net.pt',map_location='cpu',weights_only=True))
net.eval()
torch.set_num_threads(3)
Path('model').mkdir(exist_ok=True)
torch.onnx.export(net,torch.zeros((1,1,32,512)),'model/sicil.onnx',input_names=['line'],output_names=['logits'],dynamic_axes={'line':{3:'width'},'logits':{1:'steps'}},opset_version=17)
Path('model/alphabet.json').write_text(json.dumps(abc))
if '--test' in sys.argv:
 train,val,held=split(dataset())
 rate,rows=test(net.cuda(),held)
 (P/'held.json').write_text(json.dumps(rows))
 def report(rows):
  from unicodedata import normalize,category
  def norm(x):return ''.join(c for c in normalize('NFD',x.replace('ı','i')) if c.isalnum())
  e=sum(distance(norm(s),norm(t)) for _,s,t in rows)
  n=sum(len(norm(s)) for _,s,t in rows)
  print(len(rows),e,n,round(100*e/n,3),'exact',sum(norm(s)==norm(t) for _,s,t in rows))
 print("Held CER incl. spaces and diacritics",rate)
 report(rows)
 report([r for r in rows if r[0]//50 in (0,60,120)])
 report([r for r in rows if r[0]//50 not in (0,60,120)])

