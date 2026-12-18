import {chooseText} from './consensus.js'
import fs from 'node:fs'
import {createWorker} from 'tesseract.js'
import {translate,norm} from './engine.js'
const read=p=>JSON.parse(fs.readFileSync('bench/'+p+'.json','utf8'))
const refs=read('refs'),prefix=process.argv[2]||''
const plain=s=>norm(s).replace(/[^a-z0-9\u0600-\u06ff]/gu,'')
function distance(a,b){
 let prev=Array.from({length:b.length+1},(_,i)=>i)
 for(const c of a){
  let next=[prev[0]+1]
  for(let j=0;j<b.length;j++)next.push(Math.min(prev[j]+(c===b[j]?0:1),prev[j+1]+1,next[j]+1))
  prev=next
 }
 return prev[b.length]
}
for(const lang of ['ara','fas','ara+fas','dual']){
 let predictions={}
 if(lang==='dual'){const a=read(prefix+'fas'),b=read(prefix+'ara+fas');for(const [id] of refs)predictions[id]=chooseText(a[id],b[id])}else if(fs.existsSync('bench/'+prefix+lang+'.json'))predictions=read(prefix+lang)
 else {
 const w=await createWorker(lang,1,{langPath:'public/ocr',cacheMethod:'none'})
 await w.setParameters({tessedit_pageseg_mode:'7'})
 for(const [id] of refs)predictions[id]=(await w.recognize('bench/'+prefix+id+'.png')).data.text.trim()
 await w.terminate()
 fs.writeFileSync('bench/'+prefix+lang+'.json',JSON.stringify(predictions))
 }
 for(const part of [refs.slice(0,50),refs.slice(50)]){
 let d=0,n=0,exact=0
 for(const [id,ref] of part){
 const gold=plain(ref),out=plain(translate(predictions[id],'latin'))
 d+=distance(gold,out);n+=gold.length;exact+=Number(gold===out)
 }
 console.log(lang,part.length,{d,n,cer:100*d/n,exact})
 }
}



