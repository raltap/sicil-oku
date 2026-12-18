// Text line candidates from horizontal ink projections. Track the original
// coordinates so that taps remain in the same place after deskewing.
export function gray(source){
 const w=source.width,h=source.height
 const raw=source.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data
 const g=new Uint8Array(w*h)
 for(let i=0,j=0;i<raw.length;i+=4,j++)g[j]=(raw[i]*77+raw[i+1]*150+raw[i+2]*29)>>8
 return g
}
function percentile(g,percent){
 const hist=new Uint32Array(256)
 for(let i=0;i<g.length;i++)hist[g[i]]++
 let count=g.length*percent
 for(let i=0;i<256;i++)if((count-=hist[i])<=0)return i
 return 255
}
function skewOf(g,w,h,threshold){
 const stride=Math.max(1,Math.ceil(w/850)),points=[]
 for(let y=2;y<h-2;y+=stride)for(let x=Math.floor(.04*w);x<.96*w;x+=stride){
  if(g[y*w+x]<threshold)points.push(x,y)
 }
 if(points.length<80||points.length>w*h/(stride*stride)*.6)return 0
 let best=0,value=0,flat=0
 const hist=new Int32Array(Math.ceil((h+.25*w)/stride)+4)
 for(let k=-24;k<=24;k++){
  const slope=Math.tan(k*Math.PI/720)
  hist.fill(0)
  for(let i=0;i<points.length;i+=2)hist[Math.round((points[i+1]+w*.12-(points[i]-w*.5)*slope)/stride)]++
  let v=0
  for(let i=1;i<hist.length;i++)v+=(hist[i]+hist[i-1])**2
  if(k===0)flat=v
  if(v>value){value=v;best=slope}
 }
 return value>flat*1.07?best:0
}
export function lines(source,one=false){
 const w=source.width,h=source.height
 let g=gray(source)
 const bg=percentile(g,.85),ink=percentile(g,.025)
 const threshold=bg-Math.max(26,(bg-ink)*.42)
 if(bg<45||percentile(g,.001)>=threshold)return []
 if(one||w/h>=6)return [{source,x:0,y:0,w,h,slope:0}]
 const slope=skewOf(g,w,h,threshold)
 if(slope){
  const original=source
  source=new OffscreenCanvas(w,h)
  const ctx=source.getContext('2d')
  ctx.fillStyle='rgb('+bg+','+bg+','+bg+')';ctx.fillRect(0,0,w,h)
  ctx.setTransform(1,-slope,0,1,0,slope*w*.5)
  ctx.drawImage(original,0,0);ctx.resetTransform()
  g=gray(source)
 }
 const dark=new Uint32Array(h),columns=new Uint32Array(w)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[y*w+x]<threshold)columns[x]++
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(g[y*w+x]<threshold&&columns[x]<h*.74)dark[y]++
 const peak=percentile(Uint8Array.from(dark,v=>Math.min(255,Math.round(700*v/w))),.92)*w/700
 const cutoff=Math.max(2,peak*.115)
 const projection=new Float32Array(h)
 const radius=Math.max(1,Math.round(w*.0015))
 for(let y=0;y<h;y++){
  for(let i=Math.max(0,y-radius);i<=Math.min(y+radius,h-1);i++)projection[y]+=dark[i]
  projection[y]/=2*radius+1
 }
 const spans=[]
 let first=-1
 for(let y=0;y<=h;y++){
  if(projection[y]>cutoff&&projection[y]<w*.7){if(first<0)first=y}
  else if(first>=0){
   const prev=spans.at(-1)
   if(prev&&first-prev.end<Math.max(2,Math.round(w*.003)))prev.end=y
   else spans.push({start:first,end:y})
   first=-1
  }
 }
 const heights=spans.map(s=>s.end-s.start).filter(n=>n>=w*.005).sort((a,b)=>a-b)
 const typical=heights[Math.floor(heights.length*.6)]||10
 const candidates=[]
 for(const {start,end} of spans){
  if(end-start<Math.max(5,typical*.32))continue
  let y0=start
  // If letters and ascenders touch, split only at a local minimum.
  while(end-y0>2*typical&&typical>=12){
   let best=y0+Math.round(typical*.73)
   for(let k=best+1;k<y0+1.52*typical;k++)if(projection[k]<projection[best])best=k
   if(projection[best]>.55*peak)break
   candidates.push([y0,best]);y0=best
  }
  candidates.push([y0,end])
 }
 const result=[]
 for(let k=0;k<candidates.length;k++){
  const [a,b]=candidates[k]
  let left=w,right=0
  const count=new Uint16Array(w)
  for(let y=a;y<b;y++)for(let x=0;x<w;x++)if(g[y*w+x]<threshold&&columns[x]<h*.74)count[x]++
  for(let x=0;x<w;x++)if(count[x]>=Math.max(1,(b-a)*.055)){left=Math.min(left,x);right=x}
  if(right-left<(b-a)*.55)continue
  const pad=Math.round((b-a)*.14)
  const y0=Math.max(0,a-pad,k?Math.floor((candidates[k-1][1]+a)/2):0)
  const y1=Math.min(h,b+pad,k+1<candidates.length?Math.ceil((b+candidates[k+1][0])/2):h)
  const x=Math.max(0,left-pad)
  result.push({source,x,y:y0,w:Math.min(w,right+pad+1)-x,h:y1-y0,slope})
 }
 return result
}
export function pixels(rect,hand,strong=false){
 const w=Math.min(920,Math.max(20,Math.round(rect.w*(hand?60:32)/rect.h)))
 const scaled=new OffscreenCanvas(w,32)
 const ctx=scaled.getContext('2d',{willReadFrequently:true})
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(rect.source,rect.x,rect.y,rect.w,rect.h,0,0,w,32)
 const g=gray(scaled)
 const low=percentile(g,.03),high=percentile(g,.85),range=Math.max(32,high-low)
 const width=Math.ceil(w/4)*4
 const input=new Float32Array(width*32)
 for(let y=0;y<32;y++)for(let x=0;x<w;x++){
  const value=(high-g[y*w+w-1-x])/range
  input[y*width+x]=Math.min(1,Math.max(0,strong?1.5*value-.2:value))
 }
 return {input,width,w}
}
