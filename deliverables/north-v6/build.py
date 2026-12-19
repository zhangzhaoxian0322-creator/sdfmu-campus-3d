import bpy as b,sys,numpy as np,random as rnd,math,time
from mathutils import Vector,Matrix
from math import sin,cos,pi
from pathlib import Path
D=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;r=s.render
rnd.seed(116);np.random.seed(93)
def node(t,n):return t.nodes.new(n)
def link(t,a,c):t.links.new(a,c)
def mat(name,rough=.65,metal=0):
 m=b.data.materials.new(name);m.use_nodes=True;t=m.node_tree
 p=next(i for i in t.nodes if i.type=='BSDF_PRINCIPLED')
 p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 return m,t,p
def helper(name,rough=.7,metal=0):
 m,t,p=mat(name,rough,metal)
 a=node(t,'ShaderNodeVertexColor');a.layer_name='RGB';a.location=(-470,0)
 link(t,a.outputs[0],p.inputs[0]);return m,t,p
def packed(t,f):
 a=node(t,'ShaderNodeTexImage');a.image=b.data.images.load(str(D/'blender'/f));a.image.pack();a.location=(-810,200);return a
def noise(t,p,scale,strength,d):
 n=node(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=5;n.location=(-830,-400)
 geo=node(t,'ShaderNodeNewGeometry');geo.location=(-1150,-300)
 link(t,geo.outputs[0],n.inputs[0]);bu=node(t,'ShaderNodeBump');bu.location=(-500,-280);bu.inputs['Strength'].default_value=strength;bu.inputs['Distance'].default_value=d
 link(t,n.outputs[0],bu.inputs['Height']);link(t,bu.outputs[0],p.inputs['Normal'])
def obj(name,v,f,m,col=None):
 g=b.data.meshes.new(name);g.from_pydata(v,[],f);g.update()
 for a in m:g.materials.append(a)
 if col is not None:
  attr=g.color_attributes.new(name='RGB',type='BYTE_COLOR',domain='CORNER')
  colors=np.repeat(np.asarray(col)[:,:3],3,axis=0).astype('f')/255
  out=np.ones((len(colors),4),'f');out[:,:3]=colors
  attr.data.foreach_set('color_srgb',out.ravel())
 ob=b.data.objects.new(name,g);s.collection.objects.link(ob);return ob
with open(D/'blender/blocks.bin','rb') as file:
 nv,nf,nt=np.fromfile(file,'<u4',3)
 V=np.fromfile(file,'<f4',3*nv).reshape(-1,3);F=np.fromfile(file,'<u4',3*nf).reshape(-1,3)
 C=np.fromfile(file,'u1',4*nf).reshape(-1,4);T=np.fromfile(file,'<f4').reshape(-1,6)
def coord(x,y,z):return Vector((x-729,578-y,z))
V[:,0]-=729;V[:,1]=578-V[:,1]
m,t,p=helper('Mineral · dalle');noise(t,p,1.9,.28,.07)
# rain / sun wear on roof and stone
vc=next(n for n in t.nodes if n.type=='VERTEX_COLOR')
dirt=node(t,'ShaderNodeTexNoise');dirt.inputs['Scale'].default_value=.33;dirt.inputs['Detail'].default_value=7;dirt.inputs['Roughness'].default_value=.73
link(t,node(t,'ShaderNodeNewGeometry').outputs[0],dirt.inputs[0])
ramp=node(t,'ShaderNodeValToRGB');mn,mx=ramp.color_ramp.elements;mn.color=(.35,.34,.309,1);mn.position=.20;mx.position=.7
mx.color=(1.13,1.13,1.13,1)
link(t,dirt.outputs[0],ramp.inputs[0])
mult=node(t,'ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
link(t,vc.outputs[0],mult.inputs[1]);link(t,ramp.outputs[0],mult.inputs[2]);link(t,mult.outputs[0],p.inputs[0])
glass,gt,gp=helper('Curtain · insulated glass',.22,.45)
import json
trim,tm,tp=helper('Library · brushed metal',.37,.32)
gp.inputs['Metallic'].default_value=.32
gp.inputs['Roughness'].default_value=.165
link(gt,next(n for n in gt.nodes if n.type=='VERTEX_COLOR').outputs[0],gp.inputs['Emission Color'])
gp.inputs['Emission Strength'].default_value=.23
for label,i,j,k,l in json.loads((D/'blender/groups.json').read_text('utf8')):
 verts=V[i:j];faces=F[k:l]-i;cols=C[k:l]
 o=obj(label,verts.tolist(),faces.tolist(),[m,glass,trim],cols)
 o.data.polygons.foreach_set('material_index',cols[:,3].astype('i'))

m,t,p=mat('Ground · concept, not an orthophoto',.84)
tex=packed(t,'ground.jpg');link(t,tex.outputs[0],p.inputs[0]);noise(t,p,2,.29,.07)
water=node(t,'ShaderNodeBsdfPrincipled');water.location=(-210,-700)
water.inputs[0].default_value=(.034,.088,.062,1);water.inputs['Roughness'].default_value=.165;water.inputs['Metallic'].default_value=.23;water.inputs['IOR'].default_value=1.333
noise(t,water,1.52,.76,.115)
wm=packed(t,'water.png');wm.location=(-810,-770)
mix=node(t,'ShaderNodeMixShader');mix.location=(260,0)
out=next(n for n in t.nodes if n.type=='OUTPUT_MATERIAL');out.location=(550,0)
link(t,wm.outputs[0],mix.inputs[0]);link(t,p.outputs[0],mix.inputs[1]);link(t,water.outputs[0],mix.inputs[2]);link(t,mix.outputs[0],out.inputs[0])
o=obj('Surface · reference grid',[coord(x,y,-.02) for x,y in [(-160,1350),(2180,1350),(2180,-220),(-160,-220)]],[(0,1,2,3)],[m])
uv=o.data.uv_layers.new()
for i,q in enumerate([(0,0),(1,0),(1,1),(0,1)]):uv.data[i].uv=q
# discrete leaf geometry branching around tiered shoots; instances reuse meshes
leaves,lt,lp=helper('Canopy · summer',.86)
lp.inputs['Specular IOR Level'].default_value=.23
la=next(n for n in lt.nodes if n.type=='VERTEX_COLOR')
link(lt,la.outputs[0],lp.inputs['Emission Color']);lp.inputs['Emission Strength'].default_value=.16
def make_tree(k,street=False):
 rng=np.random.default_rng(101+k);R=rng.uniform
 color=np.array([(79,113,46),(73,101,54),(97,123,55),(67,102,58),(98,120,48),(61,94,58),(114,129,54),(63,93,46),(94,108,45),(53,86,54),(113,119,48),(83,121,64)][k])
 v=[];f=[];c=[];brown=(82,69,54)
 def branch(a,u,d):
  z=Vector(u)-Vector(a);m=z.to_track_quat('Z','Y').to_matrix()
  j=len(v)
  for q,r0 in ((a,d),(u,d*.43)):
   for i in range(5):v.append(Vector(q)+m@Vector((r0*cos(i*2*pi/5),r0*sin(i*2*pi/5),0)))
  for i in range(5):
   n=(i+1)%5;f.extend([(i+j,n+j,n+j+5),(j+i,j+5+n,j+i+5)]);c.extend([brown,brown])
 branch((0,0,-.04),(0,0,.79),.052)
 buds=[]
 for j in range(23):
  a=j*2.4+R(-.24,.24);z=R(.4,.93);rad=(1-((z-.63)/.4)**2)**.55*R(.4,.9)
  if k in (3,8):rad*=.64
  if k==9:rad*=1.47-z
  x,y=cos(a)*rad,sin(a)*rad
  branch((0,0,z*.59),(x,y,z),.022)
  for i in range(8):
   ax=R(0,pi*2);r0=R(.04,.22)
   end=(x+r0*cos(ax),y+r0*sin(ax),z+R(-.018,.08))
   branch((x*.61,y*.61,z*.87),end,.008);buds.append(end)
 pts=np.repeat(np.array(buds),192 if street else 64,axis=0);n=len(pts)
 ctr=pts+rng.normal(size=(n,3))*[.108,.108,.037]
 scale=R(.43,1.31,(n,1))*[.1,.1,.033]
 if street:scale=np.minimum(scale*.57,[.065,.065,.021])
 uu=rng.normal(size=(n,3))*scale;vv=rng.normal(size=(n,3))*scale*.8
 vs=np.stack((ctr-uu,ctr+uu-vv,ctr+vv),axis=1).reshape(-1,3)
 # varying sunlit ends
 rgb=color[None,:]*[.81,.86,1.12]*(.55+.68*ctr[:,2:3])*R(.63,1.32,(n,1))
 for q in v:q[2]*=2.7
 vs[:,2]*=2.7
 ff=np.arange(n*3).reshape(-1,3)+len(v)
 ob=obj('Crown %02d'%k,v+vs.tolist(),f+ff.tolist(),[leaves],np.vstack([c,rgb]));return ob
trees=b.data.collections.new('Trees');s.collection.children.link(trees)
for k in range(12):
 proto=make_tree(k);mesh=proto.data;s.collection.objects.unlink(proto)
 fine=None
 for j,(x,y,a,h,kind,rot) in enumerate(T[T[:,4]==k]):
  local=682<x<850 and abs(y-488.6)<.02
  if local and fine is None:
   detail=make_tree(k,True);fine=detail.data;b.data.objects.remove(detail,do_unlink=True)
  ob=b.data.objects.new('T%02d.%04d'%(k,j),fine if local else mesh);trees.objects.link(ob);ob.location=coord(x,y,0);ob.scale=(a,a,h/2.7);ob.rotation_euler.z=float(rot);ob.display_type='BOUNDS'
 b.data.objects.remove(proto)
print('TREE_COUNT',len(trees.objects),flush=True)
# sky & indirect illumination
s.world=b.data.worlds.new('Aerial atmosphere');s.world.use_nodes=True
t=s.world.node_tree
bg=next(n for n in t.nodes if n.type=='BACKGROUND');sky=node(t,'ShaderNodeTexSky');sky.sky_type='NISHITA';sky.sun_disc=False;sky.location=(-570,70)
# Camera only: lightweight procedural horizon and cloud field, Nishita for GI/reflections
direction=node(t,'ShaderNodeTexCoord').outputs['Generated']
splitXYZ=node(t,'ShaderNodeSeparateXYZ');link(t,direction,splitXYZ.inputs[0])
h=node(t,'ShaderNodeMath');h.operation='MULTIPLY';h.inputs[1].default_value=3.65
link(t,splitXYZ.outputs[2],h.inputs[0])
gradient=node(t,'ShaderNodeMixRGB');gradient.inputs[1].default_value=(3.81,4.78,5.67,1);gradient.inputs[2].default_value=(.44,1.66,3.42,1)
link(t,h.outputs[0],gradient.inputs[0])
plane=node(t,'ShaderNodeVectorMath');plane.operation='SCALE';link(t,direction,plane.inputs[0])
inv=node(t,'ShaderNodeMath');inv.operation='DIVIDE';inv.inputs[0].default_value=1
plus=node(t,'ShaderNodeMath');plus.operation='ADD';plus.inputs[1].default_value=.075;link(t,splitXYZ.outputs[2],plus.inputs[0]);link(t,plus.outputs[0],inv.inputs[1]);link(t,inv.outputs[0],plane.inputs['Scale'])
field=node(t,'ShaderNodeTexNoise');field.inputs['Scale'].default_value=1.6;field.inputs['Detail'].default_value=8;field.inputs['Roughness'].default_value=.57;link(t,plane.outputs[0],field.inputs[0])
mask=node(t,'ShaderNodeValToRGB');mi,ma=mask.color_ramp.elements;mi.position=.532;ma.position=.68
link(t,field.outputs[0],mask.inputs[0]);clouds=node(t,'ShaderNodeMixRGB')
link(t,mask.outputs[0],clouds.inputs[0]);link(t,gradient.outputs[0],clouds.inputs[1]);clouds.inputs[2].default_value=(7.3,7.5,7.89,1)
ray=node(t,'ShaderNodeLightPath');env=node(t,'ShaderNodeMixRGB');link(t,ray.outputs[0],env.inputs[0]);link(t,sky.outputs[0],env.inputs[1]);link(t,clouds.outputs[0],env.inputs[2]);link(t,env.outputs[0],bg.inputs[0])
sun=b.data.lights.new('Sun','SUN');sun.angle=.032
so=b.data.objects.new('Sun',sun);s.collection.objects.link(so)
def light(alt,angle,dusk=False):
 a=math.radians(angle);e=math.radians(alt)
 sky.sun_elevation=e;sky.sun_rotation=a-pi/2;sky.dust_density=1.15
 bg.inputs[1].default_value=.38 if not dusk else .41
 so.rotation_euler=Vector((cos(a)*cos(e),sin(a)*cos(e),sin(e))).to_track_quat('Z','Y').to_euler()
 sun.energy=6.5 if not dusk else 5;sun.color=(1,.885,.733) if not dusk else (1,.582,.275)
 s.view_settings.exposure=-.67 if not dusk else -.26
light(36,-48)
# depth veil from camera distance
s.use_nodes=True;ct=s.node_tree;ct.nodes.clear()
rl=node(ct,'CompositorNodeRLayers');s.view_layers[0].use_pass_z=True
mul=node(ct,'CompositorNodeMath');mul.operation='MULTIPLY';mul.inputs[1].default_value=.000079
cap=node(ct,'CompositorNodeMath');cap.operation='MINIMUM';cap.inputs[1].default_value=1300;link(ct,rl.outputs['Depth'],cap.inputs[0]);link(ct,cap.outputs[0],mul.inputs[0])
mix=node(ct,'CompositorNodeMixRGB');mix.inputs[2].default_value=(.39,.51,.63,1)
link(ct,mul.outputs[0],mix.inputs[0]);link(ct,rl.outputs[0],mix.inputs[1]);link(ct,mix.outputs[0],node(ct,'CompositorNodeComposite').inputs[0])

r.engine='CYCLES';s.cycles.samples=20;s.cycles.denoiser="OPTIX";s.cycles.use_denoising=True;s.cycles.max_bounces=3;s.cycles.sample_clamp_indirect=4
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.refresh_devices()
for d in p.devices:d.use=d.type=='OPTIX'
s.cycles.device='GPU';s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Base Contrast'
r.resolution_x=3840;r.resolution_y=2160;r.resolution_percentage=100
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGB'
cams={}
for n,pos,target,lens in [
('front',(738,578,19.2),(631,578,17.8),27.5),
('northeast',(681,506,17),(596,559,12.8),28),
('southeast',(696,657,26),(594,595,13),28),
('axis',(1148,683,284),(723,581,0),40),
('library',(858,648,126),(620,577,10),48),
('bridge',(1445,1030,455),(1030,557,0),39),
('core',(790,1340,1040),(894,565,0),32),
('court',(992,302,293),(686,592,0),42),
('hall',(1526,882,232),(1190,516,0),45),
('top',(882,575,1680),(882,575,0),37),
('dusk',(1165,486,184),(706,596,0),47),
['north', (813, 602, 35), (769, 464, 12.5), 26.4],
['north-street',(766,499,1.82),(766,464,11.50),15.95],
['north-angle',(806.4,500,2.1),(794.1,481,15.85),13.8],
['south', (705, 549, 42), (769, 703, 10), 26.5],
['arc', (850, 911, 48), (762, 763, 12), 34],
['center', (1251, 643, 38.6), (1251, 508, 10), 30],
['west', (1136, 611, 58), (1250, 502, 10), 33],
['tongli', (1076, 641, 14.2), (1032, 578, 13.2), 29],
['cable', (1113, 582, 16.2), (1027, 579, 13.8), 38]]:
 c=b.data.objects.new(n,b.data.cameras.new(n));s.collection.objects.link(c)
 c.location=coord(*pos);c.rotation_euler=(coord(*target)-c.location).to_track_quat('-Z','Y').to_euler();c.data.lens=lens;c.data.clip_end=6000
 cams[n]=c
s.camera=cams['north-street'];r.filepath='//../renders/'
test='test' in sys.argv
if not test:b.ops.wm.save_as_mainfile(filepath=str(D/'blender/north-v6.blend'),compress=True)
else:r.resolution_percentage=32;s.cycles.samples=4
if 'still' in sys.argv:r.resolution_percentage=75
for n in sys.argv[sys.argv.index('--')+1:]:
 if n not in cams:continue
 if n in ('front','northeast','southeast'):light(32,-25 if n!='northeast' else 35)
 elif n=='north-street':light(41,52)
 elif n=='north-angle':light(38,-42)
 elif n in ('center','west','north','arc'):light(33,-62)
 elif n=='south':light(36,54)
 elif n in ('cable','tongli'):light(27,-46)
 elif n=='dusk':light(14,-128,True)
 else:light(36,-48)
 mul.inputs[1].default_value=.00041 if n in ('north','north-street','north-angle','south','center','west','arc','tongli','cable') else .000079
 t0=time.time();s.camera=cams[n];r.filepath=str(D/'renders'/(('test-' if test else '')+n+'.png'));b.ops.render.render(write_still=True);print('SECONDS',n,time.time()-t0,flush=True)

