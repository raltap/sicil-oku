import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
fs.mkdirSync('bench',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME})
try{
const page=await browser.newPage({viewport:{width:1380,height:880}})
const errors=[];page.on('pageerror',e=>{errors.push(e);console.error(e)});page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,200))})
page.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url())})
await page.goto(process.argv[2]||'http://127.0.0.1:4873/',{waitUntil:'networkidle'})
await page.waitForSelector('.word')
await page.screenshot({path:'bench/desk.png'})
await page.getByText('deynim',{exact:true}).click()
assert.match(await page.locator('#meaning').innerText(),/borcum/)
await page.locator('#next').click()
await page.locator('[data-mode=modern]').click()
assert.match(await page.locator('#text').innerText(),/kefil/)
await page.setViewportSize({width:390,height:844})
await page.screenshot({path:'bench/mobile.png',fullPage:true})
assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
await page.setViewportSize({width:1380,height:880})
const make=await browser.newPage()
await make.setContent('<body style="font:48px Georgia;line-height:2;padding:40px">Ahmed bin Mehmed<br>Taleb üzerine sicile kayd olundu.<br>Ali ve Hasan.</body>')
await make.pdf({path:'bench/read.pdf'})
await make.screenshot({path:'bench/type.png',clip:{x:0,y:0,width:1050,height:420}})
async function upload(list,lang){
 await page.click('#upload');await page.setInputFiles('#files',list);await page.selectOption('#lang',lang);await page.click('#go')
 await page.waitForFunction(()=>!document.getElementById('download').disabled&&!document.getElementById('examples').hidden,null,{timeout:90000})
 console.log(await page.locator('#notice').innerText(),await page.locator('#text').innerText())
}
await upload(['bench/type.png','bench/read.pdf'],'tur')
assert.match(await page.locator('#text').innerText(),/Ahmed/)
await page.click('#next')
assert.match(await page.locator('#text').innerText(),/Mehmed/)
await page.click('[data-mode=modern]')
console.log(await page.locator('#text').innerText())
await page.evaluate(async()=>{await document.fonts.load('72px Amiri','محمد')})
const ar=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=1200;c.height=510;const x=c.getContext('2d');x.fillStyle='white';x.fillRect(0,0,1200,510);x.fillStyle='black';x.font='80px Amiri';x.textAlign='center';['احمد بن محمد','اقرار و اعتراف','طلب و حکم'].forEach((s,i)=>x.fillText(s,600,130+i*145));return c.toDataURL().split(',')[1]})
fs.writeFileSync('bench/ar.png',Buffer.from(ar,'base64'))
await upload(['bench/ar.png'],'dual')
assert((await page.locator('.word').count())>0)
await page.click('[data-mode=source]');console.log(await page.locator('#text').innerText())
await page.selectOption('#notice select','1');await page.selectOption('#notice select','2');assert.equal(errors.length,0);console.log('OK')
}finally{await browser.close()}


