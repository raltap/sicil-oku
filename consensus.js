import {translate,split,isWord,lookup,own,norm} from './engine.js'
function value(s){
 return split(s).filter(isWord).reduce((sum,w)=>{
  const t=translate(w,'latin')
  const r=lookup(w)[0]
  const n=norm(w).length
  return sum+(t.startsWith('[')?-.18*n:r&&own.has(r)?n*1.7:r?n:n*.82)
 },0)
}
export function chooseText(a,b){
 const x=a.trim().split(/\n+/),y=b.trim().split(/\n+/)
 if(x.length!==y.length)return value(a)>=value(b)?a:b
 return x.map((line,i)=>{
  const other=y[i],s=line.trim().split(/\s+/),t=other.trim().split(/\s+/)
  if(s.length===t.length&&s.every((w,k)=>Math.abs(w.length-t[k].length)<3))
   return s.map((w,k)=>value(w)>=value(t[k])?w:t[k]).join(' ')
  return value(line)>=value(other)?line:other
 }).join('\n')
}
