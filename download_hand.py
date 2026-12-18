import requests,hashlib,pathlib,concurrent.futures,time
name='OttomanNLP/OpenITI-MAKHZAN-Ottoman-Lines'
items=requests.get('https://huggingface.co/api/datasets/'+name+'/tree/main/data',timeout=30).json()
for j,item in enumerate(items):
 out=pathlib.Path('bench')/('hand%d.parquet'%j)
 if out.exists() and hashlib.sha256(out.read_bytes()).hexdigest()==item['lfs']['oid']:continue
 base='https://huggingface.co/datasets/'+name+'/resolve/main/'+item['path']
 size=item['size']
 def part(start):
  stop=min(start+10000000,size)-1
  for attempt in range(4):
   try:
    r=requests.get(base,headers={'Range':'bytes=%d-%d'%(start,stop)},timeout=90)
    if r.status_code==206 and len(r.content)==stop-start+1:return r.content
   except requests.RequestException:pass
   time.sleep(3)
  raise RuntimeError(start)
 with concurrent.futures.ThreadPoolExecutor(5) as pool, out.open('wb') as f:
  for block in pool.map(part,range(0,size,10000000)):f.write(block)
 assert hashlib.sha256(out.read_bytes()).hexdigest()==item['lfs']['oid']
 print(item['path'],flush=True)
