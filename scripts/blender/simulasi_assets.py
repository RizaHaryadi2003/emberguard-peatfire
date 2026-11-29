"""
Aset low-poly papan Simulasi "Satu Musim Kemarau".

Dijalankan tanpa jendela Blender:

    /Applications/Blender.app/Contents/MacOS/Blender -b --python scripts/blender/simulasi_assets.py

Hasilnya satu berkas public/models/simulasi/diorama.glb berisi objek bernama
(Pohon_A, Pohon_B, Semak, Pakis, Rumah_A, Rumah_B, Sumur, Sekat, Tunggul).
Tiap objek berpusat di (0, 0, 0) dengan alasnya di z = 0, ukuran dalam meter
sesuai satu petak papan (± 42 m dipersempit: satu petak = 1 satuan), supaya
di React Three Fiber cukup digandakan (instanced) dan diletakkan per petak.

Gaya: low-poly, permukaan rata (flat shading), warna polos tanpa tekstur,
mengikuti arah gambar acuan pengguna (docs/md/simulasi, diorama dari atas).
Semua bentuk dibuat oleh skrip ini, tanpa aset luar, jadi tidak ada lisensi
pihak ketiga. Bilangan acak memakai benih tetap supaya hasilnya selalu sama.
"""

import math
import os
import random

import bpy

random.seed(2026)

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_DIR = os.path.join(ROOT, "public", "models", "simulasi")
OUT_FILE = os.path.join(OUT_DIR, "diorama.glb")


# ---------------------------------------------------------------------------
#  Alat bantu
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials):
        for item in list(block):
            block.remove(item)


_materials = {}


