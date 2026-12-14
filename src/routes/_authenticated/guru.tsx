import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { AksiBaris, BarisFilter, BarisInfo, FormDialog, Panel, TabelData, konfirmasi, type KolomForm } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { wajibPeran } from "@/lib/sipaud/akses";
import { tglPendek, uid } from "@/lib/sipaud/format";
import { ubah, useDB } from "@/lib/sipaud/store";
import type { Guru } from "@/lib/sipaud/types";

export const Route = createFileRoute("/_authenticated/guru")({
  beforeLoad: () => wajibPeran(["admin"]),
  head: () => ({ meta: [{ title: "Guru & Tenaga Kependidikan — SIPAUD AL WAHID" }] }),
  component: HalamanGuru,
});

function HalamanGuru() {
  const db = useDB();
  const [cari, setCari] = useState("");
  const [form, setForm] = useState<{ data: Guru | null } | null>(null);
  const [detail, setDetail] = useState<Guru | null>(null);
  const namaKelas = new Map(db.kelas.map((k) => [k.id, k.nama]));
  const q = cari.trim().toLowerCase();
  const baris = db.guru.filter((g) => !q || g.nama.toLowerCase().includes(q));
  const e = form?.data ?? null;

  const kolomForm: KolomForm[] = [
    { name: "kode", label: "ID guru", wajib: true },
    { name: "nama", label: "Nama lengkap", wajib: true },
    { name: "nip", label: "NIP / identitas guru", wajib: true },
    { name: "jabatan", label: "Jabatan", wajib: true },
    { name: "pendidikan", label: "Pendidikan terakhir", wajib: true },
    { name: "hp", label: "Nomor HP", type: "tel", wajib: true },
    { name: "email", label: "Email", type: "email", wajib: true },
    { name: "kelasId", label: "Kelas yang diampu", type: "select", options: db.kelas.map((k) => ({ value: k.id, label: k.nama })) },
    { name: "status", label: "Status kepegawaian", type: "select", wajib: true, options: ["Tetap Yayasan", "Honorer", "Kontrak", "PNS"].map((x) => ({ value: x, label: x })) },
  ];
  const kodeBaru = `GR-${String(db.guru.length + 1).padStart(3, "0")}`;
  const awal = e ? { ...e } : { kode: kodeBaru, nama: "", nip: "", jabatan: "", pendidikan: "", hp: "", email: "", kelasId: "", status: "" };

  const hapus = async (g: Guru) => {
    const ya = await konfirmasi("Hapus data guru?", `Data ${g.nama} akan dihapus. Kelas yang diwalikan akan menjadi tanpa wali kelas.`);
    if (!ya) return;
    ubah((d) => ({
      ...d,
      guru: d.guru.filter((x) => x.id !== g.id),
      kelas: d.kelas.map((k) => (k.waliId === g.id ? { ...k, waliId: "" } : k)),
    }));
    toast.success(`Data ${g.nama} berhasil dihapus.`);
  };
  const kegiatanGuru = detail ? db.kegiatan.filter((k) => k.guruId === detail.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal)) : [];

  return (
    <Panel
      judul="Data guru dan tenaga kependidikan"
      ket={`${baris.length} orang`}
      aksi={
        <Button onClick={() => setForm({ data: null })}>
          <Plus /> Tambah guru
        </Button>
      }
    >
      <BarisFilter>
        <div className="relative sm:col-span-2">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari nama guru…" aria-label="Cari guru" value={cari} onChange={(x) => setCari(x.target.value)} />
        </div>
      </BarisFilter>
      <TabelData
        baris={baris}
        kunci={(g) => g.id}
        kolom={[
          { judul: "ID", sel: (g) => g.kode },
          { judul: "Nama lengkap", sel: (g) => <span className="font-semibold">{g.nama}</span> },
          { judul: "NIP / identitas", sel: (g) => g.nip },
          { judul: "Jabatan", sel: (g) => g.jabatan },
          { judul: "Pendidikan", sel: (g) => g.pendidikan },
          { judul: "No. HP", sel: (g) => g.hp },
          { judul: "Email", sel: (g) => g.email },
          { judul: "Kelas diampu", sel: (g) => namaKelas.get(g.kelasId) ?? "-" },
          { judul: "Status", sel: (g) => g.status },
          {
            judul: "Aksi",
            kanan: true,
            sel: (g) => <AksiBaris nama={g.nama} onLihat={() => setDetail(g)} onEdit={() => setForm({ data: g })} onHapus={() => void hapus(g)} />,
          },
        ]}
      />
      <FormDialog
        buka={form !== null}
        onTutup={() => setForm(null)}
        judul={e ? "Edit data guru" : "Tambah guru"}
        kolom={kolomForm}
        awal={awal}
        onSimpan={(v) => {
          const g = (k: string) => v[k] ?? "";
          if (db.guru.some((x) => x.kode === g("kode") && x.id !== e?.id)) return "ID guru sudah dipakai.";
          const data: Guru = {
            id: e?.id ?? uid(),
            kode: g("kode"),
            nama: g("nama"),
            nip: g("nip"),
            jabatan: g("jabatan"),
            pendidikan: g("pendidikan"),
            hp: g("hp"),
            email: g("email"),
            kelasId: g("kelasId"),
            status: g("status"),
          };
          ubah((d) => ({ ...d, guru: e ? d.guru.map((x) => (x.id === e.id ? data : x)) : [...d.guru, data] }));
          toast.success(e ? "Data guru berhasil diperbarui." : "Guru baru berhasil ditambahkan.");
        }}
      />
      <Dialog open={detail !== null} onOpenChange={(b) => !b && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{detail?.nama}</DialogTitle>
            <DialogDescription>
              {detail?.jabatan} · {detail?.kode}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div>
              <BarisInfo label="NIP / identitas">{detail.nip}</BarisInfo>
              <BarisInfo label="Pendidikan terakhir">{detail.pendidikan}</BarisInfo>
              <BarisInfo label="Nomor HP">{detail.hp}</BarisInfo>
              <BarisInfo label="Email">{detail.email}</BarisInfo>
              <BarisInfo label="Kelas yang diampu">{namaKelas.get(detail.kelasId) ?? "-"}</BarisInfo>
              <BarisInfo label="Wali kelas">
                {db.kelas.filter((k) => k.waliId === detail.id).map((k) => k.nama).join(", ") || "-"}
              </BarisInfo>
              <BarisInfo label="Status kepegawaian">{detail.status}</BarisInfo>
              <p className="mt-4 mb-1 text-sm font-semibold">Kegiatan pembelajaran yang diampu ({kegiatanGuru.length})</p>
              <ul className="grid gap-1 text-sm text-muted-foreground">
                {kegiatanGuru.slice(0, 5).map((k) => (
                  <li key={k.id}>
                    {tglPendek(k.tanggal)} — {k.tema}: {k.subtema}
                  </li>
                ))}
                {kegiatanGuru.length === 0 && <li>Belum ada kegiatan.</li>}
              </ul>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
