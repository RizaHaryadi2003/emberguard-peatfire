"""
Sayap enggang yang lebih renggang dan sederhana untuk public/models/intro/enggang.min.glb.

Sumber model adalah berkas master hornbill_v05_ekspor.blend di folder proyek
Blender ("Animasi Engang-Bird"); GLB di situs adalah ekspor meshopt dari berkas
itu. Skrip ini membuka master tersebut, membuang semua titik sayap lama dari
HB_Mesh, lalu membangun sayap baru pada pose istirahat (bind pose = meluncur
datar) dan memberinya bobot ke tulang yang sudah ada. Kerangka HB_Rig (42
tulang) dan keempat klip (flap, glide, unfold, tail_fan) tidak disentuh sama
sekali, jadi gerak terbang tetap sama persis.

    /Applications/Blender.app/Contents/MacOS/Blender -b "<proyek-blender>/hornbill_v05_ekspor.blend" \
        --python scripts/blender/enggang_sayap.py -- \
        --simpan "<proyek-blender>/hornbill_v07_sayap.blend" --glb "<proyek-blender>/ekspor/v07/enggang.glb"

Lalu kompres untuk web (meshopt, sama seperti v05):

    npx @gltf-transform/cli meshopt "<proyek-blender>/ekspor/v07/enggang.glb" public/models/intro/enggang.min.glb

Berkas master tidak pernah ditimpa: hasil selalu disimpan dengan nama baru.

Bentuk sayap baru (sayap kiri, sumbu model: depan +X, kiri +Y, atas +Z, meter):
  - Pelat sayap: satu loft padat dari pangkal (y 0,03, di dalam badan) sampai
    ujung tangan (y ±0,58). Tepi depan sama dengan model lama; tepi belakang
    mengikuti ujung bulu sekunder lama tetapi gerigi ±20 bulu diganti 7 lekukan
    lembut yang lebar. Tebal 16–50 mm (±1–3 % rentang) supaya tidak menjadi
    garis setipis rambut saat dilihat dari sisi tipisnya.
  - Jari (bulu primer): 6 bilah lebar ±32 mm (dulu ±17,6 mm), semua di bidang
    tangan, sedikit melengkung ke atas di ujung, sudut antarjari sama (11°)
    sehingga celahnya rata. Panjang bagian yang bebas menurun teratur dari
    jari terluar ke jari terdalam; ujung terluar di y 0,739 sehingga
    rentang sayap saat meluncur sama dengan model lama.

Bobot:
  - Pelat: humerus/forearm/hand dengan rumus lama (smoothstep ±2,5 cm di siku
    dan pergelangan), termasuk tepi belakangnya.
  - Jari k memakai tulang wing_X_primary_03…08. Tulang 09 dan 10 sengaja tidak
    dipakai: klip glide memutar keduanya 10° dan 25° ke belakang (jari_luar),
    yang akan menumpuk dua jari terdepan saat meluncur. Bagian jari yang
    tersembunyi di dalam pelat ikut tulang tangan, lalu beralih ke tulang
    primernya di sekitar pangkal celah (kepala tulang primer bertumpuk sampai
    3 cm di atas bidang tangan, jadi pangkal jari yang ikut tulang primer akan
    bergeser keluar dari pelat). Ujung jari mendapat sedikit campuran tulang
    jari tetangga agar lenturan klip tetap terasa tanpa jari saling silang.
"""

import argparse
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []

# ---------------------------------------------------------------------------
# Kerangka sayap kiri pada pose istirahat (sama dengan tulang HB_Rig dan
# alat/blender/hb_sayap.py di proyek Blender).
# ---------------------------------------------------------------------------
S = Vector((0.030, 0.045, 0.040))   # bahu
E = Vector((-0.020, 0.190, 0.036))  # siku
W = Vector((0.085, 0.410, 0.030))   # pergelangan
H = Vector((0.075, 0.500, 0.028))   # ujung tulang tangan

