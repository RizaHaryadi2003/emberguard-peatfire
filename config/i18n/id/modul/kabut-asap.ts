// Kamus Modul 09 — Kabut Asap, Bahasa Indonesia (bahasa sumber).
// Angka dibaca dari lib/model/haze.ts; sumbernya di
// docs/md/acuan-modul/acuan-modul-kabut-asap.md (US EPA, Permen LHK P.14/2020,
// berita Agustus 2026, Kodros dkk. 2021, Hu dkk. 2018). Aturan tuntunan ada di
// config/modul/kabut-asap.ts.

import { formatterFor } from "@/lib/i18n/format";
import { formatHour } from "@/lib/model/daylight";
import { HAIR_UM, PM10_UM, PM25_PER_HAIR, PM25_UM, passThrough } from "@/lib/model/haze";

const f = formatterFor("id");

/** Persen dibulatkan dari pecahan. */
const pct = (v: number) => `${f.number(Math.round(v * 100))} %`;
const um = (v: number) => f.unit(v, "µm", { decimals: 3 });
const pm25 = f.number(PM25_UM, { decimals: 1 });

const hair = "Sehelai rambut";
const pm10 = "Debu kasar PM10";
const pm25Label = "Asap halus PM2.5";

export const kabutAsap = {
  hook: {
    setup: "27 Agustus 2026, pukul 08.00. Udara Pontianak menyentuh angka 312.",
    question: "Apa yang kita hirup?",
    cta: "Tarik napas",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Sekecil Apa",
      body: `Asap gambut tampak seperti kabut, tetapi yang berbahaya tidak terlihat: butir padat PM2.5, yang lebarnya ${pm25} mikrometer atau kurang. Sehelai rambut lebarnya sekitar ${HAIR_UM} mikrometer.`,
      more: "Asap membawa butir-butir padat yang melayang di dalamnya, dan yang paling berbahaya adalah PM2.5. Satu mikrometer adalah seperseribu milimeter.",
      task: "Perbesar mikroskop sampai butir PM2.5 terlihat di samping sehelai rambut.",
      observe: `Butir PM2.5 terbesar pun ${PM25_PER_HAIR} kali lebih kecil dari lebar rambut. Hidung dan tenggorokan tidak cukup halus untuk menyaringnya.`,
      observeMore: `Butir di bawah ${PM10_UM} mikrometer bisa masuk jauh ke paru-paru, dan yang di bawah ${pm25} mikrometer paling berisiko bagi kesehatan.`,
      term: { word: "PM2.5", meaning: "partikel padat di udara yang lebarnya 2,5 mikrometer atau kurang." },
      hint: "Geser Perbesaran sampai butir PM2.5 terlihat.",
      fact: { value: `${PM25_PER_HAIR} butir`, caption: "PM2.5 berjajar baru selebar sehelai rambut" },
      factMore: undefined,
    },
    {
      number: "02",
      title: "Jendela Pontianak",
      body: "Asap gambut keluar dari bara yang membara pelan, jadi asapnya tetap rendah dekat permukaan dan bisa bertahan berhari-hari.",
      more: "Angin membawa asap dari lahan yang terbakar di kabupaten sekitar ke kota. Stasiun pemantau mengukur PM2.5 setiap jam dan mengubahnya menjadi satu angka: ISPU.",
      task: "Geser ISPU dari udara bersih sampai Berbahaya, lalu buka dua hari sungguhan di bulan Agustus 2026.",
      observe: "Pada 8 Agustus pagi, ISPU Pontianak masih 88: Sedang. Sembilan belas hari kemudian angkanya 312: Berbahaya, kategori tertinggi.",
      observeMore: "Sekolah TK sampai SMP belajar dari rumah selama tiga pekan, dan Wali Kota menyebut sekitar 300 kasus infeksi saluran napas setiap hari.",
      term: { word: "ISPU", meaning: "Indeks Standar Pencemar Udara: angka tanpa satuan yang menggambarkan mutu udara dan dampaknya pada kesehatan." },
      hint: "Geser ISPU sampai Berbahaya, lalu buka kedua hari.",
      fact: { value: "± 300", caption: "kasus infeksi saluran napas sehari di Pontianak, akhir Agustus 2026" },
      factMore: "kasus infeksi saluran napas sehari di Pontianak saat asap pekat, akhir Agustus 2026",
    },
    {
      number: "03",
      title: "Satu Tarikan Napas",
      body: "Masker bekerja dengan dua cara: kainnya menyaring, dan tepinya harus rapat ke wajah. Bila tepinya renggang, udara mengambil jalan pintas lewat celah.",
      more: "Saat harus keluar rumah di tengah asap, yang tersisa untuk melindungi napas adalah masker.",
      task: "Pilih masker, lalu tarik napas. Coba keempat masker.",
      observe: `Masker kain meloloskan sekitar ${pct(passThrough("kain"))} butir asap. Masker medis bocor di tepinya, jadi ${pct(passThrough("medis"))} tetap terhirup. Hanya N95 yang rapat menahan sekitar ${pct(1 - passThrough("n95"))}.`,
      observeMore: "Bahan masker medis sebenarnya menyaring dengan baik, tetapi sekitar separuh udara masuk lewat celah di tepinya.",
      term: { word: "N95", meaning: "masker penyaring yang bahannya menahan hampir semua partikel halus, asalkan dipakai rapat ke wajah." },
      hint: "Coba keempat masker.",
      fact: { value: `± ${pct(1 - passThrough("n95"))}`, caption: "asap tertahan oleh N95 yang rapat; masker kain hanya sekitar 30 %" },
      factMore: "asap tertahan oleh masker N95 yang dipakai rapat ke wajah; masker kain hanya menahan sekitar 30 %",
    },
  ],
  categories: {
    baik: "Baik",
    sedang: "Sedang",
    tidakSehat: "Tidak Sehat",
    sangatTidakSehat: "Sangat Tidak Sehat",
    berbahaya: "Berbahaya",
  },
  /** Anjuran resmi tiap kategori (diringkas dari Permen LHK P.14/2020, Lampiran II). */
  advice: {
    baik: { everyone: "Sangat baik untuk berkegiatan di luar.", sensitive: "Sangat baik untuk berkegiatan di luar." },
    sedang: { everyone: "Masih dapat beraktivitas di luar.", sensitive: "Kurangi aktivitas fisik yang lama atau berat." },
    tidakSehat: {
      everyone: "Kurangi aktivitas fisik yang lama di luar ruangan.",
      sensitive: "Lebih sering beristirahat, pilih aktivitas ringan, dan perhatikan batuk atau sesak napas.",
    },
    sangatTidakSehat: {
      everyone: "Hindari aktivitas fisik yang lama di luar; pindahkan kegiatan ke dalam ruangan.",
      sensitive: "Hindari semua aktivitas di luar.",
    },
    berbahaya: { everyone: "Hindari semua aktivitas di luar.", sensitive: "Tetap di dalam ruangan dan sedikit beraktivitas." },
  },
  masks: {
    tanpa: "Tanpa masker",
    kain: "Kain",
    sintetis: "Kain sintetis",
    medis: "Medis",
    n95: "N95 rapat",
  },
  /** Penjelasan hasil satu tarikan napas per masker. */
  maskWhy: {
    tanpa: "Tanpa masker, semua butir halus masuk bersama udara. Hidung tidak cukup halus untuk menyaringnya.",
    kain: "Serat kain renggang dibanding butir asap. Sebagian besar butir menembus kain begitu saja.",
    sintetis: "Kain sintetis sedikit lebih rapat, jadi lebih banyak butir tertahan. Tetapi hampir separuh masih menembus.",
    medis: "Bahan masker medis menyaring dengan baik. Masalahnya ada di tepi: masker ini tidak rapat ke wajah, jadi udara mengambil jalan pintas lewat celah dan membawa asapnya.",
    n95: "Bahan N95 menahan hampir semua butir, dan tepinya rapat ke wajah. Hanya sedikit yang lolos, kebanyakan lewat celah kecil di tepi.",
  },
  /** Hari sungguhan: label tombol dan tanggal lengkap. */
  realDays: {
    "8agt": { label: "8 Agustus", date: "8 Agustus 2026" },
    "27agt": { label: "27 Agustus", date: "27 Agustus 2026" },
  },
  /** Penjelasan tiap benda di mikroskop saat diklik. */
  scope: {
    hair: {
      title: hair,
      body: `Lebarnya sekitar ${HAIR_UM} mikrometer. Matamu masih bisa melihatnya tanpa alat. Di mikroskop ini ia menjadi patokan ukuran.`,
    },
    pm10: {
      title: pm10,
      body: `Debu dan abu yang lebih kasar, sampai ${PM10_UM} mikrometer. Sebagian masih bisa masuk jauh ke paru-paru.`,
    },
    pm25: {
      title: pm25Label,
      body: `Butir terkecil asap, ${pm25} mikrometer atau kurang. Butir inilah yang diukur stasiun pemantau dan yang paling berisiko bagi kesehatan.`,
    },
  },
  text: {
    zoom: "Perbesaran",
    zoomValue: (z: number) => `${f.number(Math.round(z))}×`,
    lens: (zoom: string) => `Lensa mikroskop, perbesaran ${zoom}`,
    sizes: "Ukuran sebenarnya",
    hair,
    pm10,
    pm25: pm25Label,
    um,
    rowLabel: `${PM25_PER_HAIR} butir PM2.5 = selebar rambut`,
    tooSmall: "belum terlihat",
    zoomInvite: "Perbesar terus. Butir asap baru terlihat jauh setelah rambut tampak sebesar batang kayu.",
    ispu: "ISPU",
    ispuValue: (v: number, category: string) => `ISPU ${f.number(Math.round(v))} · ${category}`,
    ispuValueText: (v: number, category: string) => `ISPU ${f.number(Math.round(v))}, ${category}`,
    pm25Equal: (v: number) => `setara PM2.5 ± ${f.number(Math.round(v))} µg/m³ rata-rata sehari`,
    advice: "Anjuran resmi",
    everyone: "Setiap orang",
    sensitive: "Anak, lansia, penderita asma",
    realDayNote: (date: string, time: string) => `${date}, pukul ${time}`,
    realDayInvite: "Buka dua hari sungguhan ini:",
    slideHint: "Pengandaian: geser untuk melihat tiap kategori",
    time: "Waktu",
    /** Jam pada jendela, mis. 8 → "08.00". */
    clock: (hour: number) => formatHour(hour),
    hourValueText: (clock: string) => `Pukul ${clock}`,
    dayPart: { dini: "Dini hari", pagi: "Pagi", siang: "Siang", sore: "Sore", malam: "Malam" },
    mask: "Masker",
    masksTried: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} masker dicoba`,
    breathe: "Tarik napas",
    breathing: "Menarik napas…",
    breatheInvite: "Pilih masker, lalu tarik napas dan lihat ke mana tiap butir pergi.",
    inhaled: (n: number) => `${f.number(n)} dari 100 butir terhirup`,
    viaGap: (n: number) => `${f.number(n)} lewat celah tepi`,
    viaFabric: (n: number) => `${f.number(n)} menembus kain`,
    stopped: (n: number) => `${f.number(n)} tertahan`,
    results: "Butir yang terhirup per 100",
    outside: "Udara luar",
    lungs: "Paru-paru",
    lungAlt: "Paru-paru tembus pandang dengan trakea dan pohon bronkus yang bercabang sampai ranting terkecil",
    rotateHint: "Geser kiri–kanan untuk memutar",
    why: "Mengapa begitu",
    windowNote: "Pemandangan ilustratif dari jendela di tengah kota",
    close: "Tutup",
  },
  /** Teks tuntunan per babak; letak dan syaratnya di KABUT_GUIDE_RULES. */
  guide: [
    [
      "Ini sehelai rambut di bawah mikroskop. Perbesar sampai ia tampak seperti batang.",
      "Butir debu kasar mulai terlihat. Perbesar lagi untuk mencari butir asap.",
      `Itu butir PM2.5. ${PM25_PER_HAIR} butir berjajar baru selebar rambut.`,
      "Klik rambut, debu, atau butir asap untuk melihat ukurannya.",
      "Butir sekecil ini lolos dari saringan hidung dan masuk jauh ke paru-paru.",
      "Tugas selesai. Sekarang lihat seberapa banyak butir ini di udara Pontianak.",
    ],
    [
      "Ini pemandangan dari jendela di tengah kota saat udara bersih.",
      "Naikkan ISPU pelan-pelan. Perhatikan gedung terjauh, jembatan, lalu jalan di bawah.",
      "Teruskan sampai kategori Berbahaya.",
      "Tiap kategori punya anjuran resmi. Di kategori Berbahaya: hindari semua aktivitas di luar.",
      "Sekarang buka dua hari sungguhan di bulan Agustus 2026.",
      "Dalam sembilan belas hari, udara Pontianak berubah dari Sedang menjadi Berbahaya. Lanjut ke babak berikutnya.",
    ],
    [
      "Pilih satu masker, lalu tarik napas.",
      "Lihat butir mana yang tertahan dan mana yang lolos. Sekarang coba masker lain.",
      "Satu masker lagi. Perhatikan butir jingga: itulah yang lolos lewat celah tepi.",
      "Bandingkan keempatnya: yang menentukan bukan hanya bahannya, tetapi juga rapatnya.",
      "Saat ISPU berbahaya, anjurannya tetap di dalam ruangan. Bila harus keluar, pakai masker yang rapat. Asap ini baru berhenti bila gambutnya tidak terbakar.",
    ],
  ],
};

export type KabutAsapDict = typeof kabutAsap;
