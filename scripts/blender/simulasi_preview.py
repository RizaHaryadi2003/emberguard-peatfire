"""
Pratinjau suasana: menyusun aset diorama.blend menjadi satu pemandangan kecil
(daratan gambut berkontur, kanal, rumah panggung di tepi air) lalu
merendernya ke docs/md/simulasi/pratinjau/.

    /Applications/Blender.app/Contents/MacOS/Blender -b public/models/simulasi/diorama.blend \
        --python scripts/blender/simulasi_preview.py

Bila diberi folder glTF Quaternius Stylized Nature MegaKit (CC0), pohon,
semak, pakis, rumput, dan batu diganti aset buatan seniman itu. Bila juga
diberi folder GLB Kenney Nature Kit (CC0), kelapa memakai model Kenney.
Warna semua aset pihak ketiga diselaraskan ke palet acuan (hijau zaitun,
cokelat hangat), dan hasilnya ditulis ke diorama-selaras.png:

    Blender -b public/models/simulasi/diorama.blend --python scripts/blender/simulasi_preview.py \
        -- <folder glTF Quaternius> [<folder GLB Kenney>]

Hanya untuk dinilai pengguna; tidak dipakai di web.
"""

import colorsys
import math
import os
import random
import sys

import bpy
import mathutils
from mathutils.noise import noise

random.seed(7)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
QDIR = ARGS[0] if ARGS else None
KDIR = ARGS[1] if len(ARGS) > 1 else None
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "md", "simulasi", "pratinjau", "diorama-selaras.png" if QDIR else "diorama-contoh.png")

scene = bpy.context.scene
assets = {o.name: o for o in scene.objects if o.type == "MESH"}
for o in assets.values():
    o.hide_render = True


def lin(rgb):
    """Warna sRGB 0–255 ke nilai linear yang dipakai Blender."""
    return tuple((c / 255) ** 2.2 for c in rgb)


