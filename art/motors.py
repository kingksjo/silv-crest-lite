"""Create the two monochrome reference renders. Run with Blender 4.3 in background."""
import bpy as b
from math import sin,cos,pi,radians
from mathutils import Vector, Quaternion
import os
p=b.context
b.ops.wm.read_factory_settings(use_empty=True)
s=p.scene
s.render.engine='CYCLES'
s.cycles.samples=20
s.cycles.use_denoising=False
s.cycles.max_bounces=4
s.render.film_transparent=True
s.render.resolution_x=1120
s.render.resolution_y=684
s.render.resolution_percentage=100
s.world=b.data.worlds.new('Studio')
s.world.color=(.21,.22,.23)
s.view_settings.look='AgX - Medium High Contrast'
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=94
def mat(v,r=.27,m=.86):
 a=b.data.materials.new('Finish')
 a.use_nodes=True
 n=a.node_tree.nodes['Principled BSDF']
 n.inputs['Base Color'].default_value=(v*.97,v,v*1.04,1)
 n.inputs['Roughness'].default_value=r
 n.inputs['Metallic'].default_value=m
 return a
silver=mat(.72,.21)
steel=mat(.35)
gun=mat(.09,.32)
black=mat(.011,.43,.3)
coil=mat(.24,.19,.7)
edge=mat(.6,.37)
def finish(o,m,d=0):
 o.data.materials.append(m)
 if d:
  mod=o.modifiers.new('Chamfer','BEVEL');mod.width=d;mod.segments=3
  o.modifiers.new('Normal','WEIGHTED_NORMAL')
 return o
T=2*pi
def ring(R,r,z,h,m=silver,d=.012,a=0,end=T,n=96):
 v=[];f=[]
 for i in range(n+1):
  t=a+(end-a)*i/n
  j=len(v)
  for u,l in [(R,-1),(R,1),(r,1),(r,-1)]:v.append((u*cos(t),u*sin(t),z+h*l/2))
  if i:
   for k in range(4):
    l=(k+1)%4;f.append((j-4+k,j+k,j+l,j-4+l))
 if end-a<T:f.extend([(0,1,2,3),(j+3,j+2,j+1,j)])
 me=b.data.meshes.new('Turned surface');me.from_pydata(v,[],f)
 ob=b.data.objects.new('Part',me);s.collection.objects.link(ob)
 finish(ob,m,d)
def wire(pts,w,m,closed=False):
 cu=b.data.curves.new('Winding','CURVE');cu.dimensions='3D';cu.bevel_depth=w;cu.bevel_resolution=2
 sp=cu.splines.new('POLY');sp.points.add(len(pts)-1)
 for pt,xyz in zip(sp.points,pts):pt.co=(*xyz,1)
 sp.use_cyclic_u=closed
 ob=b.data.objects.new('Wire',cu);s.collection.objects.link(ob);finish(ob,m)
def cam(pos,roll,scale):
 b.ops.object.camera_add(location=pos)
 c=p.object;c.rotation_euler=((-Vector(pos)).to_track_quat('-Z','Y')@Quaternion((0,0,1),radians(roll))).to_euler()
 c.data.type='ORTHO';c.data.ortho_scale=scale;s.camera=c
 for x,y,z,w,h,e in [(-3,5,3,5,2,680),(3,-3,4,1.2,6,340),(-4,-2,-1,1,5,225),(4,4,-3,5,2,760),(0,0,6,4,2,130)]:
  loc=c.rotation_euler.to_matrix()@Vector((x,y,z))
  b.ops.object.light_add(type='AREA',location=loc)
  o=p.object;o.rotation_euler=(-loc).to_track_quat('-Z','Y').to_euler()
  o.data.energy=e;o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h
def render(which):
 s.render.filepath=os.path.join(os.path.dirname(os.path.abspath(__file__)),which+'.webp')
 b.ops.render.render(write_still=True)
 b.ops.object.select_all(action='SELECT');b.ops.object.delete()
