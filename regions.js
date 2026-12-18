import {norm,split,isWord,translate,isAr} from './engine.js'

// All coordinates are relative to the displayed bitmap, before zoom.
export function region(word,x0,y0,x1,y1,width,height){
 const x=Math.max(0,x0/width),y=Math.max(0,y0/height)
 return {word,x,y,w:Math.min(1,x1/width)-x,h:Math.min(1,y1/height)-y}
}
export function tesseractBoxes(data,copy,pad){
 const result=[]
 for(const block of data.blocks||[])for(const para of block.paragraphs)for(const line of para.lines){
  for(const item of line.words){
   const {x0,x1,y0,y1}=item.bbox
   if(isWord(item.text))result.push(region(item.text,x0-pad-2,y0-pad-3,x1-pad+2,y1-pad+3,copy.width-pad*2,copy.height-pad*2))
  }
 }
 return result
}
export function pdfBoxes(canvas,item,view){
 const [a,b,c,d,e,f]=item.transform
 const ctx=canvas.getContext('2d')
 const len=Math.hypot(a,b)
 if(!len||!item.width)return []
 const dirX=a/len,dirY=b/len
 const pt=(x,y)=>view.convertToViewportPoint(e+dirX*x-dirY*y,f+dirY*x+dirX*y)
 ctx.font='48px serif'
 const factor=item.width/Math.max(1,ctx.measureText(item.str).width)
 const result=[]
 for(const m of item.str.matchAll(/\S+/gu)){
  const left=ctx.measureText(item.str.slice(0,m.index)).width*factor
  const w=ctx.measureText(m[0]).width*factor
  const x=item.dir==='rtl'?item.width-left-w:left
  const u=pt(x,-item.height*.2),v=pt(x+w,item.height*.85)
  if(isWord(m[0]))result.push(region(m[0],Math.min(u[0],v[0]),Math.min(u[1],v[1]),Math.max(u[0],v[0]),Math.max(u[1],v[1]),canvas.width,canvas.height))
 }
 return result
}
export function rotateBoxes(list=[]){return list.map(b=>({...b,x:1-b.y-b.h,y:b.x,w:b.h,h:b.w,angle:b.angle?-b.angle:0}))}
export function mapWords(p,mode){
 const targets=[...document.querySelectorAll('#text .word')]
 const boxes=p.boxes||[]
 const bound=new Map()
 const attach=(i,j)=>{
  if(!targets[i]||!boxes[j])return
  if(!bound.has(i))bound.set(i,[])
  bound.get(i).push(j)
 }
 if(mode==='modern'){
  // Only link exact, unique equivalents. A paraphrase can reorder or merge several words.
  const matches=new Map()
  boxes.forEach(({word},j)=>{
   const form=norm(translate(word,'modern'))
   matches.set(form,matches.has(form)?-1:j)
  })
  targets.forEach((t,i)=>attach(i,matches.get(norm(t.textContent))))
 }else{
  let i=0
  for(let j=0;j<boxes.length;j++){
   const b=boxes[j]
   if(mode==='latin'&&b.demoIndex!=null){attach(b.demoIndex,j);continue}
   if(i>=targets.length)break
   const raw=split(b.word).filter(isWord)
   if(!raw.length)continue
   // A phrase like شهود الحال maps two Arabic words to one Latin token.
   let merged=0
   if(mode==='latin'&&isAr(b.word)){
    for(let k=2;k<=Math.min(5,boxes.length-j);k++){
     const value=translate(boxes.slice(j,j+k).map(q=>q.word).join(' '),'latin')
     if(norm(value)===norm(targets[i].textContent)){merged=k;break}
    }
   }
   if(merged){
    for(let k=0;k<merged;k++)attach(i,j+k)
    j+=merged-1;i++;continue
   }
   const word=mode==='latin'?translate(b.word,'latin'):b.word
   const pieces=split(word).filter(isWord)
   for(const piece of pieces){
    if(norm(targets[i]?.textContent||'')!==norm(piece)){
     const nearby=targets.slice(i,i+3).findIndex(t=>norm(t.textContent)===norm(piece))
     if(nearby<0&&boxes.length!==targets.length)continue
     i+=Math.max(0,nearby)
    }
    attach(i++,j)
   }
  }
 }
 return {bound,targets}
}
export function renderRegions(p,mode,choose){
 const layer=document.getElementById('hits')
 layer.replaceChildren()
 const {bound,targets}=mapWords(p,mode)
 const indices=new Map()
 targets.forEach((t,i)=>{
  const boxIds=bound.get(i)||[]
  for(const j of boxIds)indices.set(j,i)
  t.onmouseenter=()=>highlight(t,true)
  t.onmouseleave=()=>highlight(null,true)
  t.regions=boxIds
  if(boxIds.some(id=>p.boxes[id].score<.7))t.classList.add('tentative')
 })
 for(const [j,b] of (p.boxes||[]).entries()){
  const el=document.createElement('button')
  el.type='button';el.className='hit'
  el.style.cssText='left:'+100*b.x+'%;top:'+100*b.y+'%;width:'+100*b.w+'%;height:'+100*b.h+'%'
  const t=targets[indices.get(j)]
  if(b.angle)el.style.transform='rotate('+b.angle+'rad) scaleX('+1/Math.cos(b.angle)+')'
  el.title=t?.textContent||b.word
  el.setAttribute('aria-label','Belgedeki kelime '+el.title)
  el.onclick=()=>choose(t,b,j)
  el.onmouseenter=()=>t?.classList.add('preview')
  el.onmouseleave=()=>t?.classList.remove('preview')
  layer.append(el)
 }
 highlight(document.querySelector('.word.selected'))
}
export function highlight(t,preview=false,reveal=false){
 const token=preview?'preview':'chosen'
 for(const el of document.querySelectorAll('#hits .'+token))el.classList.remove(token)
 for(const i of t?.regions||[]){
  const el=document.getElementById('hits').children[i]
  if(!el)continue
  el.classList.add(token)
  if(reveal){
   const stage=document.getElementById('stage'),a=stage.getBoundingClientRect(),b=el.getBoundingClientRect()
   if(b.top<a.top||b.left<a.left||b.bottom>a.bottom||b.right>a.right)stage.scrollBy({left:b.x-a.x+(b.width-a.width)/2,top:b.y-a.y+(b.height-a.height)/2,behavior:'smooth'})
  }
 }
}
