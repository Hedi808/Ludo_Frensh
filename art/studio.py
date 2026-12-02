"""Original LudoFrench clay set. Run: blender -b -P art/studio.py

All dimensions are metres in the miniature's own space; +Z up, -Y front.
The GLB origin is between Ludo's feet. WebP plates bake the soft lighting
so the classroom needs neither a GPU nor a network asset service.
"""
import bpy, math, os, sys
from math import sin, cos, pi, radians
from mathutils import Vector
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIVE = '--live' in sys.argv
OUT = ROOT / 'public' / 'art'
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 40
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for dev in prefs.devices:
        dev.use = dev.type == 'OPTIX'
    if any(d.use for d in prefs.devices): scene.cycles.device = 'GPU'
except Exception:
    pass
scene.world = bpy.data.worlds.new('Daylight')
scene.world.use_nodes = True
scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (.83, .86, 1, 1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value = .38
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.view_settings.exposure = -.48
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.quality = 94
scene.render.resolution_percentage = 100

def linear(h):
    c = [int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v <= .04045 else ((v+.055)/1.055)**2.4 for v in c)+(1,)

def material(name, hexcolor, rough=.48, grain=0, metallic=0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    m.diffuse_color = linear(hexcolor)
    nodes = m.node_tree.nodes; bs = nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value = m.diffuse_color
    bs.inputs['Roughness'].default_value = rough
    bs.inputs['Metallic'].default_value = metallic
    if grain:
        noise = nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value=190
        bump = nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value=grain; bump.inputs['Distance'].default_value=.008
        m.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height']); m.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
    return m

orange = material('Tangerine clay','ee843c',.56,.13)
cream = material('Vanilla clay','fff1cd',.59,.1)
burnt = material('Chestnut','823d2c'); peach=material('Inner ear','f4a071'); blush=material('Rose clay','e99471')
black=material('Obsidian eyes','282134',.23); white=material('Catchlight','fffcf3',.19)
navy=material('Midnight canvas','263477',.72,.24); blue=material('Ultramarine cotton','3b50ad',.68,.33)
blue_l=material('Cornflower stitch','839cd4',.72); gold=material('Brass','e7b54d',.27,0,.42)
scarf=material('Golden neckerchief','f3b938',.73,.25)
wood=material('Honey beech','d69b61',.51,.11); hardwood=material('Turned oak','ae754a',.49,.14)
wall=material('Apricot plaster','ffe7b2',.81,.25); floor=material('Studio floor','edc18e',.62,.14)
linen=material('Unbleached canvas','fff4de',.83,.3); sky=material('Blue sky','a4d9f1',.8)
red=material('Vermilion paint','ed4844',.27); cobalt=material('Cobalt paint','367dd5',.26)
yellow=material('Sunflower paint','f8bc2d',.27); green=material('Clover paint','4aaa71',.27)
paint={'rouge':red,'bleu':cobalt,'jaune':yellow,'vert':green}
sage=material('Sage leaf','87b592',.63); deepgreen=material('Leaf green','457d5f',.62); terra=material('Terracotta','d88463',.72,.17)
silver=material('Brush ferrule','c7bfc5',.3,0,.71)

def assign(o, m, p=None):
    if m: o.data.materials.append(m)
    if p: o.parent=p
    return o

def empty(name,loc=(0,0,0),p=None):
    o=bpy.data.objects.new(name,None); scene.collection.objects.link(o); o.location=loc; o.parent=p; return o

def smooth(o):
    for face in o.data.polygons: face.use_smooth=True
    return o

def ell(name,loc,scale,mat,p=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40,ring_count=24,location=loc)
    o=bpy.context.object; o.name=name; o.scale=scale; o.rotation_euler=rot
    return assign(smooth(o),mat,p)

def box(name,loc,size,bevel,mat,p=None):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object; o.name=name
    for v in o.data.vertices:
        for i in range(3): v.co[i]*=size[i]
    if bevel:
        b=o.modifiers.new('Hand-rounded edges','BEVEL'); b.width=bevel; b.segments=5
        o.modifiers.new('Soft normals','WEIGHTED_NORMAL')
    return assign(o,mat,p)

def mesh(name,verts,faces,mat,p=None):
    data=bpy.data.meshes.new(name); data.from_pydata(verts,[],faces); data.update()
    o=bpy.data.objects.new(name,data); scene.collection.objects.link(o); return assign(o,mat,p)

def loft(name,rings,mat,p=None,n=48,sub=2):
    # ring = centre x,y,z; x/y radius. Smooth paper-clay profiles.
    vs=[]; fs=[]
    for x,y,z,rx,ry in rings:
        for j in range(n):
            t=j*2*pi/n; vs.append((x+rx*cos(t),y+ry*sin(t),z))
    for k in range(len(rings)-1):
        for j in range(n): fs.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
    fs.extend([tuple(reversed(range(n))),tuple(range((len(rings)-1)*n,len(rings)*n))])
    o=smooth(mesh(name,vs,fs,mat,p))
    if sub: o.modifiers.new('Sculpt smoothing','SUBSURF').levels=sub
    return o

def stroke(name,pts,r,mat,p=None):
    cv=bpy.data.curves.new(name,'CURVE');cv.dimensions='3D';cv.resolution_u=16;cv.bevel_depth=r;cv.bevel_resolution=4;cv.use_fill_caps=True
    sp=cv.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for bp,co in zip(sp.bezier_points,pts): bp.co=co;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
    o=bpy.data.objects.new(name,cv);scene.collection.objects.link(o);return assign(o,mat,p)

def between(name,a,b,rad,mat,p=None,flat=None):
    a,b=Vector(a),Vector(b);v=b-a
    o=ell(name,tuple((a+b)/2),(rad,flat or rad,v.length/2+rad*.36),mat,p)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o

def beam(name,a,b,width,depth,mat,p):
    a,b=Vector(a),Vector(b);v=b-a;o=box(name,(a+b)/2,(width,depth,v.length),.045,mat,p);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o

def plaque(name,coords,depth,y,mat,p=None,bevel=.025):
    n=len(coords); vs=[(x,y+dy,z) for dy in (0,depth) for x,z in coords];fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
    fs += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
    o=mesh(name,vs,fs,mat,p)
    if bevel:
        b=o.modifiers.new('Painted edge','BEVEL');b.width=bevel;b.segments=3;o.modifiers.new('Face normals','WEIGHTED_NORMAL')
    return o

def ring(name,loc,major,minor,mat,p=None):
    bpy.ops.mesh.primitive_torus_add(location=loc,major_segments=64,minor_segments=16,major_radius=major,minor_radius=minor)
    o=bpy.context.object;o.name=name;return assign(smooth(o),mat,p)

def pot(color,loc,scale=1):
    root=empty('Paint pot '+color,loc);root.scale=(scale,)*3;m=paint[color]
    bodymat=material('Glazed '+color, {'rouge':'e95243','bleu':'4c8ed7','jaune':'eeb735','vert':'62a97b'}[color],.26)
    loft('Glazed pot',[(0,0,.02,.55,.55),(0,0,.045,.69,.69),(0,0,.16,.74,.74),(0,0,.78,.78,.78),(0,0,.92,.7,.7),(0,0,.98,.57,.57),(0,0,1.15,.59,.59),(0,0,1.18,.6,.6)],bodymat,root)
    ring('Milk-glaze lip',(0,0,1.064),.578,.038,linen,root)
    ring('Painted lip',(0,0,1.163),.587,.055,m,root)
    ell('Wet pigment',(0,0,1.195),(.554,.554,.068),m,root)
    # Thick, irregular flowing lip, with two small runs over the shoulder.
    n=100; verts=[];faces=[]
    for i in range(n):
        t=i*2*pi/n; wave=min(abs((t-4.57+pi)%(2*pi)-pi),pi)
        wave2=min(abs((t-5.46+pi)%(2*pi)-pi),pi)
        drop=.37*math.exp(-(wave/.17)**2)+.18*math.exp(-(wave2/.23)**2)
        for rad,z in [(.48,1.232),(.609,1.225),(.644,1.183),(.618+.147*min(1,drop/.31),1.128-drop)]:
            verts.append((rad*cos(t),rad*sin(t),z))
    for i in range(n):
        for j in range(3):faces.append((i*4+j,((i+1)%n)*4+j,((i+1)%n)*4+j+1,i*4+j+1))
    o=smooth(mesh('Paint rolling over the rim',verts,faces,m,root));o.modifiers.new('Hand-smoothed drip','SUBSURF').levels=2
    ring('Foot of pot',(0,0,.10),.67,.034,bodymat,root)
    return root

# Ludo: big sculpted cheeks, an asymmetric beret, Breton sleeves, pocketed overalls.
ludo=empty('Ludo')
for s in (-1,1):
    ell('Soft foot',(s*.43,-.2,.28),(.4,.61,.28),burnt,ludo)
    ell('Overall leg',(s*.42,.01,.63),(.4,.43,.44),blue,ludo)
    for k in (-.08,.08):stroke('Toe crease',[(s*.43+k,-.74,.27),(s*.43+k,-.73,.35)],.012,orange,ludo)
loft('Breton shirt',[(0,0,.7,.51,.4),(0,0,.89,.73,.49),(0,0,1.51,.84,.56),(0,0,2.0,.78,.52),(0,0,2.36,.5,.42),(0,0,2.4,.37,.32)],cream,ludo)
for z,rx,ry in [(1.57,.81,.552),(1.83,.8,.54),(2.06,.73,.5)]:
    loft('Breton stripe',[(0,0,z-.041,rx,ry),(0,0,z-.037,rx+.012,ry+.012),(0,0,z+.037,rx+.007,ry+.007),(0,0,z+.04,rx-.005,ry-.005)],navy,ludo,sub=1)
loft('Painter dungarees',[(0,0,.62,.56,.39),(0,0,.7,.7,.48),(0,-.015,1.23,.86,.594),(0,-.01,1.54,.84,.582),(0,0,1.6,.817,.567)],blue,ludo)
bib=box('Bib',(0,-.492,1.695),(1.09,.235,.86),.14,blue,ludo)
for s in (-1,1):
    strap=box('Overall strap',(s*.426,-.418,2.075),(.216,.183,.65),.078,blue,ludo);strap.rotation_euler[1]=s*.12
    ell('Brass button',(s*.42,-.596,1.973),(.094,.051,.091),gold,ludo)
    ell('Button pin',(s*.42,-.644,1.973),(.03,.012,.03),hardwood,ludo)
pocket=box('Patch pocket',(-.026,-.628,1.51),(.63,.055,.39),.09,navy,ludo)
stroke('Pocket topstitch',[(-.288,-.661,1.595),(-.266,-.665,1.393),(.001,-.671,1.349),(.226,-.664,1.406),(.247,-.66,1.593)],.01,blue_l,ludo)
for x,z,rx,rz,m in [(-.43,1.21,.1,.15,red),(-.32,1.12,.041,.053,red),(.22,1.656,.074,.065,yellow),(.39,1.48,.063,.11,green)]:
    ell('Old paint fleck',(x,-.613 if x < -.3 else -.666,z),(rx,.022,rz),m,ludo,rot=(0,.32,0))
between('Raised sleeve',(-.56,-.015,2.12),(-.98,-.1,2.16),.355,cream,ludo)
between('Raised forearm',(-.87,-.075,2.06),(-1.26,-.25,2.62),.238,orange,ludo)
ell('Brush paw',(-1.257,-.29,2.62),(.255,.245,.287),burnt,ludo,rot=(0,-.32,0))
between('Lower sleeve',(.6,0,2.08),(.86,-.024,1.82),.345,cream,ludo)
between('Lower forearm',(.801,-.06,1.87),(.99,-.227,1.32),.244,orange,ludo)
ell('Relaxed paw',(.976,-.247,1.33),(.242,.233,.242),burnt,ludo)
# A flame-shaped, cream-tipped tail, lifted clear of the apron.
tail=loft('Fox tail',[(.44,.33,.52,.16,.16),(.76,.5,.59,.31,.32),(1.15,.52,.79,.45,.42),(1.46,.49,1.12,.48,.42),(1.63,.46,1.49,.445,.39),(1.71,.45,1.74,.37,.33),(1.76,.44,1.88,.318,.27)],orange,ludo)
loft('Vanilla tail tip',[(1.69,.46,1.66,.377,.34),(1.72,.46,1.73,.385,.344),(1.79,.44,1.94,.307,.263),(1.84,.44,2.12,.198,.178),(1.85,.43,2.28,.095,.09),(1.815,.43,2.37,.012,.013)],cream,ludo)
ell('Neckerchief',(0,-.03,2.344),(.573,.477,.206),scarf,ludo,rot=(0,.09,0))
ell('Scarf knot',(.349,-.444,2.246),(.137,.107,.124),scarf,ludo)
plaque('Kerchief end',[(.32,2.28),(.45,2.28),(.621,2.01),(.439,2.06),(.346,1.995)],.079,-.473,scarf,ludo,.04)
head=empty('Head tilt',(0,-.016,3.27),ludo);head.rotation_euler=(radians(-3),radians(-5),radians(-5))
loft('Fox face',[(0,0,-.937,.20,.22),(0,-.025,-.87,.57,.52),(0,-.025,-.64,1.025,.72),(0,-.018,-.30,1.255,.875),(0,0,.22,1.252,.91),(0,.013,.63,1.08,.808),(0,.03,.911,.706,.59),(0,.033,.983,.37,.34)],orange,head)
for s in (-1,1):
    loft('Pointed ear',[(s*.747,.024,.421,.376,.302),(s*.819,.033,.657,.424,.306),(s*.899,.055,.983,.324,.221),(s*1.022,.062,1.306,.165,.126),(s*1.085,.059,1.49,.044,.049),(s*1.071,.055,1.523,.012,.012)],orange,head)
    loft('Velvet inner ear',[(s*.829,-.191,.671,.205,.057),(s*.866,-.19,.806,.244,.078),(s*.956,-.111,1.058,.165,.057),(s*1.043,-.031,1.321,.035,.021),(s*1.052,-.022,1.357,.009,.01)],peach,head)
    # A cream swept cheek on either side makes a fox silhouette, rather than a bear's.
    loft('Swept cheek',[(s*.52,-.45,-.743,.235,.13),(s*.666,-.56,-.629,.396,.196),(s*.762,-.636,-.421,.452,.216),(s*.867,-.571,-.256,.411,.213),(s*1.019,-.421,-.112,.304,.139),(s*1.167,-.254,-.054,.13,.072),(s*1.225,-.18,-.024,.021,.018)],cream,head)
    eye=ell('Bead eye',(s*.49,-.815,.173),(.135,.108,.186),black,head);eye.rotation_euler[2]=s*.25
    ell('Eye glint',(s*.49-.032,-.912,.241),(.043,.018,.047),white,head)
    ell('Tiny glint',(s*.49+.041,-.91,.123),(.015,.009,.018),white,head)
    stroke('Kind brow',[(s*.353,-.761,.468),(s*.502,-.749,.512),(s*.608,-.706,.491)],.036,burnt,head)
    for dx,dz in [(0,0),(.107,.005),(.05,-.067)]:
        ell('Cheek freckle',(s*(.828+dx),-.832+dx*.38,-.32+dz),(.023,.012,.021),burnt,head)
ell('Soft chin',(0,-.695,-.574),(.434,.348,.275),cream,head)
ell('Happy mouth',(0,-1.005,-.466),(.261,.072,.169),burnt,head)
ell('Tongue',(0,-1.056,-.537),(.119,.028,.053),peach,head)
for s in (-1,1):
    ell('Muzzle',(s*.191,-.851,-.31),(.353,.298,.243),cream,head,rot=(0,s*.12,0))
loft('Button nose',[(0,-1.105,-.294,.05,.037),(0,-1.13,-.244,.124,.079),(0,-1.143,-.153,.201,.108),(0,-1.126,-.095,.185,.096),(0,-1.097,-.076,.086,.048)],black,head,sub=2)
# Soft, tilted French beret with pip and a small embroidered stitch.
hat=empty('Beret tilt',(-.241,.019,.932),head);hat.rotation_euler=(.046,-.19,-.04)
loft('Beret band',[(0,0,-.155,.74,.604),(0,0,-.13,.85,.667),(0,0,.023,.878,.69),(0,0,.07,.816,.67)],navy,hat)
loft('Ultramarine beret',[(0,0,-.047,.811,.671),(-.029,.006,-.01,1.00,.796),(-.127,.014,.116,1.117,.844),(-.144,.014,.24,1.052,.812),(-.122,.026,.397,.828,.638),(-.031,.023,.493,.508,.422),(0,.023,.536,.152,.146)],blue,hat)
between('Beret pip',(-.055,.009,.465),(-.135,.028,.689),.075,navy,hat)
stroke('Hat seam',[(-1.061,-.243,.209),(-.93,-.504,.166),(-.652,-.676,.156)],.011,blue_l,hat)
# Bristles and a lacquered handle: the brush is held, not floating next to the paw.
brush=empty('Ludo paintbrush',(-1.272,-.39,2.58),ludo);brush.rotation_euler=(.08,-.305,-.10)
loft('Red lacquer handle',[(0,0,-.658,.027,.027),(0,0,-.629,.066,.066),(0,0,-.19,.097,.097),(0,0,.679,.119,.119),(0,0,.831,.137,.137)],red,brush)
loft('Steel ferrule',[(0,0,.749,.133,.133),(0,0,.79,.151,.151),(0,0,1.084,.167,.167),(0,0,1.11,.158,.158)],silver,brush)
for z in [.809,.861,1.067]:ring('Ferrule groove',(0,0,z),.146 if z<1 else .161,.014,hardwood,brush)
loft('Golden bristles',[(0,0,1.086,.147,.147),(0,0,1.23,.19,.172),(-.012,0,1.383,.191,.159),(-.031,0,1.542,.122,.095),(-.089,0,1.749,.015,.012)],wood,brush)
loft('Vermilion brush tip',[(-.015,0,1.343,.185,.161),(-.02,0,1.396,.189,.155),(-.049,0,1.561,.121,.092),(-.091,0,1.741,.022,.019),(-.095,0,1.776,.008,.006)],red,brush)
ell('Thumb on handle',(-1.199,-.505,2.625),(.134,.116,.163),burnt,ludo,rot=(0,-.55,0))

# Export the model independently of scene framing and lighting.
bpy.ops.object.select_all(action='DESELECT');ludo.select_set(True)
for o in ludo.children_recursive:o.select_set(True)
bpy.context.view_layer.objects.active=ludo
if not LIVE:
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'art'/'ludo.glb'),export_format='GLB',use_selection=True,export_apply=True,export_cameras=False,export_lights=False,export_draco_mesh_compression_enable=True)
ludo.location=(-1.0,-.38,.005);ludo.rotation_euler[2]=.05

