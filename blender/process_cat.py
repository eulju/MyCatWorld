# 미룡이(VARCO Gray Striped Cat) 정리 스크립트 — Blender 5.x (bpy)
# 하는 일: 리깅된 모델 불러오기 → 쓸모없는 물체 지우기 → 면 수 줄이기(뼈대 가중치 유지)
#          → VARCO 애니메이션 10개를 한 뼈대에 모으기 → 크기 맞추기 → 텍스처 줄이기 → GLB/FBX 내보내기
# 원본(raw/varco/*.glb)은 고치지 않는다.
import bpy, sys, os, json, mathutils

args = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = args[0], args[1]
TARGET_TRIS = int(args[2]) if len(args) > 2 else 30000
TARGET_HEIGHT = 0.31          # 어깨까지가 아니라 귀 끝까지 높이(m) — 실제 고양이 크기
os.makedirs(OUT, exist_ok=True)

ANIMS = [  # (파일, 게임에서 쓸 이름)
    ('cat_anim_idle', 'idle'), ('cat_anim_stand', 'stand'), ('cat_anim_walk', 'walk'),
    ('cat_anim_trot', 'trot'), ('cat_anim_run', 'run'), ('cat_anim_gallop', 'gallop'),
    ('cat_anim_stretch', 'stretch'), ('cat_anim_liedown', 'liedown'), ('cat_anim_sit', 'sit'),
    ('cat_anim_shake', 'shake'),
]

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def import_glb(p):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p)
    return [o for o in bpy.data.objects if o not in before]

clear()
objs = import_glb(os.path.join(RAW, 'cat_rigged.glb'))
arm = next(o for o in objs if o.type == 'ARMATURE')
body = max((o for o in objs if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
for o in objs:
    if o not in (arm, body):
        bpy.data.objects.remove(o, do_unlink=True)   # Icosphere 같은 군더더기
arm.name = 'Miryong_Armature'; body.name = 'Miryong_Body'
report = {'tris_before': sum(len(p.vertices) - 2 for p in body.data.polygons)}

# --- 1) 면 수 줄이기: Decimate를 Armature 앞에 두고 적용 → 가중치는 보간되어 남는다
bpy.context.view_layer.objects.active = body
body.select_set(True)
dec = body.modifiers.new('Decimate', 'DECIMATE')
dec.ratio = TARGET_TRIS / report['tris_before']
dec.use_collapse_triangulate = True
while body.modifiers[0] != dec:
    bpy.ops.object.modifier_move_up(modifier='Decimate')
bpy.ops.object.modifier_apply(modifier='Decimate')
bpy.ops.object.shade_smooth()
report['tris_after'] = sum(len(p.vertices) - 2 for p in body.data.polygons)

# --- 2) 애니메이션 모으기
arm.animation_data_create()
got = []
for fname, name in ANIMS:
    p = os.path.join(RAW, fname + '.glb')
    if not os.path.exists(p):
        continue
    acts_before = set(bpy.data.actions)
    new = import_glb(p)
    acts = [a for a in bpy.data.actions if a not in acts_before]
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    if not acts:
        continue
    act = acts[0]
    act.name = name
    act.use_fake_user = True
    track = arm.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, int(act.frame_range[0]), act)
    track.mute = True
    got.append((name, round(act.frame_range[1] - act.frame_range[0])))
arm.animation_data.action = None
report['anims'] = got
# 지운 물체가 남긴 메시 · 이미지 정리
for m in list(bpy.data.meshes):
    if m.users == 0: bpy.data.meshes.remove(m)
for a in list(bpy.data.armatures):
    if a.users == 0: bpy.data.armatures.remove(a)

# --- 3) 크기: 귀 끝 높이를 실제 고양이에 맞춤(뼈대 물체 크기로 — 애니메이션 값은 그대로)
mn = [1e9] * 3; mx = [-1e9] * 3
for c in body.bound_box:
    w = body.matrix_world @ mathutils.Vector(c)
    for i in range(3): mn[i] = min(mn[i], w[i]); mx[i] = max(mx[i], w[i])
h = mx[2] - mn[2]
s = TARGET_HEIGHT / h
arm.scale = (s, s, s)
report['scale'] = round(s, 4)
report['size_m'] = [round((mx[i] - mn[i]) * s, 3) for i in range(3)]

# --- 4) 텍스처 줄이기(웹용): 색 2048, 노멀 1024
for img in list(bpy.data.images):
    if img.users == 0:
        bpy.data.images.remove(img); continue
    if img.size[0] > 0:
        is_normal = any(l.from_node.type == 'TEX_IMAGE' and l.from_node.image == img and l.to_node.type == 'NORMAL_MAP'
                        for m in bpy.data.materials if m.node_tree for l in m.node_tree.links)
        tgt = 1024 if is_normal else 2048
        if img.size[0] > tgt:
            img.scale(tgt, tgt)
report['images'] = [(i.name, i.size[0]) for i in bpy.data.images]
mat = body.data.materials[0]
mat.name = 'Miryong_Fur'
bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Roughness'].default_value = 0.85     # 털은 반짝이지 않게
bsdf.inputs['Metallic'].default_value = 0.0

bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
report['images'] = [(i.name, i.size[0]) for i in bpy.data.images]
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'miryong.blend'))

# --- 5) 내보내기
bpy.ops.object.select_all(action='DESELECT')
arm.select_set(True); body.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'miryong.glb'), export_format='GLB', use_selection=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG',
                          export_jpeg_quality=88, export_apply=False, export_yup=True)
try:
    bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, 'miryong.fbx'), use_selection=True, apply_unit_scale=True,
                             bake_anim=True, bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False,
                             add_leaf_bones=False, path_mode='COPY', embed_textures=True)
except Exception as e:
    report['fbx_error'] = str(e)
report['glb_bytes'] = os.path.getsize(os.path.join(OUT, 'miryong.glb'))
print('REPORT_JSON=' + json.dumps(report))
