"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { createNoiseTexture, NOISE_GLSL } from "@/components/modul/shared/scene/noiseTexture";
import { createSmokeTexture } from "@/components/modul/shared/scene/proceduralTextures";
import { seeded } from "@/lib/random";

// Nyala, asap, dan bara Modul Tanpa Api. Ketiganya membaca tingkatnya (0–1)
// dari ref yang diisi adegan tiap bingkai, supaya tidak memicu render React.

export type Level = { value: number };

// --- Nyala ---------------------------------------------------------------------

const FLAME_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Peneduh nyala sama dengan nyala permukaan Modul Bara (SurfaceFlame).
const FLAME_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uLevel;
varying vec2 vUv;

${NOISE_GLSL}

void main() {
  float y = vUv.y;
  float wave = kFbm(vec2(vUv.x * 5.0, y * 5.0 - uTime * 3.2));
  float lick = kFbm(vec2(vUv.x * 13.0 + 9.0, y * 9.0 - uTime * 5.1));
  float x = (vUv.x - 0.5) * 2.0 + (wave - 0.5) * 0.7 * y;
  float reach = 0.45 + wave * 0.55;
  float span = mix(0.62, 0.03, pow(clamp(y / reach, 0.0, 1.0), 0.75));
  float shape = 1.0 - smoothstep(span * 0.25, span, abs(x));
  shape *= smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(reach * 0.7, reach, y));
  shape *= 0.65 + 0.7 * lick;
  vec3 color = mix(vec3(0.75, 0.13, 0.02), vec3(1.0, 0.42, 0.05), smoothstep(0.1, 0.5, shape));
  color = mix(color, vec3(1.0, 0.8, 0.38), smoothstep(0.55, 1.0, shape));
  gl_FragColor = vec4(color * shape * uLevel * 1.5, clamp(shape * uLevel, 0.0, 1.0));
}
`;

/** Nyala di atas tumpukan; bidangnya selalu menghadap kamera. */
export function Flame({
  level,
  position,
  size,
  reducedMotion,
}: {
  level: RefObject<Level>;
  position: [number, number, number];
  size: number;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const noise = createNoiseTexture();
    const geometry = new THREE.PlaneGeometry(1, 1.35);
    geometry.translate(0, 0.675, 0);
    const material = new THREE.ShaderMaterial({
      vertexShader: FLAME_VERTEX,
      fragmentShader: FLAME_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uLevel: { value: 0 }, uNoise: { value: noise } },
    });
    return { noise, geometry, material };
  }, []);
  useEffect(
    () => () => {
      res.noise.dispose();
      res.geometry.dispose();
      res.material.dispose();
    },
    [res],
  );
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const m = mesh.current;
    const l = level.current?.value ?? 0;
    if (!m) return;
    m.visible = l > 0.01;
    if (!m.visible) return;
    res.material.uniforms.uLevel.value = Math.min(1, l * 1.3);
    res.material.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
    m.quaternion.copy(state.camera.quaternion);
    m.scale.setScalar(size * (0.55 + 0.45 * l));
  });
  return <mesh ref={mesh} geometry={res.geometry} material={res.material} position={position} visible={false} frustumCulled={false} renderOrder={5} />;
}

// --- Asap ----------------------------------------------------------------------

type Puff = { sprite: THREE.Sprite; phase: number; drift: number; source: number };

/**
 * Asap tipis yang naik dari satu atau beberapa titik. Sengaja tipis dan
 * sempit: tidak boleh menutupi penampang.
 */
export function Smoke({
  level,
  sources,
  height,
  reducedMotion,
}: {
  level: RefObject<Level>;
  sources: readonly [number, number, number][];
  height: number;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const tex = createSmokeTexture();
    const rand = seeded(19);
    const group = new THREE.Group();
    const puffs: Puff[] = [];
    const material = new THREE.SpriteMaterial({ map: tex, color: "#cfc8bd", transparent: true, depthWrite: false, opacity: 0 });
    sources.forEach((_, s) => {
      for (let i = 0; i < 9; i++) {
        const sprite = new THREE.Sprite(material.clone());
        group.add(sprite);
        puffs.push({ sprite, phase: rand(), drift: (rand() - 0.5) * 2, source: s });
      }
    });
    return { tex, material, group, puffs };
  }, [sources]);
  useEffect(
    () => () => {
      res.tex.dispose();
      res.material.dispose();
      for (const p of res.puffs) p.sprite.material.dispose();
    },
    [res],
  );
  useFrame((state) => {
    const l = level.current?.value ?? 0;
    res.group.visible = l > 0.01;
    if (!res.group.visible) return;
    const t = reducedMotion ? 0.4 : state.clock.elapsedTime * 0.16;
    for (const p of res.puffs) {
      const k = (t + p.phase) % 1;
      const [x, y, z] = sources[p.source];
      // Naik, melebar, dan condong sedikit ke samping (angin lemah).
      p.sprite.position.set(x + p.drift * k * 1.5 + k * k * 2.2, y + k * height, z - k * 0.8);
      const s = 1.2 + k * 4.2;
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = l * 0.85 * Math.sin(Math.PI * k) * (1 - k * 0.4);
    }
  });
  return <primitive object={res.group} />;
}

// --- Bara di bidang potong --------------------------------------------------------

const EMBER_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// Warna bara sama dengan Modul Bara (faceMaterial.ts): merah tua seperti arang
// di dalam abu, naik ke jingga, tidak pernah putih; berdenyut pelan seperti
// bernapas, bukan berkedip seperti nyala.
const EMBER_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform float uGrow;
uniform float uHeat;
varying vec2 vUv;

${NOISE_GLSL}

void main() {
  // y = 0 di permukaan, 1 di dasar bidang ini.
  float y = 1.0 - vUv.y;
  float x = (vUv.x - 0.5) * 2.0;
  float wobble = kFbm(vec2(vUv.x * 6.0, y * 6.0)) - 0.5;
  float reachY = max(uGrow, 0.001);
  float d = length(vec2(x / mix(0.35, 0.8, uGrow), y / reachY)) + wobble * 0.35;
  float inside = 1.0 - smoothstep(0.82, 1.0, d);
  float charred = 1.0 - smoothstep(1.0, 1.35, d);
  if (charred < 0.01) discard;

  // Bara di dalam: bercak-bercak panas, bukan satu warna rata.
  float spots = kFbm(vec2(vUv.x * 14.0 + uTime * 0.05, y * 12.0 - uTime * 0.03));
  float breathe = 0.8 + 0.2 * sin(uTime * 2.1 + spots * 4.0);
  float glow = inside * uHeat * breathe * smoothstep(0.25, 0.75, spots + 0.25 * (1.0 - d));

  vec3 dim = vec3(0.42, 0.045, 0.006);
  vec3 mid = vec3(0.95, 0.3, 0.03);
  vec3 hot = vec3(1.0, 0.54, 0.14);
  vec3 ember = mix(dim, mid, clamp(glow * 1.4, 0.0, 1.0));
  ember = mix(ember, hot, clamp((glow - 0.75) * 2.4, 0.0, 0.6));
  vec3 ash = vec3(0.07, 0.05, 0.04);
  vec3 color = mix(ash, ember * 1.6, clamp(glow * 1.5, 0.0, 1.0));
  float alpha = max(charred * 0.82, inside * 0.95) * uHeat;
  gl_FragColor = vec4(color, alpha);
}
`;

