// Kamus Modul Karbon — Gudang Karbon, Bahasa Indonesia (bahasa sumber).
// Angka simulasi, pilihan, dan aturan tuntunan ada di config/modul/karbon.ts;
// sumber setiap angka di docs/md/acuan-modul/acuan-modul-karbon.md.

import { formatterFor } from "@/lib/i18n/format";
import { HEADLINE_FIRE, NARROW_AREA_HA, PERSON_T_CO2_PER_YEAR } from "@/lib/model/carbon";

const f = formatterFor("id");

/**
 * Pemformat angka modul. Ribuan selalu dipisah (1.200 tahun): modul ini
 * seluruhnya tentang membedakan besar. Ton tidak pernah dibulatkan menjadi
 * "ribu ton", sebab babak 02 membandingkan dua angka yang berselisih sedikit.
 */
const fmt = {
  years: (years: number) => `${f.number(Math.round(years))} tahun`,
  centuries: (years: number) => `${f.number(Math.round(years / 100))} abad`,
  tonnes: (t: number) => f.unit(Math.round(t), "t"),
  people: (count: number) => `${f.number(Math.round(count))} orang`,
  area: (ha: number) => f.unit(ha, "ha", { decimals: 1 }),
  thickness: (m: number) => f.unit(Math.round(m * 100), "cm"),
};

const newsDepthCm = Math.round(HEADLINE_FIRE.depthM * 100);

