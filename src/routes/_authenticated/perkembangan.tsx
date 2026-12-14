import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lightbulb, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { KartuPerkembangan } from "@/components/app/SiswaProfil";
import { AksiBaris, Bidang, Kosong, Panel, Pilih, konfirmasi } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { wajibPeran } from "@/lib/sipaud/akses";
import { buatLaporanPerkembangan, cetakPdf } from "@/lib/sipaud/export";
import { hariIniISO, uid } from "@/lib/sipaud/format";
import { siswaTerlihat, ubah, useDB, usePengguna } from "@/lib/sipaud/store";
import { ASPEK, NILAI, type AspekKey, type Nilai, type Perkembangan } from "@/lib/sipaud/types";

export const Route = createFileRoute("/_authenticated/perkembangan")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Perkembangan Anak — SIPAUD AL WAHID" }] }),
  component: HalamanPerkembangan,
});

const SARAN: Record<AspekKey, string> = {
  agama: "biasakan berdoa sebelum dan sesudah kegiatan serta beri teladan berbagi dan berkata santun",
  jatiDiri: "ajak anak menceritakan perasaan dan hal yang disukainya agar makin mengenal dirinya",
  literasi: "bacakan buku cerita setiap hari, ajak berhitung benda di sekitar, dan lakukan percobaan sederhana",
  sosial: "beri kesempatan bermain bersama teman sebaya dan berlatih menunggu giliran",
  motorik: "sediakan kegiatan meronce, menggunting, melompat, dan melempar bola",
  bahasa: "ajak anak bercerita tentang kegiatannya dan tanggapi dengan pertanyaan terbuka",
  mandiri: "biarkan anak memakai sepatu, makan, dan merapikan mainannya sendiri",
};
function saranStimulasi(nilai: Record<AspekKey, Nilai>): string {
  const perlu = ASPEK.filter((a) => nilai[a.key] === "BB" || nilai[a.key] === "MB");
  if (perlu.length === 0)
    return "Perkembangan anak sudah sesuai harapan. Pertahankan dengan memberi kegiatan yang bervariasi dan tantangan baru yang menyenangkan.";
  return perlu.map((a) => `${a.label}: ${SARAN[a.key]}.`).join(" ");
}

const NILAI_AWAL = Object.fromEntries(ASPEK.map((a) => [a.key, "BSH"])) as Record<AspekKey, Nilai>;