# The studio is one miniature set. The camera does not pan on lesson changes.
box('Studio floor',(0,0,-.16),(50,40,.32),.08,floor)
box('Studio wall',(0,3.93,6.8),(50,.4,14),.08,wall)
box('Low skirting',(0,3.62,.17),(50,.18,.35),.065,wood)
window=empty('Arched atelier window',(3.44,3.61,.23))
window.scale=(.94,1,.73);window.location.z=-.43
def arch(w,bottom,spring):
    return [(-w,bottom),(w,bottom),(w,spring)]+[(w*cos(t*pi/48),spring+w*sin(t*pi/48)) for t in range(1,49)]
plaque('Wood arch',arch(2.16,1.37,4.67),.21,-.01,wood,window,.07)
plaque('Linen window reveal',arch(1.99,1.55,4.67),.08,-.081,linen,window,.04)
plaque('Summer sky',arch(1.856,1.67,4.67),.042,-.132,sky,window,.022)
for cx,cz,sz in [(-.78,4.708,.31),(-.37,4.79,.514),(.08,4.672,.36),(1.01,5.68,.26),(1.28,5.72,.34),(1.52,5.66,.21)]:
    ell('Cloud puff',(cx,-.222,cz),(sz,.086,sz*.56),linen,window)
plaque('Distant lawn',[(-1.846,1.68),(1.846,1.68),(1.846,2.71),(1.46,2.62),(.85,2.96),(.36,2.88),(-.42,2.34),(-1.16,2.67),(-1.846,2.42)],.03,-.196,sage,window)
box('Window mullion',(0,-.274,3.649),(.089,.101,3.935),.028,linen,window)
box('Window rail',(0,-.274,3.646),(3.721,.091,.089),.025,linen,window)
box('Window sill',(0,-.18,1.42),(4.49,.69,.185),.064,wood,window)

