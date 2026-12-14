import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Clock, DoorOpen, Plus, UserRound, Users } from "lucide-react";
import { toast } from "sonner";
import { AksiBaris, BarisInfo, FormDialog, Kosong, Panel, TabelData, konfirmasi, type KolomForm } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { wajibPeran } from "@/lib/sipaud/akses";
import { uid } from "@/lib/sipaud/format";
import { ubah, useDB, usePengguna } from "@/lib/sipaud/store";
import type { Kelas } from "@/lib/sipaud/types";

export const Route = createFileRoute("/_authenticated/kelas")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Data Kelas — SIPAUD AL WAHID" }] }),
  component: HalamanKelas,
});

function HalamanKelas() {
  const db = useDB();
  const p = usePengguna();
  const admin = p.role === "admin";
  const [form, setForm] = useState<{ data: Kelas | null } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const daftar = db.kelas.filter((k) => admin || p.kelasIds.includes(k.id));
  const namaGuru = new Map(db.guru.map((g) => [g.id, g.nama]));
  const e = form?.data ?? null;
  const kolomForm: KolomForm[] = [
    { name: "nama", label: "Nama kelompok", wajib: true, placeholder: "Kelompok A" },
    { name: "waliId", label: "Wali kelas", type: "select", wajib: true, options: db.guru.map((g) => ({ value: g.id, label: g.nama })) },
    { name: "tahunAjaran", label: "Tahun ajaran", wajib: true },
    { name: "ruang", label: "Ruang kelas", wajib: true },
    { name: "jadwal", label: "Jadwal pembelajaran", wajib: true, penuh: true, placeholder: "Senin–Jumat, 07.30–10.30" },
  ];
  const awal = e ? { ...e } : { nama: "", waliId: "", tahunAjaran: db.biaya.tahunAjaran, ruang: "", jadwal: "" };
  const hapus = async (k: Kelas) => {
    if (db.siswa.some((s) => s.kelasId === k.id)) {
      toast.error(`${k.nama} masih memiliki siswa. Pindahkan siswanya terlebih dahulu.`);
      return;
    }
    if (!(await konfirmasi("Hapus kelas?", `${k.nama} akan dihapus dari daftar kelas.`))) return;
    ubah((d) => ({
      ...d,
      kelas: d.kelas.filter((x) => x.id !== k.id),
      guru: d.guru.map((g) => (g.kelasId === k.id ? { ...g, kelasId: "" } : g)),
    }));
    toast.success(`${k.nama} berhasil dihapus.`);
  };
  const kDetail = db.kelas.find((k) => k.id === detail);
  const siswaDetail = db.siswa.filter((s) => s.kelasId === detail).sort((a, b) => a.nama.localeCompare(b.nama));

  return (
    <Panel
      judul="Kelompok belajar"
      ket={admin ? "Kelola kelompok, wali kelas, dan ruang" : "Kelas yang Anda ampu"}
      aksi={
        admin ? (
          <Button onClick={() => setForm({ data: null })}>
            <Plus /> Tambah kelas
          </Button>
        ) : undefined
      }
    >
      {daftar.length === 0 ? (
        <Kosong>Belum ada kelas.</Kosong>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {daftar.map((k) => (
            <article key={k.id} className="rounded-2xl border bg-cream p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-lg font-semibold">{k.nama}</h3>
                  <p className="text-xs text-muted-foreground">Tahun ajaran {k.tahunAjaran}</p>
                </div>
                {admin ? (
                  <AksiBaris nama={k.nama} onLihat={() => setDetail(k.id)} onEdit={() => setForm({ data: k })} onHapus={() => void hapus(k)} />
                ) : (
                  <AksiBaris nama={k.nama} onLihat={() => setDetail(k.id)} />
                )}
              </div>
              <ul className="mt-3 grid gap-1.5 text-sm">
                <li className="flex items-center gap-2">
                  <UserRound className="size-4 text-primary" /> Wali kelas: {namaGuru.get(k.waliId) ?? "Belum ditentukan"}
                </li>
                <li className="flex items-center gap-2">
                  <Users className="size-4 text-primary" /> {db.siswa.filter((s) => s.kelasId === k.id).length} peserta didik
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" /> {k.jadwal}
                </li>
                <li className="flex items-center gap-2">
                  <DoorOpen className="size-4 text-primary" /> {k.ruang}
                </li>
              </ul>
            </article>
          ))}
        </div>
      )}
      <FormDialog
        buka={form !== null}
        onTutup={() => setForm(null)}
        judul={e ? "Edit kelas" : "Tambah kelas"}
        kolom={kolomForm}
        awal={awal}
        onSimpan={(v) => {
          const g = (x: string) => v[x] ?? "";
          if (db.kelas.some((k) => k.nama.toLowerCase() === g("nama").toLowerCase() && k.id !== e?.id)) return "Nama kelompok sudah ada.";
          const data: Kelas = { id: e?.id ?? uid(), nama: g("nama"), waliId: g("waliId"), tahunAjaran: g("tahunAjaran"), ruang: g("ruang"), jadwal: g("jadwal") };
          ubah((d) => ({ ...d, kelas: e ? d.kelas.map((k) => (k.id === e.id ? data : k)) : [...d.kelas, data] }));
          toast.success(e ? "Data kelas berhasil diperbarui." : "Kelas baru berhasil ditambahkan.");
        }}
      />
      <Dialog open={detail !== null} onOpenChange={(b) => !b && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{kDetail?.nama}</DialogTitle>
            <DialogDescription>Detail kelas dan daftar siswa</DialogDescription>
          </DialogHeader>
          {kDetail && (
            <div className="grid gap-4">
              <div>
                <BarisInfo label="Wali kelas">{namaGuru.get(kDetail.waliId) ?? "-"}</BarisInfo>
                <BarisInfo label="Guru pendamping">
                  {db.guru.filter((g) => g.kelasId === kDetail.id && g.id !== kDetail.waliId).map((g) => g.nama).join(", ") || "-"}
                </BarisInfo>
                <BarisInfo label="Tahun ajaran">{kDetail.tahunAjaran}</BarisInfo>
                <BarisInfo label="Jadwal">{kDetail.jadwal}</BarisInfo>
                <BarisInfo label="Ruang">{kDetail.ruang}</BarisInfo>
              </div>
              <TabelData
                baris={siswaDetail}
                kunci={(s) => s.id}
                kosong="Belum ada siswa di kelas ini."
                kolom={[
                  { judul: "No", sel: (_s, i) => i + 1 },
                  { judul: "NIS", sel: (s) => s.nis },
                  { judul: "Nama", sel: (s) => s.nama },
                  { judul: "L/P", sel: (s) => s.jk },
                  { judul: "Orang tua", sel: (s) => s.namaOrtu },
                ]}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
