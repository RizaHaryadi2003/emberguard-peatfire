"use client";

import { Suspense, useEffect, useMemo, type MutableRefObject } from "react";
import { Canvas, useLoader, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { LUNG_CAMERA, toThree } from "./airwayPlan";

// Paru-paru Babak 03 sebagai 3D langsung (bukan gambar per sudut), supaya
// putaran tajam pada resolusi layar, tanpa bayangan ganda, dan mulus.
//
// Model: ~/proyek-blender/kabut-asap-napas, alat/ekspor_glb.py (model v19
// disederhanakan, Draco). Bahan dibangun di sini dari nama objek karena node
// bahan Blender prosedural: warna bronkus per generasi dan kaca paru
// (tembus di tengah, tepi berpendar biru, gradasi bawah → atas) mengikuti
// nilai di bangun_v19.py. Cahaya = empat lampu adegan Blender. Kamera sama
// persis dengan kamera ekspor (LUNG_CAMERA), jadi butir asap 2D di atasnya
// jatuh tepat di saluran napas.

const MODEL_URL = "/models/kabut-asap/paru.glb";

/** Warna dasar bronkus per generasi (linear, dari bangun_v19 airway_color). */
const AIRWAY_COLOR: Record<string, [number, number, number]> = {
  Batang_Tengah: [0.92, 0.17, 0.008],
  "03": [0.92, 0.17, 0.008],
  "04": [0.92, 0.17, 0.008],
  "05": [0.92, 0.17, 0.008],
  "06": [0.92, 0.17, 0.008],
  "07": [0.908, 0.165, 0.008],
  "08": [0.876, 0.151, 0.009],
  "09": [0.833, 0.133, 0.01],
  "10": [0.787, 0.112, 0.01],
  "11": [0.744, 0.094, 0.011],
  "12": [0.712, 0.08, 0.012],
  "13": [0.7, 0.075, 0.012],
};

/** Kaca paru: alfa & pendar menurut sudut pandang (fresnel), warna menurut tinggi. */
const glassVertex = /* glsl */ `
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vHeight;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - world.xyz);
    vHeight = world.y;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;
const glassFragment = /* glsl */ `
  uniform vec3 uKeyDir;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vHeight;
  void main() {
    vec3 n = normalize(vNormalW);
    if (!gl_FrontFacing) n = -n;
    float facing = abs(dot(n, vViewDir));
    float rim = pow(1.0 - facing, 2.2);
    // Gradasi warna bawah → atas (Blender: z −1,7 … 0,8).
    float h = clamp((vHeight + 1.7) / 2.5, 0.0, 1.0);
    vec3 tint = mix(vec3(0.2, 0.4, 0.82), vec3(0.52, 0.76, 1.0), h);
    // Kilau lampu kunci di permukaan kaca (pernis licin).
    vec3 hv = normalize(uKeyDir + vViewDir);
    float spec = pow(max(dot(n, hv), 0.0), 90.0) * 0.9;
    float alpha = mix(0.03, 0.55, rim) + spec * 0.5;
    vec3 col = tint * (0.08 + rim * 1.25) + vec3(1.0, 0.95, 0.9) * spec;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function useLungScene() {
  const gltf = useLoader(GLTFLoader, MODEL_URL, (loader) => {
    const draco = new DRACOLoader();
    draco.setDecoderPath("/draco/");
    loader.setDRACOLoader(draco);
  });
  return useMemo(() => {
    const root = gltf.scene.clone(true);
    const keyDir = new THREE.Vector3(...toThree([-3.2, -3.4, 4.6])).normalize();
    const glass = new THREE.ShaderMaterial({
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      uniforms: { uKeyDir: { value: keyDir } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: true,
    });
    const airway = new Map<string, THREE.MeshPhysicalMaterial>();
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      if (o.name.startsWith("Paru")) {
        o.material = glass;
        o.renderOrder = 2;
        return;
      }
      const key = o.name.startsWith("Saluran_G") ? o.name.slice(-2) : "Batang_Tengah";
      let m = airway.get(key);
      if (!m) {
        const [r, g, b] = AIRWAY_COLOR[key] ?? AIRWAY_COLOR.Batang_Tengah;
        // Belang tekstur Blender mencampur warna ini dengan versi 72 %-nya.
        const base = new THREE.Color(r * 0.86, g * 0.86, b * 0.86);
        m = new THREE.MeshPhysicalMaterial({
          color: base,
          roughness: 0.34,
          clearcoat: 0.55,
          clearcoatRoughness: 0.22,
          emissive: base,
          emissiveIntensity: 0.22,
        });
        airway.set(key, m);
      }
      o.material = m;
      o.castShadow = true;
    });
    return root;
  }, [gltf]);
}

/** Model diputar tiap kali sudut berubah; kanvas hanya menggambar bila perlu. */
function Lungs({
  angleRef,
  invalidateRef,
  onReady,
}: {
  angleRef: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  onReady?: () => void;
}) {
  const scene = useLungScene();
  const { invalidate, camera } = useThree();
  useEffect(() => {
    camera.up.set(...LUNG_CAMERA.up);
    camera.lookAt(...LUNG_CAMERA.target);
    camera.updateMatrixWorld();
    invalidateRef.current = () => {
      scene.rotation.y = (angleRef.current * Math.PI) / 180;
      invalidate();
    };
    invalidateRef.current();
    onReady?.();
    return () => {
      invalidateRef.current = null;
    };
  }, [scene, camera, invalidate, angleRef, invalidateRef, onReady]);
  return <primitive object={scene} />;
}

/**
 * Bidang tak terlihat di belakang paru yang hanya menangkap bayangan lembut.
 * Bayangan memudar menjauhi tengah supaya tidak pernah terpotong tepi kanvas.
 */
function ShadowCatcher() {
  const material = useMemo(() => {
    const m = new THREE.ShadowMaterial({ transparent: true, opacity: 0.3, depthWrite: false });
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCatch;")
        .replace("#include <worldpos_vertex>", "#include <worldpos_vertex>\nvCatch = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vCatch;")
        .replace(
          "gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );",
          "float fade = 1.0 - smoothstep(0.9, 1.7, length(vCatch.xy - vec2(0.15, -0.1)));\n" +
            "gl_FragColor = vec4( color, opacity * fade * ( 1.0 - getShadowMask() ) );",
        );
    };
    return m;
  }, []);
  // Di belakang jangkauan putar paru (jari-jari ±1,3): Blender y = +1,35 →
  // three z = −1,35, jadi paru yang berputar tidak pernah menembus bidang ini.
  return (
    <mesh position={[0, 0.1, -1.35]} receiveShadow material={material} renderOrder={-1}>
      <planeGeometry args={[10, 10]} />
    </mesh>
  );
}

