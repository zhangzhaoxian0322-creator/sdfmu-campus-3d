import * as T from 'three'
export function crowns(scene,{k,ts},maps){
 const plane=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
 g.index=plane.index;g.attributes=plane.attributes;g.instanceCount=k
 const offset=new Float32Array(k*3),params=new Float32Array(k*4)
 for(let i=0;i<k;i++){
  const [x,y,r,h,kind,a]=ts.subarray(i*6,i*6+6)
  offset.set([x-729,h*.5,y-578],3*i);params.set([r,h,kind,a],4*i)
 }
 g.setAttribute('anchor',new T.InstancedBufferAttribute(offset,3))
 g.setAttribute('info',new T.InstancedBufferAttribute(params,4))
 maps.forEach(t=>{t.colorSpace=T.SRGBColorSpace})
 const m=new T.ShaderMaterial({
 uniforms:{hazeDensity:{value:.00235},low:{value:maps[0]},mid:{value:maps[1]},high:{value:maps[2]}},
 vertexShader:`
 attribute vec3 anchor;
 attribute vec4 info;
 varying vec2 tex;
 varying vec3 meta;
 void main(){
  vec3 dir=cameraPosition-anchor;
  float dist=length(dir);dir/=dist;
  if(dist>2650.){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 right=normalize(vec3(dir.z+0.0001,0.,-dir.x));
  vec3 up=cross(dir,right);
  float elev=clamp(dir.y,0.,1.);
  float sizeY=mix(info.y/2.7,info.x,elev*elev);
  vec3 pos=anchor+3.7*(position.x*right*info.x+position.y*up*sizeY);
  vec2 localUV=uv;
  if(info.w>3.14)localUV.x=1.-localUV.x;
  tex=(vec2(mod(info.z,4.),3.-floor(info.z/4.))+.038+.924*localUV)*.25;
  meta=vec3(elev,.80+.042*info.w,dist);
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
 fragmentShader:`
 uniform sampler2D low,mid,high;uniform float hazeDensity;
 varying vec2 tex;
 varying vec3 meta;
 void main(){
  vec4 c;
  if(meta.x<.58)c=texture2D(low,tex);else if(meta.x<.89)c=texture2D(mid,tex);else c=texture2D(high,tex);
  if(c.a<.44 || meta.z<1.18)discard;
  vec3 rgb=c.rgb*meta.y;
  float haze=1.-exp(-pow(meta.z*hazeDensity,2.));
  gl_FragColor=vec4(mix(rgb,vec3(.54,.66,.75),haze),1.);
  #include <colorspace_fragment>
 }`})
 const obj=new T.Mesh(g,m);obj.frustumCulled=false;obj.renderOrder=2;scene.add(obj);return m.uniforms.hazeDensity
}
