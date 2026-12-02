# VARCO '고양이 달리기'가 몸통(spine)을 180° 뒤집어 거꾸로 달리는 문제를 바로잡는다
import bpy, sys, os, mathutils
a=sys.argv[sys.argv.index('--')+1:]
BLEND, OUT = a[0], a[1]
bpy.ops.wm.open_mainfile(filepath=BLEND)
act = bpy.data.actions['run']
fcs=[]
for layer in act.layers:
    for strip in layer.strips:
        for cb in strip.channelbags: fcs+=list(cb.fcurves)
q = {i: next(f for f in fcs if f.data_path=='pose.bones["spine"].rotation_quaternion' and f.array_index==i) for i in range(4)}
n = len(q[0].keyframe_points)
flip = mathutils.Quaternion((0,0,0,-1))
ws=[]
for k in range(n):
    cur = mathutils.Quaternion([q[i].keyframe_points[k].co[1] for i in range(4)])
    new = flip.inverted() @ cur
    if new.w < 0: new.negate()
    ws.append(round(new.w,3))
    for i in range(4):
        q[i].keyframe_points[k].co[1] = new[i]
        q[i].keyframe_points[k].handle_left[1] = new[i]; q[i].keyframe_points[k].handle_right[1] = new[i]
for i in range(4): q[i].update()
print('w range', min(ws), max(ws))
arm=bpy.data.objects['Miryong_Armature']; body=bpy.data.objects['Miryong_Body']
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'miryong.blend'))
bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); body.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'miryong.glb'), export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG', export_jpeg_quality=88, export_yup=True)
bpy.ops.export_scene.fbx(filepath=os.path.join(OUT,'miryong.fbx'), use_selection=True, apply_unit_scale=True, bake_anim=True, bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False, add_leaf_bones=False, path_mode='COPY', embed_textures=True)
print('ok')