def material(name, rgb, roughness=0.85):
    """Material PBR polos (Principled BSDF), dipakai ulang per nama."""
    if name in _materials:
        return _materials[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb_to_linear(rgb), 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    _materials[name] = mat
    return mat


def srgb_to_linear(rgb):
    def ch(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return tuple(ch(c) for c in rgb)


def finish(obj, mat):
    """Datar (flat shading), satu material, transformasi diterapkan."""
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = False
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


def jitter(obj, amount):
    """Geser titik sedikit supaya bentuk tidak terlalu sempurna."""
    for v in obj.data.vertices:
        v.co.x += random.uniform(-amount, amount)
        v.co.y += random.uniform(-amount, amount)
        v.co.z += random.uniform(-amount, amount)


def join(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.data.name = name
    # Alas di z = 0, pusat di tengah.
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    min_z = min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
    obj.location = (0.0, 0.0, obj.location.z - min_z)
    bpy.ops.object.transform_apply(location=True)
    obj.location = (0.0, 0.0, 0.0)
    return obj


def ico(radius, loc, subdiv=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=radius, location=loc)
    return bpy.context.active_object


def cyl(radius, depth, loc, verts=6, radius_top=None):
    if radius_top is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=radius, radius2=radius_top, depth=depth, location=loc)
    return bpy.context.active_object


def prism(length, width, height, base_z):
    """Prisma segitiga memanjang di sumbu x (atap pelana), alasnya di base_z."""
    hx, hy = length / 2, width / 2
    verts = [
        (-hx, -hy, base_z), (-hx, hy, base_z), (-hx, 0, base_z + height),
        (hx, -hy, base_z), (hx, hy, base_z), (hx, 0, base_z + height),
    ]
    faces = [(0, 1, 2), (3, 5, 4), (0, 3, 4, 1), (1, 4, 5, 2), (0, 2, 5, 3)]
    mesh = bpy.data.meshes.new("Atap")
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("Atap", mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def cube(size, loc):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    obj = bpy.context.active_object
    obj.scale = size
    return obj


# ---------------------------------------------------------------------------
#  Palet (sekeluarga dengan papan 2D dan peta Forensik Api)
# ---------------------------------------------------------------------------

# Adegan dikosongkan dulu, sebelum material palet dibuat (kalau sesudahnya,
# material ikut terhapus).
clear_scene()
# Jangan buat salinan cadangan .blend1 tiap kali disimpan.
bpy.context.preferences.filepaths.save_version = 0

BARK = material("Kulit_Kayu", (92, 66, 46))
BARK_PALM = material("Batang_Kelapa", (128, 104, 76))
LEAVES = [
    material("Daun_1", (52, 98, 52)),
    material("Daun_2", (74, 122, 60)),
    material("Daun_3", (104, 146, 74)),
    material("Daun_4", (128, 160, 82)),
]
PALM_LEAF = material("Daun_Kelapa", (92, 138, 62))
SHRUB = [material("Semak_1", (112, 140, 70)), material("Semak_2", (140, 160, 84))]
FERN = material("Pakis", (170, 162, 86))
REED = material("Rumput_Rawa", (150, 160, 92))
WALLS = {
    "krem": material("Dinding_Krem", (238, 222, 186)),
    "biru": material("Dinding_Biru", (126, 178, 204)),
    "kuning": material("Dinding_Kuning", (232, 196, 98)),
    "hijau": material("Dinding_Hijau", (130, 184, 156)),
}
ROOFS = {
    "bata": material("Atap_Bata", (196, 96, 66)),
    "seng": material("Atap_Seng", (132, 146, 156), roughness=0.5),
    "teal": material("Atap_Hijau", (70, 140, 140), roughness=0.55),
    "karat": material("Atap_Karat", (170, 112, 72), roughness=0.6),
}
WINDOW = material("Jendela", (52, 70, 86), roughness=0.3)
TRIM = material("Bingkai", (246, 240, 228))
WOOD = material("Papan_Kayu", (150, 112, 74))
WOOD_DARK = material("Kayu_Tua", (110, 80, 54))
PIPE = material("Pipa", (70, 110, 140), roughness=0.5)
STUMP = material("Arang", (58, 46, 38))
LILY = material("Teratai", (96, 150, 70))
LILY_RIM = material("Tepi_Teratai", (200, 96, 110))


# ---------------------------------------------------------------------------
#  Aset
# ---------------------------------------------------------------------------

def crown_cluster(parts, center, spread, count, rmin, rmax, mats):
    """Tajuk rimbun: banyak bola bersegi berbeda ukuran dan nuansa hijau."""
    cx, cy, cz = center
    for i in range(count):
        ang = random.uniform(0, math.tau)
        rad = spread * math.sqrt(random.uniform(0, 1))
        z = cz + random.uniform(-spread * 0.35, spread * 0.45)
        c = ico(random.uniform(rmin, rmax), (cx + math.cos(ang) * rad, cy + math.sin(ang) * rad, z), subdiv=2)
        jitter(c, rmax * 0.12)
        c.scale = (1, 1, random.uniform(0.75, 0.95))
        # Bola di atas lebih terang: seolah terkena matahari.
        shade = min(len(mats) - 1, int((z - cz + spread) / (2 * spread) * len(mats) + random.uniform(-0.6, 0.6)))
        parts.append(finish(c, mats[max(0, shade)]))


def tree(name, height, spread, count):
    """Pohon rawa: batang bercabang dua, tajuk rimbun berlapis."""
    parts = [finish(cyl(0.05, height * 0.62, (0, 0, height * 0.31), verts=7, radius_top=0.03), BARK)]
    for side in (-1, 1):
        b = cyl(0.022, height * 0.3, (side * 0.06, 0, height * 0.55), verts=5, radius_top=0.014)
        b.rotation_euler = (0, side * math.radians(32), 0)
        parts.append(finish(b, BARK))
    crown_cluster(parts, (0, 0, height * 0.75), spread, count, spread * 0.45, spread * 0.7, LEAVES)
    return join(parts, name)


def palm():
    """Kelapa: batang melengkung dari beberapa ruas, pelepah melengkung turun."""
    parts = []
    x = y = 0.0
    z = 0.0
    seg = 0.13
    for i in range(7):
        x += 0.012 * i
        s = cyl(0.032 - i * 0.002, seg, (x, y, z + seg / 2), verts=6)
        s.rotation_euler = (0, math.radians(4 + i * 1.5), 0)
        parts.append(finish(s, BARK_PALM))
        z += seg * 0.96
    top = (x + 0.01, y, z)
    for i in range(9):
        ang = i / 9 * math.tau + random.uniform(-0.15, 0.15)
        length = random.uniform(0.34, 0.42)
        # Pelepah: daun pipih yang condong ke bawah dari pucuk.
        leaf = cube((length, 0.07, 0.01), (0, 0, 0))
        leaf.location = (top[0] + math.cos(ang) * length * 0.45, top[1] + math.sin(ang) * length * 0.45, top[2] - 0.05)
        leaf.rotation_euler = (0, math.radians(26), ang)
        parts.append(finish(leaf, PALM_LEAF))
    parts.append(finish(ico(0.04, top, subdiv=1), BARK_PALM))
    return join(parts, "Kelapa")


def shrub():
    parts = []
    crown_cluster(parts, (0, 0, 0.1), 0.13, 6, 0.07, 0.11, SHRUB)
    return join(parts, "Semak")


def fern():
    """Rumpun pakis: daun pipih memanjang yang mencuat ke segala arah."""
    parts = []
    for i in range(9):
        ang = i / 9 * math.tau + random.uniform(-0.2, 0.2)
        leaf = cube((0.28, 0.05, 0.012), (math.cos(ang) * 0.12, math.sin(ang) * 0.12, 0.08))
        leaf.rotation_euler = (0, math.radians(-30 + random.uniform(-6, 6)), ang)
        parts.append(finish(leaf, FERN))
    return join(parts, "Pakis")


def reeds():
    """Rumput rawa di tepi air."""
    parts = []
    for i in range(10):
        a = random.uniform(0, math.tau)
        r = random.uniform(0, 0.1)
        h = random.uniform(0.18, 0.3)
        c = cyl(0.012, h, (math.cos(a) * r, math.sin(a) * r, h / 2), verts=3, radius_top=0.0)
        c.rotation_euler = (random.uniform(-0.2, 0.2), random.uniform(-0.2, 0.2), 0)
        parts.append(finish(c, REED))
    return join(parts, "Rumput_Rawa")


def window(parts, x, y, z, face):
    """Jendela berbingkai pada sisi depan (face='y') atau samping (face='x')."""
    if face == "y":
        parts.append(finish(cube((0.085, 0.012, 0.075), (x, y, z)), TRIM))
        parts.append(finish(cube((0.065, 0.016, 0.055), (x, y, z)), WINDOW))
    else:
        parts.append(finish(cube((0.012, 0.085, 0.075), (x, y, z)), TRIM))
        parts.append(finish(cube((0.016, 0.065, 0.055), (x, y, z)), WINDOW))


def house(name, wall, roof):
    """Rumah panggung kayu khas tepi sungai Pontianak: tiang, teras, jendela."""
    parts = []
    w, d, h = 0.44, 0.32, 0.2
    floor = 0.12
    for sx in (-w / 2 + 0.03, 0, w / 2 - 0.03):
        for sy in (-d / 2 - 0.06, d / 2 - 0.03):
            parts.append(finish(cyl(0.016, floor, (sx, sy, floor / 2), verts=5), WOOD_DARK))
    # Lantai panggung yang menjorok ke depan menjadi teras.
    parts.append(finish(cube((w + 0.04, d + 0.12, 0.025), (0, -0.05, floor)), WOOD))
    parts.append(finish(cube((w, d, h), (0, 0.01, floor + h / 2)), wall))
    # Pagar teras.
    for i in range(7):
        parts.append(finish(cube((0.012, 0.012, 0.06), (-w / 2 + i * (w / 6), -d / 2 - 0.1, floor + 0.04)), TRIM))
    parts.append(finish(cube((w + 0.02, 0.012, 0.012), (0, -d / 2 - 0.1, floor + 0.07)), TRIM))
    # Pintu dan jendela.
    parts.append(finish(cube((0.08, 0.015, 0.13), (0.0, -d / 2 + 0.005, floor + 0.075)), WOOD_DARK))
    for x in (-0.14, 0.14):
        window(parts, x, -d / 2 + 0.004, floor + 0.11, "y")
    window(parts, w / 2 + 0.002, 0.02, floor + 0.11, "x")
    window(parts, -w / 2 - 0.002, 0.02, floor + 0.11, "x")
    # Atap pelana menjorok, dengan bubungan.
    parts.append(finish(prism(w + 0.1, d + 0.16, 0.15, floor + h), roof))
    parts.append(finish(cube((w + 0.11, 0.025, 0.02), (0, 0.01, floor + h + 0.15)), WOOD_DARK))
    return join(parts, name)


def boat():
    """Sampan: badan kayu meruncing di kedua ujung."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.04))
    hull = bpy.context.active_object
    hull.scale = (0.42, 0.11, 0.07)
    bpy.ops.object.transform_apply(scale=True)
    for v in hull.data.vertices:
        if abs(v.co.x) > 0.2:
            v.co.y *= 0.15
        if v.co.z < 0:
            v.co.y *= 0.6
    parts = [finish(hull, WOOD)]
    parts.append(finish(cube((0.05, 0.09, 0.012), (0.06, 0, 0.07)), WOOD_DARK))
    return join(parts, "Sampan")


def jetty():
    """Dermaga papan di atas tiang."""
    parts = []
    for i in range(6):
        parts.append(finish(cube((0.11, 0.3, 0.02), (-0.28 + i * 0.112, 0, 0.1)), WOOD if i % 2 else WOOD_DARK))
    for x in (-0.3, 0.0, 0.3):
        for y in (-0.13, 0.13):
            parts.append(finish(cyl(0.015, 0.14, (x, y, 0.05), verts=5), WOOD_DARK))
    return join(parts, "Dermaga")


def lily():
    """Daun teratai mengapung."""
    # Bingkai merah muda tipis di bawah, daun hijau sedikit lebih kecil di atasnya.
    rim = cyl(0.125, 0.01, (0, 0, 0.005), verts=16)
    pad = cyl(0.115, 0.012, (0, 0, 0.012), verts=16)
    return join([finish(rim, LILY_RIM), finish(pad, LILY)], "Teratai")


def well():
    """Sumur bor: pipa tegak, pompa tangan, dan alas papan."""
    parts = [
        finish(cube((0.3, 0.3, 0.03), (0, 0, 0.015)), WOOD),
        finish(cyl(0.035, 0.32, (0, 0, 0.19), verts=8), PIPE),
        finish(cube((0.2, 0.03, 0.03), (0.08, 0, 0.33)), PIPE),
        finish(cyl(0.05, 0.04, (0, 0, 0.05), verts=8), PIPE),
    ]
    return join(parts, "Sumur")


def canal_block():
    """Sekat kanal: deretan papan kayu tegak dan dua balok melintang."""
    parts = []
    for i in range(7):
        x = -0.3 + i * 0.1
        parts.append(finish(cube((0.085, 0.05, 0.3 + random.uniform(-0.03, 0.03)), (x, 0, 0.15)), WOOD if i % 2 else WOOD_DARK))
    for z in (0.1, 0.24):
        parts.append(finish(cube((0.72, 0.06, 0.04), (0, -0.045, z)), BARK))
    return join(parts, "Sekat")


def stump():
    """Tunggul hangus di bekas kebakaran."""
    s = cyl(0.06, 0.12, (0, 0, 0.06), verts=7, radius_top=0.045)
    jitter(s, 0.01)
    return join([finish(s, STUMP)], "Tunggul")


def main():
    assets = [
        tree("Pohon_A", 0.95, 0.22, 9),
        tree("Pohon_B", 0.75, 0.18, 7),
        palm(),
        shrub(),
        fern(),
        reeds(),
        house("Rumah_A", WALLS["krem"], ROOFS["bata"]),
        house("Rumah_B", WALLS["biru"], ROOFS["seng"]),
        house("Rumah_C", WALLS["kuning"], ROOFS["teal"]),
        house("Rumah_D", WALLS["hijau"], ROOFS["karat"]),
        boat(),
        jetty(),
        lily(),
        well(),
        canal_block(),
        stump(),
    ]
    # Jajarkan dua baris untuk dilihat di Blender; di web tiap objek dipakai terpisah.
    for i, obj in enumerate(assets):
        obj.location = ((i % 8) * 1.2, (i // 8) * -1.4, 0)
    os.makedirs(OUT_DIR, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, "diorama.blend"))
    for obj in assets:
        obj.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(filepath=OUT_FILE, export_format="GLB", export_apply=True)
    tris = sum(len(o.data.polygons) for o in assets)
    print(f"[simulasi_assets] {len(assets)} aset, {tris} muka -> {OUT_FILE}")


main()
