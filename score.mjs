import {decode,language} from './decoder.js'
import fs from 'node:fs'
const hand=process.argv.includes('--hand'),part=process.argv.includes('--test')?'test':'val'
const prefix=hand?'hand':'sicil'
const read=p=>JSON.parse(fs.readFileSync(p+'.json'))
const abc=read('model/'+(hand?'hand':'alphabet'))
const lm=language(read('model/'+prefix+'-words'),abc)
const scores=fs.readFileSync('bench/'+prefix+part+'.bin')
const array=new Float32Array(scores.buffer,scores.byteOffset,scores.byteLength/4)
const refs=read('bench/'+prefix+part+'-offset')
function norm(s){return hand?s.replaceAll(' ',''):s.normalize('NFD').replaceAll('ı','i').replace(/[^\p{L}\p{N}]/gu,'')}
function dist(a,b){
 let prev=Array.from({length:b.length+1},(_,i)=>i)
 for(const c of a){const next=[prev[0]+1]
 for(let j=0;j<b.length;j++)next.push(Math.min(prev[j]+(c===b[j]?0:1),prev[j+1]+1,next[j]+1))
 prev=next}
 return prev[b.length]
}
function report(out){
 let e=0,n=0,d=0,t=0,match=0
 for(const [id,s,p] of out){
  e+=dist(norm(s),norm(p));n+=norm(s).length;d+=dist(s,p);t+=s.length
  if(norm(s)===norm(p))match++
 }
 return {rows:out.length,e,n,rate:+(100*e/n).toFixed(3),all:+(100*d/t).toFixed(3),match}
}
const alphas=process.argv.filter(x=>/^\d/.test(x)).map(Number)
for(const alpha of alphas.length?alphas:[0,.15,.3,.45,.6]){
 let offset=0
 const out=refs.map(([id,s,length])=>{
  const {text}=decode(array.subarray(offset,offset+length),abc,lm,alpha)
  offset+=length
  return [id,s,text]
 })
 console.log(alpha,report(out))
 if(part==='test'&&!hand)console.log('original',report(out.filter(([id])=>id%3000<50)),'additional',report(out.filter(([id])=>id%3000>=50)))
 fs.writeFileSync('bench/'+prefix+part+'-'+alpha+'.json',JSON.stringify(out))
}
