"""
Pratinjau suasana: menyusun aset diorama.blend menjadi satu pemandangan kecil
(pulau gambut, kanal, rumah panggung di tepi air) lalu merendernya ke
docs/md/simulasi/pratinjau/diorama-contoh.png.

    /Applications/Blender.app/Contents/MacOS/Blender -b public/models/simulasi/diorama.blend \
        --python scripts/blender/simulasi_preview.py

Hanya untuk dinilai pengguna; tidak dipakai di web.
"""

import math
import os
import random

import bpy

random.seed(7)
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "docs", "md", "simulasi", "pratinjau", "diorama-contoh.png")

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


# Air: bidang toska sedikit mengilap.
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.02))
bpy.context.active_object.data.materials.append(mat("Air", (88, 190, 186), rough=0.25))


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


def blob(cx, cy, r, n=28, wobble=0.25):
    pts = []
    for i in range(n):
        a = i / n * math.tau
        rr = r * (1 + wobble * math.sin(a * 3 + cx) * 0.6 + random.uniform(-wobble, wobble) * 0.4)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.8))
    return pts


sand = mat("Pasir", (214, 194, 140))
peat = mat("Gambut", (150, 128, 82))
grass = mat("Rumput", (128, 146, 80))
# Dua daratan dipisah kanal: pantai pasir lalu gambut berumput di dalamnya.
for cx, cy, r in ((-2.6, 1.2, 3.2), (2.8, -0.6, 3.0)):
    island(blob(cx, cy, r), 0.0, sand)
    island(blob(cx, cy, r * 0.86, wobble=0.2), 0.012, peat)
    island(blob(cx + 0.2, cy, r * 0.6, wobble=0.3), 0.018, grass)

# Hutan rawa di daratan kiri, kampung panggung di tepi kanan.
for _ in range(26):
    a = random.uniform(0, math.tau)
    r = random.uniform(0, 2.2)
    place(random.choice(["Pohon_A", "Pohon_B", "Pohon_A"]), -2.9 + math.cos(a) * r, 1.4 + math.sin(a) * r * 0.75, scale=random.uniform(0.8, 1.2))
for _ in range(8):
    place("Kelapa", random.uniform(0.6, 4.6), random.uniform(-2.6, 1.6), scale=random.uniform(0.9, 1.2))
for _ in range(14):
    place(random.choice(["Semak", "Pakis"]), random.uniform(-4.5, 4.8), random.uniform(-2.5, 3), scale=random.uniform(0.8, 1.3))
houses = ["Rumah_A", "Rumah_B", "Rumah_C", "Rumah_D"]
for i, (x, y) in enumerate([(0.9, 1.1), (1.7, 1.5), (2.6, 1.7), (3.5, 1.4), (1.4, 0.3), (2.4, 0.5)]):
    place(houses[i % 4], x, y, rot=math.radians(random.uniform(-15, 15)), scale=1.3)
place("Dermaga", 0.3, 1.9, rot=math.radians(80), scale=1.4)
for x, y in ((-0.2, 2.6), (0.8, 2.9), (4.2, 2.4)):
    place("Sampan", x, y, rot=random.uniform(0, math.tau), scale=1.2)
for _ in range(9):
    place("Teratai", random.uniform(-0.8, 1.2), random.uniform(-3.6, -1.8), scale=random.uniform(0.7, 1.6))
for _ in range(6):
    place("Rumput_Rawa", random.uniform(-0.6, 0.6), random.uniform(-1.5, 2.5), scale=1.2)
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

bpy.ops.object.camera_add(location=(0.4, -8.2, 7.4), rotation=(math.radians(50), 0, 0))
cam = bpy.context.active_object
cam.data.type = "ORTHO"
cam.data.ortho_scale = 11.5
scene.camera = cam

scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1600
scene.render.resolution_y = 900
scene.view_settings.view_transform = "AgX"
scene.render.filepath = OUT
os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.render.render(write_still=True)
print("[simulasi_preview]", OUT)
