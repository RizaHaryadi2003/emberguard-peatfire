// Kamus Modul 02 — Anatomi Gambut, Bahasa Indonesia (bahasa sumber).
// Angka dan logika ada di lib/model/peat.ts dan config/modul/anatomi.ts.
// Narator (config/narasi/anatomi.ts, dimatikan) belum ikut diterjemahkan.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const anatomi = {
  /**
   * Pembuka. Dimulai dari pertanyaan yang sudah dimiliki pembaca, bukan dari
   * definisi. Klaim "sebagian besar isinya air" bersandar pada pori gambut
   * yang jenuh, 81–93% volume (Andriesse 1988, §4.2.4 dan Tabel 10).
   */
  hook: {
    setup: "Tanah ini sebagian besar isinya air.",
    question: "Kok bisa terbakar?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  /** Empat tahap cerita, berpindah mengikuti gulir halaman. */
  steps: [
    {
      title: "Hutan di atas spons",
      body: "Gambut terbentuk dari batang, akar, dan daun yang tertimbun di rawa yang selalu tergenang. Karena kekurangan oksigen, sisa tumbuhan itu tidak membusuk sempurna, melainkan menumpuk sedikit demi sedikit. Seret pengatur waktu di bawah untuk menumbuhkannya sendiri.",
      fact: { value: "≥ 50 cm", caption: "Ketebalan minimum bahan organik agar suatu lahan disebut gambut" },
    },
    {
      title: "Lapis demi lapis",
      body: "Pada gambut di tepi Sungai Kapuas ini, makin ke bawah makin matang. Dari atas ke bawah, seratnya berangsur hilang, dari fibrik yang mentah, hemik yang setengah matang, hingga saprik yang halus. Klik salah satu lapisan untuk melihatnya lebih dekat.",
      fact: { value: "3", caption: "Tingkat kematangan gambut: fibrik, hemik, dan saprik" },
    },
    {
      title: "Menyimpan air",
      body: "Gambut bekerja seperti spons. Sebagian besar volumenya berupa pori, dan dalam keadaan alami pori itu penuh berisi air. Satu kilogram gambut fibrik kering dapat menahan 8,5 sampai lebih dari 30 kg air, sedangkan saprik yang lebih matang dan rapat kurang dari 4,5 kg. Muka air tanah berada dekat permukaan, sehingga gambut tetap basah sepanjang tahun, bahkan saat kemarau.",
      fact: { value: "± 90%", caption: "Bagian volume gambut fibrik yang berupa pori, terisi air saat jenuh" },
    },
    {
      title: "Saat air surut",
      body: "Kanal dan kemarau panjang menurunkan muka air tanah. Gambut di atasnya mengering dan berubah menjadi bahan bakar. Geser pengatur di bawah untuk melihat akibatnya.",
      fact: { value: "0,4 m", caption: "Batas muka air tanah. Lebih dalam dari ini, ekosistem gambut dinyatakan rusak" },
    },
  ],
  /** Keadaan menurut muka air tanah (getWaterStatus). */
  water: {
    basah: { label: "Basah · Aman", message: "Gambut jenuh air. Api sulit menyala dan tidak dapat merambat." },
    waspada: { label: "Waspada", message: "Mendekati batas 40 cm. Lapisan paling atas mulai mengering." },
    rawan: {
      label: "Rawan terbakar",
      message: "Melewati batas 40 cm. Gambut kering di atas muka air mudah terbakar, dan baranya dapat merambat di bawah permukaan.",
    },
  },
  /** Keadaan menurut tebal timbunan (getGrowthStatus). */
  growth: {
    kosong: { label: "Tanah mineral", message: "Belum ada gambut. Yang ada baru dasar lempung atau pasir tempat sisa tumbuhan nanti menumpuk." },
    belum: {
      label: "Belum disebut gambut",
      message: "Bahan organik sudah menumpuk, tetapi belum mencapai 50 cm. Menurut PP 71/2014, lahan ini belum tergolong lahan gambut.",
    },
    gambut: {
      label: "Lahan gambut",
      message: "Timbunan sudah melewati 50 cm. Pada profil ini, bahan yang lebih dulu tertimbun di bawah sudah lebih hancur dan lebih matang.",
    },
  },
  /** Nama dan ciri tiap lapisan (PEAT_LAYERS di lib/model/peat.ts). */
  layers: {
    fibrik: {
      name: "Gambut Fibrik",
      summary: "Gambut mentah. Serat akar, ranting, dan daun masih utuh dan mudah dikenali.",
      details: {
        fiber: "Lebih dari 3/4 volume",
        color: "Coklat muda kemerahan",
        maturity: "Mentah (terurai sedikit)",
        note: "Paling berpori sehingga menyerap banyak air, tetapi juga paling cepat kering dan terbakar saat muka air turun.",
      },
    },
    hemik: {
      name: "Gambut Hemik",
      summary: "Setengah matang. Sebagian serat sudah terurai menjadi massa coklat gelap.",
      details: {
        fiber: "Antara 1/6 dan 3/4 volume",
        color: "Coklat tua",
        maturity: "Setengah matang",
        note: "Peralihan antara fibrik dan saprik. Sisa tumbuhan masih terlihat sebagian di antara bahan yang sudah halus.",
      },
    },
    saprik: {
      name: "Gambut Saprik",
      summary: "Gambut matang. Serat hampir hilang, teksturnya halus dan berwarna hitam kecoklatan.",
      details: {
        fiber: "Kurang dari 1/6 volume",
        color: "Hitam kecoklatan",
        maturity: "Matang (terurai lanjut)",
        note: "Paling padat di antara ketiganya. Bila terbakar, bara dapat bertahan lama di lapisan dalam ini.",
      },
    },
    mineral: {
      name: "Tanah Mineral",
      summary: "Lapisan dasar berupa lempung atau pasir. Tidak mengandung bahan organik sehingga tidak terbakar.",
      details: {
        fiber: "Tidak ada (bukan gambut)",
        color: "Abu-abu hingga keputihan",
        maturity: "Tidak berlaku",
        note: "Dasar tempat gambut menumpuk. Di Kalimantan dapat berupa lempung atau pasir kuarsa.",
      },
    },
  },
  text: {
    /** Arahan tahap yang terkunci (judul titik navigasi dan panah lanjut). */
    stepHints: {
      growth: (maxYears: number) => `Seret pengatur umur sampai ${f.number(maxYears)} tahun untuk melanjutkan.`,
      layers: "Klik salah satu lapisan untuk melihatnya lebih dekat.",
    },
    loading: "Menggali lapisan gambut…",
    restart: "Coba lagi dari awal",
    stepNav: "Tahap modul",
    nextStep: "Tahap berikutnya",
    dragRotate: "Seret untuk memutar",
    pointLayer: "Arahkan ke lapisan",
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi model 3D gambut tidak dapat ditampilkan.",
    /** Pengatur umur timbunan. */
    age: {
      label: "Umur timbunan",
      unit: "tahun",
      aria: "Umur timbunan gambut",
      valueText: (years: number, cm: number, status: string) => `${f.number(years)} tahun, tebal ${f.number(cm)} sentimeter, ${status}`,
      max: (years: number) => `${f.number(years)} tahun`,
      thickness: "Tebal",
      deepest: "Terdalam",
      rate: (mm: number) => `± ${f.number(mm, { decimals: 1 })} mm/tahun`,
    },
    /** Pengatur muka air tanah. */
    water: {
      label: "Muka air tanah",
      aria: "Kedalaman muka air tanah",
      valueText: (cm: number, status: string) => `${f.number(cm)} sentimeter di bawah permukaan, ${status}`,
      surface: "permukaan",
      limit: (cm: number) => `batas ${f.number(cm)} cm`,
      /** Penanda pada penggaris kedalaman, mis. "Muka air −35 cm". */
      mark: (depth: string) => `Muka air ${depth}`,
    },
    /** Kartu rincian lapisan. */
    detail: {
      depth: (range: string) => `Kedalaman ${range} m`,
      fiber: "Kadar serat",
      color: "Warna",
      maturity: "Kematangan",
      close: "Tutup rincian lapisan",
    },
  },
  /** Teks tuntunan per tahap; letak dan syaratnya di ANATOMI_GUIDE_RULES. Hanya mengulang isi tahap. */
  guide: [
    ["Seret pengatur waktu ke kanan dan lihat gambut menumpuk sedikit demi sedikit.", "Gambut sudah terbentuk. Lanjut ke tahap berikutnya."],
    ["Klik salah satu lapisan untuk melihatnya lebih dekat.", "Ini ciri lapisan itu. Coba juga lapisan yang lain dan bandingkan seratnya.", "Lanjut ke tahap berikutnya."],
    ["Sebagian besar isi gambut adalah pori yang penuh air, seperti spons yang basah.", "Lanjut ke tahap berikutnya."],
    [
      "Geser muka air turun, melewati batas 40 cm.",
      "Gambut di atas air mengering dan mulai berpijar. Di bawah garis biru ia tetap basah.",
      // Kalimat penutup modul (Andriesse 1988, §7.4), menggantikan kartu hasil.
      "30 cm gambut butuh 400 tahun untuk terbentuk, dan bisa hilang dalam kurang dari 10 tahun. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type AnatomiDict = typeof anatomi;
