import { Download, Printer } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buatKuitansi, cetakPdf, unduhPdf, type DataKuitansi } from "@/lib/sipaud/export";
import { labelJenis, namaBulan, rupiah, terbilang, tgl } from "@/lib/sipaud/format";
import { useDB } from "@/lib/sipaud/store";
import type { DB } from "@/lib/sipaud/types";

export function dataKuitansi(db: DB, pembayaranId: string): DataKuitansi | null {
  const idx = db.pembayaran.findIndex((p) => p.id === pembayaranId);
  const p = db.pembayaran[idx];
  if (!p) return null;
  const t = db.tagihan.find((x) => x.id === p.tagihanId);
  if (!t) return null;
  const s = db.siswa.find((x) => x.id === t.siswaId);
  const dibayar = db.pembayaran
    .slice(0, idx + 1)
    .filter((x) => x.tagihanId === t.id)
    .reduce((a, x) => a + x.jumlah, 0);
  return {
    no: p.no,
    siswaNama: s?.nama ?? "-",
    nis: s?.nis ?? "-",
    kelasNama: db.kelas.find((k) => k.id === s?.kelasId)?.nama ?? "-",
    jenis: t.jenis,
    bulan: t.bulan,
    tahun: t.tahun,
    jumlah: p.jumlah,
    tanggal: p.tanggal,
    metode: p.metode,
    petugas: p.petugas,
    keterangan: p.keterangan,
    nominalTagihan: t.nominal,
    sisa: Math.max(0, t.nominal - dibayar),
  };
}

export async function unduhKuitansi(k: DataKuitansi) {
  unduhPdf(await buatKuitansi(k), `Kuitansi-${k.no}`);
}

export function KuitansiDialog({ pembayaranId, onTutup }: { pembayaranId: string | null; onTutup: () => void }) {
  const db = useDB();
  const k = pembayaranId ? dataKuitansi(db, pembayaranId) : null;
  const baris: [string, string][] = k
    ? [
        ["Nama siswa", k.siswaNama],
        ["Nomor induk", k.nis],
        ["Kelompok", k.kelasNama],
        ["Jenis pembayaran", labelJenis(k.jenis)],
        ["Periode", `${namaBulan(k.bulan)} ${k.tahun}`],
        ["Tanggal bayar", tgl(k.tanggal)],
        ["Metode", k.metode],
        ["Petugas penerima", k.petugas],
        ["Keterangan", k.keterangan || "-"],
      ]
    : [];
  return (
    <Dialog open={k !== null} onOpenChange={(b) => !b && onTutup()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Kuitansi Pembayaran</DialogTitle>
          <DialogDescription>Bukti pembayaran yang dicatat administrasi sekolah.</DialogDescription>
        </DialogHeader>
        {k && (
          <>
            <div className="rounded-2xl border-2 border-primary/40 bg-card p-4" data-testid="kuitansi">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div className="flex items-center gap-3">
                  <Logo className="size-11" />
                  <div className="leading-tight">
                    <p className="font-display text-base font-semibold">PAUD AL WAHID</p>
                    <p className="text-[11px] text-muted-foreground">Administrasi Keuangan</p>
                  </div>
                </div>
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold tracking-wide">KUITANSI</p>
                  <p className="text-xs text-muted-foreground">No. {k.no}</p>
                </div>
              </div>
              <dl className="grid gap-x-4 gap-y-1 py-3 text-sm sm:grid-cols-2">
                {baris.map(([a, b]) => (
                  <div key={a} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-1">
                    <dt className="text-muted-foreground">{a}</dt>
                    <dd className="font-medium break-words">{b}</dd>
                  </div>
                ))}
              </dl>
              <div className="rounded-xl bg-accent p-3">
                <p className="text-xs text-muted-foreground">Jumlah dibayar</p>
                <p className="font-display text-2xl font-semibold">{rupiah(k.jumlah)}</p>
                <p className="text-xs italic">{terbilang(k.jumlah)}</p>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Tagihan {rupiah(k.nominalTagihan)} · Sisa {k.sisa <= 0 ? "Rp 0 (Lunas)" : rupiah(k.sisa)}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={() => void buatKuitansi(k).then(cetakPdf)}>
                <Printer /> Cetak
              </Button>
              <Button onClick={() => void unduhKuitansi(k)}>
                <Download /> Unduh PDF
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
