import {searchMap} from './places-ui.js'
import {navigation,places} from './navigation.js'
const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function controls({p,level,roof,model,map,mask,release,refresh,tell,touch,unlock,unselect}){
 const nav=navigation(roof,model,map,mask)
 let altitude=0,lift=0,folded=false
 const pins=[]
 let panorama=false,bookmark=null,focus=-1
 function update(){
  nav.update(p,altitude)
  if(!$('atlas').hidden)layoutMap()
  if(altitude)$('meters').textContent=Math.round(altitude)+' m'
 }
 function put(x,z,yaw,pitch){
  const h=level(x,z)/50
  Object.assign(p,{x,z,h,eye:h,travel:0,pace:0,dir:yaw,yaw,pitch})
  release();lift=0;unselect();if(altitude)unlock();refresh(true);update()
 }
 function showMap(open){
  release();lift=0;pan=null;fingers.clear()
  $('atlas').hidden=!open
  $('hud').inert=open
  $('mini').setAttribute('aria-expanded',String(open))
  if(open){
   unselect();unlock();$('msg').hidden=true
   $('mapTip').textContent=altitude?'点击地名或地图飞到上空 · F 就近降落':'点击地名或地图，前往附近可步行的位置'
   pinLabels();resetFilter();update();$('closeMap').focus({preventScroll:true})
  }else{
   if(folded){folded=false;$('corner').classList.remove('folded')}
   $('view').focus()
  }
 }
 function clearFocus(){
  panorama=false;bookmark=null;focus=-1
 }
 function takeoff(){
  panorama=false
  if(altitude){
   if(focus>=0){visit(focus,false);return}
   if(bookmark){
    const {x,z,pitch}=bookmark
    clearFocus();altitude=0;put(x,z,p.yaw,pitch)
    tell('已回到起飞点');return
   }
   const [x,z]=nav.landing(p.x,p.z)
   const moved=Math.hypot(x-p.x,z-p.z)>2
   altitude=0;put(x,z,p.yaw,.055)
   tell(moved?'已在附近可步行的位置降落':'已降落 · 可以继续步行')
  }else{
   bookmark={x:p.x,z:p.z,pitch:p.pitch};altitude=115;put(p.x,p.z,p.yaw,-1.12)
   tell(touch?'摇杆飞行 · ＋ / − 调节高度':'WASD 飞行 · E 上升 · Q 下降 · Shift 加速')
  }
 }
 function overview(){
  clearFocus();if(!$('atlas').hidden)showMap(false);panorama=true
  const aspect=innerWidth/innerHeight,portrait=aspect<1
  const tan=Math.tan((portrait?81:68)*Math.PI/360)
  altitude=Math.min(1600,Math.max((portrait?435:825)/aspect,portrait?825:435)/tan+35)
  put(917,582,portrait?-Math.PI/2:0,-Math.PI/2)
  tell(touch?'点楼名查看，双击空地落下':'点楼名查看 · 滚轮缩放 · 双击地面落下')
 }
 function land(x,z){
  clearFocus()
  altitude=0
  const [a,b]=nav.landing(x,z)
  put(a,b,p.yaw,.045)
  tell(Math.hypot(a-x,b-z)>2?'已移至附近可步行区域':'已落地 · WASD 继续漫步')
 }
 function visit(i,byAir=!!altitude){
  const [name,u,v,x,z,yaw,pitch,air]=places[i]
  if(!$('atlas').hidden)showMap(false)
  clearFocus()
  if(byAir){
   focus=i
   if(air){
    altitude=air.height
    const dx=air.x-air.aimX,dz=air.z-air.aimZ
    put(air.x,air.z,Math.atan2(dx,dz),-Math.atan2(altitude-air.aimHeight,Math.hypot(dx,dz)))
   }else{
    altitude=i===15?48:115
    // Frame the destination from its approach, instead of pointing past the roof.
    const a=clamp(u+Math.sin(yaw)*82,121,1712),b=clamp(v+Math.cos(yaw)*82,171,993)
    put(a,b,yaw,-Math.atan2(altitude-9,Math.max(1,Math.hypot(a-u,b-v))))
   }
  }else{
   altitude=0
   const [a,b]=nav.landing(x,z)
   put(a,b,yaw,pitch)
  }
  tell((byAir?'空中浏览 · ':'已到达 · ')+name)
 }
 function goto(x,z,yaw=0,pitch=.03,name=''){
  clearFocus()
  showMap(false)
  if(altitude){
   altitude=Math.min(200,Math.max(92,altitude))
   put(x,z,yaw,-1.34)
  }else{
   const [a,b]=nav.landing(x,z)
   put(a,b,yaw,pitch)
  }
  tell((altitude?'已飞至':'已到达')+(name||'所选位置')+(altitude?'上空':'附近'))
 }
 function pinLabels(){
  const numbered=matchMedia('(max-width:740px),(max-height:536px)').matches&&!matchMedia('(max-height:536px) and (orientation:landscape)').matches
  pins.forEach((btn,i)=>btn.textContent=numbered?i+1:places[i][0])
 }
 places.forEach(([name,u,v,x,z,yaw,pitch],i)=>{
  const go=()=>visit(i)
  const b=document.createElement('button')
  b.className='pin';b.title=name;b.setAttribute('aria-label',name)
  b.style.left=100*(u-116)/1602+'%';b.style.top=100*(v-166)/833+'%'
  b.onclick=go;$('chart').append(b);pins.push(b)
  const item=document.createElement('button')
  item.textContent=(i+1)+' '+name;item.onclick=go;$('options').append(item)
 })
 addEventListener('resize',()=>{pinLabels();if(!$('atlas').hidden)layoutMap()})
 let zoom=1,dx=0,dy=0,pan=null
 const chart=$('chart'),sheet=$('sheet')
 function layoutMap(){
  dx=clamp(dx,1-zoom,0);dy=clamp(dy,1-zoom,0)
  sheet.style.transformOrigin='0 0'
  sheet.style.transform='translate('+dx*100+'%,'+dy*100+'%) scale('+zoom+')'
  sheet.style.cursor=zoom>1?'grab':'crosshair'
  function place(btn,x,z){
   btn.style.left=((x-116)/1602*zoom+dx)*100+'%'
   btn.style.top=((z-166)/833*zoom+dy)*100+'%'
  }
  pins.forEach((btn,i)=>{
   const [,u,v]=places[i]
   place(btn,u,v)
   const gap=chart.clientWidth*29/1602*zoom
   if(i===5||i===14){
    const delta=Math.max(0,(btn.offsetHeight+5-gap)/2)
    btn.style.marginTop=(i===5?-delta:delta)+'px'
   }
  })
  place($('here'),p.x,p.z)
 }
 function zoomAt(cx,cy,factor){
  const r=chart.getBoundingClientRect(),a=(cx-r.left)/r.width,b=(cy-r.top)/r.height
  const old=zoom;zoom=clamp(zoom*factor,1,4)
  dx=a-(a-dx)*zoom/old;dy=b-(b-dy)*zoom/old;layoutMap()
 }
 chart.addEventListener('wheel',e=>{
  e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-clamp(e.deltaY,-180,180)*.0025))
 },{passive:false})
 const resetFilter=searchMap(pins,visit,()=>{zoom=1;dx=dy=0;layoutMap()})
 const fingers=new Map()
 let pinchDistance=0
 const gap=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 sheet.onpointerdown=e=>{
  if(e.button!==0)return
  sheet.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(fingers.size>1){pan=null;pinchDistance=gap();return}
  pan={x:e.clientX,y:e.clientY,ox:dx,oy:dy,id:e.pointerId}
 }
 sheet.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(fingers.size>=2){
   const [a,b]=fingers.values(),d=gap()
   if(pinchDistance>10&&d>10)zoomAt((a.x+b.x)/2,(a.y+b.y)/2,d/pinchDistance)
   pinchDistance=d;return
  }
  if(!pan||pan.id!==e.pointerId)return
  dx=pan.ox+(e.clientX-pan.x)/chart.clientWidth
  dy=pan.oy+(e.clientY-pan.y)/chart.clientHeight
  layoutMap()
 }
 sheet.onpointercancel=sheet.onlostpointercapture=e=>{fingers.delete(e.pointerId);if(pan?.id===e.pointerId)pan=null}
 sheet.onpointerup=e=>{
  fingers.delete(e.pointerId)
  if(!pan||pan.id!==e.pointerId)return
  const drag=Math.hypot(e.clientX-pan.x,e.clientY-pan.y)
  pan=null;if(drag>6)return
  const r=$('sheet').getBoundingClientRect()
  goto(clamp(116+(e.clientX-r.left)*1602/r.width,120,1713),clamp(166+(e.clientY-r.top)*833/r.height,170,994),p.yaw)
 }
 $('mini').onclick=()=>showMap(true)
 $('closeMap').onclick=()=>showMap(false)
 $('fold').onclick=()=>{folded=true;$('corner').classList.add('folded');$('view').focus()}
 $('atlas').onclick=e=>{if(e.target===$('atlas'))showMap(false)}
 $('panorama').onclick=$('overview').onclick=overview
 $('fly').onclick=()=>{takeoff();$('view').focus()}
 for(const [id,sign] of [['ascend',1],['descend',-1]]){
  const b=$(id)
  b.onpointerdown=e=>{panorama=false;b.setPointerCapture(e.pointerId);lift=sign;altitude=clamp(altitude+sign*6,nav.clearance(p.x,p.z),1600);refresh()}
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{lift=0}
  b.oncontextmenu=e=>e.preventDefault()
 }
 function zoomFlight(factor,where){
  if(!altitude)return
  const h=clamp(altitude*factor,23,1600)
  if(where){
   const rate=clamp(1-h/altitude,-.45,.6)
   p.x=clamp(p.x+(where[0]-p.x)*rate,120,1713)
   p.z=clamp(p.z+(where[1]-p.z)*rate,170,994)
  }
  clearFocus();altitude=Math.max(h,nav.clearance(p.x,p.z));refresh()
 }
 function panFlight(x,z){
  p.x=clamp(p.x+x,120,1713);p.z=clamp(p.z+z,170,994)
  clearFocus();altitude=Math.max(altitude,nav.clearance(p.x,p.z));refresh()
 }
 function fly(dt,side,forward,fast,vertical){
  if(side||forward)clearFocus()
  if(vertical||lift)panorama=false
  const d=(fast?2.6:1)*dt*clamp(altitude*.48,25,232)/Math.max(1,Math.hypot(side,forward))
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  p.x=clamp(p.x+(side*c-forward*s)*d,120,1713)
  p.z=clamp(p.z+(-side*s-forward*c)*d,170,994)
  altitude=clamp(altitude+dt*(lift||vertical)*(fast?2.35:1)*clamp(altitude*.91,42,370),nav.clearance(p.x,p.z),1600)
 }
 return {get alt(){return altitude},get moving(){return !!lift},get open(){return !$('atlas').hidden},
  get title(){return panorama?'全校俯瞰':places[focus]?.[0]},showMap,takeoff,fly,update,visit,land,panFlight,zoomFlight,stopLift(){lift=0},reset(){clearFocus();altitude=lift=0;refresh()}}
}