/**
 * Bara yang turun ke dalam gambut, digambar menempel pada bidang potong depan
 * tepat di bawah tumpukan. `grow` 0–1 dari kedalaman penuhnya.
 */
export function EmberPatch({
  grow,
  x,
  width,
  depth,
  reducedMotion,
}: {
  grow: RefObject<Level>;
  x: number;
  width: number;
  /** Tinggi bidang (satuan adegan) = kedalaman penuh bara. */
  depth: number;
  reducedMotion: boolean;
}) {
  const res = useMemo(() => {
    const noise = createNoiseTexture();
    const geometry = new THREE.PlaneGeometry(width, depth * 1.35);
    geometry.translate(0, -depth * 0.675, 0);
    const material = new THREE.ShaderMaterial({
      vertexShader: EMBER_VERTEX,
      fragmentShader: EMBER_FRAGMENT,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      uniforms: { uTime: { value: 0 }, uGrow: { value: 0 }, uHeat: { value: 0 }, uNoise: { value: noise } },
    });
    return { noise, geometry, material };
  }, [width, depth]);
  useEffect(
    () => () => {
      res.noise.dispose();
      res.geometry.dispose();
      res.material.dispose();
    },
    [res],
  );
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const g = grow.current?.value ?? 0;
    if (mesh.current) mesh.current.visible = g > 0.01;
    res.material.uniforms.uGrow.value = g;
    res.material.uniforms.uHeat.value = Math.min(1, g * 3);
    res.material.uniforms.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
  });
  return <mesh ref={mesh} geometry={res.geometry} material={res.material} position={[x, 0, 0.03]} visible={false} renderOrder={3} />;
}
