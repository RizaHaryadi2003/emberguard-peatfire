import * as THREE from "three";

/**
 * Variasi rona tanah dalam skala lebar untuk badan bongkahan.
 *
 * Tekstur lapisan diulang beberapa kali sepanjang dinding; tanpa variasi,
 * pengulangan itu terbaca sebagai pola cap. Peneduh ini mengalikan warna
 * dengan gelombang lembut berdasarkan letak dunia (puluhan sentimeter),
 * sehingga ada bagian yang sedikit lebih gelap atau terang seperti tanah
 * sungguhan. Tanah mineral juga diredam agar bintik pasirnya tidak menonjol.
 *
 * `unitsPerMeter`: satuan adegan per meter, supaya ukuran bercaknya sama pada
 * diorama berskala meter (Bara, Saat Tanah Berasap) maupun halaman Tanpa Api.
 */
export function softenBody(material: THREE.MeshStandardMaterial, mineral: boolean, unitsPerMeter = 1) {
  if (mineral) material.color.multiply(new THREE.Color(0.78, 0.74, 0.68));
  const k = (1 / unitsPerMeter).toFixed(5);
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMacroPos;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMacroPos = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMacroPos;")
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 q = vMacroPos * ${k};
          float m = 0.5 + 0.22 * sin(q.x * 2.3 + q.y * 1.7 + q.z * 1.9)
                        + 0.16 * sin(q.x * 5.7 - q.y * 4.1 + q.z * 3.3 + 1.3)
                        + 0.12 * sin(q.y * 9.1 + q.x * 2.9 - 0.7);
          diffuseColor.rgb *= mix(0.8, 1.12, clamp(m, 0.0, 1.0));
        }`,
      );
  };
  material.customProgramCacheKey = () => `soft-body-${mineral ? "m" : "p"}-${k}`;
}
