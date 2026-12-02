# 미룡이 텍스처 손질 (사용자 허락: "텍스처나 무늬가 이상하면 수정해도 돼")
# 1) 등 위 흰 얼룩(가슴 흰 털이 등으로 번진 부분) → 주변 회색 털 색으로 바꿈(털결 명암은 유지)
# 2) 이마 · 귀 사이의 검은 낙서 같은 얼룩 → 주변 중간값으로 부드럽게
# 3) 원본 고해상도(50만 면)를 줄인 모델(3만 면)에 새 UV로 다시 굽기 → 이음매 번짐 제거
# 사용: python process: -- <miryong.blend> <cat_rigged.glb> <out_dir>
import bpy, bmesh, sys, os, math, json
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
BLEND, HIGH, OUT = a[0], a[1], a[2]
os.makedirs(OUT, exist_ok=True)
rep = {}

def img_to_np(img):
    w, h = img.size
    arr = np.empty(w * h * 4, np.float32); img.pixels.foreach_get(arr)
    return arr.reshape(h, w, 4)

def np_to_img(img, arr):
    img.pixels.foreach_set(arr.astype(np.float32).ravel()); img.update()

def raster_attr(obj, res, uv_name=None):
    """UV 공간에 위치(월드)와 법선을 그린다. 반환: pos(h,w,3), nrm(h,w,3), mask(h,w)"""
    dg = bpy.context.evaluated_depsgraph_get()
    me = obj.data
    me.calc_loop_triangles()
    uv = me.uv_layers[uv_name] if uv_name else me.uv_layers.active
    M = obj.matrix_world; N = M.to_3x3().inverted().transposed()
    pos = np.zeros((res, res, 3), np.float32); nrm = np.zeros((res, res, 3), np.float32); msk = np.zeros((res, res), bool)
    V = np.array([tuple(M @ v.co) for v in me.vertices], np.float32)
    VN = np.array([tuple((N @ v.normal).normalized()) for v in me.vertices], np.float32)
    for t in me.loop_triangles:
        uvs = np.array([uv.data[l].uv[:] for l in t.loops], np.float32) * res
        # Blender 이미지 픽셀은 아래 행부터 → v를 뒤집지 않는다
        x0, y0 = np.floor(uvs.min(0)).astype(int); x1, y1 = np.ceil(uvs.max(0)).astype(int)
        x0 = max(x0, 0); y0 = max(y0, 0); x1 = min(x1, res - 1); y1 = min(y1, res - 1)
        if x1 < x0 or y1 < y0: continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
        (ax, ay), (bx, by), (cx, cy) = uvs
        d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        w0 = ((by - cy) * (xs - cx) + (cx - bx) * (ys - cy)) / d
        w1 = ((cy - ay) * (xs - cx) + (ax - cx) * (ys - cy)) / d
        w2 = 1 - w0 - w1
        inside = (w0 >= -0.01) & (w1 >= -0.01) & (w2 >= -0.01)
        if not inside.any(): continue
        vi = t.vertices
        P = w0[..., None] * V[vi[0]] + w1[..., None] * V[vi[1]] + w2[..., None] * V[vi[2]]
        Nn = w0[..., None] * VN[vi[0]] + w1[..., None] * VN[vi[1]] + w2[..., None] * VN[vi[2]]
        sl = (slice(y0, y1 + 1), slice(x0, x1 + 1))
        pos[sl][inside] = P[inside]; nrm[sl][inside] = Nn[inside]; msk[sl][inside] = True
    return pos, nrm, msk

def box_blur(x, r):
    # 적분 영상으로 빠른 평균 필터
    k = 2 * r + 1
    pad = np.pad(x, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (x.ndim - 2), mode='edge')
    c = pad.cumsum(0).cumsum(1)
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)

# ---------- 1. 낮은 면 모델 열기
bpy.ops.wm.open_mainfile(filepath=BLEND)
low = bpy.data.objects['Miryong_Body']; arm = bpy.data.objects['Miryong_Armature']
arm.animation_data.action = None
for t in arm.animation_data.nla_tracks: t.mute = True
arm.data.pose_position = 'REST'
bpy.context.view_layer.update()

# ---------- 2. 고해상도 원본 불러와서 같은 크기로
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=HIGH)
new = [o for o in bpy.data.objects if o not in before]
high = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
harm = next(o for o in new if o.type == 'ARMATURE')
harm.scale = arm.scale; harm.data.pose_position = 'REST'
for o in new:
    if o not in (high, harm): bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()