def polar(t,r,z):return (r*cos(t),r*sin(t),z)
def shaft(L):
 ring(.165,0,0,L,silver,.018);ring(.092,0,L/2+.002,.005,gun,.001)
 for j in range(3):ring(.17,.15,L/2-.13-j*.042,.02,gun,.004)
cam((5,-8,5.4),-116,6.95)
shaft(6.15)
for z in (-2.3,2.27):
 ring(.39,.17,z,.28,steel,.025);ring(.35,.16,z+.14,.025,black);ring(.25,.16,z+.15,.04,silver)
ring(.95,.16,-.27,2.26,black)
for j in range(14):
 a=T*j/14
 ring(1.028,.81,-.27,2.28,steel,.014,a+.038,a+T/14-.038,12)
 for k in range(9):
  pts=[]
  for i in range(39):
   u=i*pi/38
   pts.append(polar(a+T*4/14*u/pi,.928-(.51+.023*k)*sin(u),.85+(.24+.027*k)*sin(u)))
  wire(pts,.021,coil)
  wire([(x,y,-.54-z) for x,y,z in pts],.021,coil)
 wire([polar(a,.955,-1.4),polar(a,.955,.86)],.027,coil)
for i in range(54):ring(1.029,1,-1.38+i*.042,.009,gun,.002)
ring(.46,.16,1.62,.77,black)
for j in range(28):
 a=T*j/28
 ring(.5,.411,1.66,.59,edge,.009,a+.014,a+T/28-.014,6)
 wire([polar(a,.5,1.39),polar(a,.52,1.29),polar(a+.18,.58,1.13)],.022,steel)
ring(.5,.17,1.32,.067,gun)
ring(1.1,.16,-2.02,.065,gun)
for j in range(18):
 a=T*j/18
 ring(1.09,.44,-1.927,.19,gun,.011,a,a+.056,4)
render('armature')
cam((6,-7,9.2),-121,6.72)
shaft(4.31)
ring(1.574,1.31,0,1.55,gun)
for i in range(31):ring(1.586,1.56,-.744+i*.049,.037,steel,.005)
ring(.78,.16,0,1.87,black);ring(.75,.18,.949,.054,steel)
for i in range(8):
 a=i*T/8
 ring(.801,.646,.005,1.92,edge,.01,a+.023,a+T/8-.023,12)
 ring(.58,.36,.975,.025,gun,.008,a+.05,a+T/8-.05,10)
ring(.34,.16,1.04,.23,silver)
ring(.44,.24,1.016,.094,gun)
ring(.467,.42,1.02,.102,edge)
for j in range(12):
 a=T*j/12
 ring(1.408,.89,0,1.6,black,.009,a-.106,a+.106,6)
 ring(.925,.83,0,1.63,edge,.01,a-.23,a+.23,8)
 for k in range(9):
  pts=[]
  r=.957+.053*k
  for l in range(56):
   u=l*T/56
   v=.209*cos(u);z=.779*(1 if sin(u)>=0 else -1)+.208*sin(u)
   pts.append((r*cos(a)-v*sin(a),r*sin(a)+v*cos(a),z))
  wire(pts,.0255,coil,True)
 ring(1.39,.931,.798,.03,steel,.009,a-.065,a+.065,8)
ring(1.612,1.41,.798,.11,silver)
ring(1.612,1.41,-.798,.11,silver)
ring(1.56,1.49,.854,.012,gun,.003)
for j in range(8):
 a=j*T/8
 b.ops.mesh.primitive_cylinder_add(vertices=32,radius=.077,depth=.043,location=polar(a,1.526,.863));finish(p.object,steel,.008)
 b.ops.mesh.primitive_cylinder_add(vertices=6,radius=.041,depth=.003,location=polar(a,1.526,.885));finish(p.object,black)
render('brushless')
