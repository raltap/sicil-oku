import {reader} from './reading.js'
import glosses from './meanings.json' with {type:'json'}
const supplemental=glosses.map(([t,g])=>['',t,g])
export const extra=new Set(supplemental)
import data from './lexicon.json' with {type:'json'}
export const demo=[
{
title:'Borç ikrarı',url:50587,ref:'Üsküdar 56 · Hüküm 154 · Borcun ödenmesi',
ar:'محروسۀ اسکدارده ساکن اولان\nاحمد بن محمد مجلس شرعده\nحاضر اولوب ایشبو علی بن حسنه\nبش یوز آقچه دینم واردر دیو\nاقرار و اعتراف ایلدی\nطلب اوزرینه سجله قید اولندی\nشهود الحال مصطفی و حسین',
latin:'Mahrûse-i Üsküdar’da sâkin olan\nAhmed bin Mehmed meclis-i şer‘de\nhâzır olup işbu Ali bin Hasan’a\nbeş yüz akçe deynim vardır deyü\nikrâr ve i‘tirâf eyledi.\nTaleb üzerine sicile kayd olundu.\nŞuhûdü’l-hâl: Mustafa ve Hüseyin.',
modern:'Üsküdar’da oturan Mehmed oğlu Ahmed,\nmahkemeye gelerek Hasan oğlu Ali’ye\nbeş yüz akçe borcu olduğunu kabul etti.\nİstek üzerine bu beyan mahkeme defterine yazıldı.\nDuruşmada hazır bulunanlar Mustafa ve Hüseyin’di.',
chosen:'ikrâr'
},{
title:'Kefalet kaydı',url:43744,ref:'Üsküdar 1 · Hüküm 112 · Şahsa kefalet',
ar:'مجلس شرعده حاضر اولان\nعثمان بن علی اقرار ایدوب\nمحمد بن حسنه کفیل اولدم\nعند الطلب احضار ایدرم دیدی\nبو خصوص سجله قید اولندی',
latin:'Meclis-i şer‘de hâzır olan\nOsman bin Ali ikrâr edip\nMehmed bin Hasan’a kefîl oldum,\ninde’t-taleb ihzâr ederim dedi.\nBu husûs sicile kayd olundu.',
modern:'Mahkemede bulunan Ali oğlu Osman,\nHasan oğlu Mehmed’e kefil olduğunu,\nistendiğinde kendisini mahkemeye getireceğini söyledi.\nBu konu mahkeme defterine yazıldı.',chosen:'kefîl'
}]
const terms = `اقرار|ikrâr|Kabul etme, açıkça bildirme|Kişinin kendi aleyhine sonuç doğurabilecek bir olguyu mahkemede kabul etmesi.
اعتراف|i‘tirâf|kabul etme
دین|deyn|borç
دینم|deynim|borcum
دینی|deyni|borcu
دیننی|deynini|borcunu
آقچه|akçe|akçe|Osmanlı döneminde kullanılan gümüş para birimi.
قید|kayd|kayıt
سجل|sicil|mahkeme defteri
سجله|sicile|mahkeme defterine
کفیل|kefîl|kefil|Başkasının borcunu ödemeyi veya gerektiğinde o kişiyi hazır etmeyi üstlenen kimse.
محروسۀ|Mahrûse-i|korunan şehir
اسکدارده|Üsküdar’da|Üsküdar’da
ساکن|sâkin|oturan
اولان|olan|olan
احمد|Ahmed|Ahmed
محمد|Mehmed|Mehmed
بن|bin|oğlu
علی|Ali|Ali
حسنه|Hasan’a|Hasan’a
حاضر|hâzır|hazır
اولوب|olup|olup
ایشبو|işbu|bu
بش|beş|beş
یوز|yüz|yüz
واردر|vardır|vardır
دیو|deyü|diye
و|ve|ve
ایلدی|eyledi|etti
طلب|taleb|istek
اوزرینه|üzerine|üzerine
اولندی|olundu|edildi
مصطفی|Mustafa|Mustafa
حسین|Hüseyin|Hüseyin
عثمان|Osman|Osman
ایدوب|edip|edip
اولدم|oldum|oldum
احضار|ihzâr|hazır etme
ایدرم|ederim|ederim
دیدی|dedi|dedi
بو|bu|bu
خصوص|husûs|konu
مذکور|mezkûr|adı geçen
مزبور|mezbûr|adı geçen
مدعی|müddeî|davacı
حجت|hüccet|mahkeme belgesi
شهود|şuhûd|tanıklar
تاریخ|târîh|tarih
تحریر|tahrîr|yazma
محکمه|mahkeme|mahkeme
مبلغ|meblağ|tutar
ذمت|zimmet|yükümlülük
قریه|karye|köy
منزل|menzil|ev
حکم|hüküm|karar
وکیل|vekîl|temsilci
بیع|bey‘|satış
ثمن|semen|satış bedeli
فوت|fevt|ölüm
اولدی|oldu|oldu
اولنمشدر|olunmuşdur|edilmiştir
قبض|kabz|teslim alma
وقف|vakf|vakıf
مجلس|meclis-i|meclis
شرعده|şer‘de|mahkemede
حال|hâl|durum
عند|inde|sırasında
حق|hakk|hak
اداء|edâ|ödeme
محرر|muharrer|yazılı
کاتب|kâtib|yazıcı
قاضی|kādı|kadı
دعوی|da‘vâ|dava
صلح|sulh|uzlaşma
ورثه|verese|mirasçılar
املاک|emlâk|taşınmazlar
ترکه|tereke|miras bırakanın geride kalan mal varlığı
مرحوم|merhûm|vefat etmiş
طریق|tarîk|yol
قروش|guruş|kuruş
حسين|Hüseyin|Hüseyin
سليمان|Süleyman|Süleyman
عبدالله|Abdullah|Abdullah
مصطفي|Mustafa|Mustafa
نام|nâm|adlı
نامنده|nâmında|adında
نام كمسنه|nâm kimesne|adlı kişi
كمسنه|kimesne|kişi
حقنده|hakkında|hakkında
مزبوره|mezbûre|adı geçen kadın
مذكوره|mezkûre|adı geçen kadın
مزبورك|mezbûrun|adı geçenin
اولور|olur|olur
اولمق|olmak|olmak
اولنوب|olunup|yapılıp
اولسه|olsa|olsa
اولديغى|olduğu|olduğu
اولمش|olmuş|olmuş
بيان|beyân|bildirme
ايلوب|eyleyüp|yapıp
ايدوب|edüp|edip
ايده|ede|etsin
ايتدى|etti|etti
اولنمش|olunmuş|yapılmış
دهى|dahi|de
دخى|dahi|de
حضور|huzûr|ön
قتيل|katîl|öldürülen kişi
قتل|katl|öldürme
ضرب|darb|vurma
جرح|cerh|yaralama
شهادت|şehâdet|tanıklık
شاهد|şâhid|tanık
دعوا|da‘vâ|dava
محضر|mahzar|huzur
تقرير|takrîr|beyan
اثبات|isbât|kanıtlama
شهرت|şöhret|tanınmışlık
وجه|vech|biçim
مزروع|mezrû‘|ekili
طريق|tarîk|yol
محله|mahalle|mahalle
قريه|karye|köy
مدينه|medîne|şehir
ساكن|sâkin|oturan
خاصم|hâsım|karşı taraf
فتوى|fetvâ|dinî görüş
موجب|mûceb|gereği
موجبنه|mûcebine|gereğine
تاريخ|târîh|tarih
يوم|yevm|gün
سنه|sene|yıl
فى|fî|tarihinde
بنت|bint|kızı
ابن|ibn|oğlu
خان|Han|Han
آغا|Ağa|Ağa
بك|Bey|Bey
شرع|şer‘|şer‘î hukuk
اوزره|üzre|üzere
اول|ol|o
بر|bir|bir
ايكى|iki|iki
بونك|bunun|bunun
ديوب|deyüp|diyerek
ايچون|içün|için
ايله|ile|ile
كيم|kim|ki
كى|ki|ki`.split('\n').map(s=>s.split('|'))
const phrases=[
['شهود الحال','Şuhûdü’l-hâl','Duruşmada hazır bulunanlar'],
['مجلس شرعده','meclis-i şer‘de','mahkemede'],['عند الطلب','inde’t-taleb','istendiğinde'],
['مجلس شرع','meclis-i şer‘','mahkeme'],['اقرار و اعتراف ایلدی','ikrâr ve i‘tirâf eyledi','açıkça kabul etti'],
['اقرار ایلدی','ikrâr eyledi','kabul etti'],['اقرار ایدوب','ikrâr edip','kabul ederek'],['قید اولندی','kayd olundu','kaydedildi'],
['','kayd-ı sicil olundu','mahkeme defterine yazıldı'],['','kayd edildi','kaydedildi'],['','kayıt olundu','kaydedildi'],
['','deftere ketb olundu','deftere yazıldı'],['','deftere sebt olundu','deftere yazıldı'],
['','meclis-i şer‘-i şerîfde','mahkemede'],['','hâzır olup','hazır bulunarak'],['','hâzır olan','hazır bulunan'],
['','taleb üzerine','istek üzerine'],['','ihzâr ederim','hazır ederim'],['','kefîl bi’n-nefs','şahsa kefil'],
['','müddeâ aleyh','davalı'],['','vech-i tahrîr-i sicil budur ki','Kaydın yazılma nedeni şudur'],
['','tahrîren fî','yazıldığı tarih'],['','bey‘ ve teslîm eyledi','sattı ve teslim etti'],['','ahz u kabz','teslim alma'],
['','bi’t-taleb','istek üzerine'],['','fevt olan','vefat eden'],['','ber mûceb-i','gereğince']
]
export const norm=s=>s.normalize('NFKC').toLocaleLowerCase('tr').normalize('NFD').replace(/\p{M}|[’'‘ʼʻʿʾـ‌‍]/gu,'').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/ة/g,'ه').replace(/ı/g,'i').trim()
export const isAr=s=>/\p{Script=Arabic}/u.test(s)
export const split=s=>s.match(/[\p{L}\p{M}\p{N}ـ‌‍]+(?:[-’'‘ʼʻʿʾ][\p{L}\p{M}\p{N}]+)*[‘’ʿ]?|[^\p{L}\p{M}\p{N}]+/gu)||[]
export function isWord(s){return /[\p{L}\p{N}]/u.test(s)}
const index=new Map()
export const rows=[...terms,...phrases,...data.filter(r=>!r[1]?.includes("çevirisi gerekiyor")),...supplemental]
for(const row of rows){
 for(const entry of new Set(row.slice(0,2).filter(Boolean).map(norm))){
  if(!index.has(entry))index.set(entry,[])
  index.get(entry).push(row)
 }
}
export const own=new Set([...terms,...phrases])
export function lookup(s){return index.get(norm(s))||[]}
export function find(s){
 const k=norm(s)
 if(!k)return terms.slice(0,18)
 const hits=new Set(lookup(s))
 for(const r of rows){if(hits.size>=50)break
 if(norm(r[1]).startsWith(k)||norm(r[0]).startsWith(k))hits.add(r)}
 return [...hits]
}
const read=reader(norm,lookup)
export function translate(s,mode){
 if(mode==='source')return s
 if(mode==='modern'){
 s=translate(s,'latin')
 s=s.replace(/(\p{Lu}\p{Ll}+)\s+(?:bin|ibn|b\.)\s+(\p{Lu}\p{Ll}+)([’'](?:a|e|ın|in|un|ün))?/gu,(_,child,father,end)=>{
 const hard=/[aıou][^aeıioöuü]*$/iu.test(child)
 return father+' oğlu '+child+(end?'’'+(end.length===2?(/[aeıioöuü]$/iu.test(child)?'y':'')+(hard?'a':'e'):(/[aeıioöuü]$/iu.test(child)?'n':'')+(hard?'ın':'in')):'')
 }).replace(/s[âa]kin olan/giu,'oturan')
 }
 const arr=split(s)
 return arr.map((w,i)=>{
 if(!isWord(w))return w
 const ar=isAr(w)
 if(!ar && mode==='latin')return w
 for(let len=11;len>=3;len-=2){
  const segment=arr.slice(i,i+len)
  if(segment.length!==len||!segment.every((t,n)=>n%2?/^[ \t]+$/.test(t):isWord(t)))continue
  const r=lookup(segment.join('').replace(/\s+/g,' ')).find(v=>phrases.includes(v))
  if(r){arr.fill('',i+1,i+len);return mode==='latin'?r[1]:r[2]}
 }
 const options=lookup(w)
 if(!options.length)return ar?read(w):w
 if(w==='Bey'||arr[i-1]?.endsWith('['))return w
 const r=options[0]
 if(mode==='latin')return r[1]||w
 if(own.has(r))return r[2]
 if(/^\p{Lu}/u.test(w)||/adı|özel isim|türü|kimse|anlamında/i.test(r[2]))return w
 const gloss=r[2].split(' · ')[0]
 if(options.length===1&&gloss.length<=25&&!gloss.includes('(')&&!r[2].includes(' · ')&&norm(gloss)!==norm(w))return gloss
 return ar?r[1]||w:w
 }).join('')
}
export function archive(w){return 'https://kadisicilleri.org/?blm=maddesnc2&geldi=madde&trch=hkm&MetinTmz='+encodeURIComponent(w)}

