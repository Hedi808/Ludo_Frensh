"""Second set dressing + runtime asset compiler. Invoked by studio.py -- --live.
The unchanged miniature-making helpers and all V0.1 sculpts are already in scope.
Room light is baked at a fixed orthographic lens. Dynamic characters and props
are *absent* from the backplate. Their independently articulated meshes ship in GLB.
"""
import json
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Matrix

out=ROOT/'public'/'studio'; out.mkdir(exist_ok=True,parents=True)
def tree(root):return [root]+list(root.children_recursive)
def show(root,value):
    for o in tree(root):o.hide_render=not value
def new_mat(o,m):o.data.materials.clear();o.data.materials.append(m)
def local_parent(o,p):
    bpy.context.view_layer.update(); w=o.matrix_world.copy();o.parent=p;o.matrix_world=w

pine=material('Green school slate','214d49',.88,.22)
mint=material('Eucalyptus woodwork','87aca1',.72,.15)
mint_dark=material('Panel recess','618c82',.72)
dust=material('Chalk dust','a3c3ad',.85)
flax=material('Ivory enamel','fff3d9',.48)
oak=material('Oiled golden oak','ce8b4e',.52,.22)
mahogany=material('Waxed walnut','955e39',.51,.13)
wallpaint=material('Lemon custard plaster','fbe6b4',.84,.24)
new_mat(bpy.data.objects['Studio wall'],wallpaint)
box('Painted dado',(0,3.58,1.05),(36,.27,2.12),.08,mint)
box('Dado top bead',(0,3.37,2.11),(38,.31,.135),.046,mint_dark)
for i in range(-10,11):box('Reeded joint',(i*1.21,3.428,1.04),(.035,.038,2.035),.012,mint_dark)
window.location=(4.72,3.30,-.49);window.scale=(1.20,1,1.19)
# A hung real slate; the projector's heading is aligned with the inner face.
board=empty('Teaching slate',(-3.87,2.64,3.08)); bw,bh=6.30,4.25
box('Beech frame',(0,0,0),(bw,.248,bh),.16,wood,board)
box('Dark inner lip',(0,-.149,0),(bw-.173,.143,bh-.18),.10,hardwood,board)
box('Deep green slate',(0,-.211,0),(bw-.29,.109,bh-.295),.074,pine,board)
for s in (-1,1):
    for z in [-1,1]:ell('Dowel',(s*(bw/2-.12),-.152,z*(bh/2-.12)),(.045,.017,.045),hardwood,board)
stroke('Hemp hanging cord',[(-1.89,.099,2.08),(0,.209,2.66),(1.89,.099,2.08)],.033,mahogany,board)
ell('Picture peg',(0,.119,2.66),(.106,.078,.104),gold,board)
box('Chalk ledge',(0,-.228,-2.115),(6.50,.50,.135),.042,wood,board)
for i,m in enumerate([cream,yellow,peach]):
    b=box('Worn chalk',(1.32+i*.432,-.348,-2.013),(.323,.083,.081),.032,m,board);b.rotation_euler[2]=(-.06+i*.07)
for xx,zz,rr in [(2.34,1.32,.085),(2.57,1.51,.113),(-2.68,-1.52,.075)]:
    stroke('Chalk sparkle',[(xx-rr,-.269,zz),(xx,-.27,zz+rr*1.4),(xx+rr,-.269,zz),(xx,-.27,zz-rr*1.4),(xx-rr,-.269,zz)],.012,dust,board)

# The workbench has a thick profiled edge, dowels and visible stripe inlays.
bench=empty('Workbench',(0,-4.92,.46))
box('Studio worktop',(0,0,0),(18,2.43,.35),.084,wood,bench)
box('Table apron',(0,-1.04,-.355),(18,.252,.52),.055,oak,bench)
box('Lower moulding',(0,-1.197,-.61),(18,.148,.095),.031,hardwood,bench)
for j in range(-5,6):
    ell('Wooden peg',(j*1.56,-1.178,-.36),(.055,.017,.055),mahogany,bench)
