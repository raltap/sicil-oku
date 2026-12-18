import fs from 'node:fs'
const dir='public/'
fs.mkdirSync(dir+'ocr',{recursive:true})
function copy(from,to){const src='node_modules/'+from;if(fs.statSync(src).isDirectory()){for(const f of fs.readdirSync(src))copy(from+'/'+f,to+'/'+f)}else{fs.mkdirSync(dir+to.split('/').slice(0,-1).join('/'),{recursive:true});fs.writeFileSync(dir+to,fs.readFileSync(src))}}
for(const code of ['ara','tur','fas'])copy('@tesseract.js-data/'+code+'/4.0.0_best_int/'+code+'.traineddata.gz','ocr/'+code+'.traineddata.gz')
copy('tesseract.js/dist/worker.min.js','ocr/worker.min.js')
copy('tesseract.js-core/tesseract-core-lstm.wasm.js','ocr/core.js')
for(const path of ['wasm','standard_fonts','cmaps','iccs'])copy('pdfjs-dist/'+path,path)
for(const pkg of ['pdfjs-dist','tesseract.js','tesseract.js-core','lucide','@fontsource/amiri','@fontsource-variable/dm-sans','@fontsource-variable/source-serif-4']){
 const f=fs.readdirSync('node_modules/'+pkg).find(x=>/^license/i.test(x))
 if(f)copy(pkg+'/'+f,'licenses/'+pkg.split('/').pop()+'.txt')
}
fs.writeFileSync(dir+'kaynaklar.txt',fs.readFileSync('NOTLAR.md'))



copy('onnxruntime-web/dist/ort-wasm-simd-threaded.wasm','ocr/ort-wasm-simd-threaded.wasm')
copy('onnxruntime-web/dist/ort-wasm-simd-threaded.mjs','ocr/ort-wasm-simd-threaded.mjs')
for(const f of fs.readdirSync('model'))fs.writeFileSync(dir+'ocr/'+f,fs.readFileSync('model/'+f))
for(const f of fs.readdirSync('attribution'))fs.writeFileSync(dir+'licenses/'+f,fs.readFileSync('attribution/'+f))