# Tepi depan (y, x): sama dengan model lama sampai y 0,52, lalu membulat ke ujung tangan.
LEADING = [(0.03, 0.030), (0.10, 0.028), (0.20, 0.033), (0.30, 0.068), (0.38, 0.094), (0.42, 0.100),
           (0.46, 0.092), (0.49, 0.076), (0.52, 0.052), (0.545, 0.033), (0.565, 0.010), (0.578, -0.012),
           (0.584, -0.026)]
# Tepi belakang (y, x) sebelum diberi lekukan: melewati ujung tertial dan sekunder lama
# (dari foto G), lalu membulat ke depan di tangan karena di sana jari yang menjadi tepi.
TRAILING = [(0.03, -0.175), (0.065, -0.212), (0.105, -0.247), (0.145, -0.272), (0.19, -0.290), (0.25, -0.290),
            (0.30, -0.281), (0.35, -0.264), (0.41, -0.242), (0.45, -0.232), (0.49, -0.208), (0.52, -0.176),
            (0.545, -0.135), (0.565, -0.085), (0.578, -0.045), (0.584, -0.026)]
# Tebal maksimum pelat (y, m). Pangkal tebal seperti penutup sayap lama, ujung tetap ≥ 16 mm.
THICKNESS = [(0.03, 0.050), (0.10, 0.038), (0.19, 0.028), (0.30, 0.024), (0.41, 0.020), (0.50, 0.018),
             (0.584, 0.016)]
TRAILING_RATIO = 0.4          # tebal tepi belakang terhadap tebal maksimum (tepi tumpul, ±7–10 mm)
CAMBER = 0.03                 # lengkung penampang (× panjang tali) di lengan; hilang di tangan
SCALLOPS = dict(start=0.065, end=0.45, count=7, depth=0.009, sharp=0.7)
STATION_STEP = 0.006          # jarak antarpenampang loft (m)

# Jari: tulang, sudut (derajat dari +Y ke belakang/−X), panjang bagian bebas (relatif), lebar, tebal.
FINGER_BONES = [3, 4, 5, 6, 7, 8]                 # wing_X_primary_03…08, dari dalam ke luar
FINGER_ANGLES = [55.0, 44.0, 33.0, 22.0, 11.0, 0.0]
FINGER_FREE = [0.100, 0.115, 0.130, 0.145, 0.160, 0.175]
FINGER_WIDTH = 0.032
FINGER_THICK = (0.008, 0.011, 0.007)              # di dalam pelat, pangkal celah, ujung
FINGER_LIFT = (0.012, 0.020)                      # naik di ujung: jari terdalam … terluar
FINGER_BEND = 0.04                                # lengkung ke belakang di bidang sayap (× panjang bebas)
SPAN_TIP_Y = 0.739                                # ujung jari terluar: rentang meluncur = model lama (359 satuan rig)
NEIGHBOUR_MIX = 0.12                              # campuran tulang jari tetangga di ujung


def lerp_table(table, y):
    """Interpolasi linear tabel (y, nilai) yang sudah urut."""
    if y <= table[0][0]:
        return table[0][1]
    for (y0, v0), (y1, v1) in zip(table, table[1:]):
        if y0 <= y <= y1:
            return v0 + (v1 - v0) * (y - y0) / (y1 - y0)
    return table[-1][1]


