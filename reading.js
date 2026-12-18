import supplemental from './readings.json' with {type:'json'}
import forms from './forms.json' with {type:'json'}
const chars={'ء':'','ا':'a','آ':'â','ب':'b','پ':'p','ت':'t','ث':'s','ج':'c','چ':'ç','ح':'h','خ':'h','د':'d','ذ':'z','ر':'r','ز':'z','ژ':'j','س':'s','ش':'ş','ص':'s','ض':'z','ط':'t','ظ':'z','ع':'a','غ':'ğ','ف':'f','ق':'k','ک':'k','گ':'g','ڭ':'n','ل':'l','م':'m','ن':'n','و':'u','ه':'e','ی':'i','ە':'e','ۀ':'e','ں':'n','أ':'a','ئ':'y','ؤ':'u','ة':'e'}
const suffixes=[['لرندن','lerinden'],['لرینه','lerine'],['لری','leri'],['لر','ler'],['دن','den'],['ده','de'],['در','dir'],['نی','ni'],['نه','ne'],['نك','nin'],['ی','i']]
export function reader(norm,lookup){
 const map=new Map(Object.entries(forms).map(([key,val])=>[norm(key),val]))
 const known=k=>lookup(k)[0]?.[1]||map.get(k)||supplemental[k]
 return function read(w){
  const key=norm(w)
  if(known(key))return known(key)
  for(const [a,b] of suffixes){
   const root=key.slice(0,-a.length)
   if(root.length<2||!key.endsWith(norm(a)))continue
   const base=known(root)
   if(base){
    const hard=/[aıouâ][^aeıioöuüâ]*$/i.test(base)
    return '['+base+(hard?b.replaceAll('e','a').replaceAll('i','ı'):b)+']'
   }
  }
  return '['+[...key].map(c=>chars[c]??c).join('')+']'
 }
}
