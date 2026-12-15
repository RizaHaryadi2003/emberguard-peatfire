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
    {
      number: "02",
      title: "Sekat yang dilupakan",
      body: "Sekat dibuat dari kayu dan tanah. Lama-kelamaan ia retak, air merembes keluar, dan muka air di lahan turun kembali.",
      more: "Kajian di Sumatra dan Kalimantan menemukan sekat bekerja paling baik pada tahun pertamanya. Sesudah itu sekat hanya berguna bila dirawat. Cepatnya sekat retak di peta ini hanya gambaran, bukan hasil ukur.",
      task: "Majukan umur sekat sampai sekatnya jebol, lalu pilih Dirawat tiap tahun.",
      observe: "Sekat yang dibiarkan berhenti menahan air, dan lahannya kembali rawan terbakar. Sekat yang dirawat tetap bekerja.",
      observeMore: "Lahan di tepi kanal kering lebih dulu, karena di sanalah kanal paling kuat menarik air. Perawatan rutin, seperti menambal retak, menjaga sekat tetap menahan air.",
      term: { word: "Perawatan sekat", meaning: "menambal retak dan membersihkan sekat secara rutin agar air tetap tertahan." },
      hint: "Biarkan sekatnya sampai jebol, lalu pilih Dirawat tiap tahun.",
      fact: { value: "± 1 tahun", caption: "umur sekat yang masih benar-benar menjaga gambut tetap basah" },
      // Sumber disebut di layar atas permintaan Riza (15 Des 2026), karena angkanya terasa pendek.
      factMore: "Hanya sekat berumur sekitar satu tahun yang benar-benar menjaga gambut tetap basah; sesudahnya sekat harus dirawat. Sumber: penelitian Salmayenti dan rekan (2026) tentang restorasi gambut di Sumatra dan Kalimantan, terbit di jurnal Geophysical Research Letters",
    },
    {
      number: "03",
      title: "Sumur yang bekerja",
      body: "Sumur bor tidak menunggu air datang. Airnya dipompa dari dalam tanah, untuk membasahi lahan di sekitarnya atau memadamkan api selagi kecil.",
      more: "Di Sambas, air sumur bor dan sekat kanal dipakai memadamkan kebakaran gambut. Kajian restorasi menemukan sumur bor lebih berhasil menurunkan titik panas daripada sekat, karena airnya dibawa langsung ke lahan. Besar lingkaran sumur di peta hanya gambaran.",
      task: "Pilih tempat sumur bor, lalu pompa airnya ke bara di dekatnya.",
      observe: "Bara di dekat sumur padam. Bara yang jauh tetap menyala, karena air hanya sampai sejauh pompa dan selangnya.",
      observeMore: "Di lapangan, siraman yang cukup banyak memang memadamkan bara, tetapi dua sampai tiga titik panas masih bisa tersisa di bawah abu basah. Karena itu sumur bor dibangun sebelum kemarau, dan bekas kebakaran tetap diawasi.",
      term: { word: "Sumur bor", meaning: "sumur dalam yang airnya dipompa untuk membasahi gambut atau memadamkan api." },
      hint: "Pilih tempat sumur, lalu pompa airnya.",
      fact: { value: "2,6 · 1,1", caption: "titik panas per km² yang berkurang berkat sumur bor dan sekat, El Niño 2019" },
      factMore: "Saat El Niño 2019, sumur bor menurunkan kepadatan titik panas sampai 2,6 titik per km², sekat kanal sekitar 1,1, dibanding lahan tanpa restorasi (kajian restorasi gambut Sumatra dan Kalimantan, 2026)",
    },
    {
      number: "04",
      title: "Berkurang, belum hilang",
      body: "Lahan yang dipulihkan dan yang tidak, dibandingkan dalam kemarau yang sama. Titik panasnya berkurang, tetapi tidak hilang.",
      more: "Di lahan pulihan Sumatra dan Kalimantan, titik panas berkurang sampai 22%. Tetapi muka air di banyak tempat masih lebih dalam dari 40 cm, dan kepadatan titik panasnya masih sampai sepuluh kali hutan gambut alami. Jumlah titik di peta ini hanya gambaran perbandingannya.",
      task: "Jalankan kemarau El Niño di kedua lahan, lalu bandingkan titik panasnya.",
      observe: "Lahan yang dipulihkan punya lebih sedikit titik panas, tetapi tidak nol. Api masih muncul di bagian yang tetap kering.",
      observeMore: "Apinya tetap datang dari tangan manusia. Karena itu membasahi gambut harus berjalan bersama satu hal lagi: tidak membakar.",
      term: { word: "Restorasi gambut", meaning: "memulihkan gambut yang rusak, terutama dengan membasahinya kembali." },
      hint: "Jalankan kemaraunya dulu.",
      fact: { value: "−22%", caption: "titik panas di gambut pulihan, dibanding lahan serupa yang tidak" },
      factMore: "Restorasi menurunkan titik panas sampai 22% (2015–2019, sekitar 4.000 km² gambut di Sumatra dan Kalimantan yang berhasil dibasahi kembali)",
    },
  ],
  text: {
    loading: "Membuka penampang kanal…",
    noWebgl: "Penampang 3D tidak dapat ditampilkan di peramban ini. Peta di kolom kanan tetap memperlihatkan hasilnya.",
    /** Label di penampang 3D. */
    scene: {
      canal: "Kanal",
      limit: "batas 40 cm",
      depth: (m: number) => f.unit(m, "m"),
      along: (m: number) => (m === 0 ? "0" : f.unit(m / 1000, "km")),
    },
    /** Label langsung di peta (ponsel). */
    mapWet: "basah",
    mapDry: "kering",
    /** Keterangan di atas penampang 3D. */
    sectionCaption: "Penampang kanal di sekat pertama",
    sectionEmpty: "Penampang kanal, belum disekat",
    mapTitle: "Peta lahan dari atas · 2 km kanal",
    mapLabel: "Peta lahan gambut di kiri dan kanan kanal, dilihat dari atas",
    canal: "Kanal",
    scale: "500 m",
    /** Huruf tempat sekat di peta, urutannya sama dengan WEIR_SLOTS_M. */
    slotNames: ["A", "B", "C", "D", "E"],
    ageLabel: "Umur sekat",
    ageValue: (years: number) => (years === 0 ? "baru dibangun" : `${f.number(years, { decimals: 2 })} tahun`),
    careLabel: "Sekatnya",
    careOptions: { leave: "Dibiarkan", care: "Dirawat tiap tahun" },
    conditionNames: { intact: "Utuh", cracked: "Retak", broken: "Jebol" },
    wellsLabel: "Tempat sumur bor",
    wellNames: ["1", "2", "3"],
    wellPick: (n: string) => `Bangun sumur bor di tempat ${n}`,
    pump: "Pompa air",
    drought: "Jalankan kemarau El Niño",
    droughtRunning: "Kemarau berjalan…",
    compare: { unrestored: "Tidak dipulihkan", restored: "Dipulihkan" },
    hotspotCount: (n: number) => `${f.number(n)} titik panas`,
    slotsLabel: "Tempat sekat",
    slotAdd: (n: string) => `Pasang sekat di tempat ${n}`,
    slotRemove: (n: string) => `Lepas sekat di tempat ${n}`,
    legendTitle: "Arti warna",
    legend: {
      wet: "Muka air dekat permukaan: gambut basah",
      risk: "Muka air lebih dari 40 cm di bawah permukaan: rawan terbakar",
      weir: "Sekat kanal",
      reach: "Jangkauan sekat",
      well: "Sumur bor dan jangkauan airnya",
      ember: "Bara di dalam gambut",
      hotspot: "Titik panas yang terlihat satelit",
      waterLine: "Garis biru di dinding tanah: muka air tanah",
      limitLine: "Garis jingga: batas 40 cm",
    },
    stats: {
      weirs: "Sekat terpasang",
      wet: "Lahan basah di peta",
      condition: "Keadaan sekat",
      embers: "Bara padam",
      hotspots: "Titik panas",
    },
    count: (n: number) => f.number(n),
    percent: (ratio: number) => f.percent(ratio),
    progress: {
      none: "Belum ada sekat",
      apart: (n: number) => `${f.number(n)} sekat, daerah basahnya belum bersambung`,
      joined: "Daerah basah bersambung",
      age: (state: string) => `Sekat masih ${state.toLowerCase()}`,
      failed: "Sekat sudah jebol. Pilih cara merawatnya",
      cared: "Sekat dirawat",
      leaveFirst: "Pilih Dibiarkan dulu untuk melihat sekat tanpa perawatan",
      noWell: "Belum ada sumur bor",
      notPumped: "Sumur siap, airnya belum dipompa",
      quenched: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} bara padam`,
      notRun: "Kemarau belum dijalankan",
      running: "Kemarau sedang berjalan",
    },
  },
  /** Teks tuntunan per babak; letak dan syaratnya di config/modul/membasahi-kembali.ts. */
  guide: [
    [
      "Pilih satu huruf pada tombol Tempat sekat (A–E) untuk memasang sekat di kanal.",
      "Air di kanal naik mendekati permukaan. Lingkaran biru adalah lahan yang basah kembali, di luarnya masih jingga. Pasang sekat kedua di dekatnya.",
      "Daerah basahnya sudah bersambung. Lanjut ke babak berikutnya.",
    ],
    [
      "Geser Umur sekat. Lihat apa yang terjadi bila sekat dibiarkan bertahun-tahun.",
      "Daerah basah menyusut, mulai dari tepi kanal. Air merembes lewat sekat yang retak.",
      "Sekarang pilih Dirawat tiap tahun.",
      "Sekat yang dirawat tetap menahan air. Lanjut ke babak berikutnya.",
    ],
    [
      "Pilih satu tempat sumur bor.",
      "Pompa airnya.",
      "Bara di dekat sumur padam. Bara yang jauh tetap menyala.",
      "Lanjut ke babak terakhir.",
    ],
    [
      "Jalankan kemarau El Niño di kedua lahan.",
      "Bandingkan: titik panasnya berkurang, tetapi tidak hilang.",
      "Selesai. Lanjut ke penutup modul.",
    ],
  ],
};

export type MembasahiDict = typeof membasahiKembali;
