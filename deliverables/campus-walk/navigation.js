// All coordinates are in the same east/south grid as the walkable mesh.
// label, marker, approach and direction on foot, optional aerial camera + look-at
export const places=[
 ['教学楼北楼',766,451,765.2,501,0,.226],
 ['教学楼南楼',766,722,766,649,Math.PI,.16],
 ['泰山图书馆',564,574,667,578,Math.PI/2,.23],
 ['文源广场',773,575,799,578,Math.PI/2,.045],
 ['同力桥',1032,579,997,579,-Math.PI/2,.14],
 ['汇源湖畔',990,443,924,455,-Math.PI/2,.01],
 ['大学生活动中心',1251,513,1251,578,0,.19],
 ['泰山广场',764,874,764,908,0,.04],
 ['北侧运动场',778,246,778,274,0,0],
 ['东侧运动场',1326,785,1326,830,0,0],
 ['东方大道',1510,579,1510,579,Math.PI/2,0],
 ['南门',764,968,764,952,0,0],
 ['物理实验楼',423,465,424,503,0,.20],
 ['化学实验楼',427,639,427,682,0,.19],
 ['行政办公楼',1056,472,1074,515,.30,.14],
 ['东门',1651,579,1698,579,Math.PI/2,.18],
 ['放射楼',1596,486,1627,521,.74,.244,{x:1636,z:536,height:65,aimX:1590,aimZ:481,aimHeight:7}]
]
const $=id=>document.getElementById(id)
const W=1602,H=833
const limit=(a,b,c)=>Math.min(c,Math.max(a,b))
export function navigation(roof,model,surface,water){
 const base=document.createElement('canvas')
 base.width=W;base.height=H
 const c=base.getContext('2d',{willReadFrequently:true})
 function raster(tex){
  const img=tex.image
  c.drawImage(img,276*img.width/2340,386*img.height/1570,W*img.width/2340,H*img.height/1570,0,0,W,H)
  return c.getImageData(0,0,W,H)
 }
 const lake=raster(water).data,ground=raster(surface),rgba=ground.data
 for(let j=0;j<W*H;j++){
  const i=j*4,r=rgba[i],g=rgba[i+1],b=rgba[i+2]
  const color=lake[i]>100?[91,174,196]:r>b+28&&r>g+26?[213,151,127]:
    g>b+20&&g>=r-3?[162,196,156]:b>r+2&&r<135?[105,134,143]:
    r<127?[139,161,160]:[228,222,201]
  const f=.79+.21*g/135
  for(let k=0;k<3;k++)rgba[i+k]=color[k]*f
 }
 c.putImageData(ground,0,0)
 c.fillStyle='#387b5f68'
 for(let i=0;i<model.ts.length;i+=6){
  const [x,z,r]=model.ts.subarray(i,i+3)
  c.beginPath();c.arc(x-116,z-166,r,0,Math.PI*2);c.fill()
 }
 const cover=c.getImageData(0,0,W,H),d=cover.data
 for(let j=W;j<W*H;j++){
  const h=roof[j]&127
  if(h<4)continue
  const edge=(roof[j-1]&127)<4||(roof[j-W]&127)<4||(roof[j+1]&127)<4||(roof[j+W]&127)<4
  const t=edge?0:Math.min(75,h*2)
  d.set(edge?[106,119,119,255]:[183+t,175+t,165+t,255],j*4)
 }
 c.putImageData(cover,0,0)
 c.fillStyle='#f1e8cd';c.fillRect(848,403,137,20)
 c.fillStyle='#758991';c.fillRect(848,406,137,14)
 $('sheet').getContext('2d').drawImage(base,0,0)
 const mini=$('radar').getContext('2d')
 function update(p,altitude){
  const x=p.x-116,z=p.z-166
  const span=altitude?limit(altitude*2.4,460,1800):320
  mini.fillStyle='#90ab91';mini.fillRect(0,0,384,244)
  mini.drawImage(base,192-x*384/span,122-z*384/span,W*384/span,H*384/span)
  for(const [,a,b] of places){
   const u=192+(a-p.x)*384/span,v=122+(b-p.z)*384/span
   if(u<4||u>380||v<4||v>240)continue
   mini.beginPath();mini.arc(u,v,6,0,Math.PI*2);mini.fillStyle='#255462';mini.fill()
   mini.strokeStyle='white';mini.lineWidth=2;mini.stroke()
  }
  for(const id of ['pointer','here'])$(id).style.transform='translate(-50%,-50%) rotate('+(-p.yaw)+'rad)'
  $('here').style.left=100*x/W+'%';$('here').style.top=100*z/H+'%'
 }
 // Search only outdoor cells in the connected walkable region.
 function landing(x,z){
  const a=Math.round(x)-116,b=Math.round(z)-166
  let min=Infinity,result=null
  for(let r=0;r<Math.max(W,H)&&r*r<=min;r++){
   const check=(u,v)=>{
    if(u<0||v<0||u>=W||v>=H||roof[v*W+u]<128)return
    const dd=(u-a)**2+(v-b)**2
    if(dd<min){min=dd;result=[u+116,v+166]}
   }
   for(let k=-r;k<=r;k++){
    check(a+k,b-r);check(a+k,b+r);check(a-r,b+k);check(a+r,b+k)
   }
  }
  return result||[765,501]
 }
 function clearance(x,z){
  const i=Math.round(z-166)*W+Math.round(x-116)
  let high=18
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)high=Math.max(high,roof[i+a*W+b]&127)
  return high+5
 }
 return {update,landing,clearance}
}
