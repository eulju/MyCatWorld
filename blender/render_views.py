# GLB를 불러와 여러 방향에서 찍는다(Cycles). 사용: -- in.glb out_prefix [anim:frame ...]
import bpy, sys, math, mathutils, os
a = sys.argv[sys.argv.index('--')+1:]
src, prefix = a[0], a[1]
poses = a[2:] or ['rest:0']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type=='MESH' and not o.name.startswith('Icosphere')]
for o in sc.objects:
    if o.type=='MESH' and o.name.startswith('Icosphere'): o.hide_render=True
arm = next((o for o in sc.objects if o.type=='ARMATURE'), None)
def bbox():
    dg = bpy.context.evaluated_depsgraph_get()
    mn=mathutils.Vector((1e9,)*3); mx=mathutils.Vector((-1e9,)*3)
    for o in meshes:
        e=o.evaluated_get(dg); m=e.to_mesh()
        for v in m.vertices:
            w=o.matrix_world@v.co
            mn=mathutils.Vector(map(min,mn,w)); mx=mathutils.Vector(map(max,mx,w))
        e.to_mesh_clear()
    return mn,mx
sc.render.engine='CYCLES'; sc.cycles.samples=24; sc.cycles.device='CPU'
sc.render.resolution_x=480; sc.render.resolution_y=480
sc.render.film_transparent=False
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(0.85,0.82,0.78,1); w.node_tree.nodes['Background'].inputs[1].default_value=0.9
sun=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); sun.data.energy=3; sun.rotation_euler=(math.radians(50),0,math.radians(30)); sc.collection.objects.link(sun)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'
for pose in poses:
    an, fr = pose.split(':'); fr=int(fr)
    if arm and arm.animation_data and an!='rest':
        for t in arm.animation_data.nla_tracks: t.mute = (t.name!=an)
        act = bpy.data.actions.get(an)
        arm.animation_data.action = None
    sc.frame_set(fr)
    mn,mx=bbox(); c=(mn+mx)/2; size=max(mx-mn)
    cam.data.ortho_scale=size*1.25
    for vn,(az,el) in {'front':(0,8),'side':(90,8),'q':(35,25)}.items():
        d=mathutils.Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), -math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el))))
        cam.location=c+d*size*3
        cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
        sc.render.filepath=f'{prefix}_{an}{fr}_{vn}.png'
        bpy.ops.render.render(write_still=True)
print('done')
