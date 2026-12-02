# VARCO 가구 · 장난감 정리 — 면 수 줄이기, 실제 크기, 바닥 기준점, 웹용 텍스처
# 사용: -- <raw_dir> <out_dir> [이름 ...]
import bpy, sys, os, json, mathutils

a = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = a[0], a[1]
only = set(a[2:])
os.makedirs(OUT, exist_ok=True)

# 이름: (기준, 값(m), 목표 삼각형 수)  기준 h=높이, w=가로(X), d=깊이(Y), m=가장 긴 가로
SPEC = {
    'sofa': ('w', 1.90, 9000), 'tv_cabinet': ('w', 1.60, 6000), 'bookshelf': ('h', 1.80, 8000),
    'dining_table': ('w', 1.40, 5000), 'dining_chair': ('h', 0.85, 5000), 'fridge': ('h', 1.80, 5000),
    'kitchen_counter': ('w', 2.00, 7000), 'bed': ('m', 2.05, 9000), 'vanity': ('h', 1.15, 6000),
    'wardrobe': ('h', 1.95, 5000), 'desk': ('w', 1.20, 6000), 'desk_chair': ('h', 0.95, 6000),
    'shoe_cabinet': ('w', 1.00, 5000), 'cat_tower': ('h', 1.50, 8000), 'cardboard_box': ('w', 0.50, 3000),
    'floor_cushion': ('w', 0.60, 3000), 'yarn_ball': ('w', 0.12, 2000), 'toy_mouse': ('m', 0.13, 2000),
    'food_bowl': ('w', 0.17, 2000), 'plant': ('h', 0.95, 6000), 'laundry_basket': ('h', 0.50, 5000),
    'floor_lamp': ('h', 1.60, 3000), 'cat_bed': ('w', 0.55, 4000),
}
ROTZ = {'wardrobe': -90}   # 앞면이 +X를 보던 모델 → -Y(정면)로 돌림
report = {}
for name, (axis, val, tris) in SPEC.items():
    if only and name not in only: continue
    src = os.path.join(RAW, name + '.glb')
    if not os.path.exists(src):
        report[name] = 'missing'; continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    for o in bpy.context.scene.objects:
        if o.type != 'MESH': bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1: bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    ob.parent = None
    if name in ROTZ:
        import math
        ob.rotation_mode = 'XYZ'
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        ob.rotation_euler = (0, 0, math.radians(ROTZ[name]))
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    t0 = sum(len(p.vertices) - 2 for p in ob.data.polygons)
    if t0 > tris:
        d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = tris / t0; d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    # 크기
    bb = [ob.matrix_world @ mathutils.Vector(c) for c in ob.bound_box]
    mn = mathutils.Vector([min(v[i] for v in bb) for i in range(3)]); mx = mathutils.Vector([max(v[i] for v in bb) for i in range(3)])
    size = mx - mn
    ref = {'h': size.z, 'w': size.x, 'd': size.y, 'm': max(size.x, size.y)}[axis]
    s = val / ref
    # 바닥 가운데로 기준점
    ob.location = (-(mn.x + mx.x) / 2 * s, -(mn.y + mx.y) / 2 * s, -mn.z * s)
    ob.scale = (s, s, s)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name = name
    bpy.ops.object.shade_smooth()
    # 텍스처 1024 (작은 소품은 512)
    tgt = 512 if val < 0.3 else 1024
    for img in bpy.data.images:
        if img.size[0] > tgt: img.scale(tgt, tgt)
    for m in bpy.data.materials:
        m.name = name + '_mat'
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b:
            b.inputs['Roughness'].default_value = 0.7
            b.inputs['Metallic'].default_value = 0.0
    bb = [mathutils.Vector(c) for c in ob.bound_box]
    dims = [round(max(v[i] for v in bb) - min(v[i] for v in bb), 3) for i in range(3)]
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', export_image_format='JPEG',
                              export_jpeg_quality=85, export_yup=True)
    os.makedirs(os.path.join(OUT, 'fbx'), exist_ok=True)
    bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, 'fbx', name + '.fbx'), apply_unit_scale=True, path_mode='COPY', embed_textures=True)
    report[name] = {'tris': sum(len(p.vertices) - 2 for p in ob.data.polygons), 'tris_before': t0,
                    'size_xyz_m': dims, 'bytes': os.path.getsize(os.path.join(OUT, name + '.glb'))}
json.dump(report, open(os.path.join(OUT, 'furniture_report.json'), 'w'), indent=1)
print('REPORT_JSON=' + json.dumps(report))
