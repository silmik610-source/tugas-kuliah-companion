import { useState } from "react";
import { Printer, Receipt } from "lucide-react";
import { KuitansiDialog } from "@/components/app/Kuitansi";
import { BarisInfo, Kosong, LencanaHadir, LencanaPersen, LencanaTagihan, Lencana } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { daftarTagihan, indikatorHadir, rekapPresensi } from "@/lib/sipaud/calc";
import { buatLaporanPerkembangan, cetakPdf } from "@/lib/sipaud/export";
import { hariIniISO, labelJenis, namaBulan, namaHari, rupiah, tgl, tglPendek } from "@/lib/sipaud/format";
import { useDB, usePengguna } from "@/lib/sipaud/store";
import { ASPEK, NILAI, type Nilai, type Perkembangan } from "@/lib/sipaud/types";

export function LencanaNilai({ nilai }: { nilai: Nilai }) {
  const w = nilai === "BSB" ? "sage" : nilai === "BSH" ? "cream" : nilai === "MB" ? "kuning" : "blush";
  return <Lencana warna={w}>{nilai}</Lencana>;
}

export function KartuPerkembangan({ c, aksi }: { c: Perkembangan; aksi?: React.ReactNode }) {
  return (
    <article className="rounded-2xl border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{c.periode}</p>
          <p className="text-xs text-muted-foreground">
            {tgl(c.tanggal)} · {c.guruNama}
          </p>
        </div>
        {aksi}
      </div>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {ASPEK.map((a) => (
          <div key={a.key} className="flex items-center justify-between gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm">
            <span className="min-w-0 truncate">{a.label}</span>
            <span title={NILAI.find((n) => n.kode === c.nilai[a.key])?.label}>
              <LencanaNilai nilai={c.nilai[a.key]} />
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm">
        <span className="font-semibold">Catatan guru: </span>
        {c.catatan || "-"}
      </p>
      <p className="mt-1 text-sm">
        <span className="font-semibold">Rekomendasi stimulasi: </span>
        {c.rekomendasi || "-"}
      </p>
    </article>
  );
}

export function SiswaProfil({
  siswaId,
  kontrol,
}: {
  siswaId: string;
  kontrol?: { tab: string; onTab: (t: string) => void };
}) {
  const db = useDB();
  const p = usePengguna();
  const [tabLokal, setTabLokal] = useState("profil");
  const [kuitansi, setKuitansi] = useState<string | null>(null);
  const s = db.siswa.find((x) => x.id === siswaId);
  if (!s) return <Kosong>Data siswa tidak ditemukan.</Kosong>;
  const kelas = db.kelas.find((k) => k.id === s.kelasId);
  const wali = db.guru.find((g) => g.id === kelas?.waliId);
  const lihatBayar = p.role !== "guru" || db.biaya.guruLihatPembayaran;
  const presensi = db.presensi.filter((x) => x.siswaId === s.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const rekap = rekapPresensi([s], db.presensi, { bulan: null, tahunAjaran: null })[0];
  const tagihan = daftarTagihan(db, hariIniISO())
    .filter((t) => t.siswaId === s.id)
    .sort((a, b) => b.tahun * 12 + b.bulan - (a.tahun * 12 + a.bulan));
  const idTagihan = new Map(tagihan.map((t) => [t.id, t]));
  const bayar = db.pembayaran.filter((x) => idTagihan.has(x.tagihanId)).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const kembang = db.perkembangan.filter((x) => x.siswaId === s.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const tab = kontrol?.tab ?? tabLokal;
  const tunggakan = tagihan.reduce((a, t) => a + t.sisa, 0);

  return (
    <>
      <Tabs value={tab} onValueChange={kontrol?.onTab ?? setTabLokal}>
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="profil">Profil</TabsTrigger>
          <TabsTrigger value="presensi">Riwayat Presensi</TabsTrigger>
          {lihatBayar && <TabsTrigger value="pembayaran">Tagihan & Pembayaran</TabsTrigger>}
          <TabsTrigger value="perkembangan">Perkembangan</TabsTrigger>
        </TabsList>

        <TabsContent value="profil" className="mt-4">
          <BarisInfo label="Nomor induk">{s.nis}</BarisInfo>
          <BarisInfo label="Nama lengkap">{s.nama}</BarisInfo>
          <BarisInfo label="Jenis kelamin">{s.jk === "L" ? "Laki-laki" : "Perempuan"}</BarisInfo>
          <BarisInfo label="Tempat, tanggal lahir">
            {s.tempatLahir}, {tgl(s.tanggalLahir)}
          </BarisInfo>
          <BarisInfo label="Kelompok">{kelas?.nama ?? "-"}</BarisInfo>
          <BarisInfo label="Wali kelas">{wali?.nama ?? "-"}</BarisInfo>
          <BarisInfo label="Tahun ajaran">{s.tahunAjaran}</BarisInfo>
          <BarisInfo label="Nama orang tua">{s.namaOrtu}</BarisInfo>
          <BarisInfo label="Nomor HP orang tua">{s.hpOrtu}</BarisInfo>
          <BarisInfo label="Alamat">{s.alamat}</BarisInfo>
        </TabsContent>

        <TabsContent value="presensi" className="mt-4 grid gap-3">
          {rekap && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-muted-foreground">Persentase kehadiran:</span>
              <LencanaPersen persen={rekap.persen} indikator={indikatorHadir(rekap.persen)} />
              <span className="text-muted-foreground">
                Hadir {rekap.hadir} · Izin {rekap.izin} · Sakit {rekap.sakit} · Alpa {rekap.alpa} dari {rekap.total} hari
                belajar
              </span>
            </div>
          )}
          {presensi.length === 0 ? (
            <Kosong>Belum ada catatan presensi.</Kosong>
          ) : (
            <div className="max-h-80 overflow-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Hari</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {presensi.map((x) => (
                    <TableRow key={x.id}>
                      <TableCell>{tglPendek(x.tanggal)}</TableCell>
                      <TableCell>{namaHari(x.tanggal)}</TableCell>
                      <TableCell>
                        <LencanaHadir status={x.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {lihatBayar && (
          <TabsContent value="pembayaran" className="mt-4 grid gap-4">
            <p className="text-sm">
              Total tunggakan:{" "}
              <span className={tunggakan > 0 ? "font-bold text-destructive" : "font-bold text-success"}>
                {rupiah(tunggakan)}
              </span>
            </p>
            <div className="max-h-72 overflow-auto rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Periode</TableHead>
                    <TableHead className="text-right">Tagihan</TableHead>
                    <TableHead className="text-right">Dibayar</TableHead>
                    <TableHead className="text-right">Sisa</TableHead>
                    <TableHead>Jatuh tempo</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tagihan.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>{labelJenis(t.jenis)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {namaBulan(t.bulan)} {t.tahun}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">{rupiah(t.nominal)}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{rupiah(t.dibayar)}</TableCell>
                      <TableCell className="text-right whitespace-nowrap">{rupiah(t.sisa)}</TableCell>
                      <TableCell className="whitespace-nowrap">{tglPendek(t.jatuhTempo)}</TableCell>
                      <TableCell>
                        <LencanaTagihan status={t.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div>
              <p className="mb-2 text-sm font-semibold">Riwayat pembayaran</p>
              {bayar.length === 0 ? (
                <Kosong>Belum ada pembayaran.</Kosong>
              ) : (
                <div className="max-h-72 overflow-auto rounded-xl border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tanggal</TableHead>
                        <TableHead>No. transaksi</TableHead>
                        <TableHead>Pembayaran</TableHead>
                        <TableHead className="text-right">Jumlah</TableHead>
                        <TableHead>Metode</TableHead>
                        <TableHead className="text-right">Kuitansi</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {bayar.map((x) => {
                        const t = idTagihan.get(x.tagihanId);
                        return (
                          <TableRow key={x.id}>
                            <TableCell className="whitespace-nowrap">{tglPendek(x.tanggal)}</TableCell>
                            <TableCell className="whitespace-nowrap">{x.no}</TableCell>
                            <TableCell className="whitespace-nowrap">
                              {t ? `${labelJenis(t.jenis)} ${namaBulan(t.bulan)} ${t.tahun}` : "-"}
                            </TableCell>
                            <TableCell className="text-right whitespace-nowrap">{rupiah(x.jumlah)}</TableCell>
                            <TableCell>{x.metode}</TableCell>
                            <TableCell className="text-right">
                              <Button size="sm" variant="outline" onClick={() => setKuitansi(x.id)}>
                                <Receipt /> Kuitansi
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TabsContent>
        )}

        <TabsContent value="perkembangan" className="mt-4 grid gap-3">
          {kembang.length === 0 ? (
            <Kosong>Belum ada catatan perkembangan.</Kosong>
          ) : (
            <>
              <div className="flex justify-end">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void buatLaporanPerkembangan({ nama: s.nama, nis: s.nis, kelas: kelas?.nama ?? "-" }, kembang).then(cetakPdf)
                  }
                >
                  <Printer /> Cetak laporan perkembangan
                </Button>
              </div>
              {kembang.map((c) => (
                <KartuPerkembangan key={c.id} c={c} />
              ))}
            </>
          )}
        </TabsContent>
      </Tabs>
      <KuitansiDialog pembayaranId={kuitansi} onTutup={() => setKuitansi(null)} />
    </>
  );
}
