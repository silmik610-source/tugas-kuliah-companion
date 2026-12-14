import { JENIS_BIAYA, type JenisBiaya } from "./types";

export const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export function rupiah(n: number): string {
  const s = Math.round(Math.abs(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${n < 0 ? "-" : ""}Rp ${s}`;
}
export function namaBulan(b: number): string {
  return BULAN[b - 1] ?? "-";
}
export function dua(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}
export function toISO(d: Date): string {
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}
export function hariIniISO(): string {
  return toISO(new Date());
}
export function dariISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1);
}
export function tgl(iso: string): string {
  if (!iso) return "-";
  const d = dariISO(iso);
  return `${d.getDate()} ${namaBulan(d.getMonth() + 1)} ${d.getFullYear()}`;
}
export function tglPendek(iso: string): string {
  if (!iso) return "-";
  const d = dariISO(iso);
  return `${d.getDate()} ${namaBulan(d.getMonth() + 1).slice(0, 3)} ${d.getFullYear()}`;
}
export function namaHari(iso: string): string {
  return HARI[dariISO(iso).getDay()] ?? "";
}
export function tahunAjaranDari(d: Date): string {
  const y = d.getFullYear();
  return d.getMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
}
export function labelJenis(j: JenisBiaya): string {
  return JENIS_BIAYA.find((x) => x.kode === j)?.label ?? j;
}
export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
export function inisial(nama: string): string {
  return nama
    .split(" ")
    .slice(0, 2)
    .map((k) => k.charAt(0).toUpperCase())
    .join("");
}

const SATUAN = [
  "",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "sebelas",
];
function sebut(n: number): string {
  if (n < 12) return SATUAN[n] ?? "";
  if (n < 20) return `${sebut(n - 10)} belas`;
  if (n < 100) return `${sebut(Math.floor(n / 10))} puluh ${sebut(n % 10)}`;
  if (n < 200) return `seratus ${sebut(n - 100)}`;
  if (n < 1000) return `${sebut(Math.floor(n / 100))} ratus ${sebut(n % 100)}`;
  if (n < 2000) return `seribu ${sebut(n - 1000)}`;
  if (n < 1_000_000) return `${sebut(Math.floor(n / 1000))} ribu ${sebut(n % 1000)}`;
  if (n < 1_000_000_000) return `${sebut(Math.floor(n / 1_000_000))} juta ${sebut(n % 1_000_000)}`;
  return `${sebut(Math.floor(n / 1_000_000_000))} miliar ${sebut(n % 1_000_000_000)}`;
}
export function terbilang(n: number): string {
  const t = sebut(Math.round(n)).replace(/\s+/g, " ").trim();
  if (!t) return "Nol rupiah";
  return `${t.charAt(0).toUpperCase()}${t.slice(1)} rupiah`;
}
