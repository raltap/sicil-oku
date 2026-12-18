import {lookup,norm,rows,isAr,translate} from './engine.js'
// Approximate spelling suggestions deliberately do not change the document.
let index
function similar(w){
 const key=norm(w)
 if(key.length<3||key.length>22)return []
 if(!index){
  index=new Map()
  for(const row of rows)for(const name of [row[0],row[1]]){
   if(!name)continue
   const x=norm(name)
   if(!index.has(x))index.set(x,row)
  }
 }
 const ar=isAr(w)
 const result=[]
 for(const [name,row] of index){
  if(Math.abs(name.length-key.length)>1||isAr(name)!==ar||name===key)continue
  if(name.length===key.length){
   let delta=0
   for(let i=0;i<name.length&&delta<2;i++)if(name[i]!==key[i])delta++
   if(delta!==1)continue
  }else{
   const [x,y]=key.length>name.length?[key,name]:[name,key]
   let i=0
   while(i<y.length&&x[i]===y[i])i++
   if(x.slice(i+1)!==y.slice(i))continue
  }
  if(row[1]&&!result.some(r=>r[1]===row[1]))result.push(row)
  if(result.length>=4)break
 }
 return result
}
function crop(b){
 const image=document.querySelector('#picture')
 const c=document.createElement('canvas')
 const size=Math.max(6,b.h*image.height),w=Math.max(6,b.w*image.width)
 c.className='snippet';c.height=96;c.width=Math.round(Math.min(320,(w/size+.5)*72))
 const ctx=c.getContext('2d')
 const scale=Math.min(74/size,c.width/(w+size*.3))
 ctx.translate(c.width/2,c.height/2);ctx.scale(scale,scale);ctx.rotate(-(b.angle||0))
 ctx.drawImage(image,-(b.x+b.w/2)*image.width,-(b.y+b.h/2)*image.height)
 return c
}
export function enhance(p,ids,w){
 const root=document.querySelector('.definition')
 if(!root)return
 const box=p.boxes?.[ids?.[0]]
 if(box&&!p.chosen){
  const snippet=crop(box)
  root.querySelector('.term').after(snippet)
  if(box.score<.7){
   const mark=document.createElement('small')
   mark.textContent='Belirsiz okuma'
   root.querySelector('.term strong').after(mark)
  }
 }
 const orig=box?.word||w
 if(!lookup(w).length||box?.score<.7){
  const guesses=similar(orig)
  if(!guesses.length&&!isAr(orig))return
  if(!guesses.length)guesses.push(...similar(w))
  if(guesses.length){
   const choices=document.createElement('div');choices.className='guess'
   const caption=document.createElement('small');caption.textContent='Benzer yazımlar'
   choices.append(caption)
   const gloss=root.querySelector('p')
   const original=gloss.textContent
   for(const r of guesses){
    const b=document.createElement('button')
    b.textContent=r[1];b.title=r[2]
    b.onclick=()=>{
     const active=b.classList.contains('active')
     for(const btn of choices.querySelectorAll('button'))btn.classList.remove('active')
     if(!active)b.classList.add('active')
     gloss.textContent=active?original:[r[1],r[0],r[2]].filter(Boolean).join(' · ')
    }
    choices.append(b)
   }
   root.querySelector('.links').before(choices)
  }
 }
}
