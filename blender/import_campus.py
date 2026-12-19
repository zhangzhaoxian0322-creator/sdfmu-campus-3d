"""
Blender 一键导入脚本（可选）：
    blender -b -P import_campus.py -- --glb sdfmu-campus-architecture.glb --blend sdfmu-campus.blend

会清空当前场景 → 导入 GLB → 设为米制 → 添加总览相机、太阳光与淡蓝世界背景 → 设为 Eevee 1600×1000 → 保存 .blend。
适用于 Blender 4.0+（建议 4.2 LTS）。如已有固定工作流，直接手动导入 GLB 更稳妥。
"""
import argparse
import math
import os
import sys

import bpy
from mathutils import Vector


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    p = argparse.ArgumentParser()
    p.add_argument("--glb", required=True, help="GLB path")
    p.add_argument("--blend", default=None, help="output .blend path (default: same name as GLB)")
    return p.parse_args(argv)


def main():
    args = parse_args()
    glb = os.path.abspath(args.glb)
    if not os.path.isfile(glb):
        raise SystemExit(f"GLB not found: {glb}")
    blend = os.path.abspath(args.blend) if args.blend else os.path.splitext(glb)[0] + ".blend"

    # 空场景
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    # 米制
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0
    scene.unit_settings.length_unit = 'METERS'

    # 导入，保持 glTF 默认轴向转换（Y-up → Blender Z-up）
    bpy.ops.import_scene.gltf(filepath=glb)

    # 世界背景：淡蓝天光
    world = bpy.data.worlds.new("Campus_Sky") if not scene.world else scene.world
    scene.world = world
    world.use_nodes = True
    nodes = world.node_tree.nodes
    bg = nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.64, 0.75, 0.88, 1.0)
        bg.inputs["Strength"].default_value = 0.85

    # 太阳光（位置由旋转决定；校园东北—西南向日照观感）
    sun_data = bpy.data.lights.new("Campus_Sun", type='SUN')
    sun_data.energy = 4.0
    sun_data.angle = math.radians(6.0)
    sun_data.color = (1.0, 0.94, 0.84)
    sun = bpy.data.objects.new("Campus_Sun", sun_data)
    scene.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(52), 0.0, math.radians(-32))

    # 总览相机：对应网页默认视角（Three: (650,470,1010) → Blender (650,-1010,470)）
    cam_data = bpy.data.cameras.new("Campus_Overview_Camera")
    cam_data.lens = 32.0
    cam_data.sensor_width = 36.0
    cam_data.clip_start = 1.0
    cam_data.clip_end = 30000.0
    cam = bpy.data.objects.new("Campus_Overview_Camera", cam_data)
    scene.collection.objects.link(cam)
    cam.location = (650.0, -1010.0, 470.0)
    target = Vector((60.0, 28.0, 20.0))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam

    # 渲染基础设置
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    try:
        scene.render.engine = 'BLENDER_EEVEE_NEXT'  # Blender 4.2+
    except Exception:
        try:
            scene.render.engine = 'BLENDER_EEVEE'
        except Exception:
            scene.render.engine = 'CYCLES'
    try:
        scene.view_settings.view_transform = 'AgX'
    except Exception:
        try:
            scene.view_settings.view_transform = 'Filmic'
        except Exception:
            pass

    # 保存（压缩，减小 .blend 体积）
    bpy.ops.wm.save_as_mainfile(filepath=blend, compress=True)

    mesh_count = sum(1 for o in scene.objects if o.type == 'MESH')
    print(f"[import_campus] imported {glb}")
    print(f"[import_campus] objects={len(scene.objects)} meshes={mesh_count} materials={len(bpy.data.materials)} images={len(bpy.data.images)}")
    print(f"[import_campus] saved {blend}")


if __name__ == "__main__":
    main()
