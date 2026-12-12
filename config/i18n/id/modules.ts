// Kamus daftar modul, Bahasa Indonesia (bahasa sumber). Urutan, nomor, dan
// alamat modul diatur di config/modules-content.ts; di sini hanya teksnya,
// dikunci dengan kunci bagian dan kunci modul.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const modules = {
  intro: {
    eyebrow: "Modul",
    /** Jumlah di samping penanda, mis. "13 modul dalam 5 bagian". */
    /** Penanda bagian di atas judulnya, mis. "Bagian 3". */
    partLabel: (n: number) => `Bagian ${f.number(n)}`,
    count: (modules: number, parts: number) => `${f.count(modules, { other: "modul" })} dalam ${f.count(parts, { other: "bagian" })}`,
    title: "Belajar dari tanahnya",
    lead: "Dari tanah gambut di sekitar kita, bagaimana ia mengering dan terbakar, apa yang ditanggung, sampai yang bisa kita lakukan. Pilih modul mana pun, atau ikuti urutannya dari awal.",
  },
  /** "Mulai dari mana?": kebutuhan pengunjung, yang didapat, dan tujuannya (config/start-paths.ts). */
  start: {
    title: "Mulai dari mana?",
    lead: "Pilih yang paling sesuai dengan yang ingin kamu ketahui. Kalau ragu, mulai dari yang pertama.",
    options: {
      dasar: { need: "Aku belum tahu apa itu gambut", gain: "Kenali tanah di bawah Kota Pontianak, dari nol.", action: "Modul Gambut di Sekitarmu" },
      penyebab: { need: "Dari mana api lahan berasal?", gain: "Telusuri api mundur sampai ke percikan pertamanya.", action: "Modul Forensik Api" },
      padam: { need: "Kenapa apinya sulit padam?", gain: "Lihat bara yang merambat di dalam tanah.", action: "Modul Bara di Bawah Tanah" },
      kesehatan: { need: "Apa bahaya asapnya bagiku?", gain: "Baca angka ISPU dan pilih masker yang tepat.", action: "Modul Kabut Asap" },
      bertindak: { need: "Aku melihat api, asap, atau puntung. Harus apa?", gain: "Ikuti langkah yang jelas untuk keadaan sehari-hari.", action: "Panduan" },
      mencoba: { need: "Aku ingin mencoba mencegahnya", gain: "Jaga satu lahan desa selama satu musim kemarau.", action: "Simulasi" },
    },
  },
  /** Bagian materi: judul dan satu kalimat pertanyaan yang dijawabnya. */
  parts: {
    gambut: { title: "Gambut", lead: "Tanah apa yang kita pijak, dan mengapa ia menyimpan begitu banyak air." },
    kering: { title: "Kering", lead: "Bagaimana tanah yang basah berubah menjadi bahan bakar." },
    api: { title: "Api", lead: "Dari mana api datang, dan mengapa ia sulit dipadamkan." },
    dampak: { title: "Dampak", lead: "Apa yang ditanggung udara, tubuh kita, dan hutan setelah gambut terbakar." },
    mencegah: { title: "Mencegah", lead: "Yang bisa dilakukan sebelum api menyala, dan saat tanah mulai berasap." },
  },
  /** Judul dan keterangan tiap modul. */
  items: {
    sekitarmu: { title: "Gambut di Sekitarmu", caption: "Ternyata kotamu berdiri di atasnya" },
    anatomi: { title: "Anatomi Gambut", caption: "Kupas lapisannya satu per satu" },
    "hutan-rawa": { title: "Hutan Rawa Gambut", caption: "Hutan yang berubah mengikuti gambutnya" },
    kanal: { title: "Kanal & Pengeringan", caption: "Saat air dialirkan keluar" },
    "musim-api": { title: "Musim Api", caption: "Kemarau panjang dan El Niño" },
    "forensik-api": { title: "Forensik Api", caption: "Merekonstruksi titik sulut kebakaran gambut" },
    bara: { title: "Bara di Bawah Tanah", caption: "Api yang merambat tanpa terlihat" },
    karbon: { title: "Gudang Karbon", caption: "Apa yang lepas saat gambut terbakar" },
    "kabut-asap": { title: "Kabut Asap", caption: "Dari lahan yang terbakar ke napas kita" },
    "suksesi-gagal": { title: "Suksesi Gagal", caption: "Hutan yang tidak tumbuh kembali sesudah api" },
    "membasahi-kembali": { title: "Membasahi Kembali", caption: "Sekat kanal dan sumur bor" },
    "tanpa-api": { title: "Tanpa Api", caption: "Membersihkan lahan tanpa membakar" },
    "tanah-berasap": { title: "Saat Tanah Berasap", caption: "Apa yang kamu lakukan, dan yang jangan" },
  },
};

export type ModulesDict = typeof modules;
export type PartKey = keyof ModulesDict["parts"];
export type ModuleKey = keyof ModulesDict["items"];