easel=empty('Little beech easel',(2.41,.54,.015));easel.rotation_euler[2]=radians(-10)
for s in (-1,1):beam('Easel foot',(s*1.04,-.209,.06),(s*.413,.228,3.792),.195,.22,wood,easel)
beam('Rear easel leg',(.11,1.41,.046),(.014,.225,3.833),.198,.222,hardwood,easel)
beam('Central mast',(0,.151,.79),(0,.179,4.431),.243,.191,hardwood,easel)
box('Canvas stretcher',(0,.024,2.634),(2.365,.261,2.588),.074,wood,easel)
box('Woven white canvas',(0,-.129,2.658),(2.394,.187,2.591),.054,linen,easel)
box('Easel tray',(0,-.071,1.319),(2.751,.551,.176),.046,wood,easel)
box('Canvas grip',(0,-.006,3.985),(.831,.381,.152),.045,wood,easel)
ell('Grip pin',(0,-.224,3.987),(.051,.023,.051),gold,easel)
# Raised gouache shapes: a sun, two layers of rolling hills and distant birds.
art=empty('Four-colour painting',(0,-.241,1.583),easel)
plaque('Ochre sky',[(-.976,.004),(.976,.004),(.976,2.132),(-.976,2.132)],.025,0,material('Buttermilk paper','ffe4a0',.83,.28),art,.025)
ell('Red sun',(.392,-.046,1.565),(.369,.057,.369),red,art)
coords=[(-.977,.0),(.975,.0)]+[(x, .845 + .422*cos((x+.48)*2.415)) for x in [(.975-i*1.952/35) for i in range(36)]]
plaque('Green painted hill',coords,.021,-.066,green,art,.016)
coords=[(-.978,0),(.978,0)]+[(x,.651+.281*sin(2.891*x+.525)) for x in [.978-i*1.956/40 for i in range(41)]]
plaque('Blue painted hill',coords,.018,-.102,cobalt,art,.014)
for x,z,w in [(-.55,1.718,.142),(-.211,1.869,.09)]:
    stroke('Gouache bird',[(x-w,-.05,z+.06),(x,-.052,z),(x+w,-.05,z+.075)],.019,hardwood,art)
