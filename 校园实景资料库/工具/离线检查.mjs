import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const b=await chromium.launch({channel:'msedge'})
try{
 const ctx=await b.newContext({viewport:{width:1440,height:900},offline:true})
 const p=await ctx.newPage(),errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(String(e)))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 await p.goto(new URL('../实景核对台.html',import.meta.url).href)
 const items=p.locator('#list button')
 assert.equal(await items.count(),23)
 const check=async()=>{assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
 for(let j=0;j<23;j++){
  await items.nth(j).click();await check()
  assert.equal(await p.innerText('h1'),await p.locator('#mobile option:checked').innerText().then(x=>x.split('　')[0]))
  if(await p.locator('figure img').count())await p.locator('figure img').evaluate(el=>el.decode())
 }
 await p.locator('#query').fill('教学楼');assert.equal(await items.count(),2);await items.first().click()
 await p.click('#priority');assert(await p.locator('.item').count()>0);await p.click('#priority')
 await p.click('#zoom');await p.locator('#modal img').evaluate(img=>img.decode());await p.keyboard.press('Escape')
 await p.locator('.sources button').first().click();assert((await p.innerText('#modalContent')).includes('腾讯'));await p.click('#close')
 await p.click('#brief');await p.click('#close');await p.click('#parts');assert(await p.locator('#modal .item').count()>=6);await p.click('#close')
 await p.locator('#query').clear();await p.selectOption('#filter','first');assert.equal(await items.count(),5)
 await p.selectOption('#filter','any')
 await p.screenshot({path:fileURLToPath(new URL('../桌面预览.jpg',import.meta.url)),quality:90})
 await p.setViewportSize({width:390,height:844})
 for(let i=0;i<23;i++){
  await p.selectOption('#mobile',{index:i});await check()
 }
 await p.selectOption('#mobile','teaching-south');await p.evaluate(()=>window.scrollTo(0,0))
 await p.screenshot({path:fileURLToPath(new URL('../手机预览.jpg',import.meta.url)),quality:90})
 assert.deepEqual(errors,[]);console.log('PASS: 23 desktop + 23 mobile, offline, search, batch, P0, sources, task, parts, images; 0 network / page errors')
}finally{await b.close()}
