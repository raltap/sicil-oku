from pathlib import Path
import re,json,urllib.request,unicodedata
import pyarrow.parquet as pq
from collections import Counter
def source(file,source):
 p=Path('bench')/file
 if not p.exists():urllib.request.urlretrieve('https://huggingface.co/datasets/'+source,p)
 return p
def save(o,name):
 Path(name+'.json').write_text(json.dumps(o,ensure_ascii=False,separators=(',',':')),encoding='utf8')
terms=[]
for line in source('dict.jsonl','TurkOpenDataOrg/Ottoman2Turkish_dictionary/resolve/main/data_osmanlica_fine_tuning.jsonl').read_text('utf8').splitlines():
 s=json.loads(line)['messages'][-1]['content']
 found=re.fullmatch(r"'(.+?)' kelimesinin anlamı: (.+)",s)
 if not found:continue
 w,d=found.groups()
 if len(w)>60 or len(d)>600 or re.search(r'[<>{}]',s):continue
 terms.append([w,d])
save(terms,'meanings')
print('terms',len(terms),flush=True)
path=source('words.parquet','Kotek37/Turkish-ottoman-1m/resolve/main/temiz.parquet')
pairs=Counter()
table=str.maketrans('كيىةەأآإؤئ','کییهه اااوی'.replace(' ',''))
for b in pq.ParquetFile(path).iter_batches(10000,columns=['turkish','ottoman']):
 for r in b.to_pylist():
  lat,ar=r['turkish'].split(),r['ottoman'].split()
  if len(lat)!=len(ar):continue
  for x,y in zip(ar,lat):
   if len(x)<2 or not x.isalpha() or not y.isalpha() or len(y)>20 or len(y)>len(x)*2.1:continue
   if not ('ء'<=x[0]<='ۿ'):continue
   if not re.fullmatch('[a-zA-ZâîûÂÎÛÜÖüöŞşğĞİıÇç]+',y):continue
   pairs[x.translate(table),y.replace('I','ı').replace('İ','i').lower()]+=1
best={}
for (x,y),n in pairs.most_common():
 if n<4:break
 if x not in best:best[x]=[y,n]
 elif best[x] and n*1.6>best[x][1]:best[x]=None
save({x:v[0] for x,v in best.items() if v},'readings')
print('readings',sum(bool(v) for v in best.values()))