for i in range(3):box('Board seam',(0,.51-i*.67,.173),(18,.016,.012),.005,hardwood,bench)
for i in range(14):
    x=-7.7+i*1.1;y=(-.581 if i%2 else .21)
    stroke('Short woodgrain',[(x,y,.181),(x+.18,y+.014,.181),(x+.351,y+.01,.181)],.005,hardwood,bench)
pots=[]
for i,c in enumerate(paint):
    p=bpy.data.objects['Paint pot '+c];p.name='Pot_'+c;p.location=(-4.97+3.313333*i,-4.83,.637);p.scale=(.94,)*3;p.rotation_euler[2]=.2-i*.12;pots.append(p)
    ell('Paint pad',(p.location.x,-4.83,.648),(.94,.88,.037),wood)
ludo.location=(.63,.04,.015);ludo.scale=(-1.08,1.08,1.08);ludo.rotation_euler[2]=-.15
head.rotation_euler=(radians(-3),radians(-5),radians(-5));brush.rotation_euler[1]=-.305
tip=bpy.data.objects['Vermilion brush tip'];new_mat(tip,red)
easel.location=(4.18,.27,.006);easel.scale=(1.18,)*3;easel.rotation_euler[2]=radians(-8)
bpy.data.objects['Potted studio plant'].location=(7.11,1.01,0);bpy.data.objects['Potted studio plant'].scale=(1.45,)*3
plant((-7.83,1.99,-.04),1.57)
# Shelf with a charming tiny still life, paint studies and a cup of real brushes.
box('Floating shelf',(-6.7,3.19,5.62),(3.08,.81,.13),.044,wood)
for i,(w,h,m) in enumerate([(.31,.79,red),(.22,.69,linen),(.31,.85,navy),(.22,.73,green)]):
    o=box('Studio sketchbook',(-7.77+i*.284,3.13,5.67+h/2),(w,.41,h),.028,m);o.rotation_euler[1]=(.09 if i==3 else 0)
vase=loft('Little ochre vase',[(-6.16,3.12,5.69,.13,.13),(-6.16,3.12,5.77,.238,.238),(-6.16,3.12,6.0,.212,.212),(-6.16,3.12,6.17,.088,.091)],yellow)
for i in range(3):
    x=-6.16+(i-1)*.17;z=6.55+i*.12
    stroke('Flower stem',[(-6.16,3.12,6.12),(x,3.1,z)],.018,deepgreen)
    for k in range(5):
        a=k*2*pi/5;ell('Daisy petal',(x+.098*cos(a),3.1,z+.099*sin(a)),(.082,.036,.083),linen)
    ell('Daisy centre',(x,3.064,z),(.068,.032,.069),yellow)
# A flat painter's palette on a stool and fresh brushes beside the easel.
st=empty('Painter stool',(6.42,-.57,0));ell('Stool seat',(0,0,.97),(.75,.57,.128),wood,st)
for x,y in [(-.46,-.27),(.46,-.27),(0,.34)]:beam('Turned leg',(x*1.17,y*1.2,.02),(x,y,.92),.11,.13,hardwood,st)
ell('Oval palette',(-.04,-.05,1.14),(.70,.45,.08),linen,st,rot=(0,0,-.13))
for i,m in enumerate([red,yellow,green,cobalt]):
    a=i*.79+.16;ell('Pigment daub',(.47*cos(a),.28*sin(a),1.217),(.105,.093,.039),m,st)
cup=loft('Brush crock',[(6.67,.49,.025,.365,.365),(6.67,.49,.094,.385,.385),(6.67,.49,1.042,.417,.417),(6.67,.49,1.089,.43,.43)],mint)
for i in range(4):
    a=empty('Clean brush',(6.67+(i-1.4)*.135,.49+i*.035,.78));a.rotation_euler=(0,(i-1.5)*.145,0)
    between('Handle',(0,0,0),(0,0,.97),.052,wood,a);between('Ferrule',(0,0,.88),(0,0,1.13),.075,silver,a);ell('Brush tuft',(0,0,1.24),(.105,.067,.203),[red,green,linen,cobalt][i],a)

