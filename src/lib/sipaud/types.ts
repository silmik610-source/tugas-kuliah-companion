export type Role = "admin" | "guru" | "orangtua";
export type JK = "L" | "P";
export type StatusHadir = "Hadir" | "Izin" | "Sakit" | "Alpa";
export type JenisBiaya = "spp" | "pendaftaran" | "seragam" | "kegiatan" | "perlengkapan" | "lainnya";
export type Metode = "Tunai" | "Transfer bank" | "QRIS" | "Lainnya";
export type Nilai = "BB" | "MB" | "BSH" | "BSB";
export type StatusTagihan = "Lunas" | "Belum lunas" | "Cicilan" | "Terlambat";

export const STATUS_HADIR: StatusHadir[] = ["Hadir", "Izin", "Sakit", "Alpa"];
export const METODE: Metode[] = ["Tunai", "Transfer bank", "QRIS", "Lainnya"];
export const NILAI: { kode: Nilai; label: string }[] = [
  { kode: "BB", label: "Belum Berkembang" },
  { kode: "MB", label: "Mulai Berkembang" },
  { kode: "BSH", label: "Berkembang Sesuai Harapan" },
  { kode: "BSB", label: "Berkembang Sangat Baik" },
];
export const JENIS_BIAYA: { kode: JenisBiaya; label: string }[] = [
  { kode: "spp", label: "SPP Bulanan" },
  { kode: "pendaftaran", label: "Uang Pendaftaran" },
  { kode: "seragam", label: "Uang Seragam" },
  { kode: "kegiatan", label: "Uang Kegiatan" },
  { kode: "perlengkapan", label: "Uang Perlengkapan" },
  { kode: "lainnya", label: "Biaya Lainnya" },
];
export const ASPEK = [
  { key: "agama", label: "Nilai Agama dan Budi Pekerti" },
  { key: "jatiDiri", label: "Jati Diri" },
  { key: "literasi", label: "Dasar-dasar Literasi dan STEAM" },
  { key: "sosial", label: "Sosial Emosional" },
  { key: "motorik", label: "Motorik" },
  { key: "bahasa", label: "Bahasa dan Komunikasi" },
  { key: "mandiri", label: "Kemandirian" },
] as const;
export type AspekKey = (typeof ASPEK)[number]["key"];
export const TEMA = [
  "Diriku",
  "Keluargaku",
  "Lingkunganku",
  "Binatang",
  "Tanaman",
  "Kendaraan",
  "Alam Semesta",
];
export const KATEGORI_AGENDA = [
  "Jadwal Pembelajaran",
  "Kegiatan Harian",
  "Kegiatan Mingguan",
  "Pertemuan Orang Tua",
  "Hari Libur",
  "Kegiatan Khusus",
  "Hari Besar",
];
export const KATEGORI_PENGUMUMAN = [
  "Kegiatan Sekolah",
  "Pembayaran SPP",
  "Jatuh Tempo",
  "Jadwal Libur",
  "Perlengkapan Sekolah",
  "Parenting",
  "Informasi Penting",
];

export interface Siswa {
  id: string;
  nis: string;
  nama: string;
  jk: JK;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hpOrtu: string;
  alamat: string;
  kelasId: string;
  tahunAjaran: string;
}
export interface Guru {
  id: string;
  kode: string;
  nama: string;
  nip: string;
  jabatan: string;
  pendidikan: string;
  hp: string;
  email: string;
  kelasId: string;
  status: string;
}
export interface Kelas {
  id: string;
  nama: string;
  waliId: string;
  tahunAjaran: string;
  jadwal: string;
  ruang: string;
}
export interface Presensi {
  id: string;
  siswaId: string;
  tanggal: string;
  status: StatusHadir;
}
export interface Kegiatan {
  id: string;
  tanggal: string;
  kelasId: string;
  tema: string;
  subtema: string;
  tujuan: string;
  pembukaan: string;
  inti: string;
  penutup: string;
  guruId: string;
  catatan: string;
}
export interface Perkembangan {
  id: string;
  siswaId: string;
  tanggal: string;
  periode: string;
  nilai: Record<AspekKey, Nilai>;
  catatan: string;
  rekomendasi: string;
  guruNama: string;
}
export interface Keringanan {
  siswaId: string;
  nominal: number;
  keterangan: string;
}
export interface Biaya {
  spp: number;
  pendaftaran: number;
  seragam: number;
  kegiatan: number;
  perlengkapan: number;
  lainnya: number;
  tanggalJatuhTempo: number;
  tahunAjaran: string;
  guruLihatPembayaran: boolean;
  keringanan: Keringanan[];
}
export interface Tagihan {
  id: string;
  siswaId: string;
  jenis: JenisBiaya;
  bulan: number;
  tahun: number;
  nominal: number;
  jatuhTempo: string;
  keterangan: string;
}
export interface Pembayaran {
  id: string;
  no: string;
  tagihanId: string;
  jumlah: number;
  tanggal: string;
  metode: Metode;
  petugas: string;
  keterangan: string;
}
export interface Agenda {
  id: string;
  judul: string;
  tanggal: string;
  kategori: string;
  deskripsi: string;
}
export interface Pengumuman {
  id: string;
  judul: string;
  isi: string;
  kategori: string;
  tanggal: string;
  penulis: string;
  penulisRole: Role;
}
export interface DB {
  versi: number;
  siswa: Siswa[];
  guru: Guru[];
  kelas: Kelas[];
  presensi: Presensi[];
  kegiatan: Kegiatan[];
  perkembangan: Perkembangan[];
  biaya: Biaya;
  tagihan: Tagihan[];
  pembayaran: Pembayaran[];
  agenda: Agenda[];
  pengumuman: Pengumuman[];
}
export interface Sesi {
  role: Role;
  email: string;
}
