import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { angleDelta, attitudeAlong, rotation, type Attitude } from "./bird3d";
import {
  AttitudeSmoother,
  EMERGE,
  TAKEOFF,
  attitudeSampler,
  clipWeights,
  commaFadeStart,
  cycleTime,
  emergeScale,
  flapClipTime,
  flapPhase,
  flapStartPhase,
  flightLength,
  flightPosition,
  flightSample,
  glideBlend,
  pathTime,
  pickBirdModel,
  planTakeoff,
  sweepStart,
  tailOpen,
  tailSteer,
  type FlightPlan,
} from "./introBird";
import { orbitKeys, positionAt, sweepKeys, type FlightLayout } from "./introFlight";

/** Jangkauan paruh + ekor model GLB (satuan rig), lihat HornbillGLB.ts. */
const BIRD_LENGTH = 103 + 142;

/** Tata letak yang mirip layar sungguhan (ukuran huruf dan posisi koma diukur di 1440×900). */
const LAYOUTS: { name: string; unit: number; L: FlightLayout }[] = [
  { name: "1440×900", unit: 0.5, L: { vw: 1440, vh: 900, textW: 580, textH: 124, birdFront: 51.5, birdBack: 71, comma: { x: 299, y: 34 } } },
  { name: "1280×800", unit: 0.444, L: { vw: 1280, vh: 800, textW: 515, textH: 110, birdFront: 45.8, birdBack: 63, comma: { x: 266, y: 30 } } },
  { name: "1920×1080", unit: 0.55, L: { vw: 1920, vh: 1080, textW: 600, textH: 128, birdFront: 56.7, birdBack: 78, comma: { x: 309, y: 35 } } },
  { name: "800×700", unit: 0.3, L: { vw: 800, vh: 700, textW: 322, textH: 69, birdFront: 30.9, birdBack: 42.6, comma: { x: 166, y: 19 } } },
];

const planFor = (L: FlightLayout): FlightPlan => {
  const orbit = orbitKeys(L);
  return { takeoff: planTakeoff(orbit, L.comma), orbit, sweep: sweepKeys(L) };
};

const DEG = 180 / Math.PI;

/** Sikap sasaran (tanpa penghalus) pada u, sama seperti di IntroSplash. */
const targetAttitude = (plan: FlightPlan, u: number) => attitudeAlong(attitudeSampler(plan, flightSample(plan, u).sweeping), u);

const quatOf = (att: Attitude) => {
  const m = rotation(att);
  const m4 = new THREE.Matrix4().set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
  return new THREE.Quaternion().setFromRotationMatrix(m4);
};

/**
 * Menjalankan penghalus seperti IntroSplash dengan bingkai 1/120 s dan
 * mengembalikan perubahan arah terbesar per 1/60 s (derajat) dalam [u0, u1].
 */
function maxTurnPerFrame(plan: FlightPlan, u0: number, u1: number) {
  const smoother = new AttitudeSmoother();
  const dt = 1 / 120;
  let prev: THREE.Quaternion | null = null;
  let wasSweeping = false;
  let max = 0;
  let at = 0;
  for (let i = 0; u0 + i * dt <= u1; i++) {
    const u = u0 + i * dt;
    const s = flightSample(plan, u);
    // Awal sapuan: burung sengaja dipindah di luar layar, penghalus diset ulang.
    const jumped = s.sweeping !== wasSweeping;
    if (jumped) smoother.reset();
    wasSweeping = s.sweeping;
    const q = smoother.update(quatOf(targetAttitude(plan, u).att), u).clone();
    if (jumped) prev = null;
    if (prev && i % 2 === 0) {
      const d = prev.angleTo(q) * DEG;
      if (d > max) [max, at] = [d, u];
    }
    if (i % 2 === 0) prev = q;
  }
  return { max, at };
}

