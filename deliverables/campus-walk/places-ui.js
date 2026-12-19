import * as T from 'three'
import {places} from './navigation.js'
const $=id=>document.getElementById(id)
const ids=['teaching-north','teaching-south','library','wenyuan-plaza','tongli-bridge',null,'student-center','taishan-square',null,'stadium',null,null,'physics-lab','chemistry-lab','admin-office','east-gate','radiology-building']
const notes={
 5:'沿湖岸向南能看见同力桥。选择步行会落在岸边，不会直接落到水面上。',
 8:'位于教学楼北楼以北，从跑道向南可以望见湖面与教学区。',
 10:'从东门穿过校园的主路，向西经过大学生活动中心和同力桥。',
 11:'校园南侧入口。向北穿过泰山广场，可以到达教学区。'
}
const extra=['北教 北教学楼','南教 南教学楼','图书馆 图书','广场','桥','湖 湖边','大活 活动中心','广场','北操场 体育场 操场','新体 体育场 操场','主路','校门','物理楼','化学楼','行政楼','校门','放射学院 放射医学 radiology']
const marks=places.map(([name,x,z],i)=>{
 const record=window.embedded.spots[ids[i]]
 // Keep the radiology label above both wings in its oblique view.
 const height=[26,26,39,3,14,2,29,3,2,2,2,4,20,20,26,22,42][i]
 return {name,x,z,anchor:new T.Vector3(x-729,height,z-578),renders:window.embedded.galleries[ids[i]],
  category:record?.category||['景观水系','运动生活','校园道路','门户空间'][[5,8,10,11].indexOf(i)],
  summary:record?.summary||notes[i],aliases:[name,record?.short,record?.category,extra[i]].join(' ')}
})
export function createSpots({flight,camera,mesh,p,unlocked,dirty}){
 let chosen=-1
 const buttons=marks.map(({name},i)=>{
  const btn=document.createElement('button')
  btn.textContent=name;btn.hidden=true;btn.onclick=()=>open(i)
  $('worldLabels').append(btn)
  return btn
 })
 function hide(){
  $('spot').hidden=true
  buttons[chosen]?.classList.remove('chosen');chosen=-1
 }
 function open(i){
  if(i<0){flight.showMap(true);return}
  if(chosen===i){hide();return}
  hide();unlocked();chosen=i;buttons[i].classList.add('chosen')
  $('spotName').textContent=marks[i].name
  $('kind').textContent=marks[i].category
  $('desc').textContent=marks[i].summary
  $('gatePhotos').hidden=!marks[i].renders
  if(marks[i].renders)$('gatePhotos').textContent='查看'+marks[i].name+' 4K 渲染图　›'
  $('spot').hidden=false;$('tips').style.opacity=0;$('msg').hidden=true
  $('view').focus()
 }
 const current=()=>open(marks.findIndex(m=>m.name===$('area').textContent))
 $('area').onclick=current
 $('dismiss').onclick=hide
 for(const [id,byAir] of [['toGround',false],['toAir',true]]){
  $(id).onclick=()=>{const i=chosen;hide();flight.visit(i,byAir);$('view').focus()}
 }
 // Full-resolution stills are decoded on demand. Keep camera and player in place.
 const gallery=$('gateViewer'),frame=$('gateFrame'),image=$('gateImage')
 let index=0
 function showFrame(i){
  const {name,renders}=marks[chosen]
  index=(i+renders.length)%renders.length
  frame.classList.remove('zoom')
  image.src=renders[index].src
  image.alt=name+' · '+renders[index].title
  $('gateTitle').textContent=image.alt+'　'+(index+1)+' / '+renders.length
 }
 $('gatePhotos').onclick=()=>{showFrame(0);gallery.showModal()}
 $('prevGate').onclick=()=>showFrame(index-1)
 $('nextGate').onclick=()=>showFrame(index+1)
 $('closeGate').onclick=()=>gallery.close()
 gallery.onclose=()=>{image.removeAttribute('src');dirty()}
 gallery.onkeydown=e=>{
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();showFrame(index+(e.key==='ArrowRight'?1:-1))
  }
 }
 image.onclick=e=>{
  if(!image.naturalWidth)return
  const scale=Math.min(image.clientWidth/image.naturalWidth,image.clientHeight/image.naturalHeight)
  const dx=(e.offsetX-image.clientWidth/2)/scale,dy=(e.offsetY-image.clientHeight/2)/scale
  if(frame.classList.toggle('zoom')){
   frame.scrollLeft=dx+(image.clientWidth-frame.clientWidth)/2
   frame.scrollTop=dy+(image.clientHeight-frame.clientHeight)/2
  }
 }
 const pt=new T.Vector3()
 function project(){
  $('worldLabels').hidden=!flight.alt
  if(!flight.alt)return
  const used=[],w=innerWidth,h=innerHeight
  const small=w<740
  const max=small?6:13
  const order=marks.map((m,i)=>i).sort((i,j)=>{
    const score=k=>k===chosen?-1:marks[k].anchor.distanceToSquared(camera.position)
    return score(i)-score(j)
  })
  for(const i of order){
   const b=buttons[i],m=marks[i]
   pt.copy(m.anchor).project(camera)
   const x=(1+pt.x)*w/2,y=(1-pt.y)*h/2
   const half=m.name.length*(small?5.6:6.6)+(small?9:14)
   const skip=pt.z>1||pt.z< -1||x<half+8||x>w-half-8||y<60||y>h-12||
    (x<w*.5+half&&y<88&&x<244)||(x>w-218-half&&y<139)||
    (x>w-(small?135:238)-half&&y>h-(small?141:222))||
    (small&&x<150+half&&y>h-167)||
    used.some(([u,v,r])=>Math.abs(u-x)<r+half+7&&Math.abs(v-y)<39)||used.length>=max
   b.hidden=skip
   if(skip)continue
   b.style.left=x+'px';b.style.top=y+'px';used.push([x,y,half])
  }
 }
 // Ray tests use the actual mesh. Limit hits to known landmark footprints.
 const ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0)
 const boxes=[[0,766,462,92,26],[1,766,721,96,65],[2,590,578,64,56],[4,1032,579,70,12],[6,1251,512,81,56],[12,423,465,33,32],[13,427,639,38,31],[14,1056,471,33,24],[15,1651,579,12,41],
  [16,1577.5,492,28.6,11.1],[16,1602,476,12.1,26.1]]
 function cast(x,y){
  ray.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera)
 }
 function pick(x,y){
  cast(x,y)
  const hit=ray.intersectObject(mesh,false)[0]?.point
  if(!hit||hit.y<1.95)return false
  const east=hit.x+729,south=hit.z+578
  if(Math.hypot(east-1604,south-495)<=13){open(16);return true}
  const box=boxes.find(([,u,v,w,h])=>Math.abs(east-u)<w&&Math.abs(south-v)<h)
  if(!box)return false
  open(box[0]);return true
 }
 function target(x,y){
  cast(x,y)
  if(!ray.ray.intersectPlane(ground,pt))return null
  const a=pt.x+729,b=pt.z+578
  return a<116||a>1718||b<166||b>999?null:[a,b]
 }
 function land(x,y){
  cast(x,y)
  const hit=ray.intersectObject(mesh,false)[0]?.point
  const where=hit?[hit.x+729,hit.z+578]:target(x,y)
  if(where){hide();flight.land(...where);dirty()}
 }
 return {open,current,hide,project,pick,land,target,get active(){return chosen!==-1}}
}

export function searchMap(pins,go,resetZoom){
 const input=$('search'),tip=$('mapTip')
 let normalTip='',matches=[]
 function filter(){
  const term=input.value.trim().toLowerCase()
  matches=[]
  marks.forEach((m,i)=>{
   const valid=m.aliases.toLowerCase().includes(term)||term===String(i+1)
   pins[i].hidden=$('options').children[i].hidden=!valid
   if(valid)matches.push(i)
  })
  tip.textContent=!term?normalTip:matches.length?'回车前往 '+marks[matches[0]].name:'没有找到该地点，请试试“北楼”或“图书馆”'
  resetZoom()
 }
 input.addEventListener('input',filter)
 input.onkeydown=e=>{
  if(e.key==='Escape'||e.key==='Enter'&&e.isComposing)return
  e.stopPropagation()
  if(e.key==='Enter'&&matches.length){e.preventDefault();go(matches[0])}
 }
 return ()=>{normalTip=tip.textContent;input.value='';filter()}
}
