import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { rotation } from "./bird3d";
import { EMERGE, emergeAttitude, emergeScale } from "./introBird";
import type { FlightLayout } from "./introFlight";
import { PATH, buildFlight, project, sampleTrack, type FlightTrack } from "./introPath";

/** GLB: satuan model per meter, jangkauan paruh dan ekor (lihat components/intro/hornbill3d/HornbillGLB.ts). */
const GLB_SCALE = 242.6;
const FRONT = 103;
const BACK = 142;

/** Empat ukuran laptop/desktop (ukuran huruf dan posisi koma seperti hasil ukur di peramban). */
const LAYOUTS: { name: string; unit: number; L: FlightLayout }[] = [
  { name: "1440×900", unit: 0.5, L: { vw: 1440, vh: 900, textW: 580, textH: 124, birdFront: FRONT * 0.5, birdBack: BACK * 0.5, dot: { x: 299, y: 34 } } },
  { name: "1280×800", unit: 0.444, L: { vw: 1280, vh: 800, textW: 515, textH: 110, birdFront: FRONT * 0.444, birdBack: BACK * 0.444, dot: { x: 266, y: 30 } } },
  { name: "1920×1080", unit: 0.55, L: { vw: 1920, vh: 1080, textW: 600, textH: 128, birdFront: FRONT * 0.55, birdBack: BACK * 0.55, dot: { x: 309, y: 35 } } },
  { name: "800×700", unit: 0.3, L: { vw: 800, vh: 700, textW: 322, textH: 69, birdFront: FRONT * 0.3, birdBack: BACK * 0.3, dot: { x: 166, y: 19 } } },
];

const DEG = 180 / Math.PI;
/** Akhir peralihan titik → burung (detik): kriteria kecepatan dihitung sesudahnya. */
const TAKEOFF_ACCEL = EMERGE.unfold;

type Row = { t: number; x: number; y: number; f: number; vx: number; sp: number; sqrtArea: number; q: THREE.Quaternion; pitch: number; roll: number; glide: number };

/** Cuplikan per 1/60 s seperti yang dilihat penonton. √luas siluet didekati dari ukuran di layar. */
function frames(tr: FlightTrack, L: FlightLayout, unit: number): Row[] {
  const rows: Row[] = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i * (1 / 60) <= tr.duration + 1e-9; i++) {
    const t = i / 60;
    const s = sampleTrack(tr, t);
    const p = project(L.vw, L.vh, tr.D, s.pos);
    const m = rotation(s);
    m4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
    rows.push({
      t,
      x: p.x,
      y: p.y,
      f: p.f,
      vx: 0,
      sp: 0,
      // Pendekatan: luas siluet ∝ (panjang di layar)²; ukuran sungguhan diukur di peramban.
      sqrtArea: 0.42 * (FRONT + BACK) * unit * p.f * emergeScale(t, 0.1),
      q: new THREE.Quaternion().setFromRotationMatrix(m4),
      pitch: s.pitch,
      roll: s.roll,
      glide: s.glide,
    });
  }
  rows.forEach((r, i) => {
    const a = rows[Math.max(0, i - 1)];
    const b = rows[Math.min(rows.length - 1, i + 1)];
    r.vx = (b.x - a.x) / (b.t - a.t);
    r.sp = Math.hypot(b.x - a.x, b.y - a.y) / (b.t - a.t);
  });
  return rows;
}

