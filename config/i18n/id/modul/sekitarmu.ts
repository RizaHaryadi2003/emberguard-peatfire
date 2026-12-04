// Kamus Modul 01 — Gambut di Sekitarmu, Bahasa Indonesia (bahasa sumber).
// Angka, letak, dan aturan tuntunan ada di config/modul/sekitarmu.ts; sumber
// setiap angka di docs/md/acuan-modul/acuan-modul-sekitarmu.md.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const sekitarmu = {
  hook: {
    setup: "Kebakaran gambut sering terdengar jauh, di pedalaman Kalimantan.",
    question: "Seberapa jauh, sebenarnya?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Seluas apa",
      body: "Indonesia menyimpan salah satu hamparan gambut tropis terluas di dunia. Gambut terdalamnya ada di Sumatra dan Kalimantan.",
      task: "Geser Perbesar peta sampai ke Kota Pontianak.",
      observe: "Dari 13,43 juta hektare gambut Indonesia, sebagian ada di kota tempat kamu tinggal.",
      term: {
        word: "Gambut",
        meaning: "tanah dari sisa tumbuhan yang tertimbun di rawa dan tidak membusuk sempurna, tebalnya 50 cm atau lebih.",
      },
      hint: "Perbesar peta sampai ke Kota Pontianak.",
      fact: { value: "13,43 juta ha", caption: "Luas gambut Indonesia dari pemetaan semi-detail 1:50.000 tahun 2013–2019" },
    },
    {
      number: "02",
      title: "Di kecamatan mana",
      body: "Kota Pontianak terbagi enam kecamatan, dibelah Sungai Kapuas dan Sungai Landak. Sebagian kota ini berdiri di atas gambut, sisanya tanah endapan sungai.",
      task: "Tebak dulu: pilih kecamatan yang menurutmu berdiri di atas gambut, lalu tekan Periksa.",
      observe:
        "Menurut pemeriksaan langsung di 614 titik, hanya dua kecamatan yang bergambut: 42% Pontianak Utara dan 36% Pontianak Tenggara. Tanah Pontianak Kota dan Timur memang organik, tetapi tidak memenuhi syarat gambut.",
      term: { word: "Verifikasi lapangan", meaning: "memeriksa tanah langsung di tempatnya, bukan hanya dari peta atau citra satelit." },
      hint: "Pilih tebakanmu, lalu tekan Periksa.",
      fact: { value: "23,1 km²", caption: "Gambut Kota Pontianak hasil pemeriksaan 614 titik lapangan dan 68 contoh tanah" },
    },
    {
      number: "03",
      title: "Sedalam apa",
      body: "Gambut di bawah kota ini tidak tipis. Peneliti mengebor dan mengukurnya di beberapa jalan di Pontianak Tenggara.",
      task: "Tekan ketiga titik bor di peta untuk melihat sedalam apa gambutnya.",
      observe: "Di bawah jalan-jalan ini, gambutnya setebal beberapa kali tinggi badanmu, dan di satu tempat sampai lima belas meter.",
      term: { word: "Bor gambut", meaning: "alat yang ditancapkan ke tanah untuk mengambil contoh dan mengukur tebal lapisan gambut." },
      hint: "Buka ketiga titik bor.",
      fact: { value: "3–15 m", caption: "Tebal lapisan gambut di sekitar Jl. Reformasi Untan, diukur dengan geolistrik" },
    },
    {
      number: "04",
      title: "Pernah terbakar",
      body: "Lahan gambut di Pontianak terbakar berulang hampir setiap tahun. Dua tempat yang baru kamu bor adalah bekas kebakaran.",
      task: "Tekan kedua titik api di peta dan baca apa yang terjadi di sana.",
      observe: "Api menyala tepat di atas gambut setebal beberapa meter. Tanah seperti inilah yang akan kamu kenali lapis demi lapis di modul berikutnya.",
      term: { word: "Kebakaran berulang", meaning: "lahan yang sama terbakar lagi pada musim kemarau berikutnya, karena gambutnya tetap kering." },
      hint: "Buka kedua titik api.",
      fact: { value: "hampir tiap tahun", caption: "Kebakaran berulang di lahan gambut Kota Pontianak" },
    },
  ],
  /** Tiga tingkat perbesaran babak 01: nama wilayah, luas gambutnya, sumber. */
  zoomLevels: {
    indonesia: { label: "Indonesia", value: "13,43 juta ha", note: "Anda dkk., 2021" },
    kalbar: { label: "Kalimantan Barat", value: "± 1,68 juta ha", note: "TRGD Kalbar dalam Mongabay, 2017" },
    pontianak: { label: "Kota Pontianak", value: "23,1 km²", note: "Parabi dkk., 2026" },
  },
  /** Titik bor babak 03 (nama jalan tidak diterjemahkan). */
  bores: {
    reformasi: {
      display: "3–15 m",
      title: "Jl. Reformasi Untan",
      reading: "Tebal gambut 3–15 m, di atas lapisan lempung.",
      method: "Geolistrik, 4 lintasan × 115 m",
      source: "Fajania dkk., 2021",
    },
    perdana: {
      display: "4,5–4,7 m",
      title: "Jl. Perdana, Bansir Darat",
      reading: "Tebal gambut 4,5–4,7 m.",
      method: "Bor gambut",
      source: "Manurung dkk., 2021",
    },
    sepakat: {
      display: "0,5 sampai > 5 m",
      title: "Jl. Sepakat II",
      reading: "Tebal gambut 0,5 m di satu titik, lebih dari 5 m di titik lain yang berdekatan.",
      method: "Bor gambut",
      source: "Rahsia dkk., 2020",
    },
  },
  /** Kejadian di titik api babak 04, berurutan menurut waktu. */
  fires: {
    sepakat: [
      {
        when: "Pertengahan 2018",
        text: "Lahan gambut bekas kebun akasia terbakar. Setahun kemudian tanahnya masih terus melepaskan CO₂.",
        source: "Rahsia dkk., 2020",
      },
      {
        when: "Oktober 2023",
        text: "Terbakar lagi. Api merembes sampai ke akar dan menyala kembali tiga hari setelah dipadamkan.",
        source: "BPBD Kota Pontianak, 2023",
      },
    ],
    perdana: [
      {
        when: "Agustus 2019",
        text: "Lahan terbakar. Gambutnya kini lebih matang dan lebih dangkal daripada lahan di sebelahnya yang tidak terbakar.",
        source: "Manurung dkk., 2021",
      },
    ],
  },
  text: {
    zoomLabel: "Perbesar",
    zoomValueText: (label: string, value: string) => `${label}, gambut ${value}`,
    check: "Periksa",
    checked: (right: number, total: number) => `Tebakanmu benar untuk ${f.number(right)} dari ${f.count(total, { other: "kecamatan" })}.`,
    peat: (percent: number) => `${f.number(percent)}% gambut`,
    notPeat: "bukan gambut",
    organic: "tanah organik, bukan gambut",
    hatchNote: "Arsiran: sebagian kecamatan ini gambut. Batas gambutnya tidak digambar, hanya luasnya yang diketahui.",
    selectPrompt: "Tekan kecamatan di peta untuk memilihnya. Tekan sekali lagi untuk membatalkan.",
    personNote: "Orang dewasa ± 1,7 m",
    /** Tebal gambut dinyatakan sebagai tumpukan orang dewasa setinggi 1,7 m. */
    personStack: (n: number) => `sampai ≈ ${f.number(n)} orang dewasa bertumpuk`,
    columnNote: (person: string) => `Kolom 0–15 m · garis putih: ${person}`,
    /** Kedalaman mata bor yang sedang turun. */
    drillDepth: (m: number) => f.unit(m, "m", { decimals: 1, fixed: true }),
    drilling: "Mengebor…",
    guessRight: "tebakanmu tepat",
    guessWrong: "tebakanmu meleset",
    firePeat: (depth: string) => `Di bawah api ini: gambut ${depth}.`,
    pickBore: "Tekan salah satu titik bor di peta.",
    pickFire: "Tekan salah satu titik api di peta.",
    boreAside: "Tekan titik bor di peta. Rinciannya muncul di kanan.",
    fireAside: "Tekan titik api di peta. Kejadiannya muncul di kanan.",
    progress: {
      zoom: (label: string) => `Tingkat ${label}`,
      noneSelected: "Belum ada kecamatan yang dipilih",
      selected: (n: number) => `${f.number(n)} kecamatan dipilih`,
      bores: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} titik bor dibuka`,
      fires: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} titik api dibuka`,
    },
    boreSiteLabel: (title: string) => `Titik bor ${title}`,
    fireSiteLabel: (title: string) => `Titik api ${title}`,
    mapLabel: "Peta Indonesia sampai Kota Pontianak",
    attribution: "Citra Sentinel-2 cloudless 2024 © EOX (CC BY-NC-SA 4.0, data Copernicus) · Peta © kontributor OpenStreetMap (ODbL) · Natural Earth",
    /** Atribusi ringkas untuk layar ponsel; lisensi lengkap ada di data/SUMBER.md. */
    attributionShort: "Citra © EOX, Copernicus · Peta © OpenStreetMap",
  },
  /** Teks tuntunan per babak; letak dan syaratnya di SEKITARMU_GUIDE_RULES. Hanya mengulang isi babak. */
  guide: [
    [
      "Geser Perbesar untuk mendekat, dari Indonesia ke Kalimantan Barat.",
      "Angka ini luas gambut di wilayah yang terlihat. Teruskan sampai Kota Pontianak.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan kecamatan yang menurutmu berdiri di atas gambut. Boleh lebih dari satu.",
      "Sudah yakin? Tekan Periksa.",
      "Kecamatan terbuka satu per satu. Cocokkan dengan tebakanmu.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan titik bor ini.",
      "Kolom bor turun ke dalam gambut. Bandingkan tebalnya dengan tinggi orang.",
      "Buka titik bor lainnya dan bandingkan dalamnya.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan titik api ini.",
      "Kejadiannya muncul berurutan menurut waktu. Tempat yang sama terbakar lagi.",
      "Buka titik api lainnya.",
      "Modul selesai. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type SekitarmuDict = typeof sekitarmu;
