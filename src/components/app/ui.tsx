import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Download, Eye, FileSpreadsheet, Pencil, Printer, Trash2, type LucideIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Indikator } from "@/lib/sipaud/calc";
import type { StatusHadir, StatusTagihan } from "@/lib/sipaud/types";

export type Warna = "sage" | "blush" | "cream" | "merah" | "kuning";
const WARNA: Record<Warna, string> = {
  sage: "bg-accent text-accent-foreground",
  blush: "bg-secondary text-secondary-foreground",
  cream: "bg-cream text-foreground",
  merah: "bg-destructive/10 text-destructive",
  kuning: "bg-warning/15 text-warning",
};

export function KartuStat({
  icon: Icon,
  label,
  nilai,
  ket,
  warna = "sage",
}: {
  icon: LucideIcon;
  label: string;
  nilai: string | number;
  ket?: string;
  warna?: Warna;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft">
      <div className={cn("grid size-11 shrink-0 place-items-center rounded-xl", WARNA[warna])}>
        <Icon className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-display text-xl font-semibold leading-tight">{nilai}</p>
        {ket ? <p className="truncate text-[11px] text-muted-foreground">{ket}</p> : null}
      </div>
    </div>
  );
}

export function Panel({
  judul,
  ket,
  aksi,
  children,
  className,
}: {
  judul?: string;
  ket?: string;
  aksi?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-4 shadow-soft sm:p-5", className)}>
      {judul || aksi ? (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {judul ? <h2 className="text-base font-semibold">{judul}</h2> : null}
            {ket ? <p className="text-xs text-muted-foreground">{ket}</p> : null}
          </div>
          {aksi ? <div className="flex flex-wrap gap-2">{aksi}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Lencana({ children, warna }: { children: ReactNode; warna: Warna | "netral" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold",
        warna === "netral" ? "bg-muted text-muted-foreground" : WARNA[warna],
      )}
    >
      {children}
    </span>
  );
}
export function LencanaTagihan({ status }: { status: StatusTagihan }) {
  const w = status === "Lunas" ? "sage" : status === "Cicilan" ? "kuning" : status === "Terlambat" ? "merah" : "netral";
  return <Lencana warna={w}>{status}</Lencana>;
}
export function LencanaHadir({ status }: { status: StatusHadir }) {
  const w = status === "Hadir" ? "sage" : status === "Izin" ? "blush" : status === "Sakit" ? "kuning" : "merah";
  return <Lencana warna={w}>{status}</Lencana>;
}
export function LencanaPersen({ persen, indikator }: { persen: number; indikator: Indikator }) {
  const w = indikator === "hijau" ? "sage" : indikator === "kuning" ? "kuning" : "merah";
  return <Lencana warna={w}>{persen.toLocaleString("id-ID")}%</Lencana>;
}

export function Pilih({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-xs outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40 disabled:opacity-60",
        className,
      )}
      {...props}
    />
  );
}

export function Bidang({
  label,
  galat,
  children,
  className,
  htmlFor,
}: {
  label: string;
  galat?: string | undefined;
  children: ReactNode;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("grid gap-1.5", className)}>
      <Label htmlFor={htmlFor} className="text-xs font-semibold text-muted-foreground">
        {label}
      </Label>
      {children}
      {galat ? <p className="text-xs text-destructive">{galat}</p> : null}
    </div>
  );
}

export function TombolEkspor({
  onExcel,
  onPdf,
  onCetak,
}: {
  onExcel: () => void;
  onPdf: () => void;
  onCetak: () => void;
}) {
  return (
    <>
      <Button variant="outline" size="sm" onClick={onExcel}>
        <FileSpreadsheet /> Excel
      </Button>
      <Button variant="outline" size="sm" onClick={onPdf}>
        <Download /> PDF
      </Button>
      <Button variant="outline" size="sm" onClick={onCetak}>
        <Printer /> Cetak
      </Button>
    </>
  );
}

