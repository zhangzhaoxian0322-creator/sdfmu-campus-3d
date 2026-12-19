import * as T from 'three'
import {architecture,forest,read,get} from './campus.js'
import {crowns} from './crowns.js'
import {lakeView} from './lake.js'
import {walker,area} from './motion.js'
import {createSpots} from './places-ui.js'
import {controls} from './flight-controls.js'
import {student} from './student.js'
const $=id=>document.getElementById(id)
const canvas=$('view'),touch=matchMedia('(pointer:coarse)').matches
const keys=new Set()
let third=false,paused=false,drag=null,stick=null,stickX=0,stickZ=0,dirty=true,hintTimer,msgTimer
const clamp=T.MathUtils.clamp
function tell(str){
 $('msg').textContent=str;$('msg').hidden=false;clearTimeout(msgTimer)
 msgTimer=setTimeout(()=>$('msg').hidden=true,3000)
}
function hint(){
 if(hintTimer)return
 hintTimer=setTimeout(()=>{$('tips').style.opacity='0'},4500)
}
async function terrain(name='terrain.gz'){
 const response=await fetch(get(name))
 return new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:!touch,powerPreference:'high-performance'})
 const [model,grid,roof,map,mask,...atlas]=await Promise.all([read(),terrain(),terrain('roof.gz'),...['surface.webp','lake.png','c22.webp','c49.webp','c78.webp'].map(n=>new T.TextureLoader().loadAsync(get(n)))])
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(70,1,.075,4800)
 const {p,step,boom,reset,level}=walker(grid)
 const animate=student(scene)
 const sky=new T.Mesh(new T.SphereGeometry(3950,36,18),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
  fragmentShader:`varying vec3 dir;void main(){
    vec3 d=normalize(dir);float sun=pow(max(0.,dot(d,normalize(vec3(.58,.78,.66)))),18.);
    vec3 c=mix(vec3(.77,.865,.92),vec3(.117,.389,.739),smoothstep(-.07,.61,d.y));
    gl_FragColor=vec4(c+vec3(.36,.287,.19)*sun,1.);
    #include <colorspace_fragment>
  }`
 }))
 scene.fog=new T.FogExp2(0xc6d8df,.00233);scene.background=new T.Color(0xc6d8df)
 const sun=new T.DirectionalLight(0xfff0da,2.21)
 const radius=touch?90:126
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:32,far:620})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.setScalar(touch?1024:3072)
 sun.shadow.normalBias=.047;sun.shadow.bias=-.000085;sun.castShadow=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 scene.add(sky,sun,sun.target,new T.HemisphereLight(0xe9f4ff,0xc6b996,1.76))
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(12,renderer.capabilities.getMaxAnisotropy())
 const floor=new T.Mesh(new T.PlaneGeometry(2340,1570),new T.MeshLambertMaterial({map}))
 floor.rotation.x=-Math.PI/2;floor.position.set(281,-.025,-13);floor.receiveShadow=true
 const distant=new T.Mesh(new T.PlaneGeometry(5600,5600),new T.MeshLambertMaterial({color:0x8a9579}))
 distant.rotation.x=-Math.PI/2;distant.position.y=-1.5
 const mesh=architecture(model);scene.add(floor,distant,mesh)
 const leaves=forest(scene,model,true);const treeFog=crowns(scene,model,atlas)
 const reflect=lakeView(renderer,scene,floor,distant,mask,true)
 const dir=new T.Vector3(),look=new T.Vector3()
 function resize(){
  const w=innerWidth,h=innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,Math.sqrt(2460000/(w*h))))
  renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.fov=w<h?81:68;camera.updateProjectionMatrix();dirty=true
 }
 addEventListener('resize',resize);resize()
 let locked=false,requestedExit=false,previousTap=null,pinch=null
 function unlock(){
  if(document.pointerLockElement===canvas){requestedExit=true;document.exitPointerLock()}
 }
 let transition=null
 const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
 const flight=controls({p,level,roof,model,map,mask,release,tell,touch,unlock,unselect(){spots.hide()},refresh(travel=false){
  transition=null
  if(travel&&!reduceMotion.matches){
   const start=camera.position.clone()
   const distance=Math.hypot(start.x+729-p.x,start.z+578-p.z)
   const vertical=distance<6&&(flight.alt>0)!==(start.y>15)
   const high=start.y>80&&flight.alt>80
   const clear=(roof[Math.round(p.z-166)*1602+Math.round(p.x-116)]&127)<4
   if(high||(vertical&&clear)){
    transition={start,quat:camera.quaternion.clone(),at:performance.now(),duration:high?680:620}
   }
  }
  dirty=true;display();$('tips').style.opacity='0'
 }})
 const spots=createSpots({flight,camera,mesh,p,unlocked(){unlock();release()},dirty(){dirty=true}})
 function display(){
  $('height').hidden=!flight.alt
  $('mode').hidden=!!flight.alt
  $('flightLabel').textContent=flight.alt?'降落':'飞行'
  $('fly').setAttribute('aria-pressed',!!flight.alt)
  $('label').textContent=third?'第三人称':'第一人称'
  $('mode').setAttribute('aria-pressed',third)
  $('reticle').hidden=third||!!flight.alt
 }
 function switchCamera(){
  if(paused||flight.alt||flight.open)return
  third=!third;p.pitch=third?-.143:.045
  display();dirty=true;hint()
 }
 $('mode').onclick=()=>{switchCamera();canvas.focus()}
 function release(){
  keys.clear();pinch=null;previousTap=null;drag=stick=null;stickZ=stickX=0;$('knob').style.transform=''
 }
 function pause(){
  if(paused)return
  paused=true;release();flight.stopLift();if(document.pointerLockElement===canvas)document.exitPointerLock()
  $('title').textContent='已暂停'
  $('note').textContent=touch?'左侧摇杆移动，滑动画面转向。':'WASD 移动 · Shift 跑步 · V 换视角 · R 回到北楼'
  if(flight.alt)$('note').textContent='WASD 飞行 · E 上升 · Q 下降 · F 降落 · M 地图'
  $('resume').hidden=false;$('screen').hidden=false
 }
 function lock(){
  if(flight.alt||touch||document.pointerLockElement===canvas)return
  const fallback=()=>{if(!paused){$('look').textContent='拖动画面转向';tell('可按住鼠标拖动转向，也可以用方向键')}}
  if(!canvas.requestPointerLock){fallback();return}
  try{canvas.requestPointerLock()?.catch(fallback)}catch{fallback()}
 }
 function resume(){
  if(!paused)return
  paused=false;$('screen').hidden=true;dirty=true;canvas.focus();lock()
 }
 $('resume').onclick=resume
 document.addEventListener('pointerlockchange',()=>{
  const was=locked;locked=document.pointerLockElement===canvas
  if(locked){$('look').textContent='移动鼠标转向';hint()}
  else if(was&&!flight.open&&!requestedExit&&!flight.alt)pause()
  if(!locked)requestedExit=false
  drag=null
 })
 addEventListener('blur',()=>{if(locked||keys.size||stick!==null)pause();else release()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&!flight.open)pause()})
 addEventListener('keydown',e=>{
  if($('gateViewer').open)return
  if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
  if(e.target instanceof HTMLButtonElement&&['Enter','Space'].includes(e.code))return
  const k=e.code
  if(flight.open){
   if(k==='Escape'||(k==='KeyM'&&e.target!==$('search'))){e.preventDefault();if(!e.repeat)flight.showMap(false)}
   return
  }
  if(!['KeyI','KeyF','KeyM','KeyQ','KeyE','KeyW','KeyS','KeyA','KeyD','KeyR','KeyV','Escape','ShiftLeft','ShiftRight','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(k))return
  e.preventDefault()
  if(paused){
   if(!e.repeat&&k==='Enter')resume()
   if(!e.repeat&&k==='KeyR'){reset();flight.reset();if(third)p.pitch=-.143;resume()}
   return
  }
  if(k==='Escape'){if(spots.active)spots.hide();else pause();return}
  if(k==='KeyI'){if(!e.repeat)spots.active?spots.hide():spots.current();return}
  if(spots.active&&['KeyW','KeyA','KeyS','KeyD','KeyR','ArrowUp','ArrowDown'].includes(k))spots.hide()
  if(k==='KeyM'){if(!e.repeat)flight.showMap(true);return}
  if(k==='KeyF'){if(!e.repeat)flight.takeoff();return}
  if(k==='KeyV'){if(!e.repeat)switchCamera();return}
  if(k==='KeyR'){spots.hide();reset();flight.reset();if(third)p.pitch=-.143;dirty=true;release();return}
  keys.add(k);hint()
 })
 addEventListener('keyup',e=>keys.delete(e.code))
 function turn(dx,dy,speed){
  transition=null
  p.yaw-=dx*speed;p.pitch=clamp(p.pitch-dy*speed,flight.alt?-Math.PI/2:-1.38,flight.alt?1.36:third?.94:1.38)
  dirty=true;hint()
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('wheel',e=>{
  if(paused||!flight.alt||flight.open)return
  e.preventDefault()
  flight.zoomFlight(Math.exp(clamp(e.deltaY,-240,240)*.0019),spots.target(e.clientX,e.clientY))
 },{passive:false})
 canvas.onpointerdown=e=>{
  if(paused||flight.open||locked)return
  if(drag&&flight.alt&&e.pointerType==='touch'&&!pinch){
   pinch={id:e.pointerId,x:e.clientX,y:e.clientY,d:Math.hypot(e.clientX-drag.x,e.clientY-drag.y)}
   drag.moved=true;canvas.setPointerCapture(e.pointerId);return
  }
  if(drag||(e.button!==0&&!(e.button===2&&flight.alt)))return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,pan:e.button===2,moved:false}
  canvas.setPointerCapture(e.pointerId)
 }
 canvas.onpointermove=e=>{
  if(paused||locked||!drag)return
  if(pinch){
   const t=pinch.id===e.pointerId?pinch:drag
   t.x=e.clientX;t.y=e.clientY
   const d=Math.hypot(pinch.x-drag.x,pinch.y-drag.y)
   if(d>15&&pinch.d>15)flight.zoomFlight(pinch.d/d,spots.target((pinch.x+drag.x)/2,(pinch.y+drag.y)/2))
   pinch.d=d;return
  }
  if(drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>5)drag.moved=true
  drag.x=e.clientX;drag.y=e.clientY
  if(drag.pan){
   const scale=2*flight.alt*Math.tan(camera.fov*Math.PI/360)/innerHeight
   const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
   flight.panFlight((-dx*c-dy*s)*scale,(dx*s-dy*c)*scale)
  }else turn(dx,dy,e.pointerType==='touch'?.005:.0036)
 }
 canvas.onpointerup=e=>{
  if(pinch){pinch=drag=null;return}
  if(drag?.id!==e.pointerId)return
  const click=!drag.moved&&!drag.pan;drag=null
  if(!click)return
  const x=e.clientX,y=e.clientY
  if(flight.alt){
   if(previousTap&&performance.now()-previousTap.time<410&&Math.hypot(x-previousTap.x,y-previousTap.y)<22){
    previousTap=null;spots.land(x,y);return
   }
   previousTap={x,y,time:performance.now()}
  }
  if(spots.pick(x,y))return
  if(spots.active){spots.hide();return}
  if(!flight.alt&&e.pointerType==='mouse')lock()
 }
 canvas.onpointercancel=()=>{pinch=drag=null}
 document.addEventListener('mousemove',e=>{if(!paused&&locked)turn(e.movementX,e.movementY,.00225)})
 if(touch)$('tips').textContent='左侧移动 · 滑动转向 · 右上角换视角'
 const pad=$('stick')
 function joystick(e){
  if(e.pointerId!==stick)return
  const b=pad.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2
  const d=Math.max(40,Math.hypot(x,y));stickX=x/d;stickZ=-y/d
  $('knob').style.transform='translate('+stickX*36+'px,'+(-stickZ*36)+'px)';hint()
 }
 pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);joystick(e)}
 pad.onpointermove=joystick
 pad.onpointerup=pad.onpointercancel=()=>{stick=null;stickX=stickZ=0;$('knob').style.transform=''}
 let sx=Infinity,sz=Infinity,previous=performance.now(),lastArea='',mirrorAt=0
 const down=k=>+keys.has(k)
 function frame(time){
  requestAnimationFrame(frame)
  const dt=Math.min(.085,(time-previous)/1000);previous=time
  if(paused||flight.open||document.hidden||$('gateViewer').open)return
  if(!dirty&&!transition&&!flight.moving&&!keys.size&&!stickX&&!stickZ&&p.pace<.001&&Math.abs(p.eye-p.h)<.001)return
  if(keys.size||stickX||stickZ||flight.moving)transition=null
  if(down('ArrowRight')||down('ArrowLeft'))turn((down('ArrowRight')-down('ArrowLeft'))*dt,0,1.95)
  const right=down('KeyD')-down('KeyA')+stickX,forward=down('KeyW')-down('KeyS')+down('ArrowUp')-down('ArrowDown')+stickZ
  const fast=down('ShiftLeft')||down('ShiftRight')||Math.hypot(stickX,stickZ)>.95
  if(flight.alt)flight.fly(dt,right,forward,fast,down('KeyE')-down('KeyQ'))
  else step(dt,right,forward,fast)
  flight.update()
  const alt=flight.alt
  scene.fog.density=treeFog.value=alt?Math.max(.000136,.00105/(1+alt/150)):.00233
  const near=alt?1:.075
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  const name=flight.title||area(p.x,p.z)
  if(name!==lastArea){$('area').textContent=lastArea=name}
  const x=p.x-729,z=p.z-578
  const span=alt?(alt<200?340:alt<470?630:990):radius
  if(sun.shadow.camera.right!==span||Math.hypot(x-sx,z-sz)>span*.38){
   Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:alt?3450:620})
   sun.shadow.camera.updateProjectionMatrix()
   sun.shadow.normalBias=alt?.25:.047
   sx=x;sz=z;sun.target.position.set(x,0,z);sun.position.set(x+164*(alt?5:1),208*(alt?5:1),z+187*(alt?5:1))
   renderer.shadowMap.needsUpdate=true
  }
  camera.rotation.set(p.pitch,p.yaw,0,'YXZ')
  camera.getWorldDirection(dir)
  const length=third&&!alt?boom(dir,4.65):0
  const visible=third&&length>1.12
  const bob=.017*Math.sin(p.travel*4.4)*Math.min(p.pace*.4,1)
  camera.position.set(x,alt||p.eye+(visible?1.42:1.72+bob),z)
  if(visible)camera.position.addScaledVector(dir,-length)
  if(transition){
   const {start,quat,at,duration}=transition
   const t=clamp((time-at)/duration,0,1)
   const ease=t*t*(3-2*t)
   camera.position.lerp(start,1-ease)
   camera.quaternion.slerp(quat,1-ease)
   if(alt)$('meters').textContent=Math.round(camera.position.y)+' m'
   if(t>=1)transition=null
  }
  camera.updateMatrixWorld();spots.project()
  animate(p,visible,dt)
  leaves.visible=renderer.shadowMap.needsUpdate
  if((alt||Math.abs(p.x-1032)<222)&&(time-mirrorAt>85||leaves.visible)){
   look.copy(camera.position).add(dir);reflect(camera,look);mirrorAt=time
  }
  renderer.render(scene,camera);dirty=false
 }
 if(location.hash==='#east')flight.visit(15,false)
 else if(location.hash==='#radiology')flight.visit(16,false)
 display();$('hud').hidden=false;$('screen').hidden=true
 frame(performance.now())
}
start().catch(error=>{
 console.error(error);$('screen').hidden=false;$('title').textContent='暂时无法打开三维校园'
 $('note').textContent='请用支持硬件加速的新版 Edge 或 Chrome 打开。'
})
