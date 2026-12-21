"""
Pratinjau dan pemeriksaan sayap enggang (pasangan enggang_sayap.py).

Merender siluet hitam di latar #fafafa (seperti tampilan di situs) dari
berkas .blend yang dibuka, pada pose klip asli:
  meluncur  = glide bingkai 0
  naik      = flap bingkai 0 (sayap naik penuh)
  turun     = flap bingkai 12 (sayap turun penuh)
  terlipat  = unfold bingkai 0 (titik yang menjadi burung)
dari atas, depan, dan tiga-perempat depan. Bingkai kamera tetap, jadi hasil
dua berkas bisa dibandingkan berdampingan.

Sekaligus memeriksa tembus: titik sayap yang masuk ke badan, kepala, paruh,
ekor, atau kaki di setiap bingkai flap, glide, dan unfold (pangkal sayap yang
memang tertanam di badan tidak dihitung).

    B=/Applications/Blender.app/Contents/MacOS/Blender
    $B -b ".../hornbill_v05_ekspor.blend" --python scripts/blender/enggang_sayap_pratinjau.py -- \
        --kerja /tmp/pratinjau --label sebelum
    $B -b ".../hornbill_v07_sayap.blend" --python scripts/blender/enggang_sayap_pratinjau.py -- \
        --kerja /tmp/pratinjau --label sesudah --banding sebelum --keluar docs/md/intro/pratinjau

Dengan --banding, lembar perbandingan (kolom kiri = sebelum, kanan = sesudah;
baris = pose) ditulis ke --keluar sebagai sayap-<sudut>.png. Model tidak diubah
dan berkas .blend tidak disimpan.
"""

import argparse
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

POSES = {"meluncur": ("glide", 0), "naik": ("flap", 0), "turun": ("flap", 12), "terlipat": ("unfold", 0)}
# arah kamera (dari pusat ke kamera), arah atas gambar, pusat, lebar bingkai (m), ukuran piksel
VIEWS = {
    "atas": ((0, 0, 1), (1, 0, 0), (-0.06, 0, 0), 1.64, (1240, 860)),
    "depan": ((1, 0, 0), (0, 0, 1), (0, 0, 0.12), 1.64, (1240, 940)),
    "34": ((math.cos(math.radians(35)) * 0.9, math.sin(math.radians(35)) * 0.9, 0.42), (0, 0, 1), (-0.04, 0, 0.1),
           1.70, (1240, 980)),
}
BACKGROUND = 0xFA / 255   # #fafafa


def set_pose(arm, clip, frame):
    ad = arm.animation_data or arm.animation_data_create()
    act = bpy.data.actions[clip]
    ad.action = act
    if hasattr(ad, "action_slot") and act.slots and ad.action_slot is None:
        ad.action_slot = act.slots[0]
    # Pindah ke bingkai lain dulu: frame_set ke nomor yang sama sesudah klip diganti
    # tidak selalu menghitung ulang pose.
    sc = bpy.context.scene
    sc.frame_set(frame + 1)
    sc.frame_set(frame)
    bpy.context.view_layer.update()


def render_all(folder):
    sc = bpy.context.scene
    arm = bpy.data.objects["HB_Rig"]
    os.makedirs(folder, exist_ok=True)
    cd = bpy.data.cameras.new("_pratinjau")
    cd.type = 'ORTHO'
    cd.clip_start, cd.clip_end = 0.001, 100
    cam = bpy.data.objects.new("_pratinjau", cd)
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.display.shading.light = 'FLAT'
    sc.display.shading.color_type = 'SINGLE'
    sc.display.shading.single_color = (0, 0, 0)
    sc.display.render_aa = '8'
    try:
        sc.view_settings.view_transform = 'Standard'
    except TypeError:
        pass
    for pose, (clip, frame) in POSES.items():
        set_pose(arm, clip, frame)
        for view, (d, up, centre, width, (rx, ry)) in VIEWS.items():
            z = Vector(d).normalized()
            x = Vector(up).cross(z).normalized()
            y = z.cross(x)
            cam.matrix_world = Matrix.Translation(Vector(centre) + z * 5) @ Matrix((x, y, z)).transposed().to_4x4()
            cd.ortho_scale = width
            sc.render.resolution_x, sc.render.resolution_y = rx, ry
            bpy.context.view_layer.update()
            sc.render.filepath = os.path.join(folder, f"{pose}__{view}.png")
            bpy.ops.render.render(write_still=True)


