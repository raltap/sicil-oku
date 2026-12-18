// The examples are typeset teaching material, not scans of archive pages.
export async function specimen(canvas,source){
 await document.fonts.load('70px Amiri','بسم')
 const w=canvas.width=1520,h=canvas.height=1250,c=canvas.getContext('2d')
 let seed=12
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 c.fillStyle='#eed6a7';c.fillRect(0,0,w,h)
 for(let k=0;k<360;k++){
  const x=random()*w,y=random()*h,r=20+random()*390,g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,k%3?'#fff6d52a':'#975a1516');g.addColorStop(1,'#d8973700')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
 }
 for(let i=0;i<4;i++){
  const g=c.createLinearGradient(0,0,i%2?0:100,i%2?100:0)
  g.addColorStop(0,'#67422380');g.addColorStop(.12,'#9d611f35');g.addColorStop(1,'#996e3800')
  if(i===2){c.translate(w,h);c.rotate(Math.PI)}
  c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 c.resetTransform()
 c.strokeStyle='#8c452973';c.lineWidth=2;c.strokeRect(49,45,w-98,h-90);c.strokeRect(56,52,w-112,h-104)
 c.direction='rtl';c.textAlign='center'
 c.fillStyle='#8c3927';c.font='78px Amiri';c.fillText('هو',w/2,146)
 c.font='46px Amiri';c.fillText('١٢',146,140)
 c.fillStyle='#33261e';c.font='94px Amiri'
 const ls=source.split('\n')
 ls.forEach((line,i)=>{
  c.save();c.translate(1345,275+i*120);c.rotate(0.018+random()*.024)
  c.transform(1,0,-.21,1,0,0)
  c.textAlign='right';c.scale((1100+random()*80)/c.measureText(line).width,1)
  c.fillText(line,0,0);c.restore()
 })
 c.save();c.translate(245,1050);c.rotate(-.25);c.strokeStyle=c.fillStyle='#963a29cf'
 for(const r of [111,101,86]){c.beginPath();c.arc(0,0,r,0,7);c.lineWidth=r===101?6:3;c.stroke()}
 for(let i=0;i<36;i++){c.rotate(Math.PI/18);c.fillRect(-2,90,4,5)}
 c.font='65px Amiri';c.fillText('مثال',0,15);c.font='34px Amiri';c.fillText('❦',0,61);c.restore()
 for(let j=0;j<1800;j++){c.fillStyle='rgba(99,52,13,'+random()*.22+')';c.fillRect(random()*w,random()*h,random()*5,random()*4)}
 const im=c.getImageData(0,0,w,h)
 for(let k=0;k<im.data.length;k+=4){
  const n=(random()+random()-1)*28
  for(let b=0;b<3;b++)im.data[k+b]+=n
 }
 c.putImageData(im,0,0)
}
export async function openPDF(file){
 const pdf=await import('pdfjs-dist/legacy/build/pdf.mjs')
 pdf.GlobalWorkerOptions.workerSrc=(await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url')).default
 const url=name=>new URL('./'+name+'/',location.href).href
 return pdf.getDocument({data:await file.arrayBuffer(),cMapUrl:url('cmaps'),cMapPacked:true,standardFontDataUrl:url('standard_fonts'),wasmUrl:url('wasm'),iccUrl:url('iccs'),isEvalSupported:false}).promise
}
export async function raster(p){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{alpha:false})
 if(p.pdf){
 const page=await p.pdf.getPage(p.n),v=page.getViewport({scale:1})
 const viewport=page.getViewport({scale:2600/Math.max(v.width,v.height),rotation:page.rotate+p.angle})
 canvas.width=viewport.width;canvas.height=viewport.height
 await page.render({canvasContext:c,viewport}).promise
 if(!p.force){let lines='',last
 for(const item of (await page.getTextContent()).items){
 if(!item.str)continue
 if(last!=null&&Math.abs(last-item.transform[5])>4&&!lines.endsWith('\n'))lines+='\n'
 lines+=item.str+(item.hasEOL?'\n':' ');last=item.transform[5]
 }
 if((lines.match(/\p{L}/gu)||[]).length>5&&!lines.includes('�')){p.ar=lines.trim();p.direct=true}
 }
 page.cleanup()
 }else{
 const im=await createImageBitmap(p.file)
 const s=Math.min(p.lang==='dual'&&im.width>im.height*6?1:p.lang==='dual'?1.5:3,2800/Math.max(im.width,im.height)),w=im.width*s,h=im.height*s
 canvas.width=p.angle%180?h:w;canvas.height=p.angle%180?w:h
 c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height)
 c.translate(canvas.width/2,canvas.height/2);c.rotate(p.angle*Math.PI/180);c.drawImage(im,-w/2,-h/2,w,h);im.close()
 }
 return canvas
}
import {chooseText} from './consensus.js'
const workers=new Map()
async function runOCR(input,lang,psm,progress){
 let worker=workers.get(lang)
 if(!worker){
  const {createWorker}=await import('tesseract.js')
  if(workers.size>=2){
   const first=workers.keys().next().value
   await workers.get(first).terminate()
   workers.delete(first)
  }
  const path=new URL('ocr/',location.href).href
  worker=await createWorker(lang,1,{workerPath:path+'worker.min.js',langPath:path.slice(0,-1),corePath:path+'core.js',workerBlobURL:false,logger:e=>{if(e.status==='recognizing text')worker?.progress?.(e.progress)}})
  workers.set(lang,worker)
 }
 worker.progress=progress
 await worker.setParameters({tessedit_pageseg_mode:psm})
 const result=(await worker.recognize(input)).data
 return {score:result.confidence,text:result.text.replace(/[\u200e\u200f]/g,'').trim()}
}
export async function recognize(canvas,p,progress){
 const copy=document.createElement('canvas')
 const single=canvas.width>canvas.height*6
 const pad=single?0:35
 copy.width=canvas.width+pad*2;copy.height=canvas.height+pad*2
 const ctx=copy.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,copy.width,copy.height)
 if(p.strong||p.lang!=='dual')ctx.filter='grayscale(1) contrast('+ (p.strong?'190':'120')+'%)'
 ctx.drawImage(canvas,pad,pad)
 const psm=single?'7':p.block?'6':'3'
 if(p.lang==='dual'){
  const a=await runOCR(copy,'fas',psm,x=>progress(x*.5))
  const b=await runOCR(copy,'ara+fas',!a.text&&psm==='3'?'6':psm,x=>progress(.5+x*.5))
  p.ar=!a.text||!b.text?a.text||b.text:chooseText(a.text,b.text)
  p.variant=0;p.variants=[p.ar,a.text,b.text];p.score=Math.min(a.score,b.score)
 }else{
 const r=await runOCR(copy,p.lang,psm,progress)
 p.score=r.score;p.ar=r.text
 }
}
