"""
Pratinjau suasana: menyusun aset diorama.blend menjadi satu pemandangan kecil
(pulau gambut, kanal, rumah panggung di tepi air) lalu merendernya ke
docs/md/simulasi/pratinjau/diorama-contoh.png.

    /Applications/Blender.app/Contents/MacOS/Blender -b public/models/simulasi/diorama.blend \
        --python scripts/blender/simulasi_preview.py

Bila diberi folder glTF Quaternius Stylized Nature MegaKit (CC0), pohon,
semak, pakis, rumput, dan batu diganti aset buatan seniman itu dan hasilnya
ditulis ke diorama-quaternius.png:

    Blender -b public/models/simulasi/diorama.blend --python scripts/blender/simulasi_preview.py -- <folder glTF>

Hanya untuk dinilai pengguna; tidak dipakai di web.
"""

import math
import os
import random

import sys

import bpy
import mathutils

random.seed(7)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
QDIR = ARGS[0] if ARGS else None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "md", "simulasi", "pratinjau", "diorama-quaternius.png" if QDIR else "diorama-contoh.png")

scene = bpy.context.scene
assets = {o.name: o for o in scene.objects if o.type == "MESH"}
for o in assets.values():
    o.hide_render = True


def mat(name, rgb, rough=0.9, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*[(c / 255) ** 2.2 for c in rgb], 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    return m


def textured(name, dark, light, scale=6.0, bump=0.25, rough=0.95):
    """Tanah bertekstur: dua warna dicampur noise + bintik voronoi, ditambah relief halus."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 8
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = scale * 6
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*[(c / 255) ** 2.2 for c in dark], 1)
    ramp.color_ramp.elements[1].color = (*[(c / 255) ** 2.2 for c in light], 1)
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.85
    nt.links.new(noise.outputs["Fac"], mix.inputs[0])
    nt.links.new(vor.outputs["Distance"], mix.inputs[2])
    nt.links.new(mix.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = bump
    nt.links.new(noise.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = rough
    return m


def load_q(name, height):
    """
    Impor satu model Quaternius, gabungkan jadi satu objek, alas di z = 0,
    tinggi disamakan dengan `height` satuan pemandangan. Disimpan di daftar
    aset (tersembunyi) supaya bisa digandakan seperti aset buatan sendiri.
    """
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(QDIR, name + ".gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    for o in meshes:
        o.parent = None
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    for o in new:
        if o is not obj and o.name in bpy.data.objects:
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    pts = [mathutils.Vector(c) for c in obj.bound_box]
    zmin = min(p.z for p in pts)
    h = max(max(p.z for p in pts) - zmin, 1e-3)
    cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2
    cy = (min(p.y for p in pts) + max(p.y for p in pts)) / 2
    for v in obj.data.vertices:
        v.co = mathutils.Vector(((v.co.x - cx) * height / h, (v.co.y - cy) * height / h, (v.co.z - zmin) * height / h))
    obj.location = (0, 0, 0)
    obj.name = "Q_" + name
    obj.hide_render = True
    assets[obj.name] = obj
    return obj.name


def place(name, x, y, rot=None, scale=1.0):
    src = assets[name]
    o = src.copy()
    o.data = src.data
    o.hide_render = False
    o.location = (x, y, 0.02)
    o.rotation_euler = (0, 0, rot if rot is not None else random.uniform(0, math.tau))
    o.scale = (scale, scale, scale)
    scene.collection.objects.link(o)
    return o


SHORES = []  # titik tepi pulau untuk menghitung jarak air ke pantai


def island(points, z, material):
    """Pulau dari poligon tak beraturan, ditebalkan sedikit."""
    mesh = bpy.data.meshes.new("Pulau")
    verts = [(x, y, z) for x, y in points] + [(x, y, -0.05) for x, y in points]
    n = len(points)
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    faces += [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new("Pulau", mesh)
    scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    return obj


def blob(cx, cy, r, n=96, wobble=0.25):
    """Garis pantai halus: jumlah gelombang sinus, bukan titik acak, supaya tidak bergerigi."""
    k = [random.uniform(0, math.tau) for _ in range(3)]
    pts = []
    for i in range(n):
        a = i / n * math.tau
        rr = r * (1 + wobble * (0.5 * math.sin(a * 2 + k[0]) + 0.3 * math.sin(a * 3 + k[1]) + 0.2 * math.sin(a * 5 + k[2])))
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.8))
    return pts


sand = textured("Pasir", (196, 172, 120), (232, 214, 166), scale=8, bump=0.15)
peat = textured("Gambut", (112, 88, 58), (156, 128, 84), scale=10, bump=0.35)
grass = textured("Rumput", (92, 122, 60), (146, 166, 86), scale=7, bump=0.3)
# Dua daratan dipisah kanal: pantai pasir lalu gambut berumput di dalamnya.
for cx, cy, r in ((-2.6, 1.2, 3.2), (2.8, -0.6, 3.0)):
    outer = blob(cx, cy, r)
    SHORES.extend(outer)
    island(outer, 0.0, sand)
    island(blob(cx, cy, r * 0.86, wobble=0.2), 0.012, peat)
    island(blob(cx + 0.2, cy, r * 0.6, wobble=0.3), 0.018, grass)


def water():
    """
    Air bergradasi: busa putih di garis pantai, toska muda di perairan dangkal,
    biru kehijauan di tengah. Jarak ke pantai disimpan sebagai warna titik,
    riak dibuat dengan relief noise.
    """
    import numpy as np

    bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=170, size=1, location=(0, 1.5, -0.01))
    w = bpy.context.active_object
    w.scale = (30, 26, 1)
    bpy.ops.object.transform_apply(scale=True)
    shore = np.array(SHORES)
    co = np.array([v.co[:2] for v in w.data.vertices])
    d = np.sqrt(((co[:, None, :] - shore[None, :, :]) ** 2).sum(-1)).min(1)
    depth = np.clip(d / 1.6, 0, 1)
    attr = w.data.color_attributes.new("Kedalaman", "FLOAT_COLOR", "POINT")
    for i, val in enumerate(depth):
        attr.data[i].color = (val, val, val, 1)
    m = bpy.data.materials.new("Air")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    ca = nt.nodes.new("ShaderNodeVertexColor")
    ca.layer_name = "Kedalaman"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position = 0.0
    els[0].color = (0.92, 0.95, 0.9, 1)
    els[1].position = 0.06
    els[1].color = ((130 / 255) ** 2.2, (222 / 255) ** 2.2, (206 / 255) ** 2.2, 1)
    e = els.new(0.55)
    e.color = ((70 / 255) ** 2.2, (180 / 255) ** 2.2, (182 / 255) ** 2.2, 1)
    e = els.new(1.0)
    e.color = ((38 / 255) ** 2.2, (124 / 255) ** 2.2, (140 / 255) ** 2.2, 1)
    nt.links.new(ca.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 28
    noise.inputs["Detail"].default_value = 4
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.08
    nt.links.new(noise.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.12
    w.data.materials.append(m)


water()

# Pilihan aset: buatan sendiri, atau Quaternius bila foldernya diberikan.
if QDIR:
    # Hanya yang hijau tropis: varian merah musim gugur dan bunga ungu raksasa tidak dipakai.
    TREES = [load_q(n, h) for n, h in (("CommonTree_1", 1.1), ("CommonTree_4", 1.15), ("CommonTree_5", 0.95), ("CommonTree_2", 1.0))]
    DEAD = [load_q("DeadTree_2", 0.9), load_q("DeadTree_4", 0.8)]
    LOW = [load_q("Bush_Common_Flowers", 0.26), load_q("Fern_1", 0.2), load_q("Plant_1_Big", 0.24), load_q("Grass_Common_Short", 0.1)]
    REEDS = [load_q("Grass_Wispy_Tall", 0.26), load_q("Grass_Common_Tall", 0.22)]
    ROCKS = [load_q("Rock_Medium_1", 0.22), load_q("Rock_Medium_2", 0.18), load_q("Pebble_Round_2", 0.06)]
else:
    TREES, DEAD, LOW, REEDS, ROCKS = ["Pohon_A", "Pohon_B"], [], ["Semak", "Pakis"], ["Rumput_Rawa"], []

# Hutan rawa di daratan kiri, kampung panggung di tepi kanan.
for _ in range(30 if QDIR else 26):
    a = random.uniform(0, math.tau)
    r = random.uniform(0, 2.2)
    place(random.choice(TREES), -2.9 + math.cos(a) * r, 1.4 + math.sin(a) * r * 0.75, scale=random.uniform(0.8, 1.2))
for _ in range(8):
    place("Kelapa", random.uniform(0.6, 4.6), random.uniform(-2.6, 1.6), scale=random.uniform(0.9, 1.2))
for _ in range(26 if QDIR else 14):
    place(random.choice(LOW), random.uniform(-4.5, 4.8), random.uniform(-2.5, 3), scale=random.uniform(0.8, 1.3))
for name in DEAD:
    place(name, random.uniform(-4.6, -3.6), random.uniform(-0.4, 0.4), scale=1.0)
for _ in range(10 if ROCKS else 0):
    place(random.choice(ROCKS), random.uniform(-4.8, 5.0), random.uniform(-2.8, 3.2), scale=random.uniform(0.7, 1.4))
houses = ["Rumah_A", "Rumah_B", "Rumah_C", "Rumah_D"]
for i, (x, y) in enumerate([(0.9, 1.1), (1.7, 1.5), (2.6, 1.7), (3.5, 1.4), (1.4, 0.3), (2.4, 0.5)]):
    place(houses[i % 4], x, y, rot=math.radians(random.uniform(-15, 15)), scale=1.3)
place("Dermaga", 0.3, 1.9, rot=math.radians(80), scale=1.4)
for x, y in ((-0.2, 2.6), (0.8, 2.9), (4.2, 2.4)):
    place("Sampan", x, y, rot=random.uniform(0, math.tau), scale=1.2)
for _ in range(9):
    place("Teratai", random.uniform(-0.8, 1.2), random.uniform(-3.6, -1.8), scale=random.uniform(0.7, 1.6))
for _ in range(14 if QDIR else 6):
    place(random.choice(REEDS), random.uniform(-0.6, 0.6), random.uniform(-1.5, 2.5), scale=1.2)
place("Sekat", 0.05, -0.4, rot=math.radians(90), scale=1.6)
place("Sumur", 1.8, -1.2, scale=1.3)

# Cahaya matahari sore hangat dari samping, langit lembut.
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(52), math.radians(10), math.radians(-40)))
sun = bpy.context.active_object.data
sun.energy = 4.2
sun.color = (1.0, 0.93, 0.8)
sun.angle = math.radians(3)
world = scene.world or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.62, 0.72, 0.8, 1)
bg.inputs["Strength"].default_value = 0.9

# Kamera perspektif tinggi dan miring, seperti acuan.
bpy.ops.object.camera_add(location=(0.6, -9.5, 10.5), rotation=(math.radians(43), 0, 0))
cam = bpy.context.active_object
cam.data.lens = 38
scene.camera = cam
# Bayangan lembut dan gelap di sela benda (ambient occlusion), bila tersedia.
for attr, val in (("use_gtao", True), ("gtao_distance", 0.4), ("use_shadows", True), ("use_raytracing", True)):
    try:
        setattr(scene.eevee, attr, val)
    except AttributeError:
        pass

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.view_settings.view_transform = "AgX"
try:
    scene.view_settings.look = "AgX - Medium High Contrast"
except TypeError:
    pass
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print("[simulasi_preview]", OUT)
