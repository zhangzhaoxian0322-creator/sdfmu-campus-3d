export function walker(grid){
 const p={x:765.2,z:501,h:0,eye:0,yaw:0,pitch:.226,travel:0,pace:0,dir:0}
 function level(x,z){
  const i=Math.round((x-116)*5),j=Math.round((z-166)*5)
  return (i<0||j<0||i>=8010||j>=4165)?255:grid[j*8010+i]
 }
 function can(x,z){
  const c=level(x,z)
  if(c===255)return false
  const rise=c/50-p.h
  const backStep=Math.abs(x-766)<16.9&&Math.abs(z-469)<.5
  if(rise>(backStep?.6:.39)||rise<-.84)return false
  for(const [a,b] of feet){
   const s=level(x+a,z+b)
   if(s===255||s>c+(backStep?31:20))return false
  }
  return true
 }
 const feet=Array.from({length:8},(_,i)=>[.24*Math.cos(i*Math.PI/4),.24*Math.sin(i*Math.PI/4)])
 function step(dt,side,forward,fast){
  const size=Math.max(1,Math.hypot(side,forward))
  const d=(fast?6.7:2.85)*dt/size
  const co=Math.cos(p.yaw),si=Math.sin(p.yaw)
  const dx=(side*co-forward*si)*d,dz=(-side*si-forward*co)*d
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.08))
  const ox=p.x,oz=p.z
  for(let i=0;i<n&&(dx||dz);i++){
   if(dx&&can(p.x+dx/n,p.z))p.x+=dx/n
   if(dz&&can(p.x,p.z+dz/n))p.z+=dz/n
   p.h=level(p.x,p.z)/50
  }
  const distance=Math.hypot(p.x-ox,p.z-oz)
  if(distance>1e-5)p.dir=Math.atan2(ox-p.x,oz-p.z)
  p.travel+=distance
  p.pace+=((dt?distance/dt:0)-p.pace)*(1-Math.exp(-15*dt))
  p.eye+=(p.h-p.eye)*(1-Math.exp(-18*dt))
 }
 function boom(dir,len){
  // Sweep the chase camera back from shoulder height to keep walls in front of it.
  for(let d=.12;d<=len;d+=.09){
   const h=level(p.x-dir.x*d,p.z-dir.z*d)
   if(h===255||h/50>p.eye+1.23-dir.y*d)return Math.max(0,d-.25)
  }
  return len
 }
 function reset(){Object.assign(p,{x:765.2,z:501,h:0,eye:0,yaw:0,pitch:.226,travel:0,pace:0,dir:0})}
 return {p,step,boom,reset,level}
}

export function area(x,z){
 if(Math.abs(x-1032)<70&&Math.abs(z-579)<14)return '同力桥'
 if(x>910&&x<1120&&z>350&&z<845&&!(x>=1020&&x<1109&&z>=429&&z<532))return '汇源湖畔'
 if(x>1160&&x<1340&&z>458&&z<610)return '大学生活动中心'
 if(x>670&&x<865&&z>410&&z<513)return '教学楼北楼'
 if(x>660&&x<880&&z>646&&z<810)return '教学楼南楼'
 if(x>510&&x<674&&z>493&&z<662)return '泰山图书馆'
 if(x>659&&x<886&&z>=513&&z<=646)return '文源广场'
 if(Math.abs(x-764)<62&&z>=930)return '南门'
 if(Math.abs(x-764)<62&&z>810)return '泰山广场'
 if(Math.abs(x-778)<65&&z<308)return '北侧运动场'
 if(Math.abs(x-1326)<60&&Math.abs(z-785)<101)return '东侧运动场'
 if(Math.abs(x-423)<54&&Math.abs(z-465)<51)return '物理实验楼'
 if(Math.abs(x-427)<51&&Math.abs(z-639)<54)return '化学实验楼'
 if(x>=1020&&x<1109&&z>=429&&z<532)return '行政办公楼'
 if(x>=1540&&x<=1646&&z>=443&&z<=544)return '放射楼'
 if(x>=1600&&Math.abs(z-579)<45)return '东门'
 if(z>558&&z<600&&x>875)return '东方大道'
 return '校园漫步'
}