camera((0,-18,8.45),(0,0,2.65),16)
scene.render.resolution_x=1920;scene.render.resolution_y=1080;scene.cycles.samples=32
scene.render.image_settings.color_mode='RGB';scene.render.film_transparent=False
examples={c:bpy.data.objects['Painted '+c] for c in paint}
show(art,True)
def plate(name):
    dest=out/(name+'.webp')
    if '--geometry-only' in sys.argv and dest.exists() and not (name=='room' and '--refresh-room' in sys.argv):return
    scene.render.filepath=str(dest);bpy.ops.render.render(write_still=True)
plate('illustrated')
show(art,False)
for c,root in examples.items():
    show(root,True);new_mat(tip,paint[c]);plate('illustrated-'+c);show(root,False)
new_mat(tip,red)
# A separate clean canvas for the illustrated painting transition.
plate('illustrated-empty')
for actor in [ludo,easel,st,*pots]:
    for o in tree(actor):o.visible_camera=False
# Ludo takes a short step to the easel. His contact matte follows his feet
# in the renderer; do not leave a second fixed fox shadow on the floor.
show(ludo,False)
plate('room')
show(ludo,True)
for actor in [ludo,easel,st,*pots]:
    for o in tree(actor):o.visible_camera=True

# Assemble rigid clay parts around their anatomical pivots, retaining rest matrices.
arm=empty('BrushArm',(-.78,-.06,2.135),ludo)
for o in [brush,*[bpy.data.objects[n] for n in ['Raised forearm','Brush paw','Thumb on handle']]]:local_parent(o,arm)
arm2=empty('FreeArm',(.71,-.04,1.97),ludo)
for n in ['Lower forearm','Relaxed paw']:local_parent(bpy.data.objects[n],arm2)
eyes=[]
for idx,s in enumerate([-1,1]):
    eye=empty('EyeL' if idx==0 else 'EyeR',(s*.49,-.815,.173),head);eyes.append(eye)
    for o in list(head.children):
        if o.name.startswith(('Bead eye','Eye glint','Tiny glint')) and o.location.x*s>0:local_parent(o,eye)
head.name='Head';brush_cap=empty('BrushPigment',(0,0,1.33),brush);local_parent(tip,brush_cap); art.name='WelcomePainting'
for c,root in examples.items():root.name='Shape_'+c

# The original hand-sculpted parts are rigid clay. Reparent in world space
# rather than deforming the beret or stretching the painter's wrist to reach.
def pivot(name, at, parent, parts):
    p=empty(name,at,parent)
    for obj in parts:local_parent(obj,p)
    return p
named=lambda *names:[bpy.data.objects[n] for n in names]
wrist=pivot('BrushWrist',(-1.25,-.26,2.60),ludo,[brush,*named('Brush paw','Thumb on handle')]);local_parent(wrist,arm)
tail_joint=pivot('TailBase',(.48,.34,.55),ludo,named('Fox tail','Vanilla tail tip'))
jaw=pivot('Jaw',(0,-.73,-.41),head,named('Soft chin'))
mouth=pivot('Mouth',(0,-1.004,-.45),head,named('Happy mouth','Tongue'))
facial=[jaw,mouth]
feet=[]
for i,sign in enumerate([-1,1]):
    side='L' if i==0 else 'R'; suffix='' if i==0 else '.001'
    facial.append(pivot('Ear'+side,(sign*.75,.04,.53),head,named('Pointed ear'+suffix,'Velvet inner ear'+suffix)))
    facial.append(pivot('Brow'+side,(sign*.49,-.75,.49),head,named('Kind brow'+suffix)))
    # On a closed blink this little curved crease replaces the glossy bead.
    lid=empty('Lid'+side,(sign*.49,-.901,.17),head)
    stroke('Closed lid',[(-.104,-.012,-.01),(0,-.029,.018),(.104,-.012,-.01)],.018,burnt,lid)
    facial.append(lid)
    toes=['Toe crease'+('' if k==0 else '.%03d'%k) for k in [2*i,2*i+1]]
    feet.append(pivot('Foot'+side,(sign*.43,0,.77),ludo,named('Soft foot'+suffix,'Overall leg'+suffix,*toes)))

