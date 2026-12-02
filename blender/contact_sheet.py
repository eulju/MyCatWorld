import bpy, sys, os, math, mathutils
a=sys.argv[sys.argv.index('--')+1:]
d, out, az, el = a[0], a[1], float(a[2]), float(a[3])
names=sorted(f[:-4] for f in os.listdir(d) if f.endswith('.glb'))
from PIL import Image, ImageDraw
tiles=[]
for n in names:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(d,n+'.glb'))
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=12
    sc.render.resolution_x=256; sc.render.resolution_y=256
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(0.9,0.9,0.9,1)
    ob=[o for o in sc.objects if o.type=='MESH'][0]
    bb=[ob.matrix_world@mathutils.Vector(c) for c in ob.bound_box]
    mn=mathutils.Vector([min(v[i] for v in bb) for i in range(3)]); mx=mathutils.Vector([max(v[i] for v in bb) for i in range(3)])
    c=(mn+mx)/2; size=max(mx-mn)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
    cam.data.type='ORTHO'; cam.data.ortho_scale=size*1.3
    dd=mathutils.Vector((math.sin(math.radians(az))*math.cos(math.radians(el)), -math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el))))
    cam.location=c+dd*size*3; cam.rotation_euler=(-dd).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath='/tmp/cs.png'; bpy.ops.render.render(write_still=True)
    im=Image.open('/tmp/cs.png').convert('RGB'); ImageDraw.Draw(im).text((4,4),n,fill=(0,0,0)); tiles.append(im)
cols=6; rows=(len(tiles)+cols-1)//cols
S=Image.new('RGB',(256*cols,256*rows),(255,255,255))
for i,t in enumerate(tiles): S.paste(t,((i%cols)*256,(i//cols)*256))
S.save(out)
