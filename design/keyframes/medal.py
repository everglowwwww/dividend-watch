"""Generate the dimensional emblem from the four paths in web/mark.svg."""
import bpy as b, math, sys, os
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:]
size=int(args[0]); spp=int(args[1])
root=Path(__file__).resolve().parent
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=spp;s.cycles.max_bounces=5;s.cycles.use_denoising=True
s.cycles.adaptive_threshold=.014
p=b.context.preferences.addons['cycles'].preferences
if 'METAL' in [x[0] for x in p.get_device_types(b.context)]:
    p.compute_device_type='METAL';p.refresh_devices()
    for d in p.devices:d.use=d.type=='METAL'
    s.cycles.device='GPU'
s.render.resolution_x=size;s.render.resolution_y=size;s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='PNG'
s.render.filepath=str(root/('disc.png' if size>1100 else 'test.png'))
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('studio')
s.world.color=(.115,.115,.12)
b.ops.object.camera_add(location=(0,0,16))
cam=b.context.object;s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=5.14
def lamp(x,y,z,w,h,power,color=(1,1,1)):
    b.ops.object.light_add(type='AREA',location=(x,y,z));o=b.context.object
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    o.data.shape='RECTANGLE';o.data.size=w;o.data.size_y=h;o.data.energy=power;o.data.color=color
lamp(-4,4,4,5,.8,264)
lamp(-4.5,4.0,.25,1.2,6,96)
lamp(-3.6,-3.6,3,.48,6,238,(1,.91,.84))
lamp(3,3,-2,1.4,6,620,(.94,.96,1))
lamp(4,-2,1.2,3,.36,114)
lamp(1,-4,-1,1.5,2,70,(1,.29,.07))
lamp(0,0,6,5,5,24)
def mat(name,col,m,rough,grain=False,em=0):
    a=b.data.materials.new(name);a.use_nodes=True
    t=a.node_tree;n=t.nodes;q=n.get('Principled BSDF')
    def value(k,v):q.inputs[k].default_value=v
    value('Metallic',m);value('Base Color',(*col,1));value('Roughness',rough)
    if em:value('Emission Color',(1,.133,.003,1));value('Emission Strength',em)
    if grain:
        noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=310;noise.inputs['Detail'].default_value=2
        uv=n.new('ShaderNodeTexCoord');t.links.new(uv.outputs['Object'],noise.inputs['Vector'])
        bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.0016
        t.links.new(noise.outputs['Fac'],bump.inputs['Height']);t.links.new(bump.outputs['Normal'],q.inputs['Normal'])
    return a
black=mat('Graphite',(.049,.051,.056),.86,.33,True)
face=mat('Fine grain titanium',(.025,.026,.029),.89,.33,True)
steel=mat('Machined edge',(.14,.145,.156),.98,.245,True)
gloss=mat('Piano black',(.022,.021,.02),.74,.215)
nickel=mat('Polished steel',(.5,.5,.5),.99,.21)
silk=mat('Etched letters',(.47,.47,.47),.82,.345)
amber=mat('Copper',(.98,.225,.013),.8,.255,True,.08)
fire=mat('Enamel',(1,.162,.002),.76,.205,True,.45)
light=mat('Light guide',(1,.21,.01),.46,.19,False,3.3)
b.ops.object.empty_add(location=(-.203,.224,.0));parent=b.context.object
parent.rotation_euler=(-.57,-.6,.075)
def mesh(name,verts,faces,material,smooth=False,bevel=0):
    me=b.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update()
    ob=b.data.objects.new(name,me);s.collection.objects.link(ob);ob.parent=parent
    ob.data.materials.append(material)
    if smooth:
        for f in me.polygons:f.use_smooth=True
    if bevel:
        mod=ob.modifiers.new('roundover','BEVEL');mod.width=bevel;mod.segments=3;mod.harden_normals=True
        ob.modifiers.new('normal','WEIGHTED_NORMAL')
    return ob
def turn(profile,material,n=640):
    v=[];f=[];k=len(profile)
    for i in range(n):
        a=i*2*pi/n
        for j,(r,z) in enumerate(profile):
            v.append((r*cos(a),r*sin(a),z))
            j2=(j+1)%k;ni=(i+1)%n
            f.append((i*k+j,ni*k+j,ni*k+j2,i*k+j2))
    mesh('Turned '+material.name,v,f,material,True,.00065)
def ring(r,w,z,h,material):
    turn([(r-w,z),(r,z),(r,z+h),(r-w,z+h)],material)
