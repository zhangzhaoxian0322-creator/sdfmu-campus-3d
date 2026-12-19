"""Blender 4.2 / Cycles. North-up plan and two perspectives of Radiology."""
import sys
from pathlib import Path
D=Path(__file__).resolve().parent
base=D.parents[1]/'north-v6'
scene_code=(base/'build.py').read_text('utf8').split('cams={}')[0]
scene_code=scene_code.replace("str(D/'blender'/f)", "str(base/'blender'/f)")
scene_code=scene_code.replace('local=682<x<850 and abs(y-488.6)<.02','local=1510<x<1670 and 415<y<565')
exec(compile(scene_code,'v6-scene','exec'))
s.unit_settings.system='METRIC'
s.unit_settings.scale_length=1
rad=next(o for o in s.objects if o.name.startswith('Radiology'))
col=C[-len(rad.data.polygons):]
idx=col[:,3].astype('i')
mineral,mt,mp=helper('Radiology · cream honed panels',.57)
noise(mt,mp,29,.2,.005)
coord0=node(mt,'ShaderNodeNewGeometry')
sc=node(mt,'ShaderNodeVectorMath');sc.operation='MULTIPLY'
sc.inputs[1].default_value=(3.4,3.4,.45);link(mt,coord0.outputs[0],sc.inputs[0])
rn=node(mt,'ShaderNodeTexNoise');rn.inputs['Scale'].default_value=1.14;rn.inputs['Detail'].default_value=6
link(mt,sc.outputs[0],rn.inputs[0])
rc=node(mt,'ShaderNodeValToRGB');l,h=rc.color_ramp.elements
l.position=.25;l.color=(.695,.694,.682,1);h.position=.65;h.color=(1.024,1.024,1.02,1)
link(mt,rn.outputs[0],rc.inputs[0])
mult=node(mt,'ShaderNodeMixRGB');mult.blend_type='MULTIPLY';mult.inputs[0].default_value=1
link(mt,next(n for n in mt.nodes if n.type=='VERTEX_COLOR').outputs[0],mult.inputs[1])
link(mt,rc.outputs[0],mult.inputs[2]);link(mt,mult.outputs[0],mp.inputs[0])
rad.data.materials.append(mineral)
idx[(idx==0)&(col[:,0]>187)]=3
aqua,at,ap=helper('Radiology · silk blue insulating glazing',.15,.33)
ap.inputs['Coat Weight'].default_value=.35
link(at,next(n for n in at.nodes if n.type=='VERTEX_COLOR').outputs[0],ap.inputs['Emission Color'])
ap.inputs['Emission Strength'].default_value=.21
rad.data.materials.append(aqua);idx[idx==1]=4
brass,bt,bp=helper('Radiology · gilt letters',.29,.69)
bp.inputs['Coat Weight'].default_value=.33
rad.data.materials.append(brass);idx[(col[:,:3]==[187,139,45]).all(1)]=5
canopy,cr,cp=helper('Radiology · fan canopy',.12)
cp.inputs['Transmission Weight'].default_value=.69
cp.inputs['IOR'].default_value=1.46
cp.inputs['Alpha'].default_value=.69
rad.data.materials.append(canopy);idx[(col[:,:3]==[183,214,212]).all(1)]=6
rad.data.polygons.foreach_set('material_index',idx)
cams={}
for name,loc,targ,lens in [
 ('front',(1633,524,9.55),(1604,495,9.94),25.0),
 ('air',(1658,553,67),(1594,485,8.),27.8),
 ('top',(1593,485,177),(1593,485,0),40)]:
 cam=b.data.objects.new(name,b.data.cameras.new(name));s.collection.objects.link(cam)
 cam.location=coord(*loc)
 if name=='top':
  cam.data.type='ORTHO';cam.data.ortho_scale=207
  cam.rotation_euler=(0,0,0)
 else:cam.rotation_euler=(coord(*targ)-cam.location).to_track_quat('-Z','Y').to_euler()
 cam.data.clip_end=6000;cam.data.lens=lens;cams[name]=cam
s.camera=cams['front']
s.cycles.samples=40
s.cycles.max_bounces=5
s.cycles.use_adaptive_sampling=True
s.cycles.adaptive_threshold=.024
s.view_settings.look='AgX - Medium High Contrast'
light(44,-68)
sun.angle=.055
s.view_settings.exposure=-.37
mul.inputs[1].default_value=.00033
r.filepath='//../renders/'
test='test' in sys.argv
if test:
 r.resolution_percentage=32;s.cycles.samples=5
else:
 b.ops.wm.save_as_mainfile(filepath=str(D/'blender/radiology.blend'),compress=True)
for name in sys.argv[sys.argv.index('--')+1:]:
 if name not in cams:continue
 s.camera=cams[name]
 r.filepath=str(D/'renders'/(('test-' if test else '')+name+'.png'))
 b.ops.render.render(write_still=True);print('SAVED',name,flush=True)