stroke('Painted golden path',[(-.81,-.131,.151),(-.22,-.133,.31),(.35,-.133,.401),(.64,-.133,.563)],.042,yellow,art)
for x,z,r in [(-.66,1.064,.046),(-.48,1.112,.035),(-.59,1.201,.027)]:ell('Sunlit dot',(x,-.104,z),(r,.012,r),yellow,art)

# Foreground pots, subtle floorboard seams and a well-used brush on the table.
pot('rouge',(1.03,-1.076,0),.66);pot('bleu',(1.895,-1.31,0),.54);pot('jaune',(3.889,-.355,0),.506)
pot('vert',(4.63,-.611,0),.385)
for z,loc,rot in [(0,(2.926,-1.368,.071),(.012,1.49,.54))]:
    b=empty('Spare brush',loc);b.rotation_euler=rot
    loft('Oak brush handle',[(0,0,-.891,.026,.026),(0,0,-.802,.047,.047),(0,0,.488,.058,.058),(0,0,.549,.067,.067)],wood,b)
    loft('Spare ferrule',[(0,0,.512,.069,.069),(0,0,.759,.08,.08)],silver,b)
    loft('Blue bristles',[(0,0,.747,.073,.073),(0,0,.902,.093,.091),(0,0,1.023,.069,.065),(.02,0,1.163,.009,.009)],cobalt,b)

