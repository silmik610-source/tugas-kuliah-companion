import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { AksiBaris, BarisFilter, BarisInfo, FormDialog, Lencana, Panel, Pilih, TabelData, konfirmasi, type KolomForm } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { wajibPeran } from "@/lib/sipaud/akses";
import { hariIniISO, tgl, tglPendek, uid } from "@/lib/sipaud/format";
import { ubah, useDB, usePengguna } from "@/lib/sipaud/store";
import { TEMA, type Kegiatan } from "@/lib/sipaud/types";

export const Route = createFileRoute("/_authenticated/kegiatan")({
  beforeLoad: () => wajibPeran(["admin", "guru"]),
  head: () => ({ meta: [{ title: "Kegiatan Pembelajaran — SIPAUD AL WAHID" }] }),
  component: HalamanKegiatan,
});

function HalamanKegiatan() {
  const db = useDB();
  const p = usePengguna();
  const [kelas, setKelas] = useState("");
  const [tema, setTema] = useState("");
  const [form, setForm] = useState<{ data: Kegiatan | null } | null>(null);
  const [detail, setDetail] = useState<Kegiatan | null>(null);
  const namaKelas = new Map(db.kelas.map((k) => [k.id, k.nama]));
  const namaGuru = new Map(db.guru.map((g) => [g.id, g.nama]));
  const kelasBoleh = db.kelas.filter((k) => p.kelasIds.includes(k.id));
  const baris = db.kegiatan
    .filter((k) => p.kelasIds.includes(k.kelasId))
    .filter((k) => !kelas || k.kelasId === kelas)
    .filter((k) => !tema || k.tema === tema)
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  const e = form?.data ?? null;
  const daftarTema = [...new Set([...TEMA, ...db.kegiatan.map((k) => k.tema)])];
  const kolomForm: KolomForm[] = [
    { name: "tanggal", label: "Tanggal kegiatan", type: "date", wajib: true },
    { name: "kelasId", label: "Kelompok kelas", type: "select", wajib: true, options: kelasBoleh.map((k) => ({ value: k.id, label: k.nama })) },
    { name: "tema", label: "Tema pembelajaran", type: "select", wajib: true, options: daftarTema.map((t) => ({ value: t, label: t })) },
    { name: "subtema", label: "Subtema", wajib: true },
    { name: "guruId", label: "Nama guru", type: "select", wajib: true, options: db.guru.map((g) => ({ value: g.id, label: g.nama })) },
    { name: "tujuan", label: "Tujuan pembelajaran", type: "textarea", wajib: true },
    { name: "pembukaan", label: "Kegiatan pembukaan", type: "textarea", wajib: true },
    { name: "inti", label: "Kegiatan inti", type: "textarea", wajib: true },
    { name: "penutup", label: "Kegiatan penutup", type: "textarea", wajib: true },
    { name: "catatan", label: "Catatan pembelajaran", type: "textarea" },
  ];
  const awal = e
    ? { ...e }
    : { tanggal: hariIniISO(), kelasId: kelasBoleh[0]?.id ?? "", tema: "", subtema: "", guruId: p.guru?.id ?? "", tujuan: "", pembukaan: "", inti: "", penutup: "", catatan: "" };
  const hapus = async (k: Kegiatan) => {
    if (!(await konfirmasi("Hapus kegiatan?", `Kegiatan "${k.tema}: ${k.subtema}" tanggal ${tglPendek(k.tanggal)} akan dihapus.`))) return;
    ubah((d) => ({ ...d, kegiatan: d.kegiatan.filter((x) => x.id !== k.id) }));
    toast.success("Kegiatan pembelajaran berhasil dihapus.");
  };
  return (
    <Panel
      judul="Kegiatan pembelajaran"
      ket="Rencana dan catatan kegiatan harian per kelompok"
      aksi={
        <Button onClick={() => setForm({ data: null })}>
          <Plus /> Tambah kegiatan
        </Button>
      }
    >
      <BarisFilter>
        <Pilih aria-label="Filter kelompok" value={kelas} onChange={(x) => setKelas(x.target.value)}>
          <option value="">Semua kelompok</option>
          {kelasBoleh.map((k) => (
            <option key={k.id} value={k.id}>
              {k.nama}
            </option>
          ))}
        </Pilih>
        <Pilih aria-label="Filter tema" value={tema} onChange={(x) => setTema(x.target.value)}>
          <option value="">Semua tema</option>
          {daftarTema.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </Pilih>
      </BarisFilter>
      <TabelData
        baris={baris}
        kunci={(k) => k.id}
        kosong="Belum ada kegiatan pembelajaran."
        kolom={[
          { judul: "Tanggal", sel: (k) => tglPendek(k.tanggal) },
          { judul: "Kelompok", sel: (k) => namaKelas.get(k.kelasId) ?? "-" },
          { judul: "Tema", sel: (k) => <Lencana warna="sage">{k.tema}</Lencana> },
          { judul: "Subtema", sel: (k) => <span className="font-semibold">{k.subtema}</span> },
          { judul: "Guru", sel: (k) => namaGuru.get(k.guruId) ?? "-" },
          {
            judul: "Aksi",
            kanan: true,
            sel: (k) => (
              <AksiBaris nama={k.subtema} onLihat={() => setDetail(k)} onEdit={() => setForm({ data: k })} onHapus={() => void hapus(k)} />
            ),
          },
        ]}
      />
      <FormDialog
        buka={form !== null}
        onTutup={() => setForm(null)}
        judul={e ? "Edit kegiatan pembelajaran" : "Tambah kegiatan pembelajaran"}
        kolom={kolomForm}
        awal={awal}
        onSimpan={(v) => {
          const g = (x: string) => v[x] ?? "";
          if (!p.kelasIds.includes(g("kelasId"))) return "Anda hanya dapat mengelola kegiatan kelas yang diampu.";
          const data: Kegiatan = {
            id: e?.id ?? uid(),
            tanggal: g("tanggal"),
            kelasId: g("kelasId"),
            tema: g("tema"),
            subtema: g("subtema"),
            tujuan: g("tujuan"),
            pembukaan: g("pembukaan"),
            inti: g("inti"),
            penutup: g("penutup"),
            guruId: g("guruId"),
            catatan: g("catatan"),
          };
          ubah((d) => ({ ...d, kegiatan: e ? d.kegiatan.map((x) => (x.id === e.id ? data : x)) : [...d.kegiatan, data] }));
          toast.success(e ? "Kegiatan berhasil diperbarui." : "Kegiatan baru berhasil ditambahkan.");
        }}
      />
      <Dialog open={detail !== null} onOpenChange={(b) => !b && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {detail?.tema}: {detail?.subtema}
            </DialogTitle>
            <DialogDescription>
              {detail ? `${tgl(detail.tanggal)} · ${namaKelas.get(detail.kelasId) ?? "-"}` : ""}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div>
              <BarisInfo label="Guru">{namaGuru.get(detail.guruId) ?? "-"}</BarisInfo>
              <BarisInfo label="Tujuan pembelajaran">{detail.tujuan}</BarisInfo>
              <BarisInfo label="Kegiatan pembukaan">{detail.pembukaan}</BarisInfo>
              <BarisInfo label="Kegiatan inti">{detail.inti}</BarisInfo>
              <BarisInfo label="Kegiatan penutup">{detail.penutup}</BarisInfo>
              <BarisInfo label="Catatan">{detail.catatan || "-"}</BarisInfo>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Panel>
  );
}
