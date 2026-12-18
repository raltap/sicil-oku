import * as ort from 'onnxruntime-web/wasm'
import {decode,language} from './decoder.js'
import {manuscript} from './layout.js'
import {lines,pixels} from './segments.js'
import printABC from './model/alphabet.json' with {type:'json'}
import handABC from './model/hand.json' with {type:'json'}
const models=new Map()
ort.env.wasm.numThreads=1
ort.env.logLevel='error'
async function load(name,base){
 if(!models.has(name)){
  ort.env.wasm.wasmPaths=base
  const session=await ort.InferenceSession.create(base+name+'.onnx',{executionProviders:['wasm'],graphOptimizationLevel:'all'})
  const abc=name==='hand'?handABC:printABC
  const lm=name==='route'?null:language(await (await fetch(base+name+'-words.json')).json(),abc)
  models.set(name,{session,abc,lm})
 }
 return models.get(name)
}
async function run(model,input,w){
 const tensor=new ort.Tensor('float32',input,[1,1,32,w])
 const out=await model.session.run({line:tensor})
 return out.logits.data
}
async function route(rects,base){
 const model=await load('route',base)
 const samples=rects.slice().sort((a,b)=>b.w-a.w).slice(0,5)
 let votes=0
 for(const r of samples){
  const {input,w,width}=pixels(r,false)
  const values=new Float32Array(32*256)
  for(let y=0;y<32;y++)for(let x=0;x<256;x++){
   const start=x*w/256,end=(x+1)*w/256
   let sum=0
   for(let j=Math.floor(start);j<end;j++)sum+=input[y*width+j]*(Math.min(end,j+1)-Math.max(start,j))
   values[y*256+x]=sum/(end-start)
  }
  const [a,b]=await run(model,values,256)
  votes+=Math.tanh((b-a)/2)
 }
 return votes>0?'hand':'sicil'
}
self.onmessage=async({data:{bitmap,base,lang,strong,one}})=>{
 try{
 const {width:W,height:H}=bitmap
 const can=new OffscreenCanvas(W,H)
 can.getContext('2d',{willReadFrequently:true}).drawImage(bitmap,0,0)
 bitmap.close()
 let rects=lines(can,one)
 const spread=W/H>1.15&&W/H<2.3&&W>800&&H>540
 const complex=lang==='ledger'||lang==='auto'&&!one&&(spread||(!rects.length||rects.some(r=>r.h>H*.52&&r.w/r.h<3)))
 if(complex&&!one&&W/H<6){
  const blocks=manuscript(can)
  if(blocks.length)rects=blocks
 }
 if(!rects.length)throw Error('Satır bulunamadı. Tek satırı kırpıp yeniden deneyin.')
 const name=lang==='ledger'?'hand':lang==='auto'?await route(rects,base):lang
 const hand=name==='hand'
 const model=await load(name,base)
 const output=[],boxes=[]
 let total=0
 for(let i=0;i<rects.length;i++){
  const r=rects[i]
  const {input,width,w}=pixels(r,hand,strong)
  const logits=await run(model,input,width)
  const {text,tokens}=decode(logits,model.abc,model.lm,.30)
  if(text){
   output.push(text)
   for(const t of tokens){
    const x0=r.x+r.w*Math.max(0,1-(t.end+.5)*4/w)
    const x1=r.x+r.w*Math.max(0,1-(t.start+.5)*4/w)
    const y=r.y+((x0+x1-W)/2)*r.slope
    if(x1>x0){
     const b=r.locate?r.locate(x0,x1):{x:x0,y,w:x1-x0,h:r.h,angle:Math.atan(r.slope)}
     boxes.push({x:b.x/W,y:b.y/H,w:b.w/W,h:b.h/H,word:t.word,score:t.score,angle:b.angle,line:output.length-1})
    }
    total+=t.score
   }
  }
  self.postMessage({progress:(i+1)/rects.length})
 }
 self.postMessage({result:{ar:output.join('\n'),boxes,score:Math.round(100*total/Math.max(1,boxes.length)),network:name}})
 }catch(err){self.postMessage({error:err.message})}
}
