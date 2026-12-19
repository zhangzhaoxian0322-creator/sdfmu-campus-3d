import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export function student(scene){
 const root=new T.Group();scene.add(root)
 const mats=new Map()
 const navy=0x242e42, violet=0x69447d, hair=0x292026, cream=0xece5d9,skin=0xe9b797
 function group(parent,x,y,z){
  const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 function piece(parent,x,y,z,w,h,d,tint,round=.025){
  if(!mats.has(tint))mats.set(tint,new T.MeshStandardMaterial({color:tint,roughness:.8}))
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,round),mats.get(tint))
  m.position.set(x,y,z);parent.add(m);return m
 }
 const body=group(root,0,.87,0)
 piece(body,0,.24,0,.421,.56,.255,violet,.091)
 piece(body,0,.04,0,.43,.072,.266,0x4a335e)
 piece(body,0,.33,-.125,.019,.43,.012,cream)
 piece(body,0,.54,0,.185,.18,.158,skin)
 piece(body,0,.704,-.018,.292,.337,.28,skin,.109)
 piece(body,0,.807,-.006,.327,.192,.327,hair,.078)
 piece(body,0,.727,.063,.32,.208,.204,hair,.068)
 piece(body,0,.675,.193,.137,.197,.124,hair,.054).rotation.x=-.28
 for(let i=-1;i<=1;i+=2){
  piece(body,i*.065,.694,-.159,.027,.04,.012,hair,.006)
  piece(body,i*.144,.671,-.016,.038,.066,.056,skin)
  piece(body,i*.138,.303,-.116,.051,.477,.061,navy)
  piece(body,i*.138,.512,0,.053,.066,.279,navy)
 }
 piece(body,0,.484,.125,.4,.153,.155,cream,.06)
 piece(body,0,.224,.196,.383,.48,.19,navy,.063)
 piece(body,0,.16,.287,.312,.212,.091,0x404d63,.042)
 piece(body,0,.21,.334,.278,.013,.011,0xc2b4a4)
 piece(body,.115,.19,.343,.017,.041,.011,cream)
 piece(body,0,.36,.297,.081,.049,.01,0xbf8054)
 const legs=[],arms=[],knees=[]
 for(const side of [-1,1]){
  const leg=group(body,side*.112,.005,0)
  piece(leg,0,-.218,0,.181,.487,.198,navy,.054)
  const knee=group(leg,0,-.416,0)
  piece(knee,0,-.176,0,.161,.406,.172,navy,.048)
  piece(knee,0,-.381,-.041,.175,.11,.283,cream,.04)
  piece(knee,0,-.436,-.041,.184,.047,.294,0xc8c1b6,.02)
  const arm=group(body,side*.266,.441,0)
  piece(arm,0,-.187,0,.148,.52,.188,cream,.069)
  piece(arm,0,-.426,0,.144,.076,.169,violet)
  piece(arm,0,-.503,0,.116,.127,.117,skin,.041)
  legs.push(leg);knees.push(knee);arms.push(arm)
 }
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32)
 gradient.addColorStop(0,'#090f19a0');gradient.addColorStop(1,'#090f1900');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64)
 const shadow=new T.Mesh(new T.PlaneGeometry(1.13,.86),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;scene.add(shadow)
 let phase=0
 return (p,visible,dt)=>{
  root.visible=shadow.visible=visible
  root.position.set(p.x-729,p.eye,p.z-578)
  shadow.position.copy(root.position);shadow.position.y=p.h+.036
  const delta=p.dir-root.rotation.y
  root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-14*dt))
  const run=Math.min(1,p.pace/6.7),weight=Math.min(1,p.pace/1.6)
  phase+=dt*(6.3+run*6.6)*weight
  body.position.y=.87+Math.abs(Math.sin(phase))*.044*weight
  body.rotation.x=-.11*run
  body.rotation.y=Math.sin(phase)*.067*weight
  for(let i=0;i<2;i++){
   const u=phase+i*Math.PI
   legs[i].rotation.x=Math.sin(u)*(.42+.37*run)*weight
   knees[i].rotation.x=-Math.max(0,Math.cos(u))*(.36+.58*run)*weight
   arms[i].rotation.x=-Math.sin(u)*(.39+.38*run)*weight+.085
  }
 }
}
