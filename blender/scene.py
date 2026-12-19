import bpy, math, sys, os
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]
engine=argv[0] if argv else 'CYCLES'
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc=bpy.context.scene
sc.frame_start=1; sc.frame_end=96
sc.render.resolution_x=720; sc.render.resolution_y=1280
sc.render.fps=30
sc.render.image_settings.file_format='PNG'
if engine=='CYCLES':
    sc.render.engine='CYCLES'; sc.cycles.samples=32; sc.cycles.use_denoising=True
    sc.cycles.device='CPU'
else:
    try: sc.render.engine='BLENDER_EEVEE_NEXT'
    except: sc.render.engine='BLENDER_EEVEE'
world=bpy.data.worlds.new('W'); sc.world=world; world.use_nodes=True
world.node_tree.nodes['Background'].inputs[0].default_value=(0.004,0.015,0.025,1)
world.node_tree.nodes['Background'].inputs[1].default_value=0.6
def mat(name,color,metal=0,rough=0.5,emit=None,estr=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Metallic'].default_value=metal; b.inputs['Roughness'].default_value=rough
    if emit:
        b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=estr
    return m
def box(name,loc,dims,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(location=loc,rotation=rot)
    o=bpy.context.view_layer.objects.active; o.name=name; o.dimensions=dims
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.data.materials.append(m); return o
# ground + house
box('Ground',(0,0,-0.05),(14,10,0.1),mat('Grass',(0.03,0.14,0.05),0,0.95))
box('House',(-1.2,0,0.75),(2.2,1.8,1.5),mat('Wall',(0.78,0.72,0.63),0,0.85))
box('Roof',(-1.2,0,1.62),(2.5,2.05,0.16),mat('RoofM',(0.42,0.11,0.07),0,0.7),(0,0.18,0))
box('Window',(-1.2,-0.92,0.8),(0.9,0.05,0.7),mat('Win',(1,0.75,0.4),0,0.3,(1,0.7,0.35),2.5))
box('Dish',(-0.55,0,1.85),(0.62,0.42,0.05),mat('DishM',(0.9,0.9,0.92),0.2,0.35),(0,-0.5,0))
for i,(x,y,s) in enumerate([(1.8,1.2,1),(2.8,-0.6,0.8),(-3.4,0.8,0.9),(0.6,2.2,0.7)]):
    bpy.ops.mesh.primitive_cone_add(radius1=0.45*s,radius2=0,depth=1.4*s,location=(x,y,0.9*s))
    t=bpy.context.view_layer.objects.active; t.data.materials.append(mat(f'Tree{i}',(0.02,0.2,0.07),0,0.9))
# satellite group animated across sky
sat=bpy.data.objects.new('Sat',None); sc.collection.objects.link(sat)
bus=box('Bus',(0,0,0),(1.1,0.6,0.14),mat('BusM',(0.82,0.84,0.87),0.9,0.25))
wing=box('Wing',(1.25,0,0.05),(1.7,0.62,0.03),mat('Solar',(0.02,0.06,0.4),0.7,0.18))
bus.parent=sat; wing.parent=sat
sat.location=(-4.5,1.5,5.2); sat.rotation_euler=(0.2,0.25,0.35)
sat.keyframe_insert('location',frame=1)
sat.location=(3.5,1.5,5.6); sat.keyframe_insert('location',frame=96)
# beam: cylinder keyframed between dish and sat (approx via constraint-free keys every 12f)
bpy.ops.mesh.primitive_cylinder_add(radius=0.03,depth=1,location=(0,0,3))
beam=bpy.context.view_layer.objects.active; beam.name='Beam'
beam.data.materials.append(mat('BeamM',(0.2,1,0.8),0,0.5,(0.2,1,0.8),8))
dish=Vector((-0.55,0,1.9))
for f in range(1,97,8):
    t=(f-1)/95; sp=Vector((-4.5+8*t,1.5,5.2+0.4*t)); mid=(dish+sp)/2; d=sp-dish
    beam.location=mid; beam.scale=(1,1,d.length)
    beam.rotation_mode='QUATERNION'
    beam.rotation_quaternion=Vector((0,0,1)).rotation_difference(d.normalized())
    beam.keyframe_insert('location',frame=f); beam.keyframe_insert('scale',frame=f)
    beam.keyframe_insert('rotation_quaternion',frame=f)
# lights + camera dolly
bpy.ops.object.light_add(type='SUN',location=(6,-4,9))
sun=bpy.context.view_layer.objects.active; sun.data.energy=2.2; sun.rotation_euler=(math.radians(50),0,math.radians(35))
bpy.ops.object.light_add(type='POINT',location=(-1.2,-2,1.2))
pt=bpy.context.view_layer.objects.active; pt.data.energy=25; pt.data.color=(1,0.75,0.45)
bpy.ops.object.camera_add(location=(0,-11,3.4),rotation=(math.radians(80),0,0))
cam=bpy.context.view_layer.objects.active; sc.camera=cam; cam.data.lens=42
cam.keyframe_insert('location',frame=1)
cam.location=(1.2,-9.5,3.0); cam.keyframe_insert('location',frame=96)
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'bench.blend')
bpy.ops.wm.save_as_mainfile(filepath=out)
print('SAVED',out,engine)