function FormPerkembangan({
  buka,
  onTutup,
  data,
  siswaId,
}: {
  buka: boolean;
  onTutup: () => void;
  data: Perkembangan | null;
  siswaId: string;
}) {
  const p = usePengguna();
  const [tanggal, setTanggal] = useState(hariIniISO());
  const [periode, setPeriode] = useState("");
  const [nilai, setNilai] = useState(NILAI_AWAL);
  const [catatan, setCatatan] = useState("");
  const [rekomendasi, setRekomendasi] = useState("");
  const [galat, setGalat] = useState("");
  useEffect(() => {
    if (!buka) return;
    setTanggal(data?.tanggal ?? hariIniISO());
    setPeriode(data?.periode ?? "");
    setNilai(data?.nilai ?? NILAI_AWAL);
    setCatatan(data?.catatan ?? "");
    setRekomendasi(data?.rekomendasi ?? "");
    setGalat("");
  }, [buka, data]);
  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tanggal || !periode.trim() || !catatan.trim()) {
      setGalat("Tanggal, periode, dan catatan guru wajib diisi.");
      return;
    }
    const baru: Perkembangan = {
      id: data?.id ?? uid(),
      siswaId,
      tanggal,
      periode: periode.trim(),
      nilai,
      catatan: catatan.trim(),
      rekomendasi: rekomendasi.trim() || saranStimulasi(nilai),
      guruNama: data?.guruNama ?? p.nama,
    };
    ubah((d) => ({
      ...d,
      perkembangan: data ? d.perkembangan.map((x) => (x.id === data.id ? baru : x)) : [...d.perkembangan, baru],
    }));
    toast.success(data ? "Catatan perkembangan diperbarui." : "Catatan perkembangan berhasil disimpan.");
    onTutup();
  };
  return (
    <Dialog open={buka} onOpenChange={(b) => !b && onTutup()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{data ? "Edit catatan perkembangan" : "Tambah catatan perkembangan"}</DialogTitle>
          <DialogDescription>Penilaian bersifat deskriptif, bukan untuk memberi peringkat antarsiswa.</DialogDescription>
        </DialogHeader>
        <form onSubmit={kirim} noValidate className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Bidang label="Tanggal *" htmlFor="pk-tanggal">
              <Input id="pk-tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </Bidang>
            <Bidang label="Periode *" htmlFor="pk-periode">
              <Input id="pk-periode" placeholder="Semester 1 — Akhir Semester" value={periode} onChange={(e) => setPeriode(e.target.value)} />
            </Bidang>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {ASPEK.map((a) => (
              <Bidang key={a.key} label={a.label} htmlFor={`pk-${a.key}`}>
                <Pilih id={`pk-${a.key}`} value={nilai[a.key]} onChange={(e) => setNilai((n) => ({ ...n, [a.key]: e.target.value as Nilai }))}>
                  {NILAI.map((n) => (
                    <option key={n.kode} value={n.kode}>
                      {n.kode} — {n.label}
                    </option>
                  ))}
                </Pilih>
              </Bidang>
            ))}
          </div>
          <Bidang label="Catatan guru *" htmlFor="pk-catatan">
            <Textarea id="pk-catatan" rows={3} value={catatan} onChange={(e) => setCatatan(e.target.value)} />
          </Bidang>
          <Bidang label="Rekomendasi stimulasi" htmlFor="pk-rekomendasi">
            <Textarea id="pk-rekomendasi" rows={3} value={rekomendasi} onChange={(e) => setRekomendasi(e.target.value)} />
            <Button type="button" size="sm" variant="outline" className="justify-self-start" onClick={() => setRekomendasi(saranStimulasi(nilai))}>
              <Lightbulb /> Buat saran dari capaian
            </Button>
          </Bidang>
          {galat && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{galat}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onTutup}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HalamanPerkembangan() {
  const db = useDB();
  const p = usePengguna();
  const bolehIsi = p.role === "guru";
  const [kelas, setKelas] = useState("");
  const daftar = siswaTerlihat(db, p)
    .filter((s) => !kelas || s.kelasId === kelas)
    .sort((a, b) => a.nama.localeCompare(b.nama));
  const [siswaId, setSiswaId] = useState("");
  const [form, setForm] = useState<{ data: Perkembangan | null } | null>(null);
  const aktif = daftar.find((s) => s.id === siswaId) ?? daftar[0];
  const namaKelas = new Map(db.kelas.map((k) => [k.id, k.nama]));
  const catatan = aktif ? db.perkembangan.filter((x) => x.siswaId === aktif.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal)) : [];
  const hapus = async (c: Perkembangan) => {
    if (!(await konfirmasi("Hapus catatan perkembangan?", `Catatan periode "${c.periode}" akan dihapus.`))) return;
    ubah((d) => ({ ...d, perkembangan: d.perkembangan.filter((x) => x.id !== c.id) }));
    toast.success("Catatan perkembangan berhasil dihapus.");
  };
  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
      <Panel judul="Pilih anak" className="self-start">
        <Pilih aria-label="Filter kelompok" className="mb-3" value={kelas} onChange={(e) => setKelas(e.target.value)}>
          <option value="">Semua kelompok</option>
          {db.kelas
            .filter((k) => p.kelasIds.includes(k.id))
            .map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
        </Pilih>
        <ul className="grid max-h-[30rem] gap-1 overflow-y-auto">
          {daftar.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setSiswaId(s.id)}
                aria-current={aktif?.id === s.id}
                className={`w-full cursor-pointer rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                  aktif?.id === s.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                <span className="block truncate font-semibold">{s.nama}</span>
                <span className="block text-xs opacity-80">
                  {namaKelas.get(s.kelasId)} · {db.perkembangan.filter((x) => x.siswaId === s.id).length} catatan
                </span>
              </button>
            </li>
          ))}
          {daftar.length === 0 && <Kosong>Tidak ada siswa.</Kosong>}
        </ul>
      </Panel>

      <Panel
        judul={aktif ? `Profil perkembangan ${aktif.nama}` : "Profil perkembangan"}
        ket="BB: Belum Berkembang · MB: Mulai Berkembang · BSH: Berkembang Sesuai Harapan · BSB: Berkembang Sangat Baik"
        aksi={
          aktif ? (
            <>
              <Button
                variant="outline"
                disabled={catatan.length === 0}
                onClick={() =>
                  void buatLaporanPerkembangan({ nama: aktif.nama, nis: aktif.nis, kelas: namaKelas.get(aktif.kelasId) ?? "-" }, catatan).then(cetakPdf)
                }
              >
                <Printer /> Cetak laporan
              </Button>
              {bolehIsi && (
                <Button onClick={() => setForm({ data: null })}>
                  <Plus /> Tambah catatan
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {!aktif ? (
          <Kosong>Pilih anak untuk melihat perkembangannya.</Kosong>
        ) : catatan.length === 0 ? (
          <Kosong>Belum ada catatan perkembangan untuk {aktif.nama}.</Kosong>
        ) : (
          <div className="grid gap-3">
            {catatan.map((c) => (
              <KartuPerkembangan
                key={c.id}
                c={c}
                aksi={bolehIsi ? <AksiBaris nama={c.periode} onEdit={() => setForm({ data: c })} onHapus={() => void hapus(c)} /> : undefined}
              />
            ))}
          </div>
        )}
      </Panel>
      {aktif && <FormPerkembangan buka={form !== null} onTutup={() => setForm(null)} data={form?.data ?? null} siswaId={aktif.id} />}
    </div>
  );
}
