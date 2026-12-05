"use client";

import { Html } from "@react-three/drei";
import {
  floorY,
  surfaceY,
  xOfDistance,
  BLOCK_DEPTH,
  CANAL_HALF_M,
  DEPTH_TICKS,
  DISTANCE_TICKS,
  TAPER,
  taperAt,
  V_SCALE,
} from "./transect";
import type { KanalDict } from "@/config/i18n/id/modul/kanal";

// Penggaris pada bongkahan.
//
// Tugasnya di sini berbeda dari rancangan sebelumnya. Dahulu penggaris jarak
// harus menjawab pertanyaan babak 02 — sampai jarak berapa muka airnya
// melewati batas 40 cm — dan untuk itu ia harus membentang satu kilometer.
// Pertanyaan itu sekarang dijawab grafik di panel kanan, yang memang bentuk
// yang benar untuk mengukur.
//
// Yang tersisa di sini tugas yang lebih sederhana dan lebih penting: memberi
// ukuran pada gambarnya. Pembaca harus tahu bahwa kanal itu selebar delapan
// meter dan sedalam tiga, dan bahwa petak yang dilihatnya hanya beberapa
// puluh meter — bukan seluruh lanskap. Tanpa itu, ia akan mengira sudah
// melihat seluruh kerusakan, padahal yang terlihat baru tepinya.
//
// Angkanya ditulis sebagai DOM lewat `Html`, bukan sebagai geometri teks,
// supaya tetap tajam pada resolusi berapa pun dan dapat dibaca pembaca layar.

// Di layar sempit penggarisnya disembunyikan. Pada lebar ponsel, gambar
// bongkahannya mengecil sampai keempat penanda kedalaman jatuh dalam ruang
// setinggi dua baris teks dan saling bertindihan — yang tersisa bukan
// penggaris, melainkan gumpalan angka yang menutupi tepi gambar. Keterangan
// skalanya tetap ada di panel kanan, dan lebar kanal tetap tertulis pada
// gambarnya sendiri.

/** Jarak penanda dari tepi bawah bongkahan (satuan adegan). */
const TICK_GAP = 2.4;

const FRONT_Z = BLOCK_DEPTH / 2;

/**
 * Jarak penggaris kedalaman dari tepi kanal (m). Cukup dekat untuk terbaca
 * bersama galiannya, cukup jauh untuk tidak menutupi dinding kanal maupun
 * keterangan lebar kanal di atasnya.
 */
const DEPTH_RULER_M = 3;

export default function SceneLabels({ labels }: { labels: KanalDict["text"]["labels"] }) {
  const base = floorY();

  return (
    <group>
      {/* Penanda jarak di bawah bidang potong, hanya pada sayap kanan.
          Dipasang di satu sisi saja: bongkahannya setangkup, jadi penggaris
          kedua tidak menambah keterangan apa pun — ia hanya menambah tulisan
          yang harus dilewati mata. */}
      {DISTANCE_TICKS.map((m) => (
        // Dasar bidang potong kini menjorok ke dalam sejauh TAPER, jadi
        // penandanya ikut mundur supaya tetap berada tepat di bawah tanah.
        <group key={m} position={[xOfDistance(m), base - TICK_GAP, FRONT_Z - TAPER]}>
          <Html center zIndexRange={[10, 0]}>
            <div className="pointer-events-none hidden -translate-y-1/2 whitespace-nowrap text-center md:block">
              <div className="mx-auto h-3 w-px bg-white/25" />
              <span className="mt-1 block text-[10px] tabular-nums text-white/55">
                {m}
                {m === DISTANCE_TICKS[DISTANCE_TICKS.length - 1] && (
                  <span className="text-white/35"> {labels.fromCanal}</span>
                )}
              </span>
            </div>
          </Html>
        </group>
      ))}

      {/* Penanda kedalaman, diukur dari permukaan asal.
          Sengaja diikatkan ke permukaan asal, bukan ke permukaan yang sedang
          melesak: justru selisih keduanya yang menjadi pelajaran babak 03.

          Ditulis di atas bidang potong, bukan di margin kiri gambar seperti
          sebelumnya. Dua alasan, dan keduanya menentukan.

          Pertama kebenaran: penggaris kedalaman pada penampang geologi
          memang digambar pada penampangnya, sebab angkanya hanya berarti
          bersama lapisan yang ditunjuknya.

          Kedua ruang. Di margin, keempat angka ini menempati pita selebar
          enam puluh piksel di luar bongkahan — pita yang harus dikosongkan
          oleh kamera, dan karena itu diambil dari besar gambarnya. Lebih
          buruk lagi, pita itu jatuh persis di atas panel kendali begitu
          panel itu tumbuh pada babak 04, sehingga angkanya tertimbun. Di
          dalam gambar, keduanya selesai sekaligus.

          Letaknya kemudian dipindah dari ujung kiri bongkahan ke samping
          kanal. Di ujung kiri, panel kendali yang tumbuh pada babak 03
          (waktu berjalan) masih menutupi angka-angka itu. Di samping kanal
          penggarisnya berada di tengah gambar, tempat tidak ada panel, dan
          berdiri tepat di sebelah galian yang paling perlu diukur:
          pembaca dapat membaca sedalam apa kanalnya tanpa memindahkan mata. */}
      {DEPTH_TICKS.map((d) => (
        // Menempel pada bidang potong pada ketinggiannya sendiri: makin
        // dalam, makin jauh bidang itu menjorok ke dalam.
        <group
          key={d}
          position={[
            xOfDistance(DEPTH_RULER_M),
            -d * V_SCALE,
            FRONT_Z + 0.05 - taperAt((surfaceY(0) + d * V_SCALE) / (surfaceY(0) - base)),
          ]}
        >
          <Html center zIndexRange={[10, 0]}>
            <span className="pointer-events-none hidden whitespace-nowrap rounded-sm bg-black/45 px-1 text-[10px] tabular-nums leading-tight text-white/70 backdrop-blur-[2px] md:inline">
              {labels.depth(d)}
            </span>
          </Html>
        </group>
      ))}

      {/* Nama kanal, berikut lebarnya: lebar itu yang memberi ukuran pada
          seluruh gambar, jadi ia ditulis di tempat yang paling dilihat. */}
      <group position={[0, surfaceY(0) + 7.5, FRONT_Z]}>
        <Html center zIndexRange={[10, 0]}>
          <span className="pointer-events-none whitespace-nowrap rounded-full border border-white/15 bg-black/60 px-2.5 py-1 text-[10px] text-white/75 backdrop-blur-sm">
            {labels.canal(CANAL_HALF_M * 2)}
          </span>
        </Html>
      </group>
    </group>
  );
}
