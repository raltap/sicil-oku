import json,requests,concurrent.futures,pathlib,time
p=pathlib.Path('bench')
p.mkdir(exist_ok=True)
def get(url):
 for i in range(4):
  try:
   r=requests.get(url,timeout=25)
   r.raise_for_status()
   return r
  except Exception:time.sleep(2)
 raise RuntimeError(url.split('?')[0])
def save(item):
 f=p/(str(item['row_idx'])+'.png')
 if not f.exists():f.write_bytes(get(item['row']['image']['src']).content)
 return [item['row_idx'],item['row']['text']]
rows=[]
for offset in [0,3000,6000]:
 rows+=get('https://datasets-server.huggingface.co/rows?dataset=OttomanNLP%2FAkis-Ottoman-Dataset&config=default&split=test&offset='+str(offset)+'&length=50').json()['rows']
with concurrent.futures.ThreadPoolExecutor(6) as pool:
 results=list(pool.map(save,rows))
json.dump(results,open(p/'refs.json','w'))
print(len(results))