describe("lepas landas dari koma", () => {
  for (const { name, L } of LAYOUTS) {
    describe(name, () => {
      const plan = planFor(L);
      const T = plan.takeoff.duration;
      const screenV = (u: number, h = 1e-3) => {
        const a = flightPosition(plan, u - h);
        const b = flightPosition(plan, u + h);
        return { x: (b.x - a.x) / (2 * h), y: (b.y - a.y) / (2 * h) };
      };

      it("mulai dari koma dalam keadaan diam, lalu makin cepat", () => {
        const p = flightPosition(plan, 0);
        expect(p.x).toBeCloseTo(L.comma.x, 9);
        expect(p.y).toBeCloseTo(L.comma.y, 9);
        const v0 = screenV(1e-3, 1e-4);
        expect(Math.hypot(v0.x, v0.y)).toBeLessThan(1);
        let prev = 0;
        for (let u = 0.05; u < T * 0.7; u += 0.05) {
          const v = screenV(u);
          const sp = Math.hypot(v.x, v.y);
          expect(sp).toBeGreaterThan(prev);
          prev = sp;
        }
      });

      it("arah awal naik miring ke kiri atas 35–50°", () => {
        const p0 = flightPosition(plan, 0);
        const p1 = flightPosition(plan, 0.05);
        const angle = Math.atan2(-(p1.y - p0.y), -(p1.x - p0.x)) * DEG;
        expect(angle).toBeGreaterThanOrEqual(35);
        expect(angle).toBeLessThanOrEqual(50);
      });

      it("menyambung ke orbit dengan posisi dan kecepatan yang sama (C1)", () => {
        const a = flightPosition(plan, T - 1e-9);
        const b = flightPosition(plan, T + 1e-9);
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1e-3);
        // Turunan satu sisi tepat di titik sambung.
        const h = 1e-5;
        const p = flightPosition(plan, T);
        const l = flightPosition(plan, T - h);
        const r = flightPosition(plan, T + h);
        const vl = { x: (p.x - l.x) / h, y: (p.y - l.y) / h };
        const vr = { x: (r.x - p.x) / h, y: (r.y - p.y) / h };
        const speed = Math.hypot(vr.x, vr.y);
        expect(Math.hypot(vl.x - vr.x, vl.y - vr.y) / speed).toBeLessThan(0.005);
      });

      it("orbit sesudah titik sambung tidak berubah", () => {
        for (let u = T; u < T + 3; u += 0.1) {
          const p = flightPosition(plan, u);
          const q = positionAt(plan.orbit, pathTime(plan.takeoff, u));
          expect(p.x).toBeCloseTo(q.x, 9);
          expect(p.y).toBeCloseTo(q.y, 9);
        }
      });

      it("sejak bingkai pertama menghadap arah gerak (ke kiri) dengan hidung naik 20–30°", () => {
        const { att } = targetAttitude(plan, 0);
        expect(Math.abs(angleDelta(att.yaw, Math.PI)) * DEG).toBeLessThan(30);
        expect(att.pitch * DEG).toBeGreaterThanOrEqual(20);
        expect(att.pitch * DEG).toBeLessThanOrEqual(30);
      });

      it("selama lepas landas arah hadap sasaran tidak pernah berbalik (tanpa penghalus)", () => {
        let prev = targetAttitude(plan, 0).att.yaw;
        let max = 0;
        // Sampai sedikit melewati titik sambung; sesudahnya orbit lama yang tidak diubah.
        for (let u = 1 / 120; u <= T + 0.3; u += 1 / 120) {
          const yaw = targetAttitude(plan, u).att.yaw;
          max = Math.max(max, Math.abs(angleDelta(prev, yaw)) * 120);
          prev = yaw;
        }
        // 4 rad/s ≈ 3,8° per 1/60 s: belokan biasa, bukan pembalikan.
        expect(max).toBeLessThan(4);
      });

      it("dengan penghalus, arah berubah paling banyak 3° per 1/60 s", () => {
        expect(maxTurnPerFrame(plan, 0, 3).max).toBeLessThanOrEqual(3);
        // Juga sepanjang orbit sampai sapuan.
        const end = flightLength(plan);
        expect(maxTurnPerFrame(plan, 0, end).max).toBeLessThanOrEqual(3);
      });

      it("panjang burung ≥ 30 px dalam 0,25 s sejak koma mulai memudar", () => {
        const u = commaFadeStart() + 0.25;
        const len = BIRD_LENGTH * LAYOUTS.find((l) => l.name === name)!.unit * flightPosition(plan, u).s * emergeScale(u);
        expect(len).toBeGreaterThanOrEqual(30);
      });
    });
  }

  it("pembuka tidak lebih dari 0,5 s lebih panjang daripada versi sebelumnya", () => {
    const plan = planFor(LAYOUTS[0].L);
    const end = plan.sweep.at(-1)!.t;
    // Versi 4be16a4: lintasan + percepatan 2,0 s / 2.
    const before = end + 1.0;
    expect(flightLength(plan)).toBeLessThanOrEqual(before + 0.5);
    expect(TAKEOFF.duration).toBeGreaterThan(EMERGE.unfold);
  });
});

