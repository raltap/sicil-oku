// Layout analysis for multi-page photos with handwritten, slanting text.
import {gray} from './segments.js'
function smooth(values,d){
 const a=new Float32Array(values.length)
 let sum=0
 for(let i=-d;i<values.length;i++){
  sum+=(values[i+d]||0)-(values[i-d-1]||0)
  if(i>=0)a[i]=sum/(2*d+1)
 }
 return a
}
function quantile(a,q){return a.slice().sort((x,y)=>x-y)[Math.floor(q*(a.length-1))]}
function runs(a,test){
 const list=[]
 let k=-1
 for(let i=0;i<=a.length;i++){
  if(i<a.length&&test(a[i])){if(k<0)k=i}
  else if(k>=0){list.push([k,i]);k=-1}
 }
 return list
}
function inkMap(g,w,h){
 const integral=new Float64Array((w+1)*(h+1))
 for(let y=0;y<h;y++){
  let row=0
  for(let x=0;x<w;x++){
   row+=g[y*w+x]
   integral[(y+1)*(w+1)+x+1]=integral[y*(w+1)+x+1]+row
  }
 }
 const ink=new Uint8Array(w*h)
 const r=Math.max(8,Math.round(Math.min(w,h)/38))
 for(let y=0;y<h;y++){
  const top=Math.max(0,y-r),bottom=Math.min(h,y+r+1)
  for(let x=0;x<w;x++){
   const left=Math.max(0,x-r),right=Math.min(w,x+r+1)
   const avg=(integral[bottom*(w+1)+right]-integral[top*(w+1)+right]-integral[bottom*(w+1)+left]+integral[top*(w+1)+left])/((bottom-top)*(right-left))
   if(g[y*w+x]<avg-Math.max(19,avg*.16))ink[y*w+x]=1
  }
 }
 return ink
}
function project(pts,w,h,slope,from=0,to=w){
 const offset=Math.ceil(w*.45)+3
 const a=new Float32Array(h+2*offset)
 for(let i=0;i<pts.length;i+=2){
  const x=pts[i]
  if(x<from||x>=to)continue
  a[offset+Math.round(pts[i+1]-(x-w/2)*slope)]++
 }
 return a
}
function angles(pts,w,h){
 const d=Math.max(1,Math.round(w/430))
 let peak=0,slope=0
 const stride=Math.max(1,Math.floor(pts.length/65000))
 const sample=[]
 for(let k=0;k<pts.length;k+=stride*2)sample.push(pts[k],pts[k+1])
 for(let i=-80;i<=80;i++){
  const a=i*.01
  const proj=smooth(project(sample,w,h,a),d)
  let e=0
  for(let j=2*d;j<proj.length;j++){
   const b=proj[j]-(proj[j-6*d]||0)
   e+=b*b
  }
  if(e>peak){peak=e;slope=a}
 }
 return slope
}
function pitch(pts,w,h,slope){
 const low=Math.max(10,Math.round(w*.017)),high=Math.max(low*2,Math.min(Math.round(w*.116),Math.round(h*.47)))
 const score=new Float32Array(high+1)
 for(let i=0;i<5;i++){
  const a=project(pts,w,h,slope,i*w/5,(i+1)*w/5)
  const smoothA=smooth(a,Math.max(1,Math.round(w*.002)))
  const base=smooth(a,Math.round(w*.03))
  const dev=smoothA.map((v,k)=>v-base[k])
  for(let k=low;k<=high;k++){
   let s=0
   for(let n=k;n<dev.length;n++)s+=dev[n]*dev[n-k]
   score[k]+=s
  }
 }
 let best=low
 for(let k=low+1;k<=high;k++)if(score[k]>score[best])best=k
 return best
}
function findPeaks(profile,gap){
 const d=Math.max(2,Math.round(gap*.105)),s=smooth(smooth(profile,d),d)
 const threshold=Math.max(1,quantile(s.filter(x=>x>0),.85)*.19)
 const peaks=[]
 for(let j=1;j<s.length-1;j++)if(s[j]>=s[j-1]&&s[j]>s[j+1]&&s[j]>threshold)peaks.push(j)
 const picks=[]
 for(const j of peaks.sort((x,y)=>s[y]-s[x]))if(picks.every(k=>Math.abs(k-j)>.65*gap))picks.push(j)
 return picks.sort((x,y)=>x-y)
}
function track(pts,w,h,slope,gap){
 const coarse=project(pts,w,h,slope)
 const peaks=findPeaks(coarse,gap)
 const step=Math.max(8,Math.round(gap*.65))
 const paths=peaks.map(()=>[])
 for(let x=0;x<w+step;x+=step){
  const local=project(pts,w,h,slope,x-1.35*gap,x+1.35*gap)
  const a=smooth(smooth(local,Math.round(gap*.16)),Math.round(gap*.13))
  for(let n=0;n<peaks.length;n++){
   const mid=peaks[n],range=Math.round(.43*gap)
   let center=mid,highest=0
   for(let j=mid-range;j<=mid+range;j++){
    const v=a[j]*(1-.42*((mid-j)/range)**2)
    if(v>highest){highest=v;center=j}
   }
   paths[n].push(center)
  }
 }
 const zero=Math.ceil(w*.45)+3
 return paths.map(path=>{
  const centers=path.map((v,k)=>(v*2+(path[k-1]??v)+(path[k+1]??v))/4)
  return x=>{
   const t=x/step,j=Math.floor(t)
   return (centers[j]??centers.at(-1))*(1+j-t)+(centers[j+1]??centers.at(-1))*(t-j)-zero+(x-w/2)*slope
  }
 })
}
function readBlock(source,ink,X,Y,w,h){
 const pts=[]
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(ink[(y+Y)*source.width+x+X])pts.push(x,y)
 if(pts.length<50)return []
 const slope=angles(pts,w,h)
 const gap=pitch(pts,w,h,slope)
 const tracks=track(pts,w,h,slope,gap)
 const rects=[]
 for(const center of tracks){
  let left=w,right=0
  const counts=new Uint16Array(w)
  for(let j=0;j<pts.length;j+=2){
   const x=pts[j]
   if(Math.abs(pts[j+1]-center(x))<gap*.36)counts[x]++
  }
  for(let x=0;x<w;x++)if(counts[x]>=Math.max(1.5,.05*gap)){left=Math.min(x,left);right=x}
  if(right-left<gap*.95)continue
  const pad=Math.round(gap*.18)
  left=Math.max(0,left-pad);right=Math.min(w,right+pad)
  const W=right-left,H=Math.max(12,Math.round(gap*1.14))
  const cut=new OffscreenCanvas(W,H),ctx=cut.getContext('2d')
  ctx.fillStyle='#ede5d6';ctx.fillRect(0,0,W,H)
  for(let j=0;j<W;j+=2){
   const y=Math.round(center(left+j)-H*.54)
   ctx.drawImage(source,X+left+j,Y+y,2,H,j,0,2,H)
  }
  rects.push({source:cut,x:0,y:0,w:W,h:H,slope:0,locate:(a,b)=>{
   const t=center(left+a),u=center(left+b)
   return {x:X+left+a,y:Y+(t+u)/2-gap*.47,w:b-a,h:gap*.84,angle:Math.atan2(u-t,b-a)}
  }})
 }
 return rects
}
export function manuscript(source){
 const {width:w,height:h}=source
 const g=gray(source)
 const ink=inkMap(g,w,h)
 const xsum=new Uint32Array(w)
 for(let i=0;i<ink.length;i++)xsum[i%w]+=ink[i]
 const gaps=runs(xsum,n=>n<h*.005).filter(([a,b])=>a>w*.27&&b<w*.73&&b-a>=w*.005)
 const gutter=gaps.sort(([a,b],[c,d])=>(d-c)-(b-a))[0]
 const pages=gutter?[[gutter[1],w],[0,gutter[0]]]:[[0,w]]
 const result=[]
 for(const [x,end] of pages){
  const count=new Uint32Array(h)
  for(let y=0;y<h;y++)for(let k=x+Math.floor(.04*(end-x));k<end-.04*(end-x);k++)count[y]+=ink[y*w+k]
  const gaps=runs(count,n=>n<(end-x)*.03).filter(([a,b])=>a>h*.10&&b<h*.90&&b-a>Math.max(12,(end-x)*.033))
  const boundaries=[0,...gaps.map(([a,b])=>Math.round((a+b)/2)),h]
  for(let i=1;i<boundaries.length;i++){
   const y=boundaries[i-1]
   result.push(...readBlock(source,ink,x,y,end-x,boundaries[i]-y))
  }
 }
 return result
}