def smoothstep(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def arm_weights(y, width=0.025):
    """Bobot humerus/forearm/hand menurut jarak dari pangkal (rumus sama dengan sayap lama)."""
    b1 = smoothstep(-width, width, y - E.y)
    b2 = smoothstep(-width, width, y - W.y)
    return {"humerus": 1 - b1, "forearm": b1 - b2, "hand": b2}


def mid_z(y):
    """Bidang tengah sayap: garis lurus bahu → ujung tangan, seperti penutup sayap lama."""
    return S.z + (H.z - S.z) * (y - S.y) / (H.y - S.y)


def trailing_x(y):
    """Tepi belakang dengan lekukan lembut yang lebar (puncak lekukan = garis tabel)."""
    x = lerp_table(TRAILING, y)
    sc = SCALLOPS
    if sc["start"] <= y <= sc["end"]:
        u = (y - sc["start"]) / (sc["end"] - sc["start"]) * sc["count"]
        lobe = math.sin(math.pi * (u % 1.0)) ** sc["sharp"]
        x += sc["depth"] * (1 - lobe)          # +x = ke depan: lekuk di antara dua cuping
    return x


# ---------------------------------------------------------------------------
# Pelat sayap
# ---------------------------------------------------------------------------
TOP_C = [0.0, 0.04, 0.12, 0.25, 0.42, 0.60, 0.80, 1.0]      # 0 = tepi depan, 1 = tepi belakang
BOTTOM_C = [1.0, 0.80, 0.60, 0.42, 0.25, 0.12, 0.04]


def half_thickness(c):
    """Profil tebal penampang (0 di tepi depan, puncak ±30 % tali, tumpul di tepi belakang)."""
    return (1 - TRAILING_RATIO) * math.sin(math.pi * c ** 0.55) + TRAILING_RATIO * math.sqrt(c)


def plate_stations():
    y_end = LEADING[-1][0]
    n = int(round((y_end - 0.03) / STATION_STEP))
    out = []
    for j in range(n + 1):
        y = 0.03 + (y_end - 0.03) * j / n
        le, te = lerp_table(LEADING, y), trailing_x(y)
        out.append((y, le, max(te, -9.0)))
    return out


def plate_outline():
    """Garis luar pelat di bidang XY (untuk mencari titik keluar jari dari pelat)."""
    st = plate_stations()
    return [(le, y) for y, le, _ in st] + [(te, y) for y, _, te in reversed(st)]


def build_plate(bm, groups):
    rings = []
    for y, le, te in plate_stations():
        chord = max(le - te, 0.004)
        thick = lerp_table(THICKNESS, y) * min(1.0, math.sqrt(chord / 0.05))   # ujung membulat
        camber = CAMBER * chord * (1 - smoothstep(0.36, 0.43, y))
        zc = mid_z(y)
        w = arm_weights(y)
        ring = []
        for side, cs in ((1, TOP_C), (-1, BOTTOM_C)):
            for c in cs:
                z = zc + camber * math.sin(math.pi * c) + side * thick / 2 * half_thickness(c)
                v = bm.verts.new((le - chord * c, y, z))
                groups.append((v, w))
                ring.append(v)
        rings.append(ring)
    n = len(rings[0])
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((r0[i], r0[(i + 1) % n], r1[(i + 1) % n], r1[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])


# ---------------------------------------------------------------------------
# Jari (bulu primer)
# ---------------------------------------------------------------------------
def inside(poly, x, y):
    """Uji titik di dalam poligon (ray casting)."""
    hit = False
    for (x0, y0), (x1, y1) in zip(poly, poly[1:] + poly[:1]):
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0):
            hit = not hit
    return hit


def finger_layout():
    """(pangkal, arah, jarak keluar dari pelat, panjang bebas) tiap jari, dari dalam ke luar.

    Panjang bebas diskalakan bersama sampai ujung jari terluar tepat di SPAN_TIP_Y."""
    poly = plate_outline()
    base = []
    for bone, deg in zip(FINGER_BONES, FINGER_ANGLES):
        root = W.lerp(H, (bone - 1) / 9) + Vector((-0.05, 0.0, 0.0))   # pangkal primer lama
        a = math.radians(deg)
        d = Vector((-math.sin(a), math.cos(a), 0.0))
        s = 0.0
        while inside(poly, root.x + d.x * s, root.y + d.y * s):
            s += 0.001
        base.append((root, d, s))
    root, d, s = base[-1]
    scale = (SPAN_TIP_Y - root.y - d.y * s) / (d.y * FINGER_FREE[-1])
    return [(r, dd, ss, f * scale) for (r, dd, ss), f in zip(base, FINGER_FREE)]


def build_finger(bm, groups, k, root, d, exit_s, free, bones):
    side = Vector((d.y, -d.x, 0.0))            # tegak lurus arah jari, ke belakang (−X) untuk jari ke +Y
    if side.x > 0:
        side = -side
    total = exit_s + free
    inner = [0.0, 0.35 * exit_s, 0.7 * exit_s, exit_s - 0.02]
    outer = [exit_s + 0.01] + [exit_s + free * u for u in (0.12, 0.25, 0.40, 0.55, 0.68, 0.80, 0.89, 0.95, 0.985, 1.0)]
    lift = FINGER_LIFT[0] + (FINGER_LIFT[1] - FINGER_LIFT[0]) * k / (len(FINGER_BONES) - 1)
    own = bones[k]
    nbrs = [bones[j] for j in (k - 1, k + 1) if 0 <= j < len(bones)]
    rings = []
    n = 8
    for s in inner + outer:
        u = max(0.0, (s - exit_s) / free)              # 0 di pangkal celah, 1 di ujung
        width = FINGER_WIDTH * (1.06 if s < exit_s else 1.0)
        if u > 0.72:                                    # ujung membulat
            width *= max(0.18, math.sqrt(max(0.0, 1 - ((u - 0.72) / 0.28) ** 2)))
        if s < exit_s:
            thick = FINGER_THICK[0]
        else:
            thick = FINGER_THICK[1] + (FINGER_THICK[2] - FINGER_THICK[1]) * u
        c = root + d * s + side * (FINGER_BEND * free * u * u)
        z = mid_z(c.y) + lift * u * u
        # bobot: tangan di dalam pelat → tulang primer di bagian bebas
        wb = smoothstep(exit_s - 0.06, exit_s + 0.02, s)
        mix = NEIGHBOUR_MIX * smoothstep(0.3, 1.0, u)
        w = {"hand": 1 - wb, own: wb * (1 - mix * len(nbrs))}
        for nb in nbrs:
            w[nb] = wb * mix
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n
            p = c + side * (math.cos(a) * width / 2)
            v = bm.verts.new((p.x, p.y, z + math.sin(a) * thick / 2))
            groups.append((v, w))
            ring.append(v)
        rings.append(ring)
    for r0, r1 in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((r0[i], r0[(i + 1) % n], r1[(i + 1) % n], r1[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return total


def build_left_wing():
    """bmesh sayap kiri + daftar (verteks, {tulang: bobot}) dengan nama tulang tanpa sisi."""
    bm = bmesh.new()
    groups = []
    build_plate(bm, groups)
    bones = [f"primary_{b:02d}" for b in FINGER_BONES]
    layout = finger_layout()
    for k, (root, d, exit_s, free) in enumerate(layout):
        build_finger(bm, groups, k, root, d, exit_s, free, bones)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm, groups, layout


# ---------------------------------------------------------------------------
# Pasang ke HB_Mesh
# ---------------------------------------------------------------------------
def remove_old_wings(mesh_obj):
    names = {g.index: g.name for g in mesh_obj.vertex_groups}
    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    dl = bm.verts.layers.deform.active
    old = [v for v in bm.verts if any(names[gi].startswith("wing_") for gi, w in v[dl].items() if w > 0)]
    count = len(old)
    bmesh.ops.delete(bm, geom=old, context='VERTS')
    bm.to_mesh(mesh_obj.data)
    bm.free()
    return count


def append_wings(mesh_obj):
    vg = {g.name: g.index for g in mesh_obj.vertex_groups}
    bm = bmesh.new()
    bm.from_mesh(mesh_obj.data)
    dl = bm.verts.layers.deform.verify()
    added = 0
    layout = None
    for side, sign in (("L", 1.0), ("R", -1.0)):
        wing, groups, layout = build_left_wing()
        if sign < 0:
            for v in wing.verts:
                v.co.y = -v.co.y
            for f in wing.faces:
                f.normal_flip()
        index = {v: i for i, v in enumerate(wing.verts)}
        new = [bm.verts.new(v.co) for v in wing.verts]
        bm.verts.ensure_lookup_table()
        for v, w in groups:
            total = sum(w.values())
            dv = new[index[v]][dl]
            for bone, x in w.items():
                if x > 1e-4:
                    dv[vg[f"wing_{side}_{bone}"]] = x / total
        for f in wing.faces:
            nf = bm.faces.new([new[index[v]] for v in f.verts])
            nf.smooth = True
            nf.material_index = 0
        added += len(new)
        wing.free()
    bm.to_mesh(mesh_obj.data)
    bm.free()
    return added, layout


def export_glb(path):
    """Ekspor glTF dengan opsi yang sama seperti hb_ekspor.ekspor() (v05)."""
    arm = bpy.data.objects["HB_Rig"]
    mesh_obj = bpy.data.objects["HB_Mesh"]
    sc = bpy.context.scene
    sc.render.fps = 24
    sc.render.fps_base = 1.0
    if arm.animation_data:
        arm.animation_data.action = None
    for b in arm.pose.bones:
        b.matrix_basis.identity()                       # pose diam = pose istirahat
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    arm.select_set(True)
    mesh_obj.select_set(True)
    bpy.context.view_layer.objects.active = arm
    os.makedirs(os.path.dirname(path), exist_ok=True)
    known = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}
    opts = dict(
        filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True,
        export_animations=True, export_animation_mode='ACTIONS', export_frame_step=1,
        export_force_sampling=False, export_optimize_animation_size=False, export_anim_slide_to_zero=True,
        export_optimize_animation_keep_anim_armature=False, export_optimize_animation_keep_anim_object=False,
        export_skins=True, export_all_influences=False, export_def_bones=False, export_rest_position_armature=True,
        export_normals=True, export_texcoords=False, export_tangents=False, export_vertex_color='NONE',
        export_attributes=False, export_morph=False, export_materials='EXPORT',
        export_image_format='NONE', export_cameras=False, export_lights=False, export_extras=False,
        export_draco_mesh_compression_enable=False, export_current_frame=False,
    )
    bpy.ops.export_scene.gltf(**{k: v for k, v in opts.items() if k in known})


def main():
    ap = argparse.ArgumentParser(prog="enggang_sayap.py")
    ap.add_argument("--simpan", required=True, help="berkas .blend hasil (tidak boleh sama dengan sumber)")
    ap.add_argument("--glb", required=True, help="GLB hasil sebelum dikompres meshopt")
    a = ap.parse_args(ARGS)
    source = bpy.data.filepath
    target = os.path.abspath(a.simpan)
    assert source and os.path.abspath(source) != target, "hasil harus disimpan dengan nama baru"
    arm = bpy.data.objects.get("HB_Rig")
    mesh_obj = bpy.data.objects.get("HB_Mesh")
    assert arm and mesh_obj and len(arm.data.bones) == 42, "sumber harus master v05 (HB_Rig 42 tulang + HB_Mesh)"
    assert {a.name for a in bpy.data.actions} >= {"flap", "glide", "unfold", "tail_fan"}

    def tris():
        return sum(len(p.vertices) - 2 for p in mesh_obj.data.polygons)

    before = (len(mesh_obj.data.vertices), tris())
    removed = remove_old_wings(mesh_obj)
    added, layout = append_wings(mesh_obj)
    after = (len(mesh_obj.data.vertices), tris())
    print(f"[sayap] titik sayap lama dibuang: {removed}, titik sayap baru: {added}")
    print(f"[sayap] HB_Mesh: {before[0]} titik / {before[1]} segitiga → {after[0]} titik / {after[1]} segitiga")
    for k, (root, d, exit_s, free) in enumerate(layout):
        tip = root + d * (exit_s + free)
        print(f"[sayap] jari {k + 1} (primary_{FINGER_BONES[k]:02d}): sudut {FINGER_ANGLES[k]:+.0f}°, "
              f"tersembunyi {exit_s * 100:.1f} cm, bebas {free * 100:.1f} cm, ujung y {tip.y:.3f}")
    bpy.ops.wm.save_as_mainfile(filepath=target)
    export_glb(os.path.abspath(a.glb))
    print(f"[sayap] disimpan: {target}\n[sayap] GLB: {os.path.abspath(a.glb)}")


if __name__ == "__main__":
    main()
