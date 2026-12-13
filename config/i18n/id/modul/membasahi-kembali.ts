// Kamus Modul 11 — Membasahi Kembali, Bahasa Indonesia (bahasa sumber).
// Angka dan model ada di lib/model/rewet.ts, aturan tuntunan di
// config/modul/membasahi-kembali.ts, dan sumber setiap angka di
// docs/md/acuan-modul/acuan-modul-membasahi-kembali.md. Teks layar sengaja
// tanpa kutipan; angka penyajian (laju retak sekat, jangkauan sumur bor)
// tidak pernah ditulis sebagai angka.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const membasahiKembali = {
  hook: {
    setup: "Parit membuang air dari gambut. Sekat kecil di parit bisa menahannya kembali.",
    question: "Cukupkah satu sekat?",
    cta: "Mulai",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Air yang ditahan",
      body: "Sekat menahan air di dalam kanal, dan air itu ikut menahan air di gambut sekitarnya. Tetapi pengaruh satu sekat ada batasnya.",
      more: "Pengaruh sekat terasa sampai sekitar 400 m dari letaknya. Di luar itu kanal tetap mengeringkan gambut seperti biasa. Karena itu sekat bekerja paling baik bila dibangun berkelompok, di tempat yang cocok.",
      task: "Pasang satu sekat, lalu pasang sekat kedua sampai daerah basahnya bersambung.",
      observe: "Satu sekat hanya membasahi lahan di sekitarnya. Dua sekat yang berdekatan membuat daerah basahnya bersambung.",
      observeMore:
        "Di luar jangkauan sekat lahan tetap jingga: muka airnya masih lebih dalam dari 40 cm. Kajian di Kalimantan Barat dan Tengah menemukan sekat yang daerah basahnya saling bertumpuk paling berhasil mencegah kebakaran.",
      term: { word: "Sekat kanal", meaning: "bendungan kecil di parit yang menahan air agar gambut di sekitarnya tetap basah." },
      hint: "Pasang dua sekat yang berdekatan dulu.",
      fact: { value: "± 400 m", caption: "jangkauan satu sekat: muka air naik di sekitarnya, lalu habis" },
      factMore: "Sekat kanal menaikkan muka air sampai sekitar 400 m di kiri dan kanan kanal (Kalampangan, Kalimantan Tengah)",
    },
  ],
  text: {
    loading: "Membuka penampang kanal…",
    /** Keterangan di atas penampang 3D. */
    sectionCaption: "Penampang kanal di sekat pertama",
    sectionEmpty: "Penampang kanal, belum disekat",
    mapTitle: "Peta lahan dari atas · 2 km kanal",
    mapLabel: "Peta lahan gambut di kiri dan kanan kanal, dilihat dari atas",
    canal: "Kanal",
    scale: "500 m",
    /** Huruf tempat sekat di peta, urutannya sama dengan WEIR_SLOTS_M. */
    slotNames: ["A", "B", "C", "D", "E"],
    slotsLabel: "Tempat sekat",
    slotAdd: (n: string) => `Pasang sekat di tempat ${n}`,
    slotRemove: (n: string) => `Lepas sekat di tempat ${n}`,
    legendTitle: "Arti warna",
    legend: {
      wet: "Muka air dekat permukaan: gambut basah",
      risk: "Muka air lebih dari 40 cm di bawah permukaan: rawan terbakar",
      weir: "Sekat kanal",
      reach: "Jangkauan sekat",
    },
    stats: {
      weirs: "Sekat terpasang",
      wet: "Lahan basah di peta",
    },
    count: (n: number) => f.number(n),
    percent: (ratio: number) => f.percent(ratio),
    progress: {
      none: "Belum ada sekat",
      apart: (n: number) => `${f.number(n)} sekat, daerah basahnya belum bersambung`,
      joined: "Daerah basah bersambung",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di config/modul/membasahi-kembali.ts. */
  guide: [
    [
      "Klik satu tempat sekat di kanal untuk memasang sekat.",
      "Lihat penampangnya: air di kanal naik mendekati permukaan tanah.",
      "Lingkaran biru adalah lahan yang basah kembali. Di luarnya masih jingga. Pasang sekat kedua di dekatnya.",
      "Daerah basahnya sudah bersambung. Lanjut ke babak berikutnya.",
    ],
  ],
};

export type MembasahiDict = typeof membasahiKembali;