hmat = high.data.materials[0]
himg = next(n.image for n in hmat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB')
RES_H = himg.size[0]
tex = img_to_np(himg)        # 4096 원본 색
rep['src_tex'] = RES_H

# ---------- 3. 원본 UV 공간에서 위치 지도 (낮은 면 모델의 원래 UV 사용 → 빠름)
R = 1024
pos, nrm, msk = raster_attr(low, R)
up = lambda m: np.kron(m, np.ones((RES_H // R, RES_H // R), m.dtype))
rgb = tex[..., :3]
lum = rgb.mean(-1); sat = rgb.max(-1) - rgb.min(-1)
P = np.repeat(np.repeat(pos, RES_H // R, 0), RES_H // R, 1)
Nz = np.repeat(np.repeat(nrm[..., 2], RES_H // R, 0), RES_H // R, 1)
Mk = up(msk)
zmax = pos[msk][:, 2].max(); ymin = pos[msk][:, 1].min(); ymax = pos[msk][:, 1].max()
rep['bbox'] = [float(ymin), float(ymax), float(zmax)]
# 머리는 -Y 쪽. 등 = 어깨 뒤, 위를 보는 면, 높이 위쪽
head_y = ymin + (ymax - ymin) * 0.28
ZF=float(os.environ.get('ZF','0.62')); NZ=float(os.environ.get('NZ','0.25')); HY=float(os.environ.get('HY','-0.01'))
back = Mk & (P[..., 1] > head_y + HY) & (P[..., 2] > zmax * ZF) & (Nz > NZ)
white = (lum > 0.62) & (sat < 0.16)
wmask = back & white
# 얼룩을 조금 넓혀 경계까지 덮기
core = box_blur(wmask.astype(np.float32), 12) > 0.45      # 덩어리진 흰 곳만(밝은 털끝 점은 제외)
wm = (box_blur(core.astype(np.float32), 8) > 0.02) & back & (lum > 0.45)
rep['white_px'] = int(wm.sum())
# 바꿀 색: 등의 흰색 아닌 털 평균(넓은 범위 평균 → 줄무늬 명암 섞인 회갈색)
fur = back & ~white & (lum > 0.08)
fur_mean = rgb[fur].mean(0); fur_lum = lum[fur].mean()
local = box_blur(np.where(fur[..., None], rgb, 0), 40) / np.maximum(box_blur(fur.astype(np.float32), 40)[..., None], 1e-3)
local = np.where((box_blur(fur.astype(np.float32), 40) > 0.05)[..., None], local, fur_mean)
detail = (lum / max(lum[wm].mean() if wm.any() else 1, 1e-3))[..., None]   # 털결 명암 유지
hp = (lum - box_blur(lum, 5))[..., None]                      # 털결(고주파) 살리기
newc = np.clip(local * 0.92 + hp * 2.2, 0, 1)
feather = np.clip(box_blur(wm.astype(np.float32), 4), 0, 1)[..., None]
rgb2 = rgb * (1 - feather) + newc * feather
if os.environ.get('DEBUG'):
    rgb2 = np.where(wm[..., None], np.array([1,0,0],np.float32), rgb)

# 이마 낙서: 머리 위쪽에서 주변보다 크게 어두운 점만 중간값 근사(평균)로
head = Mk & (P[..., 1] < head_y) & (P[..., 2] > zmax * 0.70)
l2 = rgb2.mean(-1)
loc = box_blur(l2, 7)
dark = head & (l2 < loc - 0.16)
dark = box_blur(dark.astype(np.float32), 2) > 0.2
rep['forehead_px'] = int(dark.sum())
locc = box_blur(rgb2, 9)
rgb2 = np.where(dark[..., None], locc * 0.9 + rgb2 * 0.1, rgb2)
tex[..., :3] = rgb2
np_to_img(himg, tex)
himg.filepath_raw = os.path.join(OUT, 'cat_basecolor_fixed_4k.png'); himg.file_format = 'PNG'; himg.save()

NOBAKE = os.environ.get('NOBAKE')
if NOBAKE:
    # 원래 UV 그대로: 낮은 면 모델의 색 텍스처를 손질한 것으로 바꾼다
    lmat = low.data.materials[0]
    fixed = bpy.data.images.load(os.path.join(OUT, 'cat_basecolor_fixed_4k.png'))
    fixed.colorspace_settings.name = 'sRGB'; fixed.scale(2048, 2048); fixed.name = 'Miryong_BaseColor'
    for n in lmat.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name == 'sRGB':
            n.image = fixed
        if n.type == 'TEX_IMAGE' and n.image and n.image.colorspace_settings.name != 'sRGB':
            n.image.name = 'Miryong_Normal'
    bpy.data.objects.remove(high, do_unlink=True); bpy.data.objects.remove(harm, do_unlink=True)
    arm.data.pose_position = 'POSE'
    bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
    fixed.pack()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'miryong.blend'))
    bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); low.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'miryong.glb'), export_format='GLB', use_selection=True,
                              export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG',
                              export_jpeg_quality=88, export_yup=True)
    bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, 'miryong.fbx'), use_selection=True, apply_unit_scale=True,
                             bake_anim=True, bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False,
                             add_leaf_bones=False, path_mode='COPY', embed_textures=True)
    rep['glb_bytes'] = os.path.getsize(os.path.join(OUT, 'miryong.glb'))
    print('REPORT_JSON=' + json.dumps(rep))
    sys.exit(0)
# ---------- 4. 새 UV로 굽기 (고해상도 → 3만 면)
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active = low; low.select_set(True)
me = low.data
old_uv = me.uv_layers.active
bake_uv = me.uv_layers.new(name='BakeUV')
me.uv_layers.active = bake_uv
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.004, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')

BR = 2048
col_img = bpy.data.images.new('Miryong_BaseColor', BR, BR); col_img.colorspace_settings.name = 'sRGB'
nrm_img = bpy.data.images.new('Miryong_Normal', BR, BR); nrm_img.colorspace_settings.name = 'Non-Color'
lmat = me.materials[0]
lt = lmat.node_tree
tnode = lt.nodes.new('ShaderNodeTexImage'); tnode.select = True; lt.nodes.active = tnode

sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 4
sc.render.bake.use_selected_to_active = True
sc.render.bake.cage_extrusion = 0.006
sc.render.bake.max_ray_distance = 0.02
sc.render.bake.margin = 12
high.hide_render = False; high.select_set(True); low.select_set(True)
bpy.context.view_layer.objects.active = low

tnode.image = col_img
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
tnode.image = nrm_img
bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')

col_img.filepath_raw = os.path.join(OUT, 'Miryong_BaseColor.png'); col_img.file_format = 'PNG'; col_img.save()
nrm_img.filepath_raw = os.path.join(OUT, 'Miryong_Normal.png'); nrm_img.file_format = 'PNG'; nrm_img.save()

# ---------- 5. 재질을 새 텍스처로 바꾸고 옛 UV 지우기
lt.nodes.remove(tnode)
for n in list(lt.nodes):
    if n.type in ('TEX_IMAGE', 'NORMAL_MAP'): lt.nodes.remove(n)
bsdf = next(n for n in lt.nodes if n.type == 'BSDF_PRINCIPLED')
tc = lt.nodes.new('ShaderNodeTexImage'); tc.image = col_img
tn = lt.nodes.new('ShaderNodeTexImage'); tn.image = nrm_img
nm = lt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value = 0.8
lt.links.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
lt.links.new(tn.outputs['Color'], nm.inputs['Color'])
lt.links.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
me.uv_layers.remove(me.uv_layers[old_uv.name])
me.uv_layers['BakeUV'].name = 'UVMap'
bpy.data.objects.remove(high, do_unlink=True); bpy.data.objects.remove(harm, do_unlink=True)
arm.data.pose_position = 'POSE'
bpy.data.orphans_purge(do_local_ids=True, do_linked_ids=True, do_recursive=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'miryong.blend'))

bpy.ops.object.select_all(action='DESELECT'); arm.select_set(True); low.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'miryong.glb'), export_format='GLB', use_selection=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_image_format='JPEG',
                          export_jpeg_quality=88, export_yup=True)
bpy.ops.export_scene.fbx(filepath=os.path.join(OUT, 'miryong.fbx'), use_selection=True, apply_unit_scale=True,
                         bake_anim=True, bake_anim_use_nla_strips=True, bake_anim_use_all_actions=False,
                         add_leaf_bones=False, path_mode='COPY', embed_textures=True)
rep['glb_bytes'] = os.path.getsize(os.path.join(OUT, 'miryong.glb'))
print('REPORT_JSON=' + json.dumps(rep))