def plant(loc,scale=1):
    root=empty('Potted studio plant',loc);root.scale=(scale,)*3
    loft('Terracotta planter',[(0,0,0,.386,.386),(0,0,.085,.431,.431),(0,0,.761,.56,.56),(0,0,.823,.566,.566)],terra,root)
    ring('Planter rim',(0,0,.799),.55,.055,terra,root);ell('Soil',(0,0,.803),(.495,.495,.046),burnt,root)
    for j,(x,y,h) in enumerate([(-.25,0,1.89),(.17,.18,2.51),(.45,.08,1.614),(-.54,-.161,1.491)]):
        stroke('Plant stem',[(0,0,.811),(x*.32,y*.5,1.15),(x,y,h)],.031,deepgreen,root)
        for k in range(3):
            s=(-1)**(j+k);z=h-.375*k;start=(x*(1-k*.2),y,z-.25)
            tip=(start[0]+s*(.36+.05*k),y-.12,z+.321)
            lf=loft('Paddle leaf',[(0,0,0,.012,.014),(.01,0,.11,.111,.031),(.03,.013,.29,.184,.058),(.04,.018,.48,.169,.055),(.03,.016,.61,.089,.031),(0,0,.7,.009,.01)],deepgreen if (j+k)%3==0 else sage,root,n=24,sub=2)
            lf.location=start;lf.rotation_euler=(Vector(tip)-Vector(start)).to_track_quat('Z','Y').to_euler();lf.rotation_euler.rotate_axis('Z',radians(20*j-19*k))
    return root
