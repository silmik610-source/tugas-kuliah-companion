import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { BarisFilter, LencanaPersen, Panel, Pilih, TabelData, TombolEkspor } from "@/components/app/ui";
import { Input } from "@/components/ui/input";
import { wajibPeran } from "@/lib/sipaud/akses";
import { indikatorHadir, rekapPresensi } from "@/lib/sipaud/calc";
import { eksporLaporan } from "@/lib/sipaud/export";
import { BULAN, namaBulan } from "@/lib/sipaud/format";
import { siswaTerlihat, useDB, usePengguna } from "@/lib/sipaud/store";

export const Route = createFileRoute("/_authenticated/rekap-presensi")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Rekap Presensi — SIPAUD AL WAHID" }] }),
  component: HalamanRekap,
});

function HalamanRekap() {
  const db = useDB();
  const p = usePengguna();
  const [cari, setCari] = useState("");
  const [kelas, setKelas] = useState("");
  const [bulan, setBulan] = useState("");
  const [ta, setTa] = useState("");
  const namaKelas = new Map(db.kelas.map((k) => [k.id, k.nama]));
  const daftarTa = [...new Set(db.siswa.map((s) => s.tahunAjaran))].sort();
  const q = cari.trim().toLowerCase();
  const siswa = siswaTerlihat(db, p)
    .filter((s) => !q || s.nama.toLowerCase().includes(q))
    .filter((s) => !kelas || s.kelasId === kelas)
    .filter((s) => !ta || s.tahunAjaran === ta)
    .sort((a, b) => a.nis.localeCompare(b.nis));
  const baris = rekapPresensi(siswa, db.presensi, { bulan: bulan ? Number(bulan) : null, tahunAjaran: ta || null });
  const periode = `${bulan ? namaBulan(Number(bulan)) : "Semua bulan"} · ${ta ? `Tahun ajaran ${ta}` : "Semua tahun ajaran"}`;
  const ekspor = (aksi: "excel" | "pdf" | "cetak") =>
    void eksporLaporan(
      aksi,
      {
        judul: "Rekap Presensi Siswa",
        sub: `${kelas ? (namaKelas.get(kelas) ?? "") : "Semua kelompok"} · ${periode}`,
        kolom: ["NIS", "Nama Siswa", "Kelompok", "Hari Belajar", "Hadir", "Izin", "Sakit", "Alpa", "Kehadiran (%)"],
        baris: baris.map((r) => [r.siswa.nis, r.siswa.nama, namaKelas.get(r.siswa.kelasId) ?? "-", r.total, r.hadir, r.izin, r.sakit, r.alpa, r.persen]),
        ringkasan: ["Persentase kehadiran = (jumlah hadir / total hari belajar) × 100%"],
      },
      "Rekap-Presensi",
    );
  return (
    <Panel
      judul="Rekapitulasi kehadiran"
      ket={`${periode} · Persentase = (hadir ÷ total hari belajar) × 100%`}
      aksi={<TombolEkspor onExcel={() => ekspor("excel")} onPdf={() => ekspor("pdf")} onCetak={() => ekspor("cetak")} />}
    >
      <BarisFilter>
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari nama siswa…" aria-label="Cari nama siswa" value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
        <Pilih aria-label="Filter kelompok" value={kelas} onChange={(e) => setKelas(e.target.value)}>
          <option value="">Semua kelompok</option>
          {db.kelas
            .filter((k) => p.kelasIds.includes(k.id))
            .map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
        </Pilih>
        <Pilih aria-label="Filter bulan" value={bulan} onChange={(e) => setBulan(e.target.value)}>
          <option value="">Semua bulan</option>
          {BULAN.map((b, i) => (
            <option key={b} value={i + 1}>
              {b}
            </option>
          ))}
        </Pilih>
        <Pilih aria-label="Filter tahun ajaran" value={ta} onChange={(e) => setTa(e.target.value)}>
          <option value="">Semua tahun ajaran</option>
          {daftarTa.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Pilih>
      </BarisFilter>
      <div className="mb-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-full bg-success" /> Hijau: minimal 80%
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-full bg-warning" /> Kuning: 70–79%
        </span>
        <span className="flex items-center gap-1.5">
          <i className="size-2.5 rounded-full bg-destructive" /> Merah: di bawah 70%
        </span>
      </div>
      <TabelData
        baris={baris}
        kunci={(r) => r.siswa.id}
        kolom={[
          { judul: "NIS", sel: (r) => r.siswa.nis },
          { judul: "Nama siswa", sel: (r) => <span className="font-semibold">{r.siswa.nama}</span> },
          { judul: "Kelompok", sel: (r) => namaKelas.get(r.siswa.kelasId) ?? "-" },
          { judul: "Hari belajar", kanan: true, sel: (r) => r.total },
          { judul: "Hadir", kanan: true, sel: (r) => r.hadir },
          { judul: "Izin", kanan: true, sel: (r) => r.izin },
          { judul: "Sakit", kanan: true, sel: (r) => r.sakit },
          { judul: "Alpa", kanan: true, sel: (r) => r.alpa },
          {
            judul: "Kehadiran",
            kanan: true,
            sel: (r) => (r.total === 0 ? "-" : <LencanaPersen persen={r.persen} indikator={indikatorHadir(r.persen)} />),
          },
        ]}
      />
    </Panel>
  );
}
