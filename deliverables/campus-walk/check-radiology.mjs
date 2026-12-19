import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {walker} from './motion.js'
const html=pathToFileURL('山一大·校园漫步.html').href
const w=walker(gunzipSync(readFileSync("terrain.gz"))),p=w.p
assert(gunzipSync(readFileSync('radiology/model.gz')).equals(readFileSync('radiology/blender/blocks.bin')))
for(const [x,z,yaw] of [[1627,521,.74],[1629,520,Math.PI/4],[1539,568,0]]){
 Object.assign(p,{x,z,h:w.level(x,z)/50,yaw})
 for(let i=0;i<530;i++)w.step(1/60,0,1,true)
 if(x===1539){assert(p.z<512);continue}
 assert(Math.abs(p.h-1.52)<.05)
 const d=Math.hypot(p.x-1604,p.z-495)
 assert(d>8.5&&d<10.3)
}
const hp=(t,sign)=>{
 const u=sign*(6.75+5*t+8.65*t*t),d=9.22+10.94*t-4.64*t*t
 return [1604+(u+d)*Math.SQRT1_2,495+(d-u)*Math.SQRT1_2]
}
for(const sign of [-1,1]){
 const [x,z]=hp(1,sign)
 Object.assign(p,{x,z,h:w.level(x,z)/50})
 for(let i=100;i>=0;i--){
  const [a,b]=hp(i/100,sign)
  for(let k=0;k<9&&Math.hypot(p.x-a,p.z-b)>.068;k++){
   p.yaw=Math.atan2(p.x-a,p.z-b)
   w.step(1/60,0,1,true)
  }
 }
 assert(Math.abs(p.h-1.52)<.05)
}
console.log('Approach, both curved ramps, stairs and lobby collision OK')
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']})
const errors=[]
async function open(phone=false){
 const page=await browser.newPage(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1600,height:900}})
 page.setDefaultTimeout(12000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-240))})
 await page.context().setOffline(true)
 await page.goto(html+(phone?'':'#radiology'))
 await page.waitForSelector('#hud')
 await page.waitForTimeout(1700)
 return page
}
const snap=async(page,name)=>{await page.waitForTimeout(980);await page.screenshot({path:'review/radiology-'+name+'.jpg',quality:94})}
try{
 const q=await open()
 assert.equal(await q.innerText('#area'),'放射楼')
 await snap(q,'walk')
 await q.click('#area')
 assert.equal(await q.innerText('#spotName'),'放射楼')
 assert.match(await q.innerText('#gatePhotos'),/放射楼/)
 await q.click('#gatePhotos')
 for(const name of ['正面','斜俯视','正俯视']){
  const size=await q.locator('#gateImage').evaluate(async el=>{await el.decode();return [el.naturalWidth,el.naturalHeight]})
  assert.deepEqual(size,[3840,2160])
  assert((await q.innerText('#gateTitle')).includes(name))
  if(name==='正俯视')await snap(q,'gallery')
  await q.click('#nextGate')
 }
 await q.keyboard.press('Escape')
 await q.click('#toAir')
 await snap(q,'air')
 assert.equal(await q.innerText('#area'),'放射楼')
 await q.keyboard.press('f')
 await q.waitForTimeout(950)
 assert.equal(await q.innerText('#area'),'放射楼')
 await q.keyboard.press('m')
 await q.fill('#search','放射学院')
 await q.keyboard.press('Enter')
 await q.waitForTimeout(1150)
 assert.equal(await q.innerText('#area'),'放射楼')
 await q.keyboard.press('v')
 await q.keyboard.down('w');await q.waitForTimeout(1150);await q.keyboard.up('w')
 await snap(q,'third')
 await q.close()
 const phone=await open(true)
 await phone.tap('#mini')
 await phone.tap('#options button:nth-child(17)')
 await phone.waitForTimeout(600)
 assert.equal(await phone.innerText('#area'),'放射楼')
 await phone.tap('#area')
 await phone.tap('#gatePhotos')
 await phone.tap('#nextGate')
 await phone.locator('#gateImage').evaluate(el=>el.decode())
 assert.match(await phone.innerText('#gateTitle'),/斜俯视/)
 await phone.tap('#closeGate')
 await phone.tap('#toAir')
 assert.equal(await phone.innerText('#flightLabel'),'降落')
 console.log('Radiology views, search, mobile and landing OK',errors)
 assert.equal(errors.length,0)
}finally{await browser.close()}
