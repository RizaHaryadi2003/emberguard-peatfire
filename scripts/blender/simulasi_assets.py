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

BARK = material("Kulit_Kayu", (96, 70, 48))
LEAF_A = material("Daun_Tua", (62, 112, 58))
LEAF_B = material("Daun_Muda", (98, 146, 72))
SHRUB = material("Semak", (128, 150, 76))
FERN = material("Pakis", (170, 162, 86))
WALL_A = material("Dinding_Krem", (236, 224, 198))
WALL_B = material("Dinding_Biru", (150, 182, 196))
ROOF_A = material("Atap_Bata", (186, 92, 62))
ROOF_B = material("Atap_Seng", (128, 138, 146), roughness=0.55)
WOOD = material("Papan_Kayu", (150, 112, 74))
PIPE = material("Pipa", (70, 110, 140), roughness=0.5)
STUMP = material("Arang", (58, 46, 38))


# ---------------------------------------------------------------------------
#  Aset
# ---------------------------------------------------------------------------

def tree(name, crown_mat, height, crowns):
    """Pohon rawa: batang ramping, tajuk dari beberapa bola bersegi."""
    trunk = finish(cyl(0.05, height * 0.6, (0, 0, height * 0.3), verts=6, radius_top=0.035), BARK)
    parts = [trunk]
    for i in range(crowns):
        ang = i / crowns * math.tau + random.uniform(-0.4, 0.4)
        r = random.uniform(0.0, 0.12) if i else 0.0
        z = height * random.uniform(0.62, 0.8)
        c = ico(random.uniform(0.16, 0.22), (math.cos(ang) * r, math.sin(ang) * r, z), subdiv=1)
        jitter(c, 0.025)
        parts.append(finish(c, crown_mat))
    return join(parts, name)


def shrub():
    parts = []
    for i in range(3):
        ang = i / 3 * math.tau
        c = ico(random.uniform(0.1, 0.14), (math.cos(ang) * 0.1, math.sin(ang) * 0.1, 0.08), subdiv=1)
        jitter(c, 0.02)
        parts.append(finish(c, SHRUB))
    return join(parts, "Semak")


def fern():
    """Rumpun pakis: daun pipih memanjang yang mencuat ke segala arah."""
    parts = []
    for i in range(7):
        ang = i / 7 * math.tau + random.uniform(-0.2, 0.2)
        leaf = cube((0.26, 0.05, 0.012), (math.cos(ang) * 0.12, math.sin(ang) * 0.12, 0.07))
        leaf.rotation_euler = (0, math.radians(-28), ang)
        parts.append(finish(leaf, FERN))
    return join(parts, "Pakis")


def house(name, wall, roof):
    """Rumah panggung kayu, seperti di tepi sungai Pontianak."""
    parts = []
    for sx in (-0.16, 0.16):
        for sy in (-0.12, 0.12):
            parts.append(finish(cyl(0.018, 0.12, (sx, sy, 0.06), verts=5), WOOD))
    parts.append(finish(cube((0.4, 0.3, 0.2), (0, 0, 0.22)), wall))
    # Atap pelana: prisma segitiga yang menjorok sedikit dari dinding.
    parts.append(finish(prism(0.48, 0.38, 0.16, 0.32), roof))
    parts.append(finish(cube((0.08, 0.02, 0.1), (0.05, -0.151, 0.2)), WOOD))  # pintu
    return join(parts, name)


def well():
    """Sumur bor: pipa tegak, pompa tangan, dan alas papan."""
    parts = [
        finish(cube((0.3, 0.3, 0.03), (0, 0, 0.015)), WOOD),
        finish(cyl(0.035, 0.32, (0, 0, 0.19), verts=8), PIPE),
        finish(cube((0.2, 0.03, 0.03), (0.08, 0, 0.33)), PIPE),
    ]
    return join(parts, "Sumur")


def canal_block():
    """Sekat kanal: deretan papan kayu tegak dan satu balok melintang."""
    parts = []
    for i in range(6):
        x = -0.25 + i * 0.1
        parts.append(finish(cube((0.08, 0.05, 0.3 + random.uniform(-0.03, 0.03)), (x, 0, 0.15)), WOOD))
    parts.append(finish(cube((0.62, 0.06, 0.05), (0, -0.04, 0.24)), BARK))
    return join(parts, "Sekat")


def stump():
    """Tunggul hangus di bekas kebakaran."""
    s = cyl(0.06, 0.12, (0, 0, 0.06), verts=6, radius_top=0.045)
    jitter(s, 0.01)
    return join([finish(s, STUMP)], "Tunggul")


def main():
    assets = [
        tree("Pohon_A", LEAF_A, 0.9, 3),
        tree("Pohon_B", LEAF_B, 0.7, 2),
        shrub(),
        fern(),
        house("Rumah_A", WALL_A, ROOF_A),
        house("Rumah_B", WALL_B, ROOF_B),
        well(),
        canal_block(),
        stump(),
    ]
    # Jajarkan untuk dilihat di Blender; di web tiap objek dipakai terpisah.
    for i, obj in enumerate(assets):
        obj.location = (i * 1.2, 0, 0)
    os.makedirs(OUT_DIR, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT_DIR, "diorama.blend"))
    for obj in assets:
        obj.location = (0, 0, 0)
    bpy.ops.export_scene.gltf(filepath=OUT_FILE, export_format="GLB", export_apply=True)
    tris = sum(len(o.data.polygons) for o in assets)
    print(f"[simulasi_assets] {len(assets)} aset, {tris} muka -> {OUT_FILE}")


main()
