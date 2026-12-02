# 2D판(1판)용 그림 만들기: 3D 모델을 정사영으로 찍어 PNG로 (배경 투명)
# 미룡이 = 옆모습(오른쪽을 봄) 애니메이션 프레임, 가구 = 정면
import bpy, sys, os, math, json, mathutils
a = sys.argv[sys.argv.index('--') + 1:]
CAT, FURN, OUT = a[0], a[1], a[2]
os.makedirs(OUT, exist_ok=True)
meta = {'cat': {}, 'furniture': {}}

def setup_scene(res_x, res_y, samples=16):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x = res_x; sc.render.resolution_y = res_y
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1.0, 0.95, 0.88, 1); bg.inputs[1].default_value = 0.75
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy = 2.6; sun.data.color = (1.0, 0.93, 0.82); sun.data.angle = math.radians(12)
    sun.rotation_euler = (math.radians(55), 0, math.radians(-35)); sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    cam.data.type = 'ORTHO'
    return sc, cam

def look(cam, target, az, el, dist=5):
    d = mathutils.Vector((math.sin(math.radians(az)) * math.cos(math.radians(el)),
                          -math.cos(math.radians(az)) * math.cos(math.radians(el)), math.sin(math.radians(el))))
    cam.location = target + d * dist
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()

# ---------------- 미룡이
CAT_FRAMES = {  # 이름: (프레임 수, 반복?)
    'idle': (12, True), 'stand': (8, True), 'walk': (12, True), 'trot': (12, True), 'run': (10, True),
    'gallop': (10, True), 'stretch': (14, False), 'liedown': (8, False), 'sit': (10, False), 'shake': (12, False),
}
PPM_CAT = 400
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=CAT)
for o in bpy.context.scene.objects:
    if o.type == 'MESH' and o.name.startswith('Icosphere'): o.hide_render = True
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
sc, cam = setup_scene(256, 224)
cam.data.ortho_scale = 256 / PPM_CAT          # 가로 0.64m
# 바닥(z=0)이 그림 아래에서 8px 위에 오도록
half_h = 224 / PPM_CAT / 2
target = mathutils.Vector((0, 0, half_h - 8 / PPM_CAT))
look(cam, target, -90, 0)                     # 왼쪽(-X)에서 → 머리가 화면 오른쪽
tracks = {t.name: t for t in arm.animation_data.nla_tracks}
ONLY=os.environ.get('ONLY')
for name, (n, loop) in CAT_FRAMES.items():
    if name not in tracks: continue
    if ONLY and name not in ONLY.split(','): continue
    for t in tracks.values(): t.mute = True
    arm.animation_data.action = None
    tr = tracks[name]; tr.mute = False
    st = tr.strips[0]; f0, f1 = st.frame_start, st.frame_end
    frames = []
    for i in range(n):
        f = f0 + (f1 - f0) * (i / n if loop else i / (n - 1))
        sc.frame_set(int(f), subframe=f - int(f))
        fp = os.path.join(OUT, f'cat_{name}_{i:02d}.png')
        sc.render.filepath = fp; bpy.ops.render.render(write_still=True)
        frames.append(os.path.basename(fp))
    meta['cat'][name] = {'frames': frames, 'loop': loop}
meta['cat_info'] = {'ppm': PPM_CAT, 'w': 256, 'h': 224, 'ground_px_from_bottom': 8, 'faces': 'right'}

# ---------------- 가구 정면
PPM_F = 220
if os.path.exists(os.path.join(OUT,'sprites.json')):
    old=json.load(open(os.path.join(OUT,'sprites.json')))
    for k,v in old.get('cat',{}).items(): meta['cat'].setdefault(k,v)
    if os.environ.get('NOFURN'): meta['furniture']=old.get('furniture',{})
for f in ([] if os.environ.get('NOFURN') else sorted(os.listdir(FURN))):
    if not f.endswith('.glb'): continue
    name = f[:-4]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(FURN, f))
    ob = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
    bb = [ob.matrix_world @ mathutils.Vector(c) for c in ob.bound_box]
    mn = mathutils.Vector([min(v[i] for v in bb) for i in range(3)]); mx = mathutils.Vector([max(v[i] for v in bb) for i in range(3)])
    wm, hm = (mx.x - mn.x) + 0.04, (mx.z - mn.z) + 0.04
    rx, ry = max(8, int(wm * PPM_F)), max(8, int(hm * PPM_F))
    sc, cam = setup_scene(rx, ry, 20)
    cam.data.ortho_scale = max(wm, hm)
    look(cam, mathutils.Vector(((mn.x + mx.x) / 2, 0, (mn.z + mx.z) / 2)), 0, 0)
    sc.render.filepath = os.path.join(OUT, f'f_{name}.png'); bpy.ops.render.render(write_still=True)
    meta['furniture'][name] = {'file': f'f_{name}.png', 'w_m': round(wm, 3), 'h_m': round(hm, 3), 'pad_m': 0.02}
json.dump(meta, open(os.path.join(OUT, 'sprites.json'), 'w'), indent=1)
print('done')
