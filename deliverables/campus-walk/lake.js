import * as T from 'three'
// The campus terrain is horizontal. Project a second, reflected view into
// only the lake pixels. The rest of the atlas keeps its original lighting.
export function lakeView(renderer,scene,floor,distant,water,lite) {
 const mirror=new T.PerspectiveCamera(), projection=new T.Matrix4()
 const rt=new T.WebGLRenderTarget(lite?320:768,lite?192:432)
 floor.material.onBeforeCompile=shader=>{
  shader.uniforms.mirrorView={value:rt.texture}
  shader.uniforms.waterMask={value:water}
  shader.uniforms.reflected={value:projection}
  shader.vertexShader='varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworldPoint=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader=`varying vec3 worldPoint;
    uniform sampler2D mirrorView,waterMask;
    uniform mat4 reflected;
    float grain(vec2 v){
      vec3 a=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z)-.5;
    }
    float waterNoise(vec2 p){return fract(sin(dot(p,vec2(61.43,15.12)))*723.7);}
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float onLake=texture2D(waterMask,vMapUv).r;
    vec2 xy=worldPoint.xz+vec2(729.,578.);
    vec2 fw=max(fwidth(xy),vec2(.0001));
    float distFoot=distance(cameraPosition,worldPoint);
    if(onLake<.05 && distFoot<100.){
      float nearGround=1.-smoothstep(35.,100.,distFoot);
      float coarse=grain(floor(xy*8.));
      float fine=grain(floor(xy*63.))*(1.-smoothstep(.009,.058,length(fw)));
      float medium=grain(floor(xy*23.))*(1.-smoothstep(.025,.15,length(fw)));
      float grass=smoothstep(.003,.055,diffuseColor.g-diffuseColor.r);
      vec3 detail=outgoingLight;
      float pavement=0.;
      float fromRoad=abs(xy.y-494.);
      if(xy.x>674.&&xy.x<856.&&xy.y>490.&&xy.y<501.55){
        float tone=clamp(dot(outgoingLight,vec3(.26,.57,.17))/max(.03,dot(diffuseColor.rgb,vec3(.26,.57,.17))),.35,1.3);
        if(fromRoad<=4.){
          detail=vec3(.115,.118,.122)*tone;
          float white=1.-smoothstep(.055,.065+fw.y,abs(fromRoad-3.30));
          detail+=vec3(.26,.245,.205)*white*tone;
          float tram=abs(abs(fromRoad-1.66)-.73);
          detail*=1.-.09*(1.-smoothstep(.06,.29,tram));
        }else{
          detail=vec3(.364,.334,.295)*tone;
          pavement=1.;
          if(fromRoad<4.31){
            detail*=.83+.12*grain(floor(vec2(xy.x,0.)));
            detail*=.65+.35*smoothstep(.0,.028,fract(xy.x));
            if(fromRoad<4.06)detail*=.49;
          }
        }
        grass=0.;
      }else{
        pavement=(1.-grass)*smoothstep(.19,.36,diffuseColor.r);
      }
      vec2 paving=xy/vec2(.66,.35);
      paving.x+=.5*mod(floor(paving.y),2.);
      vec2 seam=abs(fract(paving+.5)-.5)*vec2(.66,.35);
      float split=1.-smoothstep(.003,.009+.4*length(fw),min(seam.x,seam.y));
      float fade=1.-smoothstep(.03,.18,length(fw));
      detail*=1.+pavement*fade*(grain(floor(paving))*.107-.32*split);
      detail*=1.+(.38+.37*grass)*fine+(.15+.3*grass)*medium+(.04+.11*grass)*coarse;
      outgoingLight=mix(outgoingLight,detail,nearGround);
    }
    if(onLake>0.01){
      vec4 clip=reflected*vec4(worldPoint,1.);
      vec2 proj=clip.xy/clip.w*.5+.5;
      float l=worldPoint.x*.41+worldPoint.z*1.13;
      float w=sin(l*3.+sin(worldPoint.x*2.2))*0.5+sin(l*9.4)*.3+waterNoise(floor(worldPoint.xz*vec2(3.,6.)))*.42;
      vec3 refl=texture2D(mirrorView,proj+vec2(.002,.006)*w).rgb;
      float grazing=1.-normalize(cameraPosition-worldPoint).y;
      vec3 lake=mix(outgoingLight*vec3(.65,.84,.86),refl,.088+.42*grazing*grazing)+vec3(.005,.011,.009)*w;
      outgoingLight=mix(outgoingLight,lake,smoothstep(.22,.85,onLake));
    }
    #include <opaque_fragment>`)
 }
 return (camera,target)=>{
  mirror.copy(camera,false)
  mirror.position.y=2*floor.position.y-camera.position.y
  mirror.up.set(0,-1,0)
  mirror.lookAt(target.x,2*floor.position.y-target.y,target.z)
  mirror.updateMatrixWorld()
  projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
  floor.visible=distant.visible=false
  renderer.setRenderTarget(rt)
  try{renderer.render(scene,mirror)}finally{renderer.setRenderTarget(null);floor.visible=distant.visible=true}
 }
}
