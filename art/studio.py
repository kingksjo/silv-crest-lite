"""Render actual demonstration geometry. Run node art/export.mjs before Blender."""
import bpy as b, math, os, sys
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent.parent
out=root.parent/'scratch'
args=sys.argv[sys.argv.index('--')+1:]
shot=args[0] if args else 'hero'
preview='test' in args
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.unit_settings.system='METRIC'
s.unit_settings.scale_length=.1
s.render.engine='CYCLES'
s.cycles.samples=5 if preview else (82 if shot=='hero' else 26)
s.cycles.max_bounces=6
s.cycles.use_denoising=False
s.cycles.use_adaptive_sampling=True
s.render.resolution_x=1050 if preview else (2048 if shot=='hero' else 1500)
s.render.resolution_y=665 if preview else (1300 if shot=='hero' else 954)
s.render.resolution_percentage=100
s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Studio')
s.world.color=(.32,.34,.39)
def face(o,xyz):
 o.rotation_euler=(Vector(xyz)-o.location).to_track_quat('-Z','Y').to_euler()
def area(pos,target,pow,w,h,color=(1,1,1)):
 b.ops.object.light_add(type='AREA',location=pos)
 o=b.context.object;o.data.shape='RECTANGLE'
 o.data.size=w;o.data.size_y=h;o.data.energy=pow;o.data.color=color
 face(o,target)
def base(name,color,r,m=0):
 mat=b.data.materials.new(name);mat.use_nodes=True
 bs=mat.node_tree.nodes.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=(*color,1)
 bs.inputs['Roughness'].default_value=r
 bs.inputs['Metallic'].default_value=m
 return mat
def product(file,x,z,t):
 before=set(b.data.objects)
 b.ops.import_scene.gltf(filepath=str(out/(file+'.glb')))
 new=set(b.data.objects)-before
 for o in new:
  if not o.parent:
   o.scale=(.01,.01,.01);o.location=(x,0,z);o.rotation_euler.z=t
 if file.endswith('Exterior'):
  b.ops.object.text_add(location=(x+.773*math.sin(t),-.773*math.cos(t),z+2.78),rotation=(math.pi/2+.022,0,t))
  txt=b.context.object;txt.data.body='SILVER CREST'
  txt.data.align_x='CENTER';txt.data.align_y='CENTER'
  txt.data.font=b.data.fonts.load('/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf')
  txt.data.size=.123
  txt.data.materials.append(base('Ink',(.009,.008,.012),.36))
  # conform the type to the slight taper of the sleeve
  b.ops.object.convert(target='MESH')
  b.data.orphans_purge(do_recursive=True)
  for vert in txt.data.vertices:
   u=vert.co.x/.76;vert.co.z+=.76*(math.cos(u)-1);vert.co.x=.76*math.sin(u)
motor=shot=='motor'
if motor:
 product('existingMotor',-1.03,-1.81,-.22)
 product('optimizedMotor',1.03,-1.81,.20)
else:
 product('existingExterior' if shot=='hero' else 'existingCutaway',-1.82,0,-.34 if shot=='hero' else -.18)
 product('optimizedCutaway',1.82,0,.24)
for mat in b.data.materials:
 if not mat.use_nodes:continue
 n=mat.node_tree.nodes;links=mat.node_tree.links
 bs=n.get('Principled BSDF')
 if bs is None:continue
 if 'Brushed' in mat.name:
  tex=n.new('ShaderNodeTexCoord')
  mult=n.new('ShaderNodeVectorMath');mult.operation='MULTIPLY';mult.inputs[1].default_value=(3,3,780)
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=2.5
  bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.045;bump.inputs['Distance'].default_value=.001
  for a,c in [(tex.outputs['Generated'],mult.inputs[0]),(mult.outputs[0],noise.inputs[0]),(noise.outputs[0],bump.inputs['Height']),(bump.outputs[0],bs.inputs['Normal'])]:links.new(a,c)
 if 'Smoked' in mat.name:
  bs.inputs['Alpha'].default_value=1;bs.inputs['Transmission Weight'].default_value=.62
b.ops.mesh.primitive_plane_add(size=300,location=(0,0,-.01))
b.context.object.data.materials.append(base('Charcoal',(.022,.025,.03),.43,.2))
target=(0,0,.97 if motor else 1.94)
area((-5,-3,5),target,480,2,7,(1,.94,.85))
area((5,-2.8,4),target,360,1.1,6,(.85,.92,1))
area((0,1,7),target,245,6,2)
area((.5,-7,3),target,120,4,3)
area((0,4,4),target,350,7,2,(.7,.82,1))
b.ops.object.camera_add(location=(0,-10,5.6) if motor else (0,-14.4,6.5))
cam=b.context.object;face(cam,target);cam.data.lens=88 if motor else 65
s.camera=cam
s.render.filepath=str(out/(shot+'.png'))
if not preview:b.ops.wm.save_as_mainfile(filepath=str(out/(shot+'.blend')),compress=True)
b.ops.render.render(write_still=True)