export function Kosong({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}

/* ---------- Konfirmasi ---------- */
interface OpsiKonfirmasi {
  judul: string;
  pesan: string;
  aksi: string;
  berbahaya: boolean;
}
let pemicu: ((o: OpsiKonfirmasi, selesai: (ya: boolean) => void) => void) | null = null;
export function konfirmasi(judul: string, pesan: string, aksi = "Hapus", berbahaya = true): Promise<boolean> {
  return new Promise((selesai) => {
    if (!pemicu) return selesai(false);
    pemicu({ judul, pesan, aksi, berbahaya }, selesai);
  });
}
export function KonfirmasiHost() {
  const [isi, setIsi] = useState<{ o: OpsiKonfirmasi; selesai: (ya: boolean) => void } | null>(null);
  useEffect(() => {
    pemicu = (o, selesai) => setIsi({ o, selesai });
    return () => {
      pemicu = null;
    };
  }, []);
  const tutup = (ya: boolean) => {
    isi?.selesai(ya);
    setIsi(null);
  };
  return (
    <AlertDialog open={isi !== null} onOpenChange={(b) => !b && tutup(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{isi?.o.judul}</AlertDialogTitle>
          <AlertDialogDescription>{isi?.o.pesan}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => tutup(false)}>Batal</AlertDialogCancel>
          <AlertDialogAction
            className={isi?.o.berbahaya ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : ""}
            onClick={() => tutup(true)}
          >
            {isi?.o.aksi}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/* ---------- Formulir serbaguna ---------- */
export interface KolomForm {
  name: string;
  label: string;
  type?: "text" | "email" | "tel" | "date" | "number" | "textarea" | "select";
  options?: { value: string; label: string }[];
  wajib?: boolean;
  penuh?: boolean;
  placeholder?: string;
}
export type NilaiForm = Record<string, string>;

export function validasi(kolom: KolomForm[], v: NilaiForm): Record<string, string> {
  const g: Record<string, string> = {};
  for (const k of kolom) {
    const x = (v[k.name] ?? "").trim();
    if (k.wajib && !x) {
      g[k.name] = `${k.label} wajib diisi.`;
      continue;
    }
    if (!x) continue;
    if (k.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x)) g[k.name] = "Format email tidak valid.";
    if (k.type === "tel" && !/^[0-9+\-\s]{8,16}$/.test(x)) g[k.name] = "Nomor HP harus 8–16 digit angka.";
    if (k.type === "number" && (!Number.isFinite(Number(x)) || Number(x) < 0))
      g[k.name] = "Isi dengan angka yang benar.";
  }
  return g;
}

export function FormDialog({
  buka,
  onTutup,
  judul,
  ket,
  kolom,
  awal,
  onSimpan,
  labelSimpan = "Simpan",
}: {
  buka: boolean;
  onTutup: () => void;
  judul: string;
  ket?: string;
  kolom: KolomForm[];
  awal: NilaiForm;
  /** Mengembalikan pesan galat bila gagal disimpan. */
  onSimpan: (v: NilaiForm) => string | void;
  labelSimpan?: string;
}) {
  const [v, setV] = useState<NilaiForm>(awal);
  const [galat, setGalat] = useState<Record<string, string>>({});
  const [pesan, setPesan] = useState("");
  useEffect(() => {
    if (buka) {
      setV(awal);
      setGalat({});
      setPesan("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buka]);
  const set = (n: string, x: string) => setV((s) => ({ ...s, [n]: x }));
  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    const g = validasi(kolom, v);
    setGalat(g);
    if (Object.keys(g).length > 0) return;
    const bersih: NilaiForm = {};
    for (const k of kolom) bersih[k.name] = (v[k.name] ?? "").trim();
    const hasil = onSimpan({ ...v, ...bersih });
    if (typeof hasil === "string") setPesan(hasil);
    else onTutup();
  };
  return (
    <Dialog open={buka} onOpenChange={(b) => !b && onTutup()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{judul}</DialogTitle>
          <DialogDescription>{ket ?? "Lengkapi data di bawah ini lalu simpan."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={kirim} noValidate className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {kolom.map((k) => {
              const id = `f-${k.name}`;
              const nilai = v[k.name] ?? "";
              return (
                <Bidang
                  key={k.name}
                  label={k.label + (k.wajib ? " *" : "")}
                  htmlFor={id}
                  galat={galat[k.name]}
                  className={k.penuh || k.type === "textarea" ? "sm:col-span-2" : ""}
                >
                  {k.type === "select" ? (
                    <Pilih id={id} value={nilai} onChange={(e) => set(k.name, e.target.value)}>
                      <option value="">— Pilih —</option>
                      {(k.options ?? []).map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Pilih>
                  ) : k.type === "textarea" ? (
                    <Textarea id={id} rows={3} value={nilai} placeholder={k.placeholder ?? ""} onChange={(e) => set(k.name, e.target.value)} />
                  ) : (
                    <Input
                      id={id}
                      type={k.type ?? "text"}
                      value={nilai}
                      placeholder={k.placeholder ?? ""}
                      onChange={(e) => set(k.name, e.target.value)}
                    />
                  )}
                </Bidang>
              );
            })}
          </div>
          {pesan ? <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{pesan}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onTutup}>
              Batal
            </Button>
            <Button type="submit">{labelSimpan}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BarisInfo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_minmax(0,1fr)] gap-2 border-b border-dashed py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium break-words">{children}</span>
    </div>
  );
}

/* ---------- Tabel ---------- */

export interface Kolom<T> {
  judul: string;
  sel: (r: T, i: number) => ReactNode;
  kanan?: boolean;
  rapat?: boolean;
}
export function TabelData<T>({
  kolom,
  baris,
  kunci,
  kosong = "Tidak ada data yang cocok.",
  tinggi = true,
}: {
  kolom: Kolom<T>[];
  baris: T[];
  kunci: (r: T) => string;
  kosong?: string;
  tinggi?: boolean;
}) {
  if (baris.length === 0) return <Kosong>{kosong}</Kosong>;
  return (
    <div className={cn("overflow-auto rounded-xl border", tinggi && "max-h-[34rem]")}>
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-muted">
          <TableRow>
            {kolom.map((k) => (
              <TableHead key={k.judul} className={cn("whitespace-nowrap", k.kanan && "text-right")}>
                {k.judul}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {baris.map((r, i) => (
            <TableRow key={kunci(r)}>
              {kolom.map((k) => (
                <TableCell key={k.judul} className={cn(k.kanan && "text-right", k.rapat !== false && "whitespace-nowrap")}>
                  {k.sel(r, i)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AksiBaris({
  onLihat,
  onEdit,
  onHapus,
  nama,
}: {
  onLihat?: () => void;
  onEdit?: () => void;
  onHapus?: () => void;
  nama: string;
}) {
  return (
    <div className="flex justify-end gap-1">
      {onLihat && (
        <Button size="icon" variant="ghost" className="size-8" onClick={onLihat} aria-label={`Lihat detail ${nama}`} title="Lihat detail">
          <Eye />
        </Button>
      )}
      {onEdit && (
        <Button size="icon" variant="ghost" className="size-8" onClick={onEdit} aria-label={`Edit ${nama}`} title="Edit">
          <Pencil />
        </Button>
      )}
      {onHapus && (
        <Button
          size="icon"
          variant="ghost"
          className="size-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onHapus}
          aria-label={`Hapus ${nama}`}
          title="Hapus"
        >
          <Trash2 />
        </Button>
      )}
    </div>
  );
}

export function BarisFilter({ children }: { children: ReactNode }) {
  return <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{children}</div>;
}