describe("AttitudeSmoother", () => {
  const yawQ = (a: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a);

  it("langsung mengikuti di awal, saat diset ulang, dan saat waktu melompat", () => {
    const s = new AttitudeSmoother();
    expect(s.update(yawQ(1), 0).angleTo(yawQ(1))).toBeLessThan(1e-6);
    s.reset();
    expect(s.update(yawQ(-1), 0.01).angleTo(yawQ(-1))).toBeLessThan(1e-6);
    expect(s.update(yawQ(2), 1).angleTo(yawQ(2))).toBeLessThan(1e-6);
  });

  it("mendekat secara eksponensial dan dibatasi laju sudutnya", () => {
    const s = new AttitudeSmoother(0.15, 3);
    s.update(yawQ(0), 0);
    // Sasaran kecil: sesudah satu konstanta waktu tersisa ±e⁻¹.
    let q = yawQ(0);
    for (let i = 1; i <= 18; i++) q = s.update(yawQ(0.1), i / 120);
    expect(q.angleTo(yawQ(0.1)) / 0.1).toBeCloseTo(Math.exp(-1), 1);
    // Sasaran berbalik 180°: per 1/120 s paling banyak 3/120 rad.
    const r = new AttitudeSmoother(0.15, 3);
    let prev = r.update(yawQ(0), 0).clone();
    for (let i = 1; i <= 60; i++) {
      const cur = r.update(yawQ(Math.PI - 1e-3), i / 120).clone();
      expect(prev.angleTo(cur)).toBeLessThanOrEqual(3 / 120 + 1e-9);
      prev = cur;
    }
  });
});

describe("kemunculan dari koma", () => {
  it("mulai 40% dan membesar dengan ease-out sampai penuh di akhir unfold", () => {
    expect(emergeScale(0)).toBeCloseTo(0.4, 9);
    expect(emergeScale(EMERGE.unfold)).toBe(1);
    expect(emergeScale(99)).toBe(1);
    // Ease-out: separuh waktu pertama menempuh lebih dari separuh pertumbuhan.
    expect(emergeScale(EMERGE.unfold / 2)).toBeGreaterThan(0.7);
    let prev = 0;
    for (let u = 0; u <= EMERGE.unfold; u += 0.05) {
      const s = emergeScale(u);
      expect(s).toBeGreaterThanOrEqual(prev);
      prev = s;
    }
  });

  it("koma mulai memudar saat skala burung ≥ 30%", () => {
    expect(commaFadeStart()).toBe(0);
    const t = commaFadeStart(0.1);
    expect(emergeScale(t, 0.1)).toBeCloseTo(EMERGE.commaFadeScale, 6);
    expect(emergeScale(t - 0.01, 0.1)).toBeLessThan(EMERGE.commaFadeScale);
  });
});

