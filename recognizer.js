let worker
export async function recognizeLocal(canvas,p,progress){
 const bitmap=await createImageBitmap(canvas)
 if(!worker)worker=new Worker(new URL('./reader.worker.js',import.meta.url),{type:'module'})
 return new Promise((resolve,reject)=>{
  const fail=msg=>{worker.terminate();worker=null;reject(new Error(msg))}
  worker.onmessage=({data})=>{
   if(data.error)return fail(data.error)
   if(data.result){Object.assign(p,data.result);resolve()}
   else progress(data.progress)
  }
  worker.onerror=e=>fail(e.message)
  worker.postMessage({bitmap,base:new URL('ocr/',location.href).href,lang:p.lang,strong:p.strong,one:p.block},[bitmap])
 })
}
