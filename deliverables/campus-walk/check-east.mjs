import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {walker} from './motion.js'
const w=walker(gunzipSync(readFileSync('terrain.gz')))
function west(z){
 Object.assign(w.p,{x:1698,z,h:0,yaw:Math.PI/2})
 for(let i=0;i<700;i++)w.step(1/60,0,1,true)
 return Math.round(w.p.x)
}
console.log('Lane, island, wall',west(576),west(579),west(604))
assert(west(576)<1632&&west(579)>1647&&west(604)>1650)
const b=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']})
const p=await b.newPage({viewport:{width:1600,height:900}})
p.setDefaultTimeout(10000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
const snap=async n=>{await p.waitForTimeout(900);await p.screenshot({path:'review/'+n+'.jpg',quality:94})}
try{
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('山一大·校园漫步.html').href+'#east')
 await p.waitForSelector('#hud');await p.waitForTimeout(2400)
 assert.equal(await p.innerText('#area'),'东门')
 await snap('east-walk')
 await p.click('#area')
 assert(await p.isVisible('#gatePhotos'))
 await p.click('#gatePhotos')
 for(let i=0;i<4;i++){
  assert.deepEqual(await p.locator('#gateImage').evaluate(async im=>{await im.decode();return [im.naturalWidth,im.naturalHeight]}),[3840,2160])
  assert((await p.innerText('#gateTitle')).endsWith((i+1)+' / 4'))
  if(!i){
   await snap('east-gallery')
   await p.mouse.click(800,395)
   assert.equal(await p.locator('#gateImage').evaluate(el=>el.clientWidth),3840)
   await p.mouse.click(800,395)
   assert(await p.locator('#gateFrame').evaluate(el=>el.scrollWidth===el.clientWidth&&el.scrollHeight===el.clientHeight))
  }
  await p.click('#nextGate')
 }
 await p.keyboard.press('Escape')
 await p.waitForSelector('#gateViewer',{state:'hidden'})
 await p.click('#toAir')
 await snap('east-air')
 await p.keyboard.press('f');await p.waitForTimeout(800)
 assert.equal(await p.innerText('#area'),'东门')
 await p.keyboard.press('v');await p.keyboard.down('w');await p.waitForTimeout(1000);await p.keyboard.up('w')
 await snap('east-avatar')
 console.log('East check',errors)
 assert.equal(errors.length,0)
}finally{await b.close()}
