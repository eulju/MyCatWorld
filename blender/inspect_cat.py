import bpy, sys, mathutils
f = sys.argv[sys.argv.index('--')+1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=f)
for o in bpy.context.scene.objects:
    print(o.name, o.type, 'parent=', o.parent.name if o.parent else None, 'loc', tuple(round(v,3) for v in o.location), 'rot', tuple(round(v,3) for v in o.rotation_euler), 'scale', tuple(round(v,3) for v in o.scale))
    if o.type=='MESH':
        mn=[1e9]*3; mx=[-1e9]*3
        for c in o.bound_box:
            w=o.matrix_world@mathutils.Vector(c)
            for i in range(3): mn[i]=min(mn[i],w[i]); mx[i]=max(mx[i],w[i])
        print('   verts',len(o.data.vertices),'polys',len(o.data.polygons),'bbox',[round(x,3) for x in mn],[round(x,3) for x in mx],'vgroups',len(o.vertex_groups),'mods',[m.type for m in o.modifiers],'mats',[m.name for m in o.data.materials], 'shapekeys', bool(o.data.shape_keys))
    if o.type=='ARMATURE':
        for b in o.data.bones:
            print('   bone', b.name, 'parent', b.parent.name if b.parent else None, 'head', tuple(round(v,3) for v in b.head_local), 'tail', tuple(round(v,3) for v in b.tail_local))
m = bpy.data.materials[0]
for n in m.node_tree.nodes:
    print('node', n.type, n.name, getattr(n,'image',None) and n.image.name)