# Keep only visible detail that affects the silhouette. Export evaluated geometry,
# hand-coloured vertices and one material per articulated group. No skin/clip fiction.
assemblies=[ludo,head,arm,arm2,wrist,tail_joint,brush_cap,*eyes,*facial,*feet,*pots,easel,st,art,*examples.values()]
bpy.context.view_layer.update()
def owner(o):
    while o and o not in assemblies: o=o.parent
    return o
by={k:[] for k in assemblies}; graph=bpy.context.evaluated_depsgraph_get()
for o in list(scene.objects):
    if o.type not in ('CURVE','MESH') or not (parent:=owner(o)):continue
    data=bpy.data.meshes.new_from_object(o.evaluated_get(graph),depsgraph=graph)
    n=bpy.data.objects.new(o.name+' reduced',data);scene.collection.objects.link(n);n.matrix_world=o.matrix_world.copy()
    o.hide_render=True
    if len(data.polygons)>170:
        mod=n.modifiers.new('Projector LOD','DECIMATE');mod.ratio=.22 if len(data.polygons)>650 else .60
        bpy.context.view_layer.objects.active=n;bpy.ops.object.modifier_apply(modifier=mod.name)
    local_parent(n,parent);by[parent].append(n)
# Join per rigid piece. Bake contact occlusion, not noisy specular radiance.
# Source render objects do not participate twice in the bake.
merged={}
for group,items in by.items():
    for o in items:o.hide_render=(group in examples.values() or group==art)
    if not items:continue
    bpy.ops.object.select_all(action='DESELECT')
    for o in items:o.select_set(True)
    n=items[0];bpy.context.view_layer.objects.active=n
    if len(items)>1:bpy.ops.object.join()
    n.name=group.name+'_clay';merged[group]=n
    col=n.data.color_attributes.new(name='ClayLight',type='BYTE_COLOR',domain='CORNER');n.data.color_attributes.active_color=col
scene.cycles.samples=64
def bake(items):
    bpy.ops.object.select_all(action='DESELECT');items=list(items)
    for o in items:o.hide_render=False;o.select_set(True)
    bpy.context.view_layer.objects.active=items[0]
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS',use_clear=True)
bake([v for k,v in merged.items() if k not in examples.values() and k!=art])
for group in [art,*examples.values()]:
    bake([merged[group]]);merged[group].hide_render=True
clay=material('Baked clay','ffffff',1)
attr=clay.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='ClayLight';clay.node_tree.links.new(attr.outputs[0],clay.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
selection=[]
for group,n in merged.items():
    # Average the AO at shared vertices; bake only *occlusion*, never glossy
    # lighting. Highly specular per-corner irradiance looked faceted in motion.
    col=n.data.color_attributes['ClayLight']; val=[0.]*len(n.data.vertices);cnt=[0]*len(val)
    for loop in n.data.loops:
        i=loop.vertex_index;val[i]+=col.data[loop.index].color[0];cnt[i]+=1
    base=[tuple(m.diffuse_color) for m in n.data.materials]
    for f in n.data.polygons:
        rgb=base[f.material_index] if f.material_index<len(base) else (1,1,1,1)
        for j in f.loop_indices:
            v=n.data.loops[j].vertex_index;gain=.65+.35*min(1,val[v]/max(1,cnt[v]))
            col.data[j].color=tuple(rgb[k]*gain for k in range(3))+(1,)
    n.hide_render=False;n.data.materials.clear();n.data.materials.append(clay)
    for f in n.data.polygons:f.material_index=0
    selection.extend([group,n]);p=group.parent
    while p:
        if p not in selection:selection.append(p)
        p=p.parent
bpy.ops.object.select_all(action='DESELECT')
for o in selection:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out/'atelier.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')

bpy.context.view_layer.update()
def uv(v):
    n=world_to_camera_view(scene,cam,Vector(v));return [round(n.x*100,3),round((1-n.y)*100,3)]
anchors={c:uv((p.location.x,p.location.y,p.location.z+.57)) for c,p in zip(paint,pots)}
anchors['board']=uv((-3.87,2.374,3.08));anchors['canvas']=uv(easel.matrix_world@Vector((0,-.242,2.64)))
print('STUDIO ANCHORS',json.dumps(anchors));print('LIVE STUDIO EXPORTED')
