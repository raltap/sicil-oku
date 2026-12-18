import '@fontsource-variable/dm-sans'
import '@fontsource-variable/source-serif-4'
import '@fontsource/amiri/arabic-400.css'
import './style.css'
import {enhance} from './gloss.js'
import {renderRegions,highlight,rotateBoxes} from './regions.js'
import {createIcons,BookOpen,Landmark,CircleHelp,Upload,Download,Scan,Plus,Minus,RotateCw,Maximize,ChevronLeft,ChevronRight,Copy,ShieldCheck,ArrowUpRight,X,Files,ScanText,BookOpenText,Search,FileUp,LoaderCircle,MousePointerClick} from 'lucide'
import {extra,demo,split,isWord,lookup,find,translate,own,archive,rows,isAr} from './engine.js'
import {openPDF,recognize,raster,specimen} from './viewer.js'
const $=id=>document.getElementById(id),dlg=document.querySelector('dialog')
const icons=()=>createIcons({icons:{BookOpen,Landmark,CircleHelp,Upload,Download,Scan,Plus,Minus,RotateCw,Maximize,ChevronLeft,ChevronRight,Copy,ShieldCheck,ArrowUpRight,X,Files,ScanText,BookOpenText,Search,FileUp,LoaderCircle,MousePointerClick}})
const icon=n=>'<i data-lucide="'+n+'"></i>'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const link=(url,txt)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(txt)+icon('arrow-up-right')+'</a>'
let pages=demo,index=0,mode='latin',zoom=1,timer,active=false,display=0
const current=()=>pages[index], sample=()=>pages===demo
function toast(msg){$('toast').textContent=msg;$('toast').className='show';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',3800)}
function modal(title,html){
 dlg.querySelector('h2').textContent=title;$('content').innerHTML=html;icons();dlg.showModal()
}
$('close').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg&&e.clientX<dlg.getBoundingClientRect().left)dlg.close()}
function searchBox(word=''){
 modal('Osmanlıca sözlük','<input id="query" placeholder="Kelime veya Osmanlıca yazım ara…" dir="auto" autocomplete="off"><div id="results"></div>')
 const q=$('query');q.value=word;q.focus()
 q.oninput=()=>{const items=find(q.value);$('results').innerHTML=items.map(r=>'<div class="entry"><bdi>'+esc(r[1])+'</bdi> <em>'+esc(r[0])+'</em><p>'+esc(r[2])+'</p>'+link(archive(r[1]||r[0]),'İSAM’da ara')+'</div>').join('')||'<p>Yerel sözlükte bulunamadı.</p>'+link(archive(q.value),'İSAM’da ara');icons()};q.oninput()
}
$('dict').onclick=()=>searchBox()
$('refs').onclick=()=>{modal('İSAM kaynakları','<p>İstanbul Kadı Sicilleri’nde terimin farklı hükümlerde nasıl geçtiğini inceleyin. Arama yaptığınızda yalnızca arama ifadesi İSAM’a gider.</p><form id="search"><input required placeholder="Örn. kefil" aria-label="İSAM araması"><button class="primary">Ara</button></form><h3>Benzer konulu hükümler</h3>'+demo.map(d=>'<p>'+link('https://kadisicilleri.org/?blm=ayrmetin&idno='+d.url,d.ref)+'</p>').join('')+'<small>Örnekler eğitim amacıyla oluşturuldu. Bu kayıtların kopyası değildir.</small><p>'+link('https://kadisicilleri.org/','İstanbul Kadı Sicilleri')+'</p>')
 $('search').onsubmit=e=>{e.preventDefault();window.open(archive(e.target.querySelector('input').value),'_blank','noopener,noreferrer')}}
