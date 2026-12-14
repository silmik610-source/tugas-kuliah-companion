import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CheckCheck, History, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { Bidang, Kosong, Panel, Pilih, TabelData } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { wajibPeran } from "@/lib/sipaud/akses";
import { simpanPresensi } from "@/lib/sipaud/calc";
import { hariIniISO, namaHari, tgl, tglPendek } from "@/lib/sipaud/format";
import { getDB, setDB, useDB, usePengguna } from "@/lib/sipaud/store";
import { STATUS_HADIR, type StatusHadir } from "@/lib/sipaud/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/presensi")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Presensi Siswa — SIPAUD AL WAHID" }] }),
  component: HalamanPresensi,
});

const WARNA: Record<StatusHadir, string> = {
  Hadir: "bg-primary text-primary-foreground border-primary",
  Izin: "bg-blush text-blush-foreground border-blush",
  Sakit: "bg-warning text-primary-foreground border-warning",
  Alpa: "bg-destructive text-destructive-foreground border-destructive",
};

function HalamanPresensi() {
  const db = useDB();
  const p = usePengguna();
  const kelasBoleh = db.kelas.filter((k) => p.kelasIds.includes(k.id));
  const [kelasId, setKelasId] = useState(kelasBoleh[0]?.id ?? "");
  const [tanggal, setTanggal] = useState(hariIniISO());
  const [isi, setIsi] = useState<Record<string, StatusHadir>>({});
  const [riwayat, setRiwayat] = useState(false);

  const siswa = db.siswa.filter((s) => s.kelasId === kelasId).sort((a, b) => a.nama.localeCompare(b.nama));
  const idSiswa = siswa.map((s) => s.id).join(",");
  const setId = new Set(siswa.map((s) => s.id));
  const tersimpan = db.presensi.filter((x) => x.tanggal === tanggal && setId.has(x.siswaId));
  const sudahAda = tersimpan.length > 0;

  const muat = () => {
    const d = getDB();
    const ids = new Set(idSiswa.split(","));
    const awal: Record<string, StatusHadir> = {};
    for (const x of d.presensi) if (x.tanggal === tanggal && ids.has(x.siswaId)) awal[x.siswaId] = x.status;
    setIsi(awal);
  };
  useEffect(muat, [kelasId, tanggal, idSiswa]); // eslint-disable-line react-hooks/exhaustive-deps

  const simpan = () => {
    if (!p.kelasIds.includes(kelasId)) return toast.error("Anda hanya dapat mengisi presensi kelas yang diampu.");
    if (!tanggal) return toast.error("Tanggal wajib dipilih.");
    if (tanggal > hariIniISO()) return toast.error("Presensi tidak dapat diisi untuk tanggal yang akan datang.");
    const kurang = siswa.filter((s) => !isi[s.id]);
    if (kurang.length > 0) return toast.error(`${kurang.length} siswa belum diisi status kehadirannya.`);
    const data: Record<string, StatusHadir> = {};
    for (const s of siswa) {
      const st = isi[s.id];
      if (st) data[s.id] = st;
    }
    const hasil = simpanPresensi(getDB(), tanggal, data);
    setDB(hasil.db);
    toast.success(
      hasil.diperbarui > 0
        ? `Presensi ${tglPendek(tanggal)} diperbarui (${hasil.diperbarui} catatan lama diganti, tidak digandakan).`
        : `Presensi ${tglPendek(tanggal)} tersimpan untuk ${hasil.baru} siswa.`,
    );
  };

  const tanggalKelas = [...new Set(db.presensi.filter((x) => setId.has(x.siswaId)).map((x) => x.tanggal))].sort().reverse();
  const hitung = (st: StatusHadir) => Object.values(isi).filter((x) => x === st).length;

  if (kelasBoleh.length === 0) return <Panel judul="Presensi harian"><Kosong>Anda belum memiliki kelas yang diampu.</Kosong></Panel>;

  return (
    <>
      <Panel judul="Presensi harian" ket="Pilih kelompok dan tanggal, lalu isi status kehadiran setiap anak">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_minmax(0,12rem)_1fr]">
          <Bidang label="Kelompok kelas" htmlFor="kelas">
            <Pilih id="kelas" value={kelasId} onChange={(e) => setKelasId(e.target.value)}>
              {kelasBoleh.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <Bidang label="Tanggal" htmlFor="tanggal">
            <Input id="tanggal" type="date" max={hariIniISO()} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </Bidang>
          <div className="flex flex-wrap items-end gap-2 sm:justify-end">
            <Button variant="outline" onClick={() => setIsi(Object.fromEntries(siswa.map((s) => [s.id, "Hadir" as StatusHadir])))}>
              <CheckCheck /> Tandai semua hadir
            </Button>
            <Button variant="outline" onClick={() => setIsi({})}>
              <RotateCcw /> Reset pengisian
            </Button>
            <Button variant="outline" onClick={() => setRiwayat((x) => !x)}>
              <History /> Lihat riwayat presensi
            </Button>
          </div>
        </div>

        <p className={cn("mt-4 rounded-xl px-3 py-2 text-sm", sudahAda ? "bg-warning/15 text-warning" : "bg-accent text-accent-foreground")}>
          {namaHari(tanggal)}, {tgl(tanggal)} ·{" "}
          {sudahAda
            ? "Presensi tanggal ini sudah tersimpan. Menyimpan lagi akan memperbarui catatan yang ada, bukan menambah catatan ganda."
            : "Presensi tanggal ini belum diisi."}
        </p>

        <ul className="mt-3 divide-y rounded-xl border">
          {siswa.map((s, i) => (
            <li key={s.id} data-testid={`baris-${s.nis}`} className="grid items-center gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {i + 1}. {s.nama}
                </p>
                <p className="text-xs text-muted-foreground">NIS {s.nis}</p>
              </div>
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label={`Status ${s.nama}`}>
                {STATUS_HADIR.map((st) => {
                  const aktif = isi[s.id] === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      aria-pressed={aktif}
                      onClick={() => setIsi((x) => ({ ...x, [s.id]: st }))}
                      className={cn(
                        "h-9 min-w-16 cursor-pointer rounded-lg border px-2 text-xs font-semibold transition-colors",
                        aktif ? WARNA[st] : "bg-card text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
          {siswa.length === 0 && <Kosong>Belum ada siswa di kelas ini.</Kosong>}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground" data-testid="ringkasan-isi">
            Hadir {hitung("Hadir")} · Izin {hitung("Izin")} · Sakit {hitung("Sakit")} · Alpa {hitung("Alpa")} · Belum diisi{" "}
            {siswa.length - Object.keys(isi).filter((k) => setId.has(k)).length}
          </p>
          <Button onClick={simpan} disabled={siswa.length === 0}>
            <Save /> Simpan presensi
          </Button>
        </div>
      </Panel>

      {riwayat && (
        <Panel
          judul="Riwayat presensi kelas"
          ket="Klik tanggal untuk membuka dan memperbaiki presensinya"
          aksi={
            <Button asChild size="sm" variant="outline">
              <Link to="/rekap-presensi">Buka rekap presensi</Link>
            </Button>
          }
        >
          <TabelData
            baris={tanggalKelas}
            kunci={(t) => t}
            kosong="Belum ada riwayat presensi."
            kolom={[
              {
                judul: "Tanggal",
                sel: (t) => (
                  <button type="button" className="cursor-pointer font-semibold text-primary underline-offset-2 hover:underline" onClick={() => setTanggal(t)}>
                    {namaHari(t)}, {tglPendek(t)}
                  </button>
                ),
              },
              ...STATUS_HADIR.map((st) => ({
                judul: st,
                kanan: true,
                sel: (t: string) => db.presensi.filter((x) => x.tanggal === t && x.status === st && setId.has(x.siswaId)).length,
              })),
            ]}
          />
        </Panel>
      )}
    </>
  );
}