describe("kepakan sesudah unfold", () => {
  const plan = planFor(LAYOUTS[0].L);
  const sweepAt = sweepStart(plan);

  it("fase kepakan sama seperti IntroSplash lama", () => {
    expect(flapPhase(0, sweepAt)).toBe(0);
    expect(flapPhase(1, sweepAt)).toBeCloseTo(2 * Math.PI * 2.4, 9);
    expect(flapPhase(sweepAt + 0.2 + 1e-9, sweepAt)).toBeCloseTo(flapPhase(sweepAt + 0.2 - 1e-9, sweepAt), 6);
  });

  it("klip flap mulai dari bingkai pertamanya tepat saat unfold selesai", () => {
    const t = pathTime(plan.takeoff, EMERGE.unfold);
    expect(flapClipTime(flapPhase(t, sweepAt) - flapStartPhase(plan.takeoff, sweepAt), 1)).toBeCloseTo(0, 9);
  });

  it("satu putaran fase = satu klip penuh; fase negatif tetap di dalam klip", () => {
    expect(flapClipTime(Math.PI, 1)).toBeCloseTo(0.5, 9);
    expect(flapClipTime(-Math.PI / 2, 1)).toBeCloseTo(0.75, 9);
    expect(cycleTime(4.5, 2)).toBeCloseTo(0.5, 9);
    expect(cycleTime(-0.5, 2)).toBeCloseTo(1.5, 9);
  });
});

describe("bobot klip", () => {
  it("unfold berbobot 1 sendirian sampai selesai", () => {
    for (const p of [0, 0.3, 0.999]) for (const g of [0, 0.5, 1]) expect(clipWeights(p, g)).toEqual({ unfold: 1, flap: 0, glide: 0 });
  });

  it("flap + glide selalu berjumlah 1 sesudah unfold", () => {
    for (let g = -0.5; g <= 1.5; g += 0.05) {
      const w = clipWeights(1, g);
      expect(w.unfold).toBe(0);
      expect(w.flap + w.glide).toBeCloseTo(1, 12);
      expect(w.flap).toBeGreaterThanOrEqual(0);
      expect(w.glide).toBeGreaterThanOrEqual(0);
    }
  });

  it("meluncur baru berbaur perlahan sesudah unfold", () => {
    expect(glideBlend(1, 0)).toBe(0);
    expect(glideBlend(1, EMERGE.glideFade / 2)).toBeCloseTo(0.5, 9);
    expect(glideBlend(0.7, EMERGE.glideFade)).toBeCloseTo(0.7, 9);
  });
});

describe("ekor", () => {
  it("bukaan kipas 0..1, melebar saat berbelok atau meluncur", () => {
    expect(tailOpen(0, 0)).toBe(0);
    expect(tailOpen(0.8, 0)).toBeCloseTo(0.5, 9);
    expect(tailOpen(0, 1)).toBeCloseTo(0.6, 9);
    expect(tailOpen(-10, 1)).toBe(1);
  });

  it("kemudi ekor kecil dan dibatasi", () => {
    expect(tailSteer(0, 0)).toEqual({ x: 0, y: -0 });
    expect(tailSteer(10, -10)).toEqual({ x: 0.35, y: 0.25 });
    expect(tailSteer(-10, 10)).toEqual({ x: -0.35, y: -0.25 });
  });
});

describe("pilihan model", () => {
  it("GLB bila termuat; rig lama bila belum termuat atau gagal", () => {
    expect(pickBirdModel({ glbReady: true, glbFailed: false })).toBe("glb");
    expect(pickBirdModel({ glbReady: false, glbFailed: false })).toBe("rig");
    expect(pickBirdModel({ glbReady: false, glbFailed: true })).toBe("rig");
    expect(pickBirdModel({ glbReady: true, glbFailed: true })).toBe("rig");
  });
});