plant((4.84,1.32,0),1.02)

def area(name,loc,target,power,size,color):
    d=bpy.data.lights.new(name,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=color
    o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

area('Large softbox',(-4,-6,10),(0,0,2),1150,6,(1,.898,.77))
area('Window bounce',(5,-1,7.2),(0,0,2.2),850,4.5,(1,.94,.826))
area('Cool fill',(-2,1,6),(0,0,2),330,5,(.81,.882,1))
sun_data=bpy.data.lights.new('Afternoon sun','SUN');sun_data.energy=1.14;sun_data.angle=radians(9);sun_data.color=(1,.868,.689)
sun=bpy.data.objects.new('Afternoon sun',sun_data);scene.collection.objects.link(sun);sun.rotation_euler=Vector((-.551,.254,-.946)).to_track_quat('-Z','Y').to_euler()
camdata=bpy.data.cameras.new('Picture book lens');cam=bpy.data.objects.new('Picture book lens',camdata);scene.collection.objects.link(cam);scene.camera=cam;camdata.type='ORTHO'
def camera(loc,target,width):
    cam.location=loc;cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler();camdata.ortho_scale=width
def render(name,w,h,transparent=False):
    if LIVE: return
    scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.film_transparent=transparent
    scene.render.image_settings.color_mode='RGBA' if transparent else 'RGB';scene.render.filepath=str(OUT/(name+'.webp'));bpy.ops.render.render(write_still=True)

camera((.04,-19,7.99),(.04,0,2.32),10.32)
render('studio',1584,946)

# Ludo paints one recognisable example in each teaching beat. These are real
# reliefs on the same easel, with consistent lighting, rather than UI stickers.
for o in art.children_recursive: o.hide_render=True
lesson_art=empty('Teaching relief',(0,-.242,2.64),easel)
def leaf_relief(owner,x,z,width,height,color,y=-.08):
    outline=[]
    for i in range(33):
        t=i/32;outline.append((x-width*sin(pi*t)**.83 + .34*height*(t-.5),z+height*(t-.5)))
    for i in range(31,-1,-1):
        t=i/32;outline.append((x+width*sin(pi*t)**.83 + .34*height*(t-.5),z+height*(t-.5)))
    plaque('Leaf impression',outline,.045,y,color,owner,.024)
    stroke('Leaf midrib',[(x-.2*height,y-.015,z-.62*height),(x,y-.018,z),(x+.15*height,y-.015,z+.44*height)],.022,sage,owner)
for name,m in paint.items():
    example=empty('Painted '+name,(0,0,0),lesson_art)
    if name=='rouge':
        for s in (-1,1):
            ell('Apple cheek',(s*.207,-.058,-.13),(.497,.146,.621),red,example,rot=(0,s*.125,0))
        ell('Apple centre',(0,-.052,-.18),(.55,.142,.536),red,example)
        stroke('Apple stalk',[(.007,-.041,.287),(.033,-.041,.579),(.168,-.041,.729)],.051,burnt,example)
        lf=ell('Apple leaf',(.243,-.062,.557),(.229,.04,.102),green,example,rot=(0,-.371,0))
        stroke('Apple shine',[(-.47,-.173,.104),(-.43,-.176,.212),(-.355,-.177,.268)],.026,cream,example)
    elif name=='bleu':
        # A brush-painted patch of blue sky, with one bright cloud in front.
        box('Blue sky painting',(0,-.036,0),(1.879,.085,1.716),.155,cobalt,example)
        for x,z,r in [(-.461,-.046,.209),(-.215,.078,.325),(.117,.109,.408),(.45,-.006,.239)]:
            ell('Cloud in the sky',(x,-.127,z),(r,.077,r*.815),linen,example)
        box('Cloud base',(-.014,-.119,-.117),(1.294,.102,.241),.105,linen,example)
    elif name=='jaune':
        ell('A golden sun',(0,-.091,0),(.491,.111,.491),yellow,example)
        for k in range(10):
            t=k*2*pi/10;between('Sun ray',(.656*cos(t),-.051,.656*sin(t)),(.873*cos(t),-.051,.873*sin(t)),.065,yellow,example)
    else:
        leaf_relief(example,0,0,.556,1.694,green)
        for z in [-.311,.036,.319]:
            for s in [-1,1]:stroke('Leaf vein',[(z*.34,-.11,z),(.314*s+z*.34,-.106,z+.227)],.014,sage,example)
    bpy.data.objects['Vermilion brush tip'].data.materials[0]=m
    head.rotation_euler[2]=radians(5);brush.rotation_euler[1]=-.24
    render('studio-'+name,1392,832)
    for o in example.children_recursive:o.hide_render=True

if LIVE:
    from runpy import run_path
    run_path(str(ROOT/'art'/'living_studio.py'),init_globals=globals())
else:
    # Transparent, individually lit teaching props; preserve contact through CSS shadow.
    for o in list(scene.objects):
        if o.type in ('MESH','CURVE'): o.hide_render=True
    scene.cycles.samples=32
    camera((2.1,-6.8,3.62),(0,0,.586),2.09)
    for color in paint:
        p=pot(color,(0,0,0));p.rotation_euler[2]=.23
        render('pot-'+color,272,250,True)
        for o in p.children_recursive:o.hide_render=True
    print('Rendered original LudoFrench studio and four paint pots.')
