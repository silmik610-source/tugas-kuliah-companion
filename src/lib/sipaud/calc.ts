// Aturan hitung SIPAUD: fungsi murni tanpa akses penyimpanan, supaya bisa diuji.
import { uid } from "./format";
import type {
  DB,
  JenisBiaya,
  Metode,
  Pembayaran,
  Presensi,
  Siswa,
  StatusHadir,
  StatusTagihan,
  Tagihan,
} from "./types";

export function statusTagihan(
  nominal: number,
  dibayar: number,
  jatuhTempo: string,
  hariIni: string,
): StatusTagihan {
  if (dibayar >= nominal) return "Lunas";
  if (dibayar > 0) return "Cicilan";
  return hariIni > jatuhTempo ? "Terlambat" : "Belum lunas";
}

export function persenHadir(hadir: number, totalHari: number): number {
  if (totalHari <= 0) return 0;
  return Math.round((hadir / totalHari) * 1000) / 10;
}

export type Indikator = "hijau" | "kuning" | "merah";
export function indikatorHadir(persen: number): Indikator {
  if (persen >= 80) return "hijau";
  if (persen >= 70) return "kuning";
  return "merah";
}

export interface RekapBaris {
  siswa: Siswa;
  total: number;
  hadir: number;
  izin: number;
  sakit: number;
  alpa: number;
  persen: number;
}
export interface FilterPeriode {
  bulan: number | null;
  tahunAjaran: string | null;
}
export function dalamPeriode(tanggal: string, f: FilterPeriode): boolean {
  if (f.bulan !== null && Number(tanggal.slice(5, 7)) !== f.bulan) return false;
  if (f.tahunAjaran) {
    const [a, b] = f.tahunAjaran.split("/");
    if (tanggal < `${a}-07-01` || tanggal > `${b}-06-30`) return false;
  }
  return true;
}
export function rekapPresensi(
  siswa: Siswa[],
  presensi: Presensi[],
  f: FilterPeriode,
): RekapBaris[] {
  const peta = new Map<string, Record<StatusHadir, number>>();
  for (const p of presensi) {
    if (!dalamPeriode(p.tanggal, f)) continue;
    const r = peta.get(p.siswaId) ?? { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0 };
    r[p.status] += 1;
    peta.set(p.siswaId, r);
  }
  return siswa.map((s) => {
    const r = peta.get(s.id) ?? { Hadir: 0, Izin: 0, Sakit: 0, Alpa: 0 };
    const total = r.Hadir + r.Izin + r.Sakit + r.Alpa;
    return {
      siswa: s,
      total,
      hadir: r.Hadir,
      izin: r.Izin,
      sakit: r.Sakit,
      alpa: r.Alpa,
      persen: persenHadir(r.Hadir, total),
    };
  });
}

export interface TagihanLengkap extends Tagihan {
  siswaNama: string;
  nis: string;
  kelasId: string;
  kelasNama: string;
  dibayar: number;
  sisa: number;
  status: StatusTagihan;
}
export function daftarTagihan(db: DB, hariIni: string): TagihanLengkap[] {
  const bayar = new Map<string, number>();
  for (const p of db.pembayaran) bayar.set(p.tagihanId, (bayar.get(p.tagihanId) ?? 0) + p.jumlah);
  const siswa = new Map(db.siswa.map((s) => [s.id, s]));
  const kelas = new Map(db.kelas.map((k) => [k.id, k]));
  return db.tagihan.map((t) => {
    const s = siswa.get(t.siswaId);
    const dibayar = bayar.get(t.id) ?? 0;
    return {
      ...t,
      siswaNama: s?.nama ?? "(siswa dihapus)",
      nis: s?.nis ?? "-",
      kelasId: s?.kelasId ?? "",
      kelasNama: kelas.get(s?.kelasId ?? "")?.nama ?? "-",
      dibayar,
      sisa: Math.max(0, t.nominal - dibayar),
      status: statusTagihan(t.nominal, dibayar, t.jatuhTempo, hariIni),
    };
  });
}

export function nominalBiaya(db: DB, jenis: JenisBiaya, siswaId: string): number {
  const dasar = db.biaya[jenis];
  if (jenis !== "spp") return dasar;
  const potongan = db.biaya.keringanan
    .filter((k) => k.siswaId === siswaId)
    .reduce((a, k) => a + k.nominal, 0);
  return Math.max(0, dasar - potongan);
}

export function jatuhTempoBulan(tanggal: number, bulan: number, tahun: number): string {
  const akhir = new Date(tahun, bulan, 0).getDate();
  const d = Math.min(Math.max(1, tanggal), akhir);
  return `${tahun}-${bulan < 10 ? "0" : ""}${bulan}-${d < 10 ? "0" : ""}${d}`;
}

