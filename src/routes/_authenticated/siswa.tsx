import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { SiswaProfil } from "@/components/app/SiswaProfil";
import { AksiBaris, BarisFilter, FormDialog, Panel, Pilih, TabelData, konfirmasi, type KolomForm } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { wajibPeran } from "@/lib/sipaud/akses";
import { tglPendek, uid } from "@/lib/sipaud/format";
import { siswaTerlihat, ubah, useDB, usePengguna } from "@/lib/sipaud/store";
import type { JK, Siswa } from "@/lib/sipaud/types";

export const Route = createFileRoute("/_authenticated/siswa")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Peserta Didik — SIPAUD AL WAHID" }] }),
  component: HalamanSiswa,
});

function HalamanSiswa() {
  const db = useDB();
  const p = usePengguna();
  const admin = p.role === "admin";
  const [cari, setCari] = useState("");
  const [kelas, setKelas] = useState("");
  const [jk, setJk] = useState("");
  const [form, setForm] = useState<{ data: Siswa | null } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);

  const namaKelas = new Map(db.kelas.map((k) => [k.id, k.nama]));
  const q = cari.trim().toLowerCase();
  const baris = siswaTerlihat(db, p)
    .filter((s) => !q || s.nama.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q))
    .filter((s) => !kelas || s.kelasId === kelas)
    .filter((s) => !jk || s.jk === jk)
    .sort((a, b) => a.nis.localeCompare(b.nis));

  const kolomForm: KolomForm[] = [
    { name: "nis", label: "Nomor induk siswa", wajib: true },
    { name: "nama", label: "Nama lengkap anak", wajib: true },
    { name: "jk", label: "Jenis kelamin", type: "select", wajib: true, options: [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }] },
    { name: "kelasId", label: "Kelompok kelas", type: "select", wajib: true, options: db.kelas.map((k) => ({ value: k.id, label: k.nama })) },
    { name: "tempatLahir", label: "Tempat lahir", wajib: true },
    { name: "tanggalLahir", label: "Tanggal lahir", type: "date", wajib: true },
    { name: "namaOrtu", label: "Nama orang tua", wajib: true },
    { name: "hpOrtu", label: "Nomor HP orang tua", type: "tel", wajib: true },
    { name: "tahunAjaran", label: "Tahun ajaran", wajib: true, placeholder: "2026/2027" },
    { name: "alamat", label: "Alamat", type: "textarea", wajib: true },
  ];
  const e = form?.data ?? null;
  const awal = e
    ? { ...e }
    : { nis: "", nama: "", jk: "", kelasId: "", tempatLahir: "", tanggalLahir: "", namaOrtu: "", hpOrtu: "", tahunAjaran: db.biaya.tahunAjaran, alamat: "" };

  const hapus = async (s: Siswa) => {
    const ya = await konfirmasi(
      "Hapus data siswa?",
      `Data ${s.nama} beserta riwayat presensi, perkembangan, tagihan, dan pembayarannya akan dihapus permanen.`,
    );
    if (!ya) return;
    ubah((d) => {
      const tagihanIds = new Set(d.tagihan.filter((t) => t.siswaId === s.id).map((t) => t.id));
      return {
        ...d,
        siswa: d.siswa.filter((x) => x.id !== s.id),
        presensi: d.presensi.filter((x) => x.siswaId !== s.id),
        perkembangan: d.perkembangan.filter((x) => x.siswaId !== s.id),
        tagihan: d.tagihan.filter((x) => x.siswaId !== s.id),
        pembayaran: d.pembayaran.filter((x) => !tagihanIds.has(x.tagihanId)),
        biaya: { ...d.biaya, keringanan: d.biaya.keringanan.filter((x) => x.siswaId !== s.id) },
      };
    });
    toast.success(`Data ${s.nama} berhasil dihapus.`);
  };

  const sDetail = db.siswa.find((s) => s.id === detail);
  return (
    <Panel
      judul="Data peserta didik"
      ket={`${baris.length} siswa ditampilkan${admin ? "" : " · kelas yang Anda ampu"}`}
      aksi={
        admin ? (
          <Button onClick={() => setForm({ data: null })}>
            <Plus /> Tambah siswa
          </Button>
        ) : undefined
      }
    >
      <BarisFilter>
        <div className="relative sm:col-span-2">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari nama atau nomor induk…" aria-label="Cari siswa" value={cari} onChange={(x) => setCari(x.target.value)} />
        </div>
        <Pilih aria-label="Filter kelompok" value={kelas} onChange={(x) => setKelas(x.target.value)}>
          <option value="">Semua kelompok</option>
          {db.kelas
            .filter((k) => admin || p.kelasIds.includes(k.id))
            .map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
        </Pilih>
        <Pilih aria-label="Filter jenis kelamin" value={jk} onChange={(x) => setJk(x.target.value)}>
          <option value="">Semua jenis kelamin</option>
          <option value="L">Laki-laki</option>
          <option value="P">Perempuan</option>
        </Pilih>
      </BarisFilter>

      <TabelData
        baris={baris}
        kunci={(s) => s.id}
        kolom={[
          { judul: "NIS", sel: (s) => s.nis },
          { judul: "Nama lengkap", sel: (s) => <span className="font-semibold">{s.nama}</span> },
          { judul: "L/P", sel: (s) => s.jk },
          { judul: "Tempat, tanggal lahir", sel: (s) => `${s.tempatLahir}, ${tglPendek(s.tanggalLahir)}` },
          { judul: "Orang tua", sel: (s) => s.namaOrtu },
          { judul: "No. HP", sel: (s) => s.hpOrtu },
          { judul: "Alamat", sel: (s) => <span className="block max-w-56 truncate">{s.alamat}</span> },
          { judul: "Kelompok", sel: (s) => namaKelas.get(s.kelasId) ?? "-" },
          { judul: "Tahun ajaran", sel: (s) => s.tahunAjaran },
          {
            judul: "Aksi",
            kanan: true,
            sel: (s) =>
              admin ? (
                <AksiBaris nama={s.nama} onLihat={() => setDetail(s.id)} onEdit={() => setForm({ data: s })} onHapus={() => void hapus(s)} />
              ) : (
                <AksiBaris nama={s.nama} onLihat={() => setDetail(s.id)} />
              ),
          },
        ]}
      />

      <FormDialog
        buka={form !== null}
        onTutup={() => setForm(null)}
        judul={e ? "Edit data siswa" : "Tambah siswa"}
        kolom={kolomForm}
        awal={awal}
        onSimpan={(v) => {
          const g = (k: string) => v[k] ?? "";
          if (db.siswa.some((s) => s.nis === g("nis") && s.id !== e?.id)) return "Nomor induk sudah dipakai siswa lain.";
          const data: Siswa = {
            id: e?.id ?? uid(),
            nis: g("nis"),
            nama: g("nama"),
            jk: g("jk") as JK,
            tempatLahir: g("tempatLahir"),
            tanggalLahir: g("tanggalLahir"),
            namaOrtu: g("namaOrtu"),
            hpOrtu: g("hpOrtu"),
            alamat: g("alamat"),
            kelasId: g("kelasId"),
            tahunAjaran: g("tahunAjaran"),
          };
          ubah((d) => ({ ...d, siswa: e ? d.siswa.map((s) => (s.id === e.id ? data : s)) : [...d.siswa, data] }));
          toast.success(e ? "Data siswa berhasil diperbarui." : "Siswa baru berhasil ditambahkan.");
        }}
      />

      <Dialog open={detail !== null} onOpenChange={(b) => !b && setDetail(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{sDetail?.nama ?? "Profil siswa"}</DialogTitle>
            <DialogDescription>
              NIS {sDetail?.nis} · {namaKelas.get(sDetail?.kelasId ?? "") ?? "-"}
            </DialogDescription>
          </DialogHeader>
          {detail && <SiswaProfil siswaId={detail} />}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
