import bpy, sys, math, mathutils
a = sys.argv[sys.argv.index('--')+1:]
src, out = a[0], a[1]
views = [tuple(map(float, v.split(','))) for v in a[2:]]  # az,el
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
sc=bpy.context.scene
for o in sc.objects:
    if o.type=='MESH' and o.name.startswith('Icosphere'): o.hide_render=True
sc.render.engine='CYCLES'; sc.cycles.samples=32
sc.render.resolution_x=700; sc.render.resolution_y=700
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True
w.node_tree.nodes['Background'].inputs[0].default_value=(0.9,0.9,0.9,1)
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
cam.data.type='ORTHO'; cam.data.ortho_scale=float(__import__('os').environ.get('OS','0.5'))
c=mathutils.Vector(tuple(map(float,__import__('os').environ.get('C','0,0,0.16').split(','))))
from PIL import Image
ims=[]
for i,(az,el) in enumerate(views):
    d=mathutils.Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), -math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el))))
    cam.location=c+d*2; cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=f'/tmp/cu_{i}.png'; bpy.ops.render.render(write_still=True)
    ims.append(Image.open(f'/tmp/cu_{i}.png'))
W=Image.new('RGB',(700*len(ims),700))
for i,im in enumerate(ims): W.paste(im,(700*i,0))
W.save(out)