/** Hasil kriteria untuk satu layar. */
function criteria(tr: FlightTrack, L: FlightLayout, unit: number) {
  const rows = frames(tr, L, unit);
  // Titik keluar: pusat burung melewati tepi kanan layar.
  const exitIdx = rows.findIndex((r) => r.x > L.vw);
  const exitT = exitIdx < 0 ? tr.duration : rows[exitIdx].t;
  const fly = rows.filter((r) => r.t >= TAKEOFF_ACCEL && r.t < exitT);
  const mean = fly.reduce((s, r) => s + r.sp, 0) / fly.length;
  const minSpeed = Math.min(...fly.map((r) => r.sp)) / mean;
  let slowReversals = 0;
  for (let i = 1; i < fly.length; i++) if (Math.sign(fly[i].vx) !== Math.sign(fly[i - 1].vx) && fly[i].sp < 0.3 * mean) slowReversals++;
  let maxArea = 0;
  for (let i = 6; i < rows.length; i++) if (rows[i].t >= EMERGE.unfold) maxArea = Math.max(maxArea, Math.abs(rows[i].sqrtArea - rows[i - 6].sqrtArea));
  let maxTurn = 0;
  for (let i = 1; i < rows.length; i++) maxTurn = Math.max(maxTurn, rows[i - 1].q.angleTo(rows[i].q) * DEG);
  let maxPitchStep = 0;
  for (let i = 1; i < rows.length; i++) maxPitchStep = Math.max(maxPitchStep, Math.abs(rows[i].pitch - rows[i - 1].pitch) * DEG);
  const hidden = rows.filter((r) => r.t < exitT && (r.x < 0 || r.x > L.vw || r.y < 0 || r.y > L.vh)).length;
  const maxBank = Math.max(...rows.map((r) => Math.abs(r.roll))) * DEG;
  // Jari-jari belok di layar (|v|³ / |v × a|): tanpa tikungan tajam (hairpin).
  let minRadius = Infinity;
  for (let i = 1; i < rows.length - 1; i++) {
    if (rows[i].t < EMERGE.unfold || rows[i].t >= exitT) continue;
    const a = rows[i - 1];
    const b = rows[i];
    const c2 = rows[i + 1];
    const vx = (c2.x - a.x) * 30;
    const vy = (c2.y - a.y) * 30;
    const ax = (c2.x - 2 * b.x + a.x) * 3600;
    const ay = (c2.y - 2 * b.y + a.y) * 3600;
    const cross = Math.abs(vx * ay - vy * ax);
    if (cross > 1e-6) minRadius = Math.min(minRadius, Math.hypot(vx, vy) ** 3 / cross);
  }
  return { rows, mean, minSpeed, slowReversals, maxArea, maxTurn, maxPitchStep, hidden, maxBank, exitT, minRadius };
}

/**
 * Lama penghapusan: dari ujung paruh melewati tengah huruf pertama sampai
 * tengah huruf terakhir (paruh = depan badan searah gerak, di layar).
 */
function sweepSpan(tr: FlightTrack, L: FlightLayout, unit: number) {
  const left = L.vw / 2 - L.textW / 2 + L.textW / 20;
  const right = L.vw / 2 + L.textW / 2 - L.textW / 20;
  let first = NaN;
  let last = NaN;
  for (let t = tr.sweepStart; t <= tr.duration; t += 1 / 120) {
    const s = sampleTrack(tr, t);
    // Ujung paruh = sumbu x badan (sikap sungguhan), seperti di peramban.
    const m = rotation(s);
    const nose = project(L.vw, L.vh, tr.D, [s.pos[0] + m[0] * FRONT * unit, s.pos[1] + m[3] * FRONT * unit, s.pos[2] + m[6] * FRONT * unit]);
    if (Number.isNaN(first) && nose.x >= left) first = t;
    if (Number.isNaN(last) && nose.x >= right) last = t;
  }
  return { first, last, span: last - first };
}

