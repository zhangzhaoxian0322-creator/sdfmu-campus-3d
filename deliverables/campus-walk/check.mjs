import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {walker} from './motion.js'
import assert from 'node:assert/strict'
const grid=gunzipSync(readFileSync('terrain.gz'))
const w=walker(grid)
const run=(s,f,count)=>{for(let i=0;i<count;i++)w.step(1/60,s,f,true)}
run(0,1,200);assert(w.p.h>.66);run(0,1,530);assert(w.p.z<430)
run(0,-1,730);assert(Math.abs(w.p.z-501)<.1)
w.p.x=797.85;run(0,1,350);assert(w.p.z>485)
w.p.x=953;w.p.z=579;w.p.h=0;run(1,0,710)
assert(w.p.h>2.7);run(1,0,700);assert(w.p.x>1105&&w.p.h<.1)
w.p.x=968;w.p.z=552;w.p.h=0;run(1,0,1250)
assert(w.p.x<1070)
console.log('Collision checks passed: steps, passage, wall, bridge, lake')
const browser=await chromium.launch({channel:'msedge',args:['--enable-gpu','--ignore-gpu-blocklist']})
const p=await browser.newPage({viewport:{width:1366,height:768}})
p.setDefaultTimeout(15000)
const errors=[]
p.on('pageerror',err=>errors.push(err.message))
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
const snap=async n=>p.screenshot({path:'review/'+n+'.jpg',quality:92})
try{
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('山一大·校园漫步.html').href)
 await p.waitForSelector('#hud')
 await p.waitForTimeout(600)
 await snap('first')
 await p.keyboard.press('v');await p.waitForTimeout(350)
 assert.equal(await p.innerText('#label'),'第三人称');await snap('third')
 await p.keyboard.down('w');await p.waitForTimeout(1700);await snap('moving');await p.keyboard.up('w')
 await p.mouse.move(500,360);await p.mouse.down();await p.mouse.move(920,390,{steps:12});await p.mouse.up()
 await p.waitForTimeout(300);await snap('turned')
 await p.keyboard.press('v');await p.keyboard.press('r')
 await p.mouse.click(680,396);await p.waitForTimeout(400)
 const locked=await p.evaluate(()=>!!document.pointerLockElement)
 console.log('Pointer lock',locked)
 await p.mouse.move(724,407)
 await p.keyboard.press('Escape');await p.waitForSelector('#resume')
 await p.click('#resume');await p.waitForSelector('#hud')
 await p.waitForTimeout(300)
 if(await p.evaluate(()=>!!document.pointerLockElement))await p.evaluate(()=>document.exitPointerLock())
 console.log('Desktop keyboard, camera and pause passed')
 const phone=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 await phone.context().setOffline(true);await phone.goto(pathToFileURL('山一大·校园漫步.html').href)
 await phone.waitForSelector('#stick');await phone.tap('#mode')
 await phone.waitForTimeout(400)
 assert.equal(await phone.innerText('#label'),'第三人称')
 await phone.screenshot({path:'review/touch.jpg',quality:85})
 assert.equal(errors.length,0)
 console.log('Touch mode OK')
}finally{console.log(errors);await browser.close()}