export function adaTagihanSama(
  db: DB,
  t: Pick<Tagihan, "siswaId" | "jenis" | "bulan" | "tahun">,
  kecualiId?: string,
): boolean {
  return db.tagihan.some(
    (x) =>
      x.id !== kecualiId &&
      x.siswaId === t.siswaId &&
      x.jenis === t.jenis &&
      x.bulan === t.bulan &&
      x.tahun === t.tahun,
  );
}

/** Membuat tagihan SPP satu bulan untuk semua siswa, tanpa menggandakan yang sudah ada. */
export function buatTagihanSpp(
  db: DB,
  bulan: number,
  tahun: number,
): { db: DB; dibuat: number; dilewati: number } {
  const baru: Tagihan[] = [];
  let dilewati = 0;
  for (const s of db.siswa) {
    if (adaTagihanSama(db, { siswaId: s.id, jenis: "spp", bulan, tahun })) {
      dilewati += 1;
      continue;
    }
    baru.push({
      id: uid(),
      siswaId: s.id,
      jenis: "spp",
      bulan,
      tahun,
      nominal: nominalBiaya(db, "spp", s.id),
      jatuhTempo: jatuhTempoBulan(db.biaya.tanggalJatuhTempo, bulan, tahun),
      keterangan: "",
    });
  }
  return { db: { ...db, tagihan: [...db.tagihan, ...baru] }, dibuat: baru.length, dilewati };
}

export function nomorTransaksi(pembayaran: Pembayaran[], tanggal: string): string {
  const awalan = `TRX-${tanggal.replaceAll("-", "")}-`;
  let n = pembayaran.filter((p) => p.no.startsWith(awalan)).length + 1;
  let no = `${awalan}${String(n).padStart(3, "0")}`;
  while (pembayaran.some((p) => p.no === no)) {
    n += 1;
    no = `${awalan}${String(n).padStart(3, "0")}`;
  }
  return no;
}

export interface InputBayar {
  tagihanId: string;
  jumlah: number;
  tanggal: string;
  metode: Metode;
  petugas: string;
  keterangan: string;
  paksa: boolean;
}
export type HasilBayar =
  | { ok: true; db: DB; pembayaran: Pembayaran }
  | { ok: false; pesan: string; duplikat: boolean };

/** Mencatat satu pembayaran. Menolak jumlah yang salah dan transaksi kembar yang tidak disengaja. */
export function catatPembayaran(db: DB, input: InputBayar): HasilBayar {
  const t = db.tagihan.find((x) => x.id === input.tagihanId);
  if (!t) return { ok: false, pesan: "Tagihan tidak ditemukan.", duplikat: false };
  const lalu = db.pembayaran.filter((p) => p.tagihanId === t.id);
  const dibayar = lalu.reduce((a, p) => a + p.jumlah, 0);
  const sisa = t.nominal - dibayar;
  if (sisa <= 0) return { ok: false, pesan: "Tagihan ini sudah lunas.", duplikat: false };
  if (!Number.isFinite(input.jumlah) || input.jumlah <= 0)
    return { ok: false, pesan: "Jumlah pembayaran harus lebih dari nol.", duplikat: false };
  if (input.jumlah > sisa)
    return {
      ok: false,
      pesan: "Jumlah pembayaran melebihi sisa tagihan.",
      duplikat: false,
    };
  if (
    !input.paksa &&
    lalu.some((p) => p.tanggal === input.tanggal && p.jumlah === input.jumlah)
  )
    return {
      ok: false,
      pesan: "Pembayaran dengan jumlah dan tanggal yang sama sudah tercatat untuk tagihan ini.",
      duplikat: true,
    };
  const pembayaran: Pembayaran = {
    id: uid(),
    no: nomorTransaksi(db.pembayaran, input.tanggal),
    tagihanId: t.id,
    jumlah: Math.round(input.jumlah),
    tanggal: input.tanggal,
    metode: input.metode,
    petugas: input.petugas,
    keterangan: input.keterangan,
  };
  return { ok: true, db: { ...db, pembayaran: [...db.pembayaran, pembayaran] }, pembayaran };
}

/** Menyimpan presensi satu kelas pada satu tanggal; satu siswa hanya punya satu catatan per tanggal. */
export function simpanPresensi(
  db: DB,
  tanggal: string,
  isi: Record<string, StatusHadir>,
): { db: DB; baru: number; diperbarui: number } {
  let baru = 0;
  let diperbarui = 0;
  const sisa: Presensi[] = [];
  for (const p of db.presensi) {
    if (p.tanggal === tanggal && isi[p.siswaId] !== undefined) continue;
    sisa.push(p);
  }
  const lama = new Set(
    db.presensi.filter((p) => p.tanggal === tanggal).map((p) => p.siswaId),
  );
  const tambahan: Presensi[] = [];
  for (const [siswaId, status] of Object.entries(isi)) {
    if (lama.has(siswaId)) diperbarui += 1;
    else baru += 1;
    tambahan.push({ id: uid(), siswaId, tanggal, status });
  }
  return { db: { ...db, presensi: [...sisa, ...tambahan] }, baru, diperbarui };
}