describe("lintasan 3D pembuka", () => {
  const table: string[] = [];
  const lagTable: string[] = [];
  const thinTable: string[] = [];
  for (const { name, unit, L } of LAYOUTS) {
    describe(name, () => {
      const tr = buildFlight(L, GLB_SCALE * unit, EMERGE.unfold);
      const c = criteria(tr, L, unit);
      const sweep = sweepSpan(tr, L, unit);
      table.push(
        `${name.padEnd(10)} lama ${tr.duration.toFixed(2)} s | belakang ${(tr.orbitEnd - tr.orbitStart).toFixed(2)} s | hapus ${sweep.span.toFixed(2)} s | kec. min ${(c.minSpeed * 100).toFixed(0)}% rata-rata (${c.mean.toFixed(0)} px/s) | pembalikan lambat ${c.slowReversals} | Δ√luas maks ${c.maxArea.toFixed(1)} px/0,1 s | arah ${c.maxTurn.toFixed(2)}°/bingkai | bank maks ${c.maxBank.toFixed(0)}° | belok min ${c.minRadius.toFixed(0)} px | Δpitch ${c.maxPitchStep.toFixed(2)}°/bingkai | hilang ${c.hidden} bingkai`,
      );

      it("berangkat dari titik dalam keadaan diam, lalu naik", () => {
        const p0 = project(L.vw, L.vh, tr.D, sampleTrack(tr, 0).pos);
        expect(p0.x).toBeCloseTo(L.vw / 2 + L.dot.x, 6);
        expect(p0.y).toBeCloseTo(L.vh / 2 + L.dot.y, 6);
        expect(c.rows[0].sp).toBeLessThan(40);
        const p1 = project(L.vw, L.vh, tr.D, sampleTrack(tr, 0.3).pos);
        // Naik (y layar berkurang) lebih banyak daripada bergeser ke samping.
        expect(p0.y - p1.y).toBeGreaterThan(Math.abs(p1.x - p0.x));
      });

      it("satu putaran saja: lintasan belakang ke kiri, pernah di kiri dan kanan kata", () => {
        const back = c.rows.filter((r) => r.t >= tr.orbitStart + 0.2 && r.t <= tr.orbitEnd - 0.2);
        expect(back.length).toBeGreaterThan(10);
        for (const r of back) expect(r.vx).toBeLessThan(0);
        const fly = c.rows.filter((r) => r.t < c.exitT);
        expect(Math.min(...fly.map((r) => r.x))).toBeLessThan(L.vw / 2 - L.textW / 2);
        expect(Math.max(...fly.map((r) => r.x))).toBeGreaterThan(L.vw / 2 + L.textW / 2);
      });

      it("arah mendatar di layar berbalik tepat satu kali", () => {
        // Sesudah lepas landas; abaikan gerak yang hampir tegak supaya tanda vx tidak berkedip.
        const moving = c.rows.filter((r) => r.t >= tr.orbitStart && r.t < c.exitT && Math.abs(r.vx) > 0.1 * c.mean);
        let flips = 0;
        for (let i = 1; i < moving.length; i++) if (Math.sign(moving[i].vx) !== Math.sign(moving[i - 1].vx)) flips++;
        expect(flips).toBe(1);
      });

      it("sapuan ≥ 2,5 s; total terbang 9–10 s", () => {
        expect(sweep.span).toBeGreaterThanOrEqual(2.5);
        expect(tr.duration).toBeGreaterThanOrEqual(9);
        expect(tr.duration).toBeLessThanOrEqual(10);
        expect(tr.duration).toBeLessThanOrEqual(PATH.duration);
      });

      it("paruh selalu di depan: arah badan menyimpang ≤ 25° dari arah gerak", () => {
        for (let t = 0; t <= tr.duration; t += 1 / 60) {
          const s = sampleTrack(tr, t);
          if (Math.hypot(s.vel[0], s.vel[2]) < 30) continue;
          const d = s.yaw - Math.atan2(-s.vel[2], s.vel[0]);
          expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * DEG).toBeLessThanOrEqual(25);
        }
      });

      it("lepas landas tidak diseret: sesudah sayap terbuka paruh ≤ 20° dari arah gerak; yaw tidak berputar > 60° tanpa bank", () => {
        const yawSeen = (t: number) => emergeAttitude(sampleTrack(tr, t), tr.yaw[0], t);
        for (let t = EMERGE.unfold; t <= tr.duration; t += 1 / 60) {
          const s = sampleTrack(tr, t);
          if (Math.hypot(s.vel[0], s.vel[2]) < 30) continue;
          const d = yawSeen(t).yaw - Math.atan2(-s.vel[2], s.vel[0]);
          expect(Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) * DEG).toBeLessThanOrEqual(20);
        }
        // Tiap jendela 0,5 s yang bergerak di layar (> 40 px/s) dan yaw-nya berubah
        // lebih dari 60° harus diiringi bank yang nyata.
        const rows = c.rows.filter((r) => r.t < c.exitT);
        for (let i = 0; i + 30 < rows.length; i++) {
          const win = rows.slice(i, i + 31);
          if (Math.min(...win.map((r) => r.sp)) <= 40) continue;
          const turn = Math.abs(yawSeen(win[30].t).yaw - yawSeen(win[0].t).yaw) * DEG;
          if (turn > 60) expect(Math.max(...win.map((r) => Math.abs(r.roll))) * DEG).toBeGreaterThanOrEqual(15);
        }
      });

      it("bank mendahului belokan (jeda −0,1…−0,3 s), ≤ 60°, berubah ≤ 2,5° per 1/60 s", () => {
        // Hanya saat rangkong tampak dari samping (|paruh · garis pandang| < 0,6):
        // saat menghadap atau membelakangi kamera bank sengaja dikurangi
        // (PATH.faceLevel), jadi aturan belokan terkoordinasi tidak berlaku di sana.
        const side = (t: number) => {
          const s = sampleTrack(tr, t);
          const m = rotation(s);
          const e = [s.pos[0], s.pos[1], s.pos[2] - tr.D];
          return Math.abs(m[0] * e[0] + m[3] * e[1] + m[6] * e[2]) / Math.hypot(e[0], e[1], e[2]) < 0.6;
        };
        const rows = c.rows.filter((r) => r.t >= EMERGE.unfold && r.t < c.exitT);
        const keep = rows.map((r) => side(r.t));
        const course = rows.map((r) => {
          const v = sampleTrack(tr, r.t).vel;
          return Math.atan2(-v[2], v[0]);
        });
        // Kelengkungan bertanda = laju belok arah gerak mendatar (bukan arah badan).
        const kappaRaw = course.map((_, i) => {
          const a = course[Math.max(0, i - 1)];
          const b = course[Math.min(course.length - 1, i + 1)];
          return Math.atan2(Math.sin(b - a), Math.cos(b - a));
        });
        // Belokan yang tetap (orbit) tidak memberi informasi waktu, jadi yang
        // dibandingkan adalah perubahannya: saat belokan mulai atau selesai,
        // bank harus berubah lebih dulu daripada kelengkungannya.
        const diff = (xs: number[]) => xs.map((_, i) => xs[Math.min(xs.length - 1, i + 3)] - xs[Math.max(0, i - 3)]);
        const roll = diff(rows.map((r) => r.roll));
        const dKappa = diff(kappaRaw);
        const mean = (xs: number[]) => xs.reduce((s2, x) => s2 + x, 0) / xs.length;
        const corr = (lag: number) => {
          // korelasi roll(t + lag) dengan kelengkungan(t); lag dalam bingkai 1/60 s
          const xs: number[] = [];
          const ys: number[] = [];
          for (let i = Math.max(0, -lag); i < rows.length && i + lag < rows.length; i++) {
            if (!keep[i]) continue;
            xs.push(roll[i + lag]);
            ys.push(dKappa[i]);
          }
          const mx = mean(xs);
          const my = mean(ys);
          let sxy = 0;
          let sxx = 0;
          let syy = 0;
          xs.forEach((x, i) => {
            sxy += (x - mx) * (ys[i] - my);
            sxx += (x - mx) ** 2;
            syy += (ys[i] - my) ** 2;
          });
          return sxy / Math.sqrt(sxx * syy);
        };
        let best = 0;
        for (let lag = -40; lag <= 40; lag++) if (Math.abs(corr(lag)) > Math.abs(corr(best))) best = lag;
        lagTable.push(`${name} jeda bank ${(best / 60).toFixed(2)} s (r = ${corr(best).toFixed(2)})`);
        expect(best / 60).toBeGreaterThanOrEqual(-0.3);
        expect(best / 60).toBeLessThanOrEqual(-0.1);
        expect(c.maxBank).toBeLessThanOrEqual(60);
        for (let i = 1; i < c.rows.length; i++) expect(Math.abs(c.rows[i].roll - c.rows[i - 1].roll) * DEG).toBeLessThanOrEqual(2.5);
      });

      it("sayap tidak lama terlihat dari sisi tipisnya (≤ 0,25 s berturut-turut)", () => {
        // Sayap meluncur datar dan bidang sayap hampir sejajar garis pandang
        // (|arah atas badan · garis pandang| < 0,3, yaitu dilihat < ±17° dari
        // sisinya). Ukuran ini mencakup paruh yang searah garis pandang: dari
        // depan atau belakang bidang sayap tetap tampak tipis meski badan miring.
        let run = 0;
        let longest = 0;
        for (let t = 0; t <= tr.duration; t += 1 / 60) {
          const s = sampleTrack(tr, t);
          const a = emergeAttitude(s, tr.yaw[0], t);
          const m = rotation(a);
          const eye = [s.pos[0], s.pos[1], s.pos[2] - tr.D];
          const n = Math.hypot(eye[0], eye[1], eye[2]);
          const up = Math.abs((m[1] * eye[0] + m[4] * eye[1] + m[7] * eye[2]) / n);
          const thin = up < 0.3 && s.glide > 0.5 && t >= EMERGE.unfold;
          run = thin ? run + 1 / 60 : 0;
          longest = Math.max(longest, run);
        }
        thinTable.push(`${name} sisi tipis terlama ${longest.toFixed(2)} s`);
        expect(longest).toBeLessThanOrEqual(0.25);
      });

      it("kecepatan layar tidak turun di bawah 30% rata-rata (sesudah lepas landas, sebelum keluar)", () => {
        expect(c.minSpeed).toBeGreaterThanOrEqual(0.3);
      });

      it("tidak ada pembalikan arah mendatar saat kecepatan < 30% rata-rata", () => {
        expect(c.slowReversals).toBe(0);
      });

      it("ukuran berubah halus: Δ√luas ≤ 25 px per 0,1 s sesudah tumbuh dari koma", () => {
        expect(c.maxArea).toBeLessThanOrEqual(25);
      });

      it("arah badan berubah paling banyak 3° per 1/60 s, termasuk selama titik menjadi burung", () => {
        expect(c.maxTurn).toBeLessThanOrEqual(3);
        const m4 = new THREE.Matrix4();
        const quat = (t: number) => {
          const m = rotation(emergeAttitude(sampleTrack(tr, t), tr.yaw[0], t));
          return new THREE.Quaternion().setFromRotationMatrix(m4.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1));
        };
        let prev = quat(0);
        for (let t = 1 / 60; t <= EMERGE.turn + 0.2; t += 1 / 60) {
          const q = quat(t);
          expect(prev.angleTo(q) * DEG).toBeLessThanOrEqual(3);
          prev = q;
        }
      });

      it("tanpa tikungan tajam di layar: jari-jari belok ≥ 0,2 tinggi huruf", () => {
        expect(c.minRadius).toBeGreaterThanOrEqual(0.2 * L.textH);
      });

      it("bank ≤ 60° dan pitch tanpa sentakan", () => {
        expect(c.maxBank).toBeLessThanOrEqual(60 + 1e-6);
        expect(c.maxPitchStep).toBeLessThanOrEqual(1);
      });

      it("terlihat tanpa jeda dari lepas landas sampai keluar layar, lalu ekornya lewat tepi kanan", () => {
        expect(c.hidden).toBe(0);
        // Sesudah pusatnya lewat tepi kanan, burung terus ke kanan (tidak kembali).
        const after = c.rows.filter((r) => r.t >= c.exitT);
        for (let i = 1; i < after.length; i++) expect(after[i].x).toBeGreaterThan(after[i - 1].x);
        expect(tr.duration).toBeLessThanOrEqual(PATH.duration);
      });

      it("menyapu kata pelan dari kiri ke kanan, rendah di atas huruf dan di depan teks", () => {
        const crossing = c.rows.filter((r) => r.t >= tr.sweepStart && Math.abs(r.x - L.vw / 2) < L.textW / 2);
        expect(crossing.length).toBeGreaterThan(5);
        for (const r of crossing) {
          expect(r.vx).toBeGreaterThan(0);
          expect(r.f).toBeGreaterThan(1);
          expect(Math.abs(r.y - L.vh / 2)).toBeLessThan(0.6 * L.textH);
        }
        // Lebih pelan di atas teks daripada rata-rata terbang.
        const meanCross = crossing.reduce((s2, r) => s2 + r.sp, 0) / crossing.length;
        expect(meanCross).toBeLessThan(c.mean);
      });

      it("mengepak lebih cepat saat menanjak, meluncur saat menurun, kepakan berselang saat menyapu", () => {
        const rate = (t: number) => (sampleTrack(tr, t + 0.05).phase - sampleTrack(tr, t - 0.05).phase) / 0.1;
        // Saat tanjakan paling curam sesudah unfold, sebelum sapuan.
        const climbOf = (t: number) => sampleTrack(tr, t).vel[1] / Math.hypot(...sampleTrack(tr, t).vel);
        const climbT = c.rows
          .filter((r) => r.t > EMERGE.unfold + 0.1 && r.t < tr.sweepStart)
          .reduce((best, r) => (climbOf(r.t) > climbOf(best.t) ? r : best)).t;
        const sweepT = tr.sweepStart + 0.6;
        expect(climbOf(climbT)).toBeGreaterThan(0.1);
        expect(rate(climbT)).toBeGreaterThan(rate(sweepT) * 1.5);
        // Saat menyapu: kepakan pelan berselang dengan meluncur, tidak kaku.
        const sweepGlide = c.rows.filter((r) => r.t > tr.sweepStart + 0.6 && r.t < c.exitT).map((r) => r.glide);
        expect(Math.max(...sweepGlide) - Math.min(...sweepGlide)).toBeGreaterThan(0.3);
        expect(rate(sweepT + 0.4)).toBeGreaterThan(0);
        const descending = c.rows.filter((r) => r.t > EMERGE.unfold && sampleTrack(tr, r.t).vel[1] < -0.2 * Math.hypot(...sampleTrack(tr, r.t).vel));
        expect(descending.length).toBeGreaterThan(0);
        expect(Math.max(...descending.map((r) => r.glide))).toBeGreaterThan(0.7);
      });

      it("kecepatan mengikuti energi: kencang saat menukik, lebih lambat di puncak orbit", () => {
        let top = { y: -Infinity, v: 0 };
        let dive = 0;
        for (let t = tr.orbitStart; t < tr.sweepStart; t += 0.02) {
          const s = sampleTrack(tr, t);
          const v = Math.hypot(...s.vel);
          if (t <= tr.orbitEnd && s.pos[1] > top.y) top = { y: s.pos[1], v };
          if (t > tr.orbitEnd && s.vel[1] < -0.15 * v) dive = Math.max(dive, v);
        }
        expect(dive).toBeGreaterThan(top.v * 1.2);
      });

      it("hasilnya sama setiap kali dibangun (deterministik)", () => {
        const again = buildFlight(L, GLB_SCALE * unit, EMERGE.unfold);
        expect(again.pos[400]).toEqual(tr.pos[400]);
        expect(again.roll[900]).toBe(tr.roll[900]);
      });
    });
  }

  it("tabel kriteria (pendekatan ukuran; luas siluet sungguhan diukur di peramban)", () => {
    console.info(["", ...table, ...lagTable, ...thinTable].join("\n"));
    expect(table).toHaveLength(LAYOUTS.length);
  });
});
