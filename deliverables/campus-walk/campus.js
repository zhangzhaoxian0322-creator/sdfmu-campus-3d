import * as T from 'three'
export const get=f=>window.embedded?.['/air/'+f]||'/air/'+f
const vector=(x,y,z)=>new T.Vector3(x-729,z,y-578)
export async function read(){
 const a=await fetch(get('model.gz'));if(!a.ok)throw Error('模型文件缺失')
 const raw=await a.arrayBuffer()
 const data=new DataView(raw).getUint16(0)===0x1f8b ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : raw
 const [n,f,k]=new Uint32Array(data,0,3)
 let cur=12
 const read=(type,num)=>{let v=new type(data,cur,num);cur+=v.byteLength;return v}
 return {n,f,k,vs:read(Float32Array,3*n),fs:read(Uint32Array,3*f),cs:read(Uint8Array,4*f),ts:read(Float32Array,6*k)}
}
export function architecture({f,vs,fs,cs}){
 const g=new T.BufferGeometry(),pos=new Float32Array(9*f),col=new Float32Array(9*f),finish=new Float32Array(3*f),clr=new T.Color()
 // Put the curved lobby canopy in a separate transparent draw, after all opaque walls.
 let opaque=0
 for(let i=0;i<f;i++){
  const pane=cs[4*i+3]===1&&cs[4*i]===183&&cs[4*i+1]===214&&cs[4*i+2]===212
  const face=pane?f-1-(i-opaque):opaque++
  clr.setRGB(cs[i*4]/255,cs[i*4+1]/255,cs[i*4+2]/255,T.SRGBColorSpace)
  for(let j=0;j<3;j++){
   const idx=3*fs[3*i+j],off=9*face+3*j
   pos[off]=vs[idx]-729;pos[off+1]=vs[idx+2];pos[off+2]=vs[idx+1]-578
   clr.toArray(col,off);finish[3*face+j]=cs[4*i+3]
  }
 }
 g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();g.setAttribute('finishId',new T.BufferAttribute(finish,1))
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float finishId;varying float vFinish;varying vec3 campusPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncampusPosition=position;vFinish=finishId;')
  shader.fragmentShader='varying float vFinish;varying vec3 campusPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 tile=floor(campusPosition*vec3(.47,.25,.47));
    float fleck=fract(sin(dot(tile,vec3(5.13,8.57,4.75)))*1253.5);
    float dust=fract(sin(dot(floor(campusPosition*2.4),vec3(7.4,12.1,6.15)))*2414.);
    float strength=diffuseColor.r < .12 ? .55 : .17;
    if(vFinish<.5){
      // East forecourt: asphalt grain and stone streaks in local metres.
      if(campusPosition.x>910. && abs(campusPosition.z-1.)<42.){
        vec3 world=campusPosition;
        bool road=world.y<.08 && abs(world.z-1.)<17.;
        vec3 at=road?world*vec3(.78,1.,2.7):world*vec3(2.8,.42,2.8);
        float streak=fract(sin(dot(floor(at),vec3(5.13,8.57,4.75)))*1253.5);
        float grain=fract(sin(dot(floor(world*28.),vec3(7.4,12.1,6.15)))*2414.);
        float fade=1.-smoothstep(14.,58.,distance(cameraPosition,world));
        diffuseColor.rgb*=(road?.82:.94)+(streak-.5)*.083+(dust-.5)*.086+(grain-.5)*.31*fade;
       }else if(abs(campusPosition.x-875.)<61. && abs(campusPosition.z+83.)<46.){
        float stone=fract(sin(dot(floor(campusPosition*vec3(13.,2.,13.)),vec3(3.08,6.15,5.13)))*2356.);
        diffuseColor.rgb*=.94+.054*(fleck-.5)+.042*(dust-.5)+.072*(stone-.5);
      }else diffuseColor.rgb*=.91+(fleck-.5)*strength+(dust-.5)*.102;
    } else if(vFinish<1.5){
      vec3 toEye=normalize(cameraPosition-campusPosition);
      vec3 flatN=normalize(cross(dFdx(campusPosition),dFdy(campusPosition)));
      vec3 ref=reflect(-toEye,flatN);
      float fresnel=pow(1.-abs(dot(flatN,toEye)),3.);
      float sky=smoothstep(-.13,.17,ref.y);
      vec3 glazing=mix(vec3(.021,.052,.038),vec3(.38,.61,.76),sky);
      diffuseColor.rgb=mix(diffuseColor.rgb*.89,glazing,.12+fresnel*.48);
    } else {diffuseColor.rgb*=.98;}
  `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    if(vFinish>.5) roughnessFactor=vFinish<1.5?.26:.44;
  `)
 }
 const panes=new T.MeshStandardMaterial({color:0xaac7ca,roughness:.19,metalness:.07,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide})
 panes.forceSinglePass=true
 g.addGroup(0,opaque*3,0)
 if(opaque<f)g.addGroup(opaque*3,(f-opaque)*3,1)
 const mesh=new T.Mesh(g,[mat,panes])
 mesh.receiveShadow=mesh.castShadow=true;return mesh
}
export function forest(scene,{k,ts},lite){
 const palette=[0x516d35,0x415e38,0x637536,0x38583f,0x5e7430,0x395739,0x60773c,0x41572f,0x5c6d37,0x354c39,0x737940,0x4e783d].map(v=>new T.Color(v))
 const dummy=new T.Object3D(),shade=new T.Color()
 const bark=new T.InstancedMesh(new T.CylinderGeometry(.018,.052,.6,4,1,true).translate(0,.3,0),new T.MeshLambertMaterial({color:0x5f5040}),k)
 let seed=1616;const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const parts=[]
 for(let j=0;j<(lite?2:6);j++){
  let phi=j*2.4
  const v=new T.IcosahedronGeometry(1,0).attributes.position
  for(let i=0;i<v.count;i++){
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   const r=j===0?.91:.59
   parts.push(x*r+(j?.51*Math.sin(phi):0),y*(j?.21:.36)+(j?.5+.26*rand():.66),z*r+(j?.51*Math.cos(phi):0))
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(parts,3));g.computeVertexNormals()
 const foliage=new T.InstancedMesh(g,new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide}),k)
 for(let i=0;i<k;i++){
  const [x,y,r,h,kind,rot]=ts.subarray(i*6,i*6+6)
  dummy.scale.set(r,h,r);dummy.rotation.y=rot;dummy.position.set(x-729,0,y-578);dummy.updateMatrix()
  foliage.setMatrixAt(i,dummy.matrix);bark.setMatrixAt(i,dummy.matrix)
  foliage.setColorAt(i,shade.copy(palette[kind]).multiplyScalar(.77+rand()*.5))
 }
 foliage.castShadow=true;foliage.material.colorWrite=false;foliage.material.depthWrite=false;scene.add(foliage,bark);return foliage
}

