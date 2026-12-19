"""Use the same campus scene as V6 but load the playable mesh from this folder.
Run in Blender 4.2 LTS: -b --factory-startup --python-exit-code 1 -P render.py -- [test] east approach aerial
"""
import sys
from pathlib import Path
D=Path(__file__).resolve().parent
base=D.parents[1]/'north-v6'
scene_code=(base/'build.py').read_text('utf8').split('cams={}')[0]
scene_code=scene_code.replace("str(D/'blender'/f)", "str(base/'blender'/f)")
scene_code=scene_code.replace('local=682<x<850 and abs(y-488.6)<.02','local=(682<x<850 and abs(y-488.6)<.02) or (1560<x<1710 and 495<y<655)')
exec(compile(scene_code,'v6-scene','exec'))
# Higher-frequency finish and rain marks on just the gate, using metre coordinates.
gate=next(x for x in s.objects if x.name.startswith('East Gate'))
def finish(name,rough,stretch,dark,bright,grain,strength):
 matl,tr,shader=helper(name,rough)
 vc=next(n for n in tr.nodes if n.type=='VERTEX_COLOR')
 xyz=node(tr,'ShaderNodeNewGeometry')
 vec=node(tr,'ShaderNodeVectorMath');vec.operation='MULTIPLY'
 vec.inputs[1].default_value=stretch;link(tr,xyz.outputs[0],vec.inputs[0])
 veil=node(tr,'ShaderNodeTexNoise')
 veil.inputs['Scale'].default_value=1.
 veil.inputs['Detail'].default_value=6.
 veil.inputs['Roughness'].default_value=.66
 link(tr,vec.outputs[0],veil.inputs[0])
 ramp=node(tr,'ShaderNodeValToRGB');lo,hi=ramp.color_ramp.elements
 lo.position=.26;hi.position=.71
 lo.color=(*([dark]*3),1);hi.color=(*([bright]*3),1)
 link(tr,veil.outputs[0],ramp.inputs[0])
 mix=node(tr,'ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1.
 link(tr,vc.outputs[0],mix.inputs[1]);link(tr,ramp.outputs[0],mix.inputs[2]);link(tr,mix.outputs[0],shader.inputs[0])
 noise(tr,shader,grain,strength,.008)
 gate.data.materials.append(matl)
finish('East · rose stone',.54,(3.9,3.9,.71),.42,1.13,36,.19)
finish('East · approach asphalt',.94,(.4,1.65,1.65),.49,.94,55,.51)
lettering,lt,lp=helper('East · gilded letters',.29,.58)
lp.inputs['Coat Weight'].default_value=.36
gate.data.materials.append(lettering)
cols=C[-len(gate.data.polygons):]
indices=cols[:,3].astype('i')
stone=(indices==0)&(cols[:,0]>cols[:,1]*1.26)&(cols[:,0]<175)
indices[stone]=3
indices[(cols[:,:3]==[103,104,104]).all(1)]=4
indices[(cols[:,:3]==[255,204,104]).all(1)]=5
fixture,ft,fp=helper('East · soffit light',.4)
fp.inputs['Emission Color'].default_value=(1.,.86,.64,1)
fp.inputs['Emission Strength'].default_value=1.5
gate.data.materials.append(fixture)
indices[(cols[:,:3]==[240,238,215]).all(1)]=6
gate.data.polygons.foreach_set('material_index',indices)
s.unit_settings.system='METRIC'
s.unit_settings.scale_length=1
s.cycles.max_bounces=5
s.cycles.samples=40
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.027
s.view_settings.look='AgX - Medium High Contrast'
mul.inputs[1].default_value=.000275
cams={}
for name,pos,target,lens in [
 ('east',(1715,579,2.25),(1653,579,10.64),23.6),
 ('approach',(1702,552.4,3.02),(1653,575,9.6),21.4),
 ('aerial',(1738,630,53),(1650,580,7.2),34.5),
 ('detail',(1704.5,579,1.42),(1653,579,5.95),30.35)]:
 cam=b.data.objects.new(name,b.data.cameras.new(name));s.collection.objects.link(cam)
 cam.location=coord(*pos)
 cam.rotation_euler=(coord(*target)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.lens=lens;cam.data.clip_end=5900;cams[name]=cam
cams['detail'].data.shift_y=.158
s.camera=cams['east']
light(29,-39)
s.view_settings.exposure=-.27
test='test' in sys.argv
r.filepath='//../renders/'
if test:
 r.resolution_percentage=33;s.cycles.samples=5
else:
 b.ops.wm.save_as_mainfile(filepath=str(D/'blender/east-gate.blend'),compress=True)
for n in sys.argv[sys.argv.index('--')+1:]:
 if n not in cams:continue
 # A low, warm light for the matched frontal view; daylight for the others.
 if n=='detail':
  light(12,-61,True)
  sun.energy=3.6;sun.color=(1.,.78,.58)
  gradient.inputs[1].default_value=(10.4,4.35,1.13,1)
  gradient.inputs[2].default_value=(1.24,1.46,2.02,1)
  clouds.inputs[2].default_value=(5.7,4.32,4.2,1)
  mi.position=.462;ma.position=.667
  s.view_settings.exposure=.035
 else:
  light(29,-39)
  gradient.inputs[1].default_value=(3.81,4.78,5.67,1)
  gradient.inputs[2].default_value=(.44,1.66,3.42,1)
  clouds.inputs[2].default_value=(7.3,7.5,7.89,1)
  mi.position=.532;ma.position=.68
  s.view_settings.exposure=-.27
 s.camera=cams[n]
 r.filepath=str(D/'renders'/(('test-' if test else '')+n+'.png'))
 b.ops.render.render(write_still=True)
 print('SAVED',n,flush=True)
