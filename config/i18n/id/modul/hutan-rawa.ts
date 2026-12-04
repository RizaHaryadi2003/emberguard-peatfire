// Kamus Modul 03 — Hutan Rawa Gambut, Bahasa Indonesia (bahasa sumber).
// Angka, batas zona, dan aturan tuntunan ada di config/modul/hutan-rawa.ts;
// sumber setiap angka di docs/md/acuan-modul/acuan-modul-hutan-rawa.md.

import { formatterFor } from "@/lib/i18n/format";

const f = formatterFor("id");

export const hutanRawa = {
  hook: {
    setup: "Dari luar, hutan rawa gambut tampak seperti hutan yang sama di mana-mana.",
    question: "Benarkah begitu?",
    cta: "Masuk ke hutan",
    scrollHint: "atau gulir ke bawah",
  },
  acts: [
    {
      number: "01",
      title: "Berjalan ke tengah kubah",
      body: "Gambut di hutan rawa tidak rata. Ia menumpuk paling tebal di tengah, seperti kubah, dan menipis ke arah sungai. Hutan di atasnya ikut berubah.",
      task: "Geser Langkah dari tepi sungai sampai ke puncak kubah gambut.",
      observe: "Makin ke tengah, gambutnya makin tebal dan hutannya berganti tiga kali. Bentuk hutan mengikuti tanah di bawahnya.",
      term: {
        word: "Kubah gambut",
        meaning: "gambut yang menumpuk paling tebal di tengah dan menipis ke tepinya, sehingga permukaannya melengkung seperti kubah.",
      },
      hint: "Berjalanlah sampai puncak kubah.",
      fact: { value: "45 m", caption: "Tinggi pohon tertinggi di hutan puncak kubah Sebangau, di atas gambut setebal 10–13 m" },
    },
    {
      number: "02",
      title: "Hidup dari hujan",
      body: "Air sungai membawa lumpur dan hara, tetapi hanya membasahi tepi hutan. Bagian tengah kubah lebih tinggi daripada jangkauan banjir sungai.",
      task: "Coba Banjir sungai, lalu coba Hujan. Perhatikan bagian hutan mana yang dicapai masing-masing.",
      observe:
        "Sungai hanya mencapai tepinya. Hutan di atas kubah hanya diberi makan hujan dan debu, karena itu kanopinya umumnya lebih rendah daripada hutan di tanah mineral. Hutan tiang rendah bahkan hanya 12–15 m.",
      term: { word: "Ombrogen", meaning: "mendapat air dan hara hanya dari hujan dan debu, tidak dari sungai atau tanah di bawahnya." },
      hint: "Coba kedua sumber air.",
      fact: { value: "15–25 m", caption: "Tinggi kanopi hutan rawa gambut, lebih rendah daripada hutan di tanah mineral, karena haranya hanya dari hujan" },
    },
    {
      number: "03",
      title: "Rumah bagi siapa",
      body: "Hutan rawa gambut bukan hutan yang kosong. Peneliti mencatat penghuninya di Sebangau sejak 1993.",
      task: "Tekan ketiga jenis hutan pada penampang untuk melihat siapa yang tinggal di sana.",
      observe:
        "Hutan tinggi di puncak kubah paling kaya jenis dan paling banyak dihuni orangutan dan owa. Semuanya berdiri di atas gambut yang hanya bertahan selama basah.",
      term: { word: "Terancam punah", meaning: "jenis yang jumlahnya di alam terus berkurang dan berisiko hilang sama sekali." },
      hint: "Buka ketiga jenis hutan.",
      fact: { value: "46 jenis", caption: "Satwa dan tumbuhan terancam punah secara global yang tercatat di hutan rawa gambut Sebangau" },
    },
  ],
  /** Jenis hutan dari tepi ke tengah kubah (FOREST_ZONES). */
  zones: {
    campuran: {
      name: "Hutan rawa campuran",
      /** Nama pendek untuk layar ponsel dan chip di bawah penampang. */
      short: "Campuran",
      peat: "paling dangkal",
      canopy: "15–25 m",
      richness: "sedang",
      apes: "sedang",
      note: "Paling dekat tepi hutan, banyak pohon kayu dagang, dan karena itu paling banyak ditebang.",
    },
    tiang: {
      name: "Hutan tiang rendah",
      short: "Tiang rendah",
      peat: "6–10 m",
      canopy: "12–15 m",
      richness: "rendah",
      apes: "rendah",
      note: "Pohonnya kecil-kecil dan jenisnya sedikit; hampir tidak ada kayu dagang, jadi jarang ditebang.",
    },
    tinggi: {
      name: "Hutan tinggi pedalaman",
      short: "Hutan tinggi",
      peat: "10–13 m",
      canopy: "sampai 45 m",
      richness: "tinggi",
      apes: "tinggi",
      note: "Di puncak kubah: pohon paling tinggi, jenis paling banyak, orangutan dan owa paling padat.",
    },
  },
  /** Nama kelompok penghuni Sebangau (SEBANGAU_SPECIES). */
  species: {
    trees: "jenis pohon",
    birds: "jenis burung",
    mammals: "jenis mamalia",
    fish: "jenis ikan",
    reptiles: "jenis reptil",
    amphibians: "jenis amfibi",
  },
  /** Nama satwa dan pohon, menurut nama ilmiahnya (APE_PHOTOS, SEBANGAU_THREATENED). */
  names: {
    "Pongo pygmaeus wurmbii": "Orangutan Kalimantan",
    "Hylobates albibarbis": "Owa janggut-putih",
    "Nasalis larvatus": "Bekantan",
    "Shorea balangeran": "Balangeran",
    "Shorea teysmanniana": "Meranti semut",
    "Gonystylus bancanus": "Ramin",
  },
  /** Keterangan pemotret, wajib tampil menurut lisensinya. */
  photoCredits: {
    orangutan: "Foto: Mankdhay rahman, TN Sebangau · CC BY-SA 4.0",
    owa: "Foto: Svetlana Tsarakhova · CC0",
  },
  /** Arti singkat status IUCN untuk pembaca. */
  iucn: { CR: "kritis", EN: "genting", VU: "rentan" },
  text: {
    stepLabel: "Langkah",
    fromRiver: (km: number) => `${f.unit(km, "km", { decimals: 1, fixed: true })} dari tepi hutan`,
    peatHere: "Gambut di bawah kakimu",
    underFoot: "Di bawah kakimu",
    waterSource: "Sumber air",
    peatRange: (zone: string) => `Di jenis hutan ini: ${zone} · puncak kubah ± 13 m`,
    canopy: "Tinggi kanopi",
    flood: "Banjir sungai",
    rain: "Hujan",
    floodNote: "Air sungai berhenti di tepi hutan. Kubah di belakangnya lebih tinggi daripada jangkauannya.",
    rainNote: "Hujan turun di seluruh kubah. Bagi hutan di tengah, inilah satu-satunya sumber air dan hara.",
    pickWater: "Tekan salah satu sumber air.",
    richness: "Kekayaan jenis",
    apes: "Orangutan dan owa",
    apesShort: "Kera",
    totals: "Tercatat di Sebangau sejak 1993",
    scaleNote: "Tinggi pohon, tebal gambut, dan orang dalam meter sungguhan. Jarak mendatar dimampatkan: 14 km dari sungai ke puncak kubah.",
    you: "kamu",
    /** Tebal gambut di bawah kaki pejalan; angka dibulatkan dari kurva kubah. */
    gauge: (m: number) => `gambut ± ${f.number(m)} m`,
    floodCarry: "air sungai: lumpur dan hara",
    floodLimit: "batas banjir sungai",
    rainSoak: "hujan meresap ke seluruh kubah",
    peatLabel: "gambut",
    mineralLabel: "tanah mineral",
    apesNote: "Penghuni di bawah ini tercatat di hutan rawa gambut Sebangau secara keseluruhan, bukan per jenis hutan.",
    threatened: "Penghuni yang terancam punah",
    animals: "Satwa endemik Kalimantan",
    plants: "Pohon yang terancam",
    pickZone: "Tekan salah satu jenis hutan di bawah penampang.",
    zoneAside: "Tekan jenis hutan di bawah penampang. Rinciannya muncul di kanan.",
    noWebgl: "Peramban Anda tidak mendukung WebGL, jadi diorama hutan tidak dapat ditampilkan.",
    progress: {
      /** Sumber air yang sudah dicoba di babak 02. */
      tried: (flood: boolean, rain: boolean) =>
        flood || rain ? `${f.list([flood && "banjir sungai", rain && "hujan"].filter((x): x is string => Boolean(x)))} dicoba` : "belum ada dicoba",
      zones: (n: number, total: number) => `${f.number(n)} dari ${f.number(total)} jenis hutan dibuka`,
    },
    source: "Husson dkk., 2018; Page dkk., 1999",
  },
  /** Teks tuntunan per babak; letak dan syaratnya di HUTAN_GUIDE_RULES. Hanya mengulang isi babak. */
  guide: [
    [
      "Mulai di tepi sungai. Geser Langkah untuk berjalan masuk ke hutan.",
      "Ini tebal gambut di bawah kakimu. Perhatikan angkanya bertambah saat kamu berjalan.",
      "Lihat hutannya: di sini pohonnya kecil-kecil. Terus berjalan sampai puncak kubah.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan Banjir sungai, lalu lihat sampai mana air sungai masuk.",
      "Air sungai berhenti di tepi hutan. Kubah di belakangnya lebih tinggi daripada jangkauannya.",
      "Sekarang tekan Hujan.",
      "Hujan turun di seluruh kubah. Bagi hutan di tengah, hanya hujan yang membawa air dan hara.",
      "Tugas selesai. Lanjut ke babak berikutnya.",
    ],
    [
      "Tekan satu jenis hutan di bawah penampang.",
      "Di sini penghuninya: seberapa kaya jenisnya, dan seberapa banyak orangutan dan owa.",
      "Buka jenis hutan lainnya dan bandingkan penghuninya.",
      "Modul selesai. Lanjut ke modul berikutnya.",
    ],
  ],
};

export type HutanRawaDict = typeof hutanRawa;