function KeyLight() {
  const pos = toThree([-3.2, -3.4, 4.6]);
  return (
    <directionalLight
      position={pos}
      color={new THREE.Color(1, 0.92, 0.84)}
      intensity={2.6}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-2.2}
      shadow-camera-right={2.2}
      shadow-camera-top={2.2}
      shadow-camera-bottom={-2.2}
      shadow-camera-near={0.5}
      shadow-camera-far={14}
      shadow-radius={26}
      shadow-blurSamples={24}
      shadow-bias={-0.0004}
    />
  );
}

export default function LungModel({
  width,
  height,
  angleRef,
  invalidateRef,
  onReady,
}: {
  width: number;
  height: number;
  angleRef: MutableRefObject<number>;
  invalidateRef: MutableRefObject<(() => void) | null>;
  onReady?: () => void;
}) {
  return (
    <Canvas
      style={{ width, height }}
      frameloop="demand"
      dpr={[1, 2]}
      shadows={{ type: THREE.VSMShadowMap }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.AgXToneMapping, powerPreference: "high-performance" }}
      camera={{ fov: LUNG_CAMERA.fovDeg, near: 0.5, far: 40, position: LUNG_CAMERA.position }}
    >
      <ambientLight intensity={0.05} color={new THREE.Color(0.4, 0.5, 0.7)} />
      <KeyLight />
      {/* Tepi biru kanan-belakang, tepi hangat kiri-belakang, pengisi lemah depan-bawah. */}
      <directionalLight position={toThree([3.4, 3.8, 1.8])} color={new THREE.Color(0.45, 0.68, 1)} intensity={3.2} />
      <directionalLight position={toThree([-3.4, 3.4, -0.6])} color={new THREE.Color(1, 0.62, 0.32)} intensity={2.2} />
      <directionalLight position={toThree([2.5, -4, -2])} color={new THREE.Color(0.8, 0.85, 1)} intensity={0.35} />
      <Suspense fallback={null}>
        <Lungs angleRef={angleRef} invalidateRef={invalidateRef} onReady={onReady} />
        <ShadowCatcher />
      </Suspense>
    </Canvas>
  );
}