def marks(count,rin,rout,z,h,width,material,skip=0,shift=0):
    v=[];f=[]
    for i in range(count):
        if skip and not i%skip:continue
        a=pi*2*i/count+shift;start=len(v)
        for zz in (z,z+h):
            for r,y in [(rin,-width/2),(rout,-width/2),(rout,width/2),(rin,width/2)]:
                v.append((r*cos(a)-y*sin(a),r*sin(a)+y*cos(a),zz))
        for faceidx in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:f.append(tuple(start+j for j in faceidx))
    mesh('Fluting',v,f,material,False,min(h*.35,.006,width*.25))
for i,z in enumerate([0,-.351,-.702,-1.053]):
    body=amber if i==1 else black
    edge=amber if i==1 else steel
    ring(1.872,1.871,z-.29,.29,body if i else face)
    turn([(1.845,z-.29),(1.972,z-.29),(1.992,z-.267),(1.992,z+.016),(1.956,z+.052),(1.885,z+.052),(1.845,z+.012)],body)
    ring(1.996,.016,z-.258,.246,gloss if i!=1 else amber)
    marks(240,1.99,2.022,z-.252,.231,.029,edge,shift=i*.003)
    ring(2.01,.025,z-.014,.019,nickel if i==0 else edge)
    ring(2.008,.032,z-.272,.014,edge)
    ring(1.951,.008,z+.052,.002,edge)
    ring(1.897,.004,z+.052,.002,edge)
    ring(1.842,.005,z,.003,edge)
    if i<3:ring(1.864,.25,z-.33,.05,gloss)
    if i==1:
        ring(2.015,.023,z-.025,.029,light)
        ring(2.015,.024,z-.273,.03,light)
    if i:continue
    marks(180,1.735,1.818,.0005,.005,.007,silk,5)
    marks(36,1.68,1.82,.0005,.007,.015,amber)
    ring(1.652,.003,0,.004,steel);ring(1.356,.004,0,.004,steel)
    ring(1.322,.009,0,.003,gloss)
    for k in range(57):ring(1.29-k*.022,.003,.0001,.001,black)
font=b.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Bold.ttf')
def arc(string,center,step,out=True):
    for i,c in enumerate(string):
        if c==' ':continue
        a=center+(len(string)/2-.5-i)*step*(1 if out else -1)
        t=b.data.curves.new(c,'FONT');t.body=c;t.font=font;t.align_x='CENTER';t.align_y='CENTER';t.size=.186
        t.extrude=.002;t.bevel_depth=.0014;t.bevel_resolution=2
        o=b.data.objects.new(c,t);s.collection.objects.link(o);o.parent=parent
        o.location=(1.495*cos(a),1.495*sin(a),.002);o.rotation_euler.z=a+(-pi/2 if out else pi/2);t.materials.append(silk)
arc('DIVIDEND WATCH',pi/2,.124)
arc('H30269',-pi/2,.134,False)
for aa in (0,pi):
    for t in (-.545,.545):
        a=aa+t
        b.ops.mesh.primitive_cylinder_add(vertices=32,radius=.024,depth=.005)
        o=b.context.object;o.parent=parent;o.location=(1.5*cos(a),1.5*sin(a),.003);o.data.materials.append(amber)
    for t in range(-7,8):
        a=aa+t*.053
        mesh('Rim detail',[(r*cos(a+d),r*sin(a+d),.002) for r,d in [(1.463,-.003),(1.537,-.003),(1.537,.003),(1.463,.003)]],[(0,1,2,3)],steel)
# Cubic Beziers, in the exact view box of the production mark.
paths=[[(2,8),(10.5,8),(16.5,12.6),(16.5,22),(7,22),(2,16)],[(18,17),(18,7),(24.5,2),(34,2),(34,11.4),(27.6,17)],[(34,16),(34,26),(27.6,33),(17,33),(17,23),(23,16)],[(2,20),(10.5,20),(15,25.2),(15,33),(7.5,33),(2,28.5)]]
for path in paths:
    v=[]
    for j in (0,3):
        for i in range(64):
            t=i/64
            pt=[sum(w*path[(j+k)%6][u] for k,w in enumerate([(1-t)**3,3*t*(1-t)**2,3*t*t*(1-t),t**3])) for u in range(2)]
            v.append(((pt[0]-18)*.052,(17.5-pt[1])*.052))
    v.reverse();n=len(v)
    for low,high,scale,ma,bvl in [(.001,.065,1.045,nickel,.012),(.063,.14,1,fire,.024)]:
        cen=[sum(p[u] for p in v)/n for u in range(2)]
        xyz=[((x-cen[0])*scale+cen[0],(y-cen[1])*scale+cen[1],z) for z in (low,high) for x,y in v]
        faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(k,(k+1)%n,(k+1)%n+n,k+n) for k in range(n)]
        mesh('Leaf',xyz,faces,ma,True,bvl)
b.ops.render.render(write_still=True)
