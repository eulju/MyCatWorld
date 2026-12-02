import bpy, sys, json, os
args = sys.argv[sys.argv.index('--')+1:]
out = {}
for f in args:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f)
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    arms=[o for o in bpy.context.scene.objects if o.type=='ARMATURE']
    tris=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
    import mathutils
    mn=[1e9]*3; mx=[-1e9]*3
    for o in meshes:
        for c in o.bound_box:
            w=o.matrix_world@mathutils.Vector(c)
            for i in range(3): mn[i]=min(mn[i],w[i]); mx[i]=max(mx[i],w[i])
    imgs=[(i.name,i.size[0],i.size[1]) for i in bpy.data.images]
    out[os.path.basename(f)] = dict(meshes=len(meshes), tris=tris, size=[round(mx[i]-mn[i],3) for i in range(3)], minz=round(mn[2],3),
        bones=len(arms[0].data.bones) if arms else 0, actions=[(a.name, round(a.frame_range[1]-a.frame_range[0])) for a in bpy.data.actions], images=imgs, mats=[m.name for m in bpy.data.materials])
print("REPORT_JSON="+json.dumps(out))
