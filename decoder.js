// CTC prefix search. Blank and repeated tokens have different transitions.
// Keep a representative alignment for the image hotspots, including spaces.
const add=(x,y)=>x===-Infinity?y:y===-Infinity?x:Math.max(x,y)+Math.log1p(Math.exp(-Math.abs(x-y)))
export function language(words,alphabet){
 const counts=new Map(),ends=new Map()
 for(const [word,qty] of Object.entries(words)){
  if(word.length>40||!qty)continue
  const w=' '+word+' '
  ends.set(word,qty)
  for(let i=1;i<w.length;i++)for(let k=0;k<=Math.min(i,4);k++){
   const key=w.slice(i-k,i)
   let stat=counts.get(key)
   if(!stat){stat=new Uint32Array(alphabet.length+1);counts.set(key,stat)}
   stat[alphabet.indexOf(w[i])]+=qty
   stat[alphabet.length]+=qty
  }
 }
 return (s,c)=>{
  const j=alphabet.indexOf(c)
  let prob=1/alphabet.length
  const context=' '+s
  for(let n=0;n<=Math.min(context.length,4);n++){
   const stat=counts.get(context.slice(context.length-n))
   if(!stat)break
   prob=(stat[j]+6*prob)/(stat[alphabet.length]+6)
  }
  const word=c===' '?ends.get(s.slice(s.lastIndexOf(' ')+1)):0
  return Math.log(Math.max(prob,.0001))+2.45+(word?Math.min(4.2,1.95+Math.log(word)*.42):0)
 }
}
export function decode(logits,abc,lm=null,alpha=.38,width=9){
 let beam=[{s:'',b:0,p:-Infinity,align:null,bonus:0}]
 const len=abc.length
 for(let k=0;k<logits.length;k+=len){
  let best=-Infinity
  for(let i=0;i<len;i++)best=Math.max(best,logits[k+i])
  const labels=[]
  let sum=0
  for(let i=0;i<len;i++){
   sum+=Math.exp(logits[k+i]-best)
   if(i&&logits[k+i]>=best-8)labels.push(i)
  }
  if(!labels.length){for(const b of beam){b.b=add(b.b,b.p);b.p=-Infinity}continue}
  const map=new Map()
  function update(s,isBlank,v,align,bonus){
   if(v===-Infinity)return
   let dest=map.get(s)
   if(!dest){dest={s,b:-Infinity,p:-Infinity,align,bonus,top:-Infinity};map.set(s,dest)}
   if(v>dest.top){dest.top=v;dest.align=align}
   if(isBlank)dest.b=add(dest.b,v)
   else dest.p=add(dest.p,v)
  }
  for(const item of beam){
   const {s,b,p,align,bonus}=item
   const total=add(b,p)
   update(s,true,total+logits[k]-best,align,bonus)
   for(const i of labels){
    const c=abc[i],v=logits[k+i]-best,same=s.endsWith(c)
    if(same)update(s,false,p+v,align,bonus)
    if(c===' '&&(!s||same))continue
    update(s+c,false,(same?b:total)+v,{at:k/len,prev:align,prob:Math.exp(v)/sum},bonus+(lm&&alpha?alpha*lm(s,c):0))
   }
  }
  beam=[...map.values()]
  for(const b of beam)b.rank=add(b.b,b.p)+b.bonus
  beam.sort((a,b)=>b.rank-a.rank)
  beam.length=Math.min(width,beam.length)
 }
 const winner=beam[0],spots=[]
 for(let a=winner.align;a;a=a.prev)spots.push({at:a.at,prob:a.prob})
 spots.reverse()
 const tokens=[]
 for(const match of winner.s.matchAll(/[^ ]+/g)){
  const i=match.index,j=i+match[0].length
  const points=spots.slice(i,j)
  const start=i?spots[i-1].at:Math.max(0,points[0].at-2)
  const end=j<spots.length?spots[j].at:Math.min(logits.length/len,points.at(-1).at+3)
  tokens.push({word:match[0],start,end,score:points.reduce((a,b)=>a+b.prob,0)/points.length})
 }
 return {text:winner.s.trim(),tokens}
}