def check_penetration():
    """Hitung titik sayap yang masuk ke bagian lain di setiap bingkai klip."""
    arm = bpy.data.objects["HB_Rig"]
    m = bpy.data.objects["HB_Mesh"]
    names = {g.index: g.name for g in m.vertex_groups}
    is_wing = [any(names[g.group].startswith("wing_") and g.weight > 0 for g in v.groups) for v in m.data.vertices]
    rest = [v.co.copy() for v in m.data.vertices]
    body_half = max(abs(rest[i].y) for i, w in enumerate(is_wing) if not w)
    # Pangkal sayap memang tertanam di badan: hanya titik yang di pose istirahat berada di luar lebar badan.
    probe = [i for i, w in enumerate(is_wing) if w and abs(rest[i].y) > body_half + 0.01]
    result = {}
    frames = [("flap", f) for f in range(0, 25)] + [("glide", f) for f in range(0, 49, 2)] + [("unfold", f) for f in range(0, 31)]
    for clip, frame in frames:
        set_pose(arm, clip, frame)
        dg = bpy.context.evaluated_depsgraph_get()
        me = m.evaluated_get(dg).to_mesh()
        co = [v.co.copy() for v in me.vertices]
        polys = [list(p.vertices) for p in me.polygons if not any(is_wing[i] for i in p.vertices)]
        bvh = BVHTree.FromPolygons(co, polys)
        inside = 0
        for i in probe:
            # paritas sinar ke atas: jumlah perpotongan ganjil = di dalam
            o, hits, d = co[i].copy(), 0, Vector((0.0123, 0.0071, 1.0)).normalized()
            for _ in range(32):
                h = bvh.ray_cast(o, d)
                if h[0] is None:
                    break
                hits += 1
                o = h[0] + d * 1e-5
            inside += hits % 2
        m.evaluated_get(dg).to_mesh_clear()
        result.setdefault(clip, []).append(inside)
    return dict(lebar_badan=round(body_half, 4), titik_diperiksa=len(probe),
                tembus_per_bingkai=result, tembus_maks={k: max(v) for k, v in result.items()})


def load_rgba(path):
    img = bpy.data.images.load(path)
    w, h = img.size
    # piksel Blender dimulai dari baris bawah; dibalik supaya baris 0 = atas
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[::-1]
    bpy.data.images.remove(img)
    return px


def compose(work, left, right, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    gap, rule = 24, 2
    for view in VIEWS:
        rows = []
        for pose in POSES:
            cells = []
            for label in (left, right):
                a = load_rgba(os.path.join(work, label, f"{pose}__{view}.png"))[..., 3:4]
                cells.append(np.concatenate([np.repeat(BACKGROUND * (1 - a), 3, axis=2), np.ones_like(a)], axis=2))
            h = cells[0].shape[0]
            sep = np.ones((h, gap, 4), np.float32)
            sep[:, :, :3] = BACKGROUND
            sep[:, gap // 2 - 1:gap // 2 - 1 + rule, :3] = 0.8
            rows.append(np.concatenate([cells[0], sep, cells[1]], axis=1))
        w = rows[0].shape[1]
        hsep = np.ones((gap, w, 4), np.float32)
        hsep[:, :, :3] = BACKGROUND
        hsep[gap // 2 - 1:gap // 2 - 1 + rule, :, :3] = 0.8
        sheet = rows[0]
        for r in rows[1:]:
            sheet = np.concatenate([sheet, hsep, r], axis=0)
        H, Wd = sheet.shape[:2]
        img = bpy.data.images.new(f"sayap-{view}", Wd, H, alpha=False)
        img.pixels = sheet[::-1].ravel().tolist()
        img.filepath_raw = os.path.join(out_dir, f"sayap-{view}.png")
        img.file_format = 'PNG'
        img.save()
        bpy.data.images.remove(img)


def main():
    ap = argparse.ArgumentParser(prog="enggang_sayap_pratinjau.py")
    ap.add_argument("--kerja", required=True, help="folder render per berkas")
    ap.add_argument("--label", required=True, help="nama subfolder render berkas ini")
    ap.add_argument("--banding", help="label lain sebagai kolom kiri lembar perbandingan")
    ap.add_argument("--keluar", help="folder lembar perbandingan")
    a = ap.parse_args(ARGS)
    folder = os.path.join(a.kerja, a.label)
    render_all(folder)
    report = check_penetration()
    json.dump(report, open(os.path.join(folder, "tembus.json"), "w"), indent=1)
    print(f"[pratinjau] {a.label}: tembus maks per klip {report['tembus_maks']} "
          f"({report['titik_diperiksa']} titik sayap diperiksa)")
    if a.banding:
        compose(a.kerja, a.banding, a.label, a.keluar)
        print(f"[pratinjau] lembar perbandingan: {a.keluar}")


if __name__ == "__main__":
    main()
