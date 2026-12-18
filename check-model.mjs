import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME})
try{
const page=await browser.newPage({viewport:{width:1440,height:910}})
page.on('pageerror',e=>console.error(e))
page.on('console',m=>console.log(m.type(),m.text().slice(0,300)))
page.on('response',r=>{if(r.status()>=400||r.url().includes('/ocr/'))console.log(r.status(),r.url())})
page.on('requestfailed',r=>console.log(r.url(),r.failure()))
await page.goto(process.argv[2]||'http://127.0.0.1:4874/',{waitUntil:'networkidle'})
for(const name of ['case750','case116','akis-page','hand1-page']){
 await page.click('#upload')
 await page.setInputFiles('#files','bench/'+name+'.png')
 await page.click('#go')
 await page.waitForFunction(()=>!document.getElementById('download').disabled&&!document.getElementById('examples').hidden,null,{timeout:90000})
 console.log(name,await page.locator('#notice').innerText(),(await page.locator('#text').innerText()).slice(0,240),await page.locator('.hit').count())
 const t=page.locator('.hit').first()
 await page.screenshot({path:'bench/'+name+'-out.png'})
 if(await t.count())await t.click({timeout:4000})
 assert.match(await page.locator('#notice').innerText(),/SicilOku · (El yazısı|Matbu)/)
 assert((await page.locator('.hit.chosen').count())>0)
}
console.log('ok')
}finally{await browser.close()}
