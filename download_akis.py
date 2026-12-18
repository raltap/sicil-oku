import requests, concurrent.futures, pathlib, hashlib,time
model=pathlib.Path("bench/akis.parquet")
base="https://huggingface.co/datasets/OttomanNLP/Akis-Ottoman-Dataset/resolve/main/data/test-00000-of-00001.parquet"
size=582951313
step=16000000
start=model.stat().st_size if model.exists() else 0
def piece(i):
 end=min(i+step,size)-1
 f=pathlib.Path("bench/chunk"+str(i))
 for attempt in range(7):
  if f.exists() and f.stat().st_size==end-i+1:return f
  try:
   r=requests.get(base,headers={"Range":"bytes=%d-%d"%(i,end)},timeout=90)
   assert r.status_code==206 and r.headers.get('Content-Range','').startswith('bytes %d-'%i) and len(r.content)==end-i+1
   f.write_bytes(r.content)
   return f
  except Exception as e:print(type(e),flush=True);time.sleep(2)
 raise RuntimeError(i)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 for f in pool.map(piece,range(start,size,step)):
  with model.open('ab') as out:out.write(f.read_bytes())
  f.unlink()
  print(model.stat().st_size,flush=True)
with model.open("rb") as data:
 h=hashlib.sha256()
 for block in iter(lambda:data.read(1<<20),b""):h.update(block)
assert h.hexdigest()=="1a903bdf03bb0223139566594adb76c5c3106ca10f2978b3cf3728fb6fffd5b6"
print("ok")

