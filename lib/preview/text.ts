// Penataan teks gambar pratinjau tautan. Dipisah dari previewImage.tsx agar
// bisa diuji tanpa memuat fon dan ImageResponse.

/**
 * Merekatkan dua kata terakhir dengan spasi tak terputus, supaya baris
 * terakhir tidak tinggal satu kata atau satu angka saja (mis. "8.").
 */
export function keepLastWordsTogether(text: string): string {
  return text.replace(/ (\S+)$/, "\u00a0$1");
}
