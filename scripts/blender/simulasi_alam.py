"""
Ekspor aset alam pihak ketiga (Quaternius & Kenney, CC0) untuk web:
public/models/simulasi/alam.glb, satu objek bernama per aset (Q_<nama>,
K_<nama>), alas di titik asal, tinggi dalam satuan pemandangan yang sama
dengan diorama.glb.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --python scripts/blender/simulasi_alam.py

Agar ringan dimuat di laptop menengah dan ponsel:
- warna sudah diselaraskan ke palet acuan (dipanggang ke tekstur),
- peta normal dibuang (detail relief tidak terlihat dari kamera atas),
- tekstur diperkecil ke paling besar 512 px dan disimpan sebagai WebP,
- piksel tembus diisi warna rata-rata daun agar tajuk tidak menghitam dari jauh,
- jala yang terlalu rapat dikurangi segitiganya.
"""

import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(__file__))
import pihak_ketiga  # noqa: E402

OUT = os.path.join(pihak_ketiga.ROOT, "public", "models", "simulasi", "alam.glb")
MAX_TEX = 512
# Di atas angka ini jala dikurangi (decimate) sampai sekitar angka ini. Lebih
# rendah dari ±4000 membuat pangkal batang dan akar pohon tampak sobek.
MAX_FACES = 4000

bpy.ops.wm.read_factory_settings(use_empty=True)
assets = {}
pihak_ketiga.load_all(assets)

# Buang peta normal dan perkecil tekstur.
for m in bpy.data.materials:
    if not m.node_tree:
        continue
    for n in list(m.node_tree.nodes):
        if n.type == "NORMAL_MAP":
            m.node_tree.nodes.remove(n)
for img in bpy.data.images:
    w, h = img.size
    if max(w, h) > MAX_TEX:
        k = MAX_TEX / max(w, h)
        img.scale(max(1, round(w * k)), max(1, round(h * k)))
    # Piksel tembus pada tekstur daun berwarna hitam. Saat pohon tampak kecil,
    # GPU memakai tekstur yang diperkecil (mipmap) sehingga hitam itu bercampur
    # ke daun dan tajuk tampak gelap. Isi piksel tembus dengan warna rata-rata
    # daun; alfanya tetap, jadi bentuk daun tidak berubah.
    if img.channels == 4:
        px = np.empty(len(img.pixels), dtype=np.float32)
        img.pixels.foreach_get(px)
        px = px.reshape(-1, 4)
        solid = px[:, 3] > 0.5
        if solid.any() and not solid.all():
            px[~solid, :3] = px[solid, :3].mean(0)
            img.pixels.foreach_set(px.ravel())
            img.update()

bpy.ops.object.select_all(action="DESELECT")
total = 0
for key, obj in sorted(assets.items()):
    faces = len(obj.data.polygons)
    if faces > MAX_FACES:
        mod = obj.modifiers.new("kurangi", "DECIMATE")
        mod.ratio = MAX_FACES / faces
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="kurangi")
    obj.hide_render = False
    obj.hide_set(False)
    obj.select_set(True)
    total += len(obj.data.polygons)
    print(f"[simulasi_alam] {key}: {faces} -> {len(obj.data.polygons)} muka")

os.makedirs(os.path.dirname(OUT), exist_ok=True)
bpy.ops.export_scene.gltf(
    filepath=OUT,
    export_format="GLB",
    use_selection=True,
    export_apply=True,
    export_image_format="WEBP",
    export_yup=True,
)
print(f"[simulasi_alam] {len(assets)} aset, {total} muka -> {OUT}")