$('help').onclick=()=>modal('Nasıl çalışır?','<h3>1. Belgenizi seçin</h3><p>Bir veya daha fazla fotoğraf ya da PDF yükleyin. Çift sayfa veya eğik satırlar için Kadı sicili modunu seçin. Her sayfa sırayla işlenir. Metin katmanı olan PDF’lerde doğrudan yazı alınır.</p><h3>2. Okumayı inceleyin</h3><p>Matbu modeli doğrudan Latin harfleriyle okur. El yazısı modeli önce Arap harflerini tanır. Bu durumda Asıl yazı sekmesinde tanıdığı metni görebilirsiniz. Günümüz Türkçesi sekmesi bilinen kelimeleri ve kalıpları sadeleştirir. El yazısında ciddi hatalar olabilir. Köşeli ayraçlar yaklaşık harf karşılıklarını gösterir.</p><h3>3. Fotoğrafta veya metinde bir kelimeye tıklayın</h3><p>Vurgulanan yer yaklaşık kelime konumudur. Sözlük anlamını okuyun veya İSAM’da arayın. Sonuçları bilgisayara indirmek için Dışa aktar düğmesini kullanın. Sayfa kapanınca belgeler silinir.</p>')
$('about').onclick=()=>modal('Yöntem ve kaynaklar','<p>SicilOku, AKİS satırlarıyla eğitilen matbu modelini veya OpenITI MAKHZAN satırlarıyla eğitilen el yazısı modelini seçer. Her ikisi de cihazda çalışır. El yazısı modeli çoğunlukla nesih örnekleri gördü. Rik‘a ve karmaşık sicillerde hata oranı yüksek olabilir. Alternatif tanıma için Tesseract kullanılır.</p><p>Çeviri yazı ve sadeleştirme için '+rows.length.toLocaleString('tr')+' sözlük maddesi ve kalıp kullanılır. Üretken yapay zekâ kullanılmaz. Bağlama uygun çeviri ve doğruluk garantisi yoktur.</p><p>Örnek belgeler ve sadeleştirmeleri temsilîdir. İSAM bağlantıları karşılaştırma içindir.</p>'+link('./kaynaklar.txt','Kaynaklar ve lisanslar')+'<p>'+link('https://kaikki.org/trwiktionary/Osmanlı%20Türkçesi/','Vikisözlük / Kaikki · CC BY-SA 4.0')+'</p>')
function definition(w,ids){
 document.body.classList.toggle('hasTerm',!!w)
 const choices=document.querySelector('.selected.unknown')?[]:lookup(w),r=choices[0]
 $('meaning').innerHTML=w?'<div class="definition"><div class="term">'+icon('book-open-text')+'<strong dir="auto">'+esc(r?.[1]||w)+'</strong><em>'+esc(r?.[0])+'</em><button id="clear" title="Kapat">'+icon('x')+'</button></div><p>'+esc(r?.[3]||r?.[2]||'Yerel sözlükte birebir karşılığı bulunamadı.')+'</p><div class="links">'+link(archive(r?.[1]||w),'İSAM’da ara')+(choices.length>1||!r?'<button id="all">Sözlüğe bak</button>':'')+(r&&extra.has(r)?link('https://huggingface.co/datasets/TurkOpenDataOrg/Ottoman2Turkish_dictionary','Sözlük kaynağı'):r&&!own.has(r)?link('https://tr.wiktionary.org/wiki/'+encodeURIComponent(r[0]||r[1]),'Vikisözlük'):'')+'</div></div>':'<div class="hint">'+icon('mouse-pointer-click')+'Fotoğrafta veya metinde bir kelimeye dokunun.</div>'
 if(w&&ids)enhance(current(),ids,w)
 if($('clear'))$('clear').onclick=()=>{definition('');highlight(null);document.querySelector('.selected')?.classList.remove('selected')}
 if($('all'))$('all').onclick=()=>searchBox(w)
 icons()
}
const output=(p,m)=>m==='source'?p.ar:p[m]??translate(p.ar||'',m)
function reading(){
 const p=current()
 const print=p.network==='sicil'
 document.querySelector('[data-mode="source"]').hidden=print
 if(print&&mode==='source')mode='latin'
 for(const el of document.querySelectorAll('[data-mode]'))el.classList.toggle('on',el.dataset.mode===mode)
 $('notice').textContent=sample()?'':p.error||(!p.done?p.status||'Sırada…':(p.direct?'PDF metni':p.score<55?'Düşük tanıma güveni':'Otomatik okuma')+' · '+(mode==='modern'?'Sözlük taslağı, cümle çevirisi eksik olabilir.':'Köşeli ayraçlar tahminleri gösterir. El yazısı güvenilir değil.'))
 if(p.network&&p.done&&!p.error)$('notice').textContent='SicilOku · '+(p.lang==='ledger'?'Kadı sicili':print?'Matbu':'El yazısı')+' · '+(mode==='modern'?'Sözlük taslağı. Aslıyla karşılaştırın.':'Noktalı alt çizgi belirsiz okumayı gösterir.')
 if(p.fallback&&p.done)$('notice').textContent='SicilOku açılamadı. Alternatif OCR kullanıldı.'
 $('again').hidden=sample()||!p.done
 if(p.variants&&p.done){
 const select=document.createElement('select')
 select.setAttribute('aria-label','Okuma önerileri')
 const labels=['Birleşik okuma','1. okuma','2. okuma']
 p.variants.forEach((v,i)=>{const opt=new Option(labels[i],i);opt.disabled=!v;select.add(opt)})
 select.value=p.variant
 select.onchange=()=>{p.variant=Number(select.value);p.ar=p.variants[p.variant];p.boxes=p.boxVariants[p.variant];reading()}
 $('notice').prepend(select)
 }
 $('download').disabled=!sample()&&pages.some(q=>!q.done)
 $('copy').disabled=!p.ar
 const body=$('text');body.scrollTop=0;$('hits').replaceChildren()
 if(!p.ar){
 body.innerHTML='<div class="empty">'+icon(p.done?'scan-text':'loader-circle')+(p.done?'Okunabilir metin bulunamadı. Farklı bir dil veya kontrast ile tekrar deneyin.':'Belge hazırlanıyor…')+'</div>';definition('');return
 }
 let selected=''
 body.innerHTML=output(p,mode).split('\n').map((line,n)=>'<div class="line"><small>'+String(n+1).padStart(2,'0')+'</small><div dir="auto">'+split(line).map(w=>{
 if(!isWord(w))return esc(w)
 const on=!selected&&w===p.chosen&&mode==='latin'
 if(on)selected=w
 return '<button class="word '+(on?'selected':line.includes('['+w+']')?'unknown':'')+'">'+esc(w)+'</button>'
 }).join('')+'</div></div>').join('')
 definition(selected)
 bindRegions()
}
function bindRegions(){
 const p=current()
 renderRegions(p,mode,(t,b,j)=>{
  if(!t||mode==='modern'){
   mode='latin';reading()
   t=[...document.querySelectorAll('.word')].find(w=>w.regions?.includes(j))
  }
  if(t)selectWord(t,true)
  else{
   document.querySelector('.word.selected')?.classList.remove('selected')
   highlight({regions:[j]});definition(translate(b.word,'latin'),[j])
  }
  if(innerWidth<891&&!document.querySelector('.wide'))$('meaning').scrollIntoView({behavior:'smooth',block:'nearest'})
 })
}
function selectWord(t,fromPage){
 document.querySelector('.word.selected')?.classList.remove('selected')
 t.classList.add('selected');definition(t.textContent,t.regions);highlight(t,false,!fromPage)
 if(fromPage){
  const box=$('text'),a=t.getBoundingClientRect(),b=box.getBoundingClientRect()
  if(a.top<b.top||a.bottom>b.bottom)box.scrollBy({top:a.top-b.top-b.height/2,behavior:'smooth'})
 }
}
$('text').onclick=e=>{if(e.target.matches('.word'))selectWord(e.target,false)}
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;reading()}}
function fit(z){
 zoom=Math.min(5,Math.max(.5,z));$('percent').textContent=Math.round(zoom*100)+'%'
 const stage=$('stage'),pic=$('picture'),mat=$('mat')
 const size=Math.min((stage.clientWidth-38)/pic.width,(stage.clientHeight-36)/pic.height)*zoom
 $('sheet').style.width=pic.width*size+'px';mat.style.width=Math.max(stage.clientWidth,pic.width*size+38)+'px';mat.style.height=Math.max(stage.clientHeight,pic.height*size+36)+'px'
}
new ResizeObserver(()=>fit(zoom)).observe($('stage'))
$('minus').onclick=()=>fit(zoom-.25);$('plus').onclick=()=>fit(zoom+.25);$('percent').onclick=()=>fit(1)
$('expand').onclick=()=>{document.querySelector('.viewer').classList.toggle('wide');if(document.querySelector('.wide'))$('clear')?.click()}
window.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelector('.viewer').classList.remove('wide')})
function draw(c){const pic=$('picture');pic.width=c.width;pic.height=c.height;pic.getContext('2d').drawImage(c,0,0);fit(1)}
async function show(i){
 index=i;const p=current(),id=++display
 $('name').innerHTML=sample()?'<span class="badge">Örnek belge</span> '+esc(p.title)+' <span class="faint">·</span> Temsilî sicil kaydı':esc(p.file.name)+(p.pdf?' · s. '+p.n:'')
 $('sheet').className=sample()?'paper':''
 $('kind').textContent=sample()?'Örnek':'Sayfa';$('pages').value=i;$('total').textContent='/ '+pages.length
 $('prev').disabled=!i;$('next').disabled=i===pages.length-1;$('examples').hidden=sample()
 $('picture').width=1;reading()
 try{
 if(sample()){const c=document.createElement('canvas');await specimen(c,p.ar);if(id===display){p.boxes=c.boxes;draw(c);bindRegions()}}
 else if(p.done){const c=await raster(p);if(id===display){draw(c);bindRegions()}}
 else if(p.canvas)draw(p.canvas)
 }catch{toast('Önizleme açılamadı.')}
}
function reset(items){
 const previous=pages;pages=items
 for(const pdf of new Set(previous.map(p=>p.pdf).filter(Boolean)))pdf.loadingTask.destroy()
 $('pages').innerHTML=items.map((p,i)=>'<option value="'+i+'">'+(i+1)+'</option>').join('')
 mode='latin';show(0)
}
$('prev').onclick=()=>show(index-1);$('next').onclick=()=>show(index+1);$('pages').onchange=e=>show(+e.target.value)
$('examples').onclick=()=>{if(!active)reset(demo);else toast('İşlemin bitmesini bekleyin.')}
async function processPages(items){
 active=true
 for(const p of items){
 try{
 p.status='Sayfa hazırlanıyor…';if(p===current())reading()
 p.canvas=await raster(p)
 if(p===current())draw(p.canvas)
 if(!p.direct){
 p.status='Harf tanıma hazırlanıyor…';if(p===current())reading()
 await recognize(p.canvas,p,x=>{p.status='Yazı tanınıyor · %'+Math.round(x*100);if(p===current())$('notice').textContent=p.status})
 }
 if(!p.ar)p.error='Yazı algılanamadı.'
 }catch(e){console.warn(e);p.error=e.message?.startsWith('Satır bulunamadı')?e.message:'Belge okunamadı. Dosya biçimini ve bağlantınızı kontrol edin.'}
 delete p.canvas;p.done=true;if(p===current())reading()
 }
 active=false;$('download').disabled=false;if($('toast').textContent==='Belgeler açılıyor…')$('toast').className=''
}
function choose(dropped){
 if(active)return toast('Mevcut belgeler okunuyor.')
 modal('Belge yükle','<button class="dropzone" id="pick">'+icon('file-up')+'<strong>Dosya seçin veya sürükleyin</strong>Fotoğraf ve PDF · Çoklu seçim</button><p id="chosen"></p>'+settings()+'<p class="muted">Çift sayfa ve eğik yazılar için Kadı sicili modunu seçin. SicilOku tarayıcınızda çalışır. İlk kullanımda model indirilir. El yazısı okuması deneyseldir. Özel adları ve sayıları aslıyla kontrol edin. Yeni yükleme mevcut çalışmanın yerini alır.</p><button class="primary full" id="go" disabled>Okumayı başlat</button>')
 const set=list=>{$('chosen').textContent=list.length+' dosya seçildi';$('go').disabled=!list.length;$('go').onclick=()=>load(list,$('lang').value,$('strong').checked,$('block').checked)}
 $('pick').onclick=()=>$('files').click();$('files').value=''
 $('files').onchange=e=>{if(e.target.files.length)set([...e.target.files])}
 if(dropped)set(dropped)
}
function settings(){return '<label>Yazı türü<select id="lang"><option value="auto">Osmanlıca · Otomatik seç</option><option value="ledger">Kadı sicili · Eğik satırlar ve çift sayfa</option><option value="hand">SicilOku · El yazısı (nesih)</option><option value="sicil">SicilOku · Matbu</option><option value="dual">Alternatif OCR · İki okumayı karşılaştır</option><option value="fas">Osmanlıca · Hızlı</option><option value="tur">Türkçe · Latin harfli</option><option value="ara">Arapça</option><option value="ara+fas">Arapça + Farsça</option></select></label><label><input type="checkbox" id="strong"> Kontrastı artır</label><label><input type="checkbox" id="block"> Tek satır veya tek blok olarak oku</label>'}
async function load(files,lang,strong,block){
 dlg.close();active=true;const items=[]
 toast('Belgeler açılıyor…')
 for(const file of files){
 const init={file,angle:0,lang,strong,block}
 if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){
 try{const pdf=await openPDF(file);for(let n=1;n<=pdf.numPages;n++)items.push({...init,pdf,n})}catch(e){console.warn(e);toast('PDF açılamadı. Şifreli veya bozuk olabilir.')}
 }else if(file.type.startsWith('image/'))items.push(init)
 }
 if(!items.length){toast('Desteklenen resim veya PDF bulunamadı.');active=false;return}
 reset(items);processPages(items)
}
$('upload').onclick=()=>choose()
$('again').onclick=()=>{
 if(active)return toast('Diğer sayfalar hâlâ okunuyor.')
 const p=current()
 modal('Sayfayı tekrar oku',settings()+'<button id="retry" class="primary full">Yeniden tanı</button>')
 $('lang').value=p.lang;$('strong').checked=p.strong;$('block').checked=p.block
 $('retry').onclick=()=>{Object.assign(p,{ar:'',latin:null,boxes:[],network:null,fallback:false,variants:null,boxVariants:null,done:false,direct:false,force:true,error:'',lang:$('lang').value,strong:$('strong').checked,block:$('block').checked});dlg.close();processPages([p])}
}
$('rotate').onclick=()=>{
 const p=current()
 if(!sample()&&!p.done)return toast('Sayfa henüz hazırlanıyor.')
 if(!sample()){p.angle=(p.angle+90)%360;p.boxes=rotateBoxes(p.boxes);if(p.boxVariants)p.boxVariants=p.boxVariants.map(rotateBoxes);show(index);toast('Döndürülmüş belge için Tekrar oku seçeneğini kullanın.');return}
 const pic=$('picture'),c=document.createElement('canvas');c.width=pic.height;c.height=pic.width;const ctx=c.getContext('2d');ctx.translate(c.width,0);ctx.rotate(Math.PI/2);ctx.drawImage(pic,0,0);draw(c);p.boxes=rotateBoxes(p.boxes);bindRegions()
}
window.ondragover=e=>{e.preventDefault();if(!dlg.open)$('drop').style.display='grid'}
window.ondragleave=e=>{if(!e.relatedTarget)$('drop').style.display='none'}
window.ondrop=e=>{e.preventDefault();$('drop').style.display='none';if(dlg.open)dlg.close();choose([...e.dataTransfer.files])}
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(output(current(),mode));toast('Metin kopyalandı.')}catch{toast('Tarayıcınız kopyalamaya izin vermedi.')}}
$('download').onclick=()=>{
 const txt=pages.map((p,i)=>[sample()?'Temsilî eğitim örneği · '+p.title:p.file.name+' · '+(i+1),p.error||'',...(p.network==='sicil'?[]:['Asıl yazı',p.ar]),'Çeviri yazı',output(p,'latin'),'Günümüz Türkçesi',output(p,'modern')].join('\n\n')).join('\n\n————\n\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeffSicilOku · Kontrol gerektiren taslak\n\n',txt],{type:'text/plain;charset=utf-8'}));a.download='SicilOku.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
reset(demo)


