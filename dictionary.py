# python dictionary.py  (optional, rebuild the CC BY-SA lexicon)
import json,os,urllib.request as net
def records(name,source):
 if not os.path.exists(name):net.urlretrieve('https://kaikki.org/'+source,name)
 with open(name, encoding='utf8') as file:
  for line in file:yield json.loads(line)
latin={}
for r in records('raw.jsonl','dictionary/Ottoman%20Turkish/kaikki.org-dictionary-OttomanTurkish.jsonl'):
 for form in r.get('forms',[]):
  if 'romanization' in form.get('tags',[]):latin.setdefault(r['word'],form['form'])
rows=[]
for r in records('tr.jsonl','trwiktionary/Osmanl%C4%B1%20T%C3%BCrk%C3%A7esi/kaikki.org-dictionary-Osmanl%C4%B1T%C3%BCrk%C3%A7esi.jsonl'):
 w=r['word']
 if r['pos']=='character':continue
 tr=next((f['form'] for f in r.get('forms',[]) if 'transliteration' in f.get('tags',[])),latin.get(w,''))
 if w.isascii() or all(ord(c)<600 for c in w):tr,w=w,''
 g=list(dict.fromkeys(s['glosses'][-1] for s in r['senses'] if s.get('glosses')))
 if g:rows.append([w,tr,' · '.join(g)])
print(len(rows),sum(bool(r[1]) for r in rows))
json.dump(rows,open('lexicon.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))

extra={}
for r in records('raw.jsonl','dictionary/Ottoman%20Turkish/kaikki.org-dictionary-OttomanTurkish.jsonl'):
 for f in r.get('forms',[]):
  if f.get('roman') and f.get('form'):extra.setdefault(f['form'],f['roman'])
extra.update(latin)
json.dump({k:v for k,v in extra.items() if any(1536<=ord(c)<=1791 for c in k) and len(k)>1 and v and len(v)<60 and v!='-'},open('forms.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
