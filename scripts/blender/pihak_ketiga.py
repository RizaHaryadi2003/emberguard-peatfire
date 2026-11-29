"""
Aset pihak ketiga (CC0) untuk diorama simulasi: memuat, menyamakan ukuran,
dan menyelaraskan warnanya ke palet gambar acuan. Dipakai bersama oleh
simulasi_preview.py (pratinjau) dan simulasi_alam.py (ekspor GLB untuk web).

Sumber berkas ada di assets/models/ (lihat assets/models/SUMBER.md).
"""

import os

import bpy
import mathutils
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
QDIR = os.path.join(ROOT, "assets", "models", "quaternius")
KDIR = os.path.join(ROOT, "assets", "models", "kenney")

# Nama model dan tinggi (satuan pemandangan) per kelompok. Hanya yang hijau
# tropis: varian merah musim gugur dan bunga ungu raksasa tidak dipakai.
TREES = (("CommonTree_1", 1.1), ("CommonTree_4", 1.15), ("CommonTree_5", 0.95), ("CommonTree_2", 1.0))
DEAD = (("DeadTree_2", 0.9), ("DeadTree_4", 0.8))
LOW = (("Bush_Common_Flowers", 0.26), ("Fern_1", 0.2), ("Plant_1_Big", 0.24), ("Grass_Common_Short", 0.1))
REEDS = (("Grass_Wispy_Tall", 0.26), ("Grass_Common_Tall", 0.22))
ROCKS = (("Rock_Medium_1", 0.22), ("Rock_Medium_2", 0.18), ("Pebble_Round_2", 0.06))
PALMS = (("tree_palmDetailedTall", 1.05), ("tree_palmBend", 0.85))

# Warna kelapa Kenney (sRGB 0–255): batang cokelat hangat, pelepah zaitun.
PALM_LEAF = (104, 126, 60)
PALM_WOOD = (128, 94, 62)


def lin(rgb):
    """Warna sRGB 0–255 ke nilai linear yang dipakai Blender."""
    return tuple((c / 255) ** 2.2 for c in rgb)


def olive(rgb, sat=0.7, val=0.88, warm=0.06):
    """
    Geser warna ke palet acuan: kejenuhan diturunkan (dicampur ke
    kecerahannya), sedikit digelapkan, lalu dihangatkan (merah naik, biru
    turun) sehingga hijau terang menjadi hijau zaitun. Bekerja pada larik
    (..., 3) bernilai 0–1.
    """
    lum = (rgb * np.array([0.299, 0.587, 0.114])).sum(-1, keepdims=True)
    out = (lum + (rgb - lum) * sat) * val
    out = out * np.array([1 + warm, 1.0, 1 - warm * 1.5])
    return np.clip(out, 0, 1)


def _tone_image(img):
    """Ubah piksel tekstur warna sekali saja (tekstur dipakai banyak bahan)."""
    if img.get("ditata"):
        return
    img["ditata"] = 1
    px = np.empty(len(img.pixels), dtype=np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, img.channels)
    px[:, :3] = olive(px[:, :3])
    img.pixels.foreach_set(px.ravel())
    img.update()


def _upstream(node, seen=None):
    """Semua simpul yang mengalir ke `node`, termasuk node itu sendiri."""
    seen = seen if seen is not None else set()
    if node.name in seen:
        return []
    seen.add(node.name)
    out = [node]
    for s in node.inputs:
        for link in s.links:
            out += _upstream(link.from_node, seen)
    return out


def tone(obj):
    """
    Selaraskan warna aset Quaternius ke palet acuan. Perubahan dipanggang ke
    piksel tekstur dan ke warna dasar, bukan lewat simpul tambahan, supaya
    ikut terbawa saat diekspor ke glTF.
    """
    for slot in obj.material_slots:
        m = slot.material
        if not m or m.get("ditata") or not m.node_tree:
            continue
        m["ditata"] = 1
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b is None:
            continue
        inp = b.inputs["Base Color"]
        if inp.is_linked:
            # Importer glTF kadang menyisipkan simpul perantara (mis. dikali
            # warna titik), jadi telusuri semua simpul di hulu Base Color.
            for src in _upstream(inp.links[0].from_node):
                if src.type == "TEX_IMAGE" and src.image:
                    _tone_image(src.image)
        else:
            r, g, bl, a = inp.default_value
            # Warna dasar tersimpan linear; ubah di ruang sRGB lalu kembalikan.
            srgb = np.array([r, g, bl]) ** (1 / 2.2)
            inp.default_value = (*(olive(srgb) ** 2.2), a)


def load_model(path, height, key, assets):
    """
    Impor satu model glTF/GLB, gabungkan jadi satu objek, alas di z = 0,
    tinggi disamakan dengan `height` satuan pemandangan. Objek disembunyikan
    dari render dan dicatat di `assets` supaya bisa digandakan.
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


def load_q(name, height, assets):
    """Model Quaternius; batu dibiarkan abu-abu, sisanya diselaraskan."""
    key = load_model(os.path.join(QDIR, name + ".gltf"), height, "Q_" + name, assets)
    if not name.startswith(("Rock", "Pebble")):
        tone(assets[key])
    return key


def load_palm(name, height, assets):
    """Kelapa Kenney: batang diwarnai cokelat hangat, pelepah hijau zaitun."""
    key = load_model(os.path.join(KDIR, name + ".glb"), height, "K_" + name, assets)
    for slot in assets[key].material_slots:
        m = slot.material
        if not m or not m.node_tree:
            continue
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b is None:
            continue
        low = m.name.lower()
        if "leaf" in low:
            b.inputs["Base Color"].default_value = (*lin(PALM_LEAF), 1)
        elif "wood" in low or "bark" in low:
            b.inputs["Base Color"].default_value = (*lin(PALM_WOOD), 1)
        b.inputs["Roughness"].default_value = 0.85
    return key


def load_all(assets):
    """Muat semua kelompok; hasilnya kamus nama kelompok → daftar kunci aset."""
    return {
        "TREES": [load_q(n, h, assets) for n, h in TREES],
        "DEAD": [load_q(n, h, assets) for n, h in DEAD],
        "LOW": [load_q(n, h, assets) for n, h in LOW],
        "REEDS": [load_q(n, h, assets) for n, h in REEDS],
        "ROCKS": [load_q(n, h, assets) for n, h in ROCKS],
        "PALMS": [load_palm(n, h, assets) for n, h in PALMS],
    }