export const karbon = {
  /** Layar pembuka: pertanyaan yang dijawab oleh babak 01. */
  hook: {
    setup: "Asap kebakaran gambut bisa bertahan berminggu-minggu.",
    question: "Apa sebenarnya yang terbakar?",
    cta: "Cari tahu",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Sekali bakar",
      body: "Gambut adalah gudang karbon: sekitar separuh bobot keringnya adalah karbon. Yang terbakar pada kebakaran gambut bukan hanya yang di permukaan. Api masuk ke dalam dan menghabiskan lapisan demi lapisan, dan setiap meter yang hilang dari satu hektare melepas sekitar 2.000 ton karbon dioksida.",
      task: "Bakar gambutnya sampai sedalam 50 cm, lalu baca yang hilang.",
      /** Petunjuk saat pembaca mencoba melompat ke babak yang masih terkunci. */
      hint: "Bakar gambutnya sampai sedalam setengah meter.",
      fact: {
        value: "33–50 cm",
        caption: "Rata-rata gambut yang habis terbakar di Kalimantan Tengah, diukur dengan LiDAR pada 2006 dan di lapangan pada 1997",
      },
    },
    {
      number: "02",
      title: "Hektare bukan ukurannya",
      body: `Berita kebakaran selalu menyebut luasnya dalam hektare, dan hampir tidak pernah menyebut sedalam apa gambutnya terbakar. Padahal keduanya sama penting: gambut yang terbakar adalah luas dikali kedalaman. Pengaturnya sudah disetel seperti kebakaran yang diberitakan, ${HEADLINE_FIRE.areaHa} ha sedalam ${newsDepthCm} cm.`,
      task: `Persempit lahannya sampai ${NARROW_AREA_HA} ha atau kurang, lalu dalamkan kebakarannya sampai CO₂-nya sama besar.`,
      hint: `Persempit lahannya sampai ${NARROW_AREA_HA} ha, lalu dalamkan kebakarannya sampai CO₂-nya sama.`,
      fact: {
        value: `${HEADLINE_FIRE.areaHa} ha`,
        caption: "Lahan gambut yang terbakar di Pontianak pada kemarau 2019 menurut BPBD, tanpa satu pun keterangan sedalam apa",
      },
    },
    {
      number: "03",
      title: "Seribu tahun untuk satu meter",
      body: "Gambut yang terbakar tidak kembali dalam satu musim tanam. Ia menumpuk dengan laju yang sama seperti dahulu, rata-rata satu milimeter setahun, sehingga takik yang ditinggalkan api dalam beberapa minggu baru tertutup setelah berabad-abad. Jalankan waktunya dan lihat sendiri seberapa jauh ia sampai.",
      task: "Jalankan waktu sampai sedikitnya satu abad berlalu.",
      hint: "Jalankan waktu pemulihannya sampai satu abad.",
      // Nilainya dihitung dari kedalaman terbakar (lihat KarbonModule); ini
      // hanya tampil selama belum ada yang terbakar.
      fact: { value: "Berabad-abad", caption: "Lama menimbun kembali gambut yang hilang terbakar" },
    },
  ],
  /** Label kecepatan waktu pemulihan, urutannya sama dengan TIME_SPEEDS. */
  speeds: ["Henti", "Lambat", "Sedang", "Cepat"],
  fmt,
  text: {
    loading: "Membuka arsip gambut…",
    burnLabel: "Kedalaman terbakar",
    burnIdle: "belum terbakar",
    burnValueText: (cm: number) => `Terbakar sedalam ${f.number(cm)} sentimeter, yaitu ${f.number(Math.round(cm * 10))} tahun penimbunan`,
    /** Keterangan tanda jingga pada pengatur bakar. */
    burnReferenceNote: "Tanda jingga: rata-rata gambut yang habis terbakar di Kalimantan Tengah pada 2006 dan 1997.",
    intact: "Gambutnya masih utuh.",
    lostEquals: (years: string) => `Setara ${years} penimbunan.`,
    co2From: (t: string, area: string) => ` CO₂ lepas ${t} dari ${area}.`,
    areaLabel: "Luas terbakar",
    areaValueText: (ha: number) => `Terbakar seluas ${f.number(ha)} hektare`,
    timeLabel: "Waktu berjalan",
    timeLimit: "batas model",
    pauseTitle: "Hentikan waktu",
    speedTitle: (yearsPerSecond: number) => `${f.number(yearsPerSecond)} tahun per detik`,
    regrown: "Sudah tertimbun",
    stillShort: "Masih kurang",
    stillShortInline: "masih kurang",
    resetLabel: "Mulai dari awal",
    /** Kabar saat takik bekas bakar akhirnya tertutup seluruhnya. */
    healed:
      "Takiknya tertutup — tetapi perhatikan berapa tahun yang dibutuhkannya, dan bandingkan dengan berapa minggu api menghabiskannya.",
    target: "CO₂ yang harus disamai",
    dragRotate: "Seret untuk memutar",
    blockWidth: (m: number) => `Bongkahan · lebar ${f.unit(m, "m", { decimals: 1 })}`,
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi bongkahan gambut tidak dapat ditampilkan.",
  },
  /** Sisa pekerjaan tiap babak, satu baris dengan angka hidup. */
  progress: {
    burnt: (depth: string) => `Terbakar ${depth}`,
    burnSoFar: (depth: string, targetCm: number) => `Baru terbakar ${depth} dari ${fmt.thickness(targetCm / 100)}`,
    matched: "CO₂-nya sudah sama besar",
    co2SoFar: (now: string, target: string) => `CO₂ ${now} dari ${target}`,
    yearsPassed: (years: string) => `${years} berlalu`,
    yearsSoFar: (years: string, target: number) => `Baru ${years} dari ${fmt.years(target)}`,
  },
  stats: {
    burnt: "Terbakar",
    lost: "Penimbunan hilang",
    area: "Luas",
    carbon: "Karbon lepas",
    co2: "CO₂ lepas",
    people: "Setara emisi setahun",
    none: "—",
  },
  /** Penilaian jawaban babak "Hektare bukan ukurannya". */
  match: {
    idle: "Belum ada yang terbakar.",
    tooLittle: "Kotak jinggamu masih lebih kecil. Dalamkan kebakarannya.",
    tooMuch: "Kotak jinggamu sudah lebih besar. Kurangi kedalamannya sedikit.",
    tooWide: `Lahannya masih terlalu luas. Persempit sampai ${NARROW_AREA_HA} ha atau kurang.`,
    matched: "Sama besar, pada lahan yang luasnya tinggal separuh atau kurang.",
  },
  /**
   * Bagan babak 02: dua kotak yang menggantung dari garis permukaan. Lebar =
   * luas, tinggi = kedalaman, jadi besar kotak = CO₂ yang lepas.
   */
  compare: {
    news: `Berita: ${HEADLINE_FIRE.areaHa} ha × ${newsDepthCm} cm`,
    yours: "Kebakaranmu",
    yoursValue: (ha: number, cm: number) => `${f.number(ha)} ha × ${f.number(cm)} cm`,
    note: "Lebar = luas, tinggi = kedalaman. Makin besar kotaknya, makin banyak CO₂ yang lepas.",
  },
  /** Keterangan skala di panel kanan; batas pengatur dan sumbernya di dokumen acuan. */
  scaleNotes: [
    "Angka karbon dihitung untuk seluruh luas yang disetel, bukan untuk bongkahan ini",
    "Tiap m³ gambut kering menyimpan ± 55 kg karbon",
    `Pembanding: satu orang Indonesia melepas ± ${f.number(PERSON_T_CO2_PER_YEAR, { decimals: 1 })} t CO₂ setahun`,
  ],
  /** Teks tuntunan per babak; letak dan syaratnya di KARBON_GUIDE_RULES. Tidak ada angka baru. */
  guide: [
    [
      "Geser Kedalaman terbakar. Lihat gambutnya habis dari atas.",
      "Di sini yang hilang: karbon yang lepas dan umur gambut yang ikut terbakar. Teruskan sampai 50 cm.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      `Geser Luas terbakar ke kiri sampai ${NARROW_AREA_HA} ha atau kurang. Kotak jinggamu menyempit.`,
      "Sekarang dalamkan kebakarannya sampai kotak jingga sama besar dengan kotak berita.",
      "Lahan sempit yang terbakar dalam melepas CO₂ sebanyak lahan luas yang dangkal.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Jalankan waktu: pilih salah satu kecepatan.",
      "Gambut tumbuh lagi, tetapi sangat lambat. Tunggu sampai satu abad berlalu.",
      // Kalimat penutup modul.
      "Hutan di atasnya dapat ditanam ulang dalam beberapa dasawarsa. Gambut di bawahnya tidak. Modul selesai.",
    ],
  ],
};

export type KarbonDict = typeof karbon;