def lerp(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def smooth(e0, e1, x):
    t = min(max((x - e0) / (e1 - e0), 0.0), 1.0)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------------------
# Bentuk daratan. Satu permukaan dari beberapa "gumpalan" yang menyatu, lalu
# dipotong kanal berliku. land_s(x, y) > 0 berarti daratan (makin besar makin
# jauh dari pantai), < 0 berarti air.
# ---------------------------------------------------------------------------
BLOBS = []


def add_blob(cx, cy, r, wobble=0.22):
    BLOBS.append((cx, cy, r, [random.uniform(0, math.tau) for _ in range(3)], wobble))


def blob_s(blob, x, y):
    cx, cy, r, k, wob = blob
    dx, dy = x - cx, (y - cy) / 0.8
    a = math.atan2(dy, dx)
    rr = r * (1 + wob * (0.5 * math.sin(a * 2 + k[0]) + 0.3 * math.sin(a * 3 + k[1]) + 0.2 * math.sin(a * 5 + k[2])))
    return 1 - math.hypot(dx, dy) / rr


def canal_x(y):
    return 0.1 + 0.25 * math.sin(y * 0.9)


def land_s(x, y):
    s = max(blob_s(b, x, y) for b in BLOBS)
    # Kanal: jarak ke garis tengah kanal dikurangi setengah lebarnya,
    # dibagi ±3 agar sebanding dengan nilai gumpalan (jari-jari ±3).
    c = (abs(x - canal_x(y)) - 0.3) / 3
    # Gabungan lembut (smooth min) supaya mulut kanal membulat, tidak bersudut.
    k = 0.04
    h = min(max(0.5 + 0.5 * (c - s) / k, 0.0), 1.0)
    return c + (s - c) * h - k * h * (1 - h)


def land_z(x, y):
    """Tinggi permukaan: tebing kecil di tepi, lalu bukit landai bergelombang."""
    s = land_s(x, y)
    if s <= 0:
        return -0.12
    bank = 0.05 * smooth(0.0, 0.03, s)
    hill = 0.26 * smooth(0.05, 0.6, s) * (0.65 + 0.35 * noise((x * 0.45, y * 0.45, 0.3)))
    bumps = 0.025 * noise((x * 1.8, y * 1.8, 2.0)) * smooth(0.0, 0.06, s)
    return bank + hill + bumps


FOREST = (-2.9, 1.4, 2.6)  # pusat dan jari-jari hutan rawa di daratan kiri

# Palet tanah dari gambar acuan: pasir khaki di tepi, tanah zaitun di dalam,
# lantai hutan hijau tua, tebing cokelat.
SAND_L, SAND_D = lin((214, 196, 142)), lin((188, 168, 112))
OLIVE_L, OLIVE_D = lin((150, 148, 86)), lin((118, 122, 66))
FOREST_FLOOR = lin((78, 90, 46))
BANK = lin((140, 116, 76))


def land_color(x, y, z, s):
    n = noise((x * 1.2, y * 1.2, 5.0)) * 0.5 + 0.5
    sand = lerp(SAND_D, SAND_L, n)
    olive = lerp(OLIVE_D, OLIVE_L, n)
    # Bercak rumput tidak merata: noise besar menentukan di mana rumput tumbuh.
    patch = smooth(-0.1, 0.4, noise((x * 0.6, y * 0.6, 9.0)))
    c = lerp(sand, olive, smooth(0.03, 0.12, s) * (0.55 + 0.45 * patch))
    fx, fy, fr = FOREST
    f = 1 - smooth(fr * 0.6, fr, math.hypot(x - fx, (y - fy) / 0.8))
    c = lerp(c, FOREST_FLOOR, f * smooth(0.02, 0.1, s) * 0.85)
    # Tebing di garis pantai lebih gelap.
    return lerp(BANK, c, smooth(0.015, 0.05, z))


def terrain():
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=330, y_subdivisions=270, size=1, location=(0, 0.4, 0))
    t = bpy.context.active_object
    t.name = "Daratan"
    t.scale = (15, 12, 1)
    bpy.ops.object.transform_apply(scale=True, location=True)
    attr = t.data.color_attributes.new("Warna", "FLOAT_COLOR", "POINT")
    for v in t.data.vertices:
        x, y = v.co.x, v.co.y
        s = land_s(x, y)
        z = land_z(x, y)
        v.co.z = z
        attr.data[v.index].color = (*land_color(x, y, z, s), 1)
    bpy.ops.object.shade_smooth()
    m = bpy.data.materials.new("Tanah")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    ca = nt.nodes.new("ShaderNodeVertexColor")
    ca.layer_name = "Warna"
    # Butiran halus: warna dikalikan noise kecil supaya tanah tidak polos.
    grain = nt.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value = 60
    grain.inputs["Detail"].default_value = 6
    gr = nt.nodes.new("ShaderNodeMapRange")
    gr.inputs["To Min"].default_value = 0.86
    gr.inputs["To Max"].default_value = 1.08
    nt.links.new(grain.outputs["Fac"], gr.inputs["Value"])
    mul = nt.nodes.new("ShaderNodeVectorMath")
    mul.operation = "SCALE"
    nt.links.new(ca.outputs["Color"], mul.inputs[0])
    nt.links.new(gr.outputs["Result"], mul.inputs["Scale"])
    nt.links.new(mul.outputs["Vector"], b.inputs["Base Color"])
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.2
    nt.links.new(grain.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.95
    t.data.materials.append(m)


def water():
    """
    Air toska terang seperti acuan: garis busa tipis di pantai, toska muda di
    perairan dangkal, sedikit lebih tua di tengah. Permukaan agak doff.
    """
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=180, y_subdivisions=150, size=1, location=(0, 1.5, 0.0))
    w = bpy.context.active_object
    w.name = "Air"
    w.scale = (30, 26, 1)
    bpy.ops.object.transform_apply(scale=True, location=True)
    attr = w.data.color_attributes.new("Kedalaman", "FLOAT_COLOR", "POINT")
    for v in w.data.vertices:
        d = min(max(-land_s(v.co.x, v.co.y) / 0.35, 0.0), 1.0)
        attr.data[v.index].color = (d, d, d, 1)
    m = bpy.data.materials.new("Air")
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    ca = nt.nodes.new("ShaderNodeVertexColor")
    ca.layer_name = "Kedalaman"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    els[0].position = 0.0
    els[0].color = (*lin((226, 240, 222)), 1)
    els[1].position = 0.025
    els[1].color = (*lin((134, 222, 204)), 1)
    e = els.new(0.35)
    e.color = (*lin((104, 206, 194)), 1)
    e = els.new(1.0)
    e.color = (*lin((74, 178, 176)), 1)
    nt.links.new(ca.outputs["Color"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    rip = nt.nodes.new("ShaderNodeTexNoise")
    rip.inputs["Scale"].default_value = 24
    rip.inputs["Detail"].default_value = 3
    bmp = nt.nodes.new("ShaderNodeBump")
    bmp.inputs["Strength"].default_value = 0.05
    nt.links.new(rip.outputs["Fac"], bmp.inputs["Height"])
    nt.links.new(bmp.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Roughness"].default_value = 0.35
    w.data.materials.append(m)


# Daratan kiri (hutan rawa), daratan kanan (kampung), dan jembatan tanah di
# tengah yang dipotong kanal, sehingga terlihat satu daratan utuh.
add_blob(-2.5, 1.1, 3.4)
add_blob(2.9, -0.4, 3.2)
add_blob(0.2, 0.5, 2.2, wobble=0.15)
terrain()
water()


# ---------------------------------------------------------------------------
# Aset pihak ketiga dan penyelarasan warna.
# ---------------------------------------------------------------------------
def load_model(path, height, key):
    """
    Impor satu model glTF/GLB, gabungkan jadi satu objek, alas di z = 0,
    tinggi disamakan dengan `height` satuan pemandangan. Disimpan di daftar
    aset (tersembunyi) supaya bisa digandakan seperti aset buatan sendiri.
    """
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    # Sisa impor (empty induk) dibuang; objek yang sudah lebur lewat join
    # sudah terhapus dan akan memicu ReferenceError bila disentuh.
    for o in new:
        try:
            if o is not obj and o.name in bpy.data.objects:
                bpy.data.objects.remove(o, do_unlink=True)
        except ReferenceError:
            pass
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    pts = [mathutils.Vector(c) for c in obj.bound_box]
    zmin = min(p.z for p in pts)
    h = max(max(p.z for p in pts) - zmin, 1e-3)
    cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2
    cy = (min(p.y for p in pts) + max(p.y for p in pts)) / 2
    for v in obj.data.vertices:
        v.co = mathutils.Vector(((v.co.x - cx) * height / h, (v.co.y - cy) * height / h, (v.co.z - zmin) * height / h))
    obj.location = (0, 0, 0)
    obj.name = key
    obj.hide_render = True
    assets[key] = obj
    return key


def load_q(name, height):
    key = load_model(os.path.join(QDIR, name + ".gltf"), height, "Q_" + name)
    if not name.startswith(("Rock", "Pebble")):
        tone(assets[key])
    return key


def tone(obj, sat=0.7, val=0.88, hue_shift=-0.025):
    """
    Selaraskan warna aset ke palet acuan: hijau digeser sedikit ke kuning
    (zaitun), kejenuhan dan kecerahan diturunkan. Warna dari tekstur diubah
    lewat simpul Hue/Saturation, warna polos diubah langsung.
    """
    for slot in obj.material_slots:
        m = slot.material
        if not m or m.get("ditata") or not m.use_nodes:
            continue
        m["ditata"] = 1
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b is None:
            continue
        inp = b.inputs["Base Color"]
        if inp.is_linked:
            hs = m.node_tree.nodes.new("ShaderNodeHueSaturation")
            m.node_tree.links.new(inp.links[0].from_socket, hs.inputs["Color"])
            m.node_tree.links.new(hs.outputs["Color"], inp)
            hs.inputs["Hue"].default_value = 0.5 + hue_shift
            hs.inputs["Saturation"].default_value = sat
            hs.inputs["Value"].default_value = val
        else:
            r, g, bl, a = inp.default_value
            hh, ss, vv = colorsys.rgb_to_hsv(r, g, bl)
            inp.default_value = (*colorsys.hsv_to_rgb((hh + hue_shift) % 1, ss * sat, vv * val), a)


def load_palm(name, height):
    """Kelapa Kenney: batang diwarnai cokelat hangat, pelepah hijau zaitun."""
    key = load_model(os.path.join(KDIR, name + ".glb"), height, "K_" + name)
    for slot in assets[key].material_slots:
        m = slot.material
        if not m or not m.use_nodes:
            continue
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b is None:
            continue
        low = m.name.lower()
        if "leaf" in low:
            b.inputs["Base Color"].default_value = (*lin((104, 126, 60)), 1)
        elif "wood" in low or "bark" in low:
            b.inputs["Base Color"].default_value = (*lin((128, 94, 62)), 1)
        b.inputs["Roughness"].default_value = 0.85
    return key


def place(name, x, y, rot=None, scale=1.0, on_water=False):
    src = assets[name]
    o = src.copy()
    o.data = src.data
    o.hide_render = False
    z = 0.0 if on_water else max(land_z(x, y), 0.0) - 0.01
    o.location = (x, y, z)
    o.rotation_euler = (0, 0, rot if rot is not None else random.uniform(0, math.tau))
    o.scale = (scale, scale, scale)
    scene.collection.objects.link(o)
    return o


def spot(x0, x1, y0, y1, land=True, margin=0.04):
    """Titik acak di dalam kotak, di daratan (land=True) atau di air."""
    for _ in range(60):
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        s = land_s(x, y)
        if (s > margin) if land else (s < -0.01):
            return x, y
    return x, y


if QDIR:
    # Hanya yang hijau tropis: varian merah musim gugur dan bunga ungu raksasa tidak dipakai.
    TREES = [load_q(n, h) for n, h in (("CommonTree_1", 1.1), ("CommonTree_4", 1.15), ("CommonTree_5", 0.95), ("CommonTree_2", 1.0))]
    DEAD = [load_q("DeadTree_2", 0.9), load_q("DeadTree_4", 0.8)]
    LOW = [load_q("Bush_Common_Flowers", 0.26), load_q("Fern_1", 0.2), load_q("Plant_1_Big", 0.24), load_q("Grass_Common_Short", 0.1)]
    REEDS = [load_q("Grass_Wispy_Tall", 0.26), load_q("Grass_Common_Tall", 0.22)]
    ROCKS = [load_q("Rock_Medium_1", 0.22), load_q("Rock_Medium_2", 0.18), load_q("Pebble_Round_2", 0.06)]
else:
    TREES, DEAD, LOW, REEDS, ROCKS = ["Pohon_A", "Pohon_B"], [], ["Semak", "Pakis"], ["Rumput_Rawa"], []
PALMS = [load_palm("tree_palmDetailedTall", 1.05), load_palm("tree_palmBend", 0.85)] if KDIR else ["Kelapa"]

# Hutan rawa di daratan kiri, kampung panggung di tepi kanan.
fx, fy, fr = FOREST
for _ in range(34 if QDIR else 26):
    x, y = spot(fx - fr, fx + fr, fy - fr * 0.8, fy + fr * 0.8, margin=0.08)
    if math.hypot(x - fx, (y - fy) / 0.8) < fr:
        place(random.choice(TREES), x, y, scale=random.uniform(0.8, 1.2))
for _ in range(10):
    x, y = spot(0.8, 5.0, -2.8, 1.8, margin=0.03)
    place(random.choice(PALMS), x, y, scale=random.uniform(0.85, 1.15))
for _ in range(30 if QDIR else 14):
    x, y = spot(-5.0, 5.4, -2.8, 3.4)
    place(random.choice(LOW), x, y, scale=random.uniform(0.8, 1.3))
for name in DEAD:
    x, y = spot(-5.0, -3.8, -0.8, 0.4, margin=0.06)
    place(name, x, y, scale=1.0)
for _ in range(12 if ROCKS else 0):
    x, y = spot(-5.2, 5.4, -3.0, 3.4, margin=0.005)
    place(random.choice(ROCKS), x, y, scale=random.uniform(0.7, 1.4))
houses = ["Rumah_A", "Rumah_B", "Rumah_C", "Rumah_D"]
for i, (x, y) in enumerate([(0.95, 1.2), (1.75, 1.6), (2.65, 1.8), (3.55, 1.5), (1.4, 0.35), (2.45, 0.6)]):
    place(houses[i % 4], x, y, rot=math.radians(random.uniform(-15, 15)), scale=1.3)
place("Dermaga", canal_x(1.9), 1.9, rot=math.radians(80), scale=1.4, on_water=True)
for x, y in ((canal_x(2.7), 2.7), (canal_x(0.9) - 0.1, 0.9), (canal_x(-1.8), -1.8)):
    place("Sampan", x, y, rot=math.radians(random.uniform(80, 100)), scale=1.2, on_water=True)
for _ in range(9):
    x, y = spot(-1.2, 1.6, -3.4, -2.3, land=False)
    place("Teratai", x, y, scale=random.uniform(0.7, 1.6), on_water=True)
for _ in range(16 if QDIR else 6):
    y = random.uniform(-2.0, 2.8)
    side = random.choice((-1, 1))
    place(random.choice(REEDS), canal_x(y) + side * random.uniform(0.32, 0.45), y, scale=1.2)
place("Sekat", canal_x(-0.4), -0.4, rot=0.0, scale=1.6, on_water=True)
x, y = spot(1.4, 2.4, -1.6, -0.8)
place("Sumur", x, y, scale=1.3)

# Cahaya matahari sore yang rendah dan hangat (bayangan panjang seperti acuan),
# langit krem kehijauan supaya bayangan tidak kebiruan.
bpy.ops.object.light_add(type="SUN", rotation=(math.radians(58), math.radians(8), math.radians(-38)))
sun = bpy.context.active_object.data
sun.energy = 4.6
sun.color = (1.0, 0.9, 0.72)
sun.angle = math.radians(2.5)
world = scene.world or bpy.data.worlds.new("World")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.7, 0.72, 0.64, 1)
bg.inputs["Strength"].default_value = 0.85

# Kamera tinggi dan miring, cukup dekat sehingga daratan memenuhi bingkai.
bpy.ops.object.camera_add(location=(0.3, -8.0, 10.2), rotation=(math.radians(38), 0, 0))
cam = bpy.context.active_object
cam.data.lens = 36
scene.camera = cam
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
