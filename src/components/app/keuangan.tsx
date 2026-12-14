import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CalendarPlus,
  CircleDollarSign,
  Hourglass,
  PiggyBank,
  Plus,
  Receipt,
  Save,
  Search,
  Trash2,
  UserX,
  Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";
import { KuitansiDialog } from "@/components/app/Kuitansi";
import {
  AksiBaris,
  BarisInfo,
  Bidang,
  FormDialog,
  KartuStat,
  Kosong,
  LencanaTagihan,
  Panel,
  Pilih,
  TabelData,
  TombolEkspor,
  konfirmasi,
  type KolomForm,
} from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  adaTagihanSama,
  buatTagihanSpp,
  catatPembayaran,
  daftarTagihan,
  jatuhTempoBulan,
  nominalBiaya,
  type TagihanLengkap,
} from "@/lib/sipaud/calc";
import { buatPdfLaporan, cetakPdf, eksporExcel, unduhPdf } from "@/lib/sipaud/export";
import { BULAN, dariISO, hariIniISO, labelJenis, namaBulan, rupiah, tahunAjaranDari, tglPendek, uid } from "@/lib/sipaud/format";
import { getDB, setDB, ubah, useDB, usePengguna } from "@/lib/sipaud/store";
import { JENIS_BIAYA, METODE, type Biaya, type JenisBiaya, type Metode, type Pembayaran, type Tagihan } from "@/lib/sipaud/types";

const TAHUN = (() => {
  const y = new Date().getFullYear();
  return [y - 1, y, y + 1];
})();
const opsiBulan = BULAN.map((b, i) => ({ value: String(i + 1), label: b }));

function PilihBulanTahun({
  bulan,
  tahun,
  onBulan,
  onTahun,
  semua,
}: {
  bulan: string;
  tahun: string;
  onBulan: (v: string) => void;
  onTahun: (v: string) => void;
  semua: boolean;
}) {
  return (
    <>
      <Pilih aria-label="Bulan" value={bulan} onChange={(e) => onBulan(e.target.value)}>
        {semua && <option value="">Semua bulan</option>}
        {opsiBulan.map((b) => (
          <option key={b.value} value={b.value}>
            {b.label}
          </option>
        ))}
      </Pilih>
      <Pilih aria-label="Tahun" value={tahun} onChange={(e) => onTahun(e.target.value)}>
        {semua && <option value="">Semua tahun</option>}
        {TAHUN.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </Pilih>
    </>
  );
}

/* ================= Ringkasan ================= */
export function RingkasanKeuangan() {
  const db = useDB();
  const hari = hariIniISO();
  const now = dariISO(hari);
  const tagihan = daftarTagihan(db, hari);
  const peta = new Map(tagihan.map((t) => [t.id, t]));
  const awalan = hari.slice(0, 7);
  const spp = (p: Pembayaran) => peta.get(p.tagihanId)?.jenis === "spp";
  const sppBulanIni = db.pembayaran.filter((p) => spp(p) && p.tanggal.startsWith(awalan)).reduce((a, p) => a + p.jumlah, 0);
  const total = db.pembayaran.reduce((a, p) => a + p.jumlah, 0);
  const belum = tagihan.reduce((a, t) => a + t.sisa, 0);
  const tunggakan = tagihan.filter((t) => t.jatuhTempo < hari).reduce((a, t) => a + t.sisa, 0);
  const kini = tagihan.filter((t) => t.jenis === "spp" && t.bulan === now.getMonth() + 1 && t.tahun === now.getFullYear());
  const n = (s: string[]) => kini.filter((t) => s.includes(t.status)).length;
  const dataBulan = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      bulan: BULAN[d.getMonth()]?.slice(0, 3) ?? "",
      SPP: db.pembayaran.filter((p) => spp(p) && p.tanggal.startsWith(k)).reduce((a, p) => a + p.jumlah, 0),
    };
  });
  const sppSemua = tagihan.filter((t) => t.jenis === "spp");
  const dataStatus = (["Lunas", "Cicilan", "Belum lunas", "Terlambat"] as const).map((s, i) => ({
    nama: s,
    jumlah: sppSemua.filter((t) => t.status === s).length,
    warna: ["var(--chart-1)", "var(--chart-3)", "var(--chart-5)", "var(--chart-4)"][i] ?? "var(--chart-1)",
  }));
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KartuStat icon={CircleDollarSign} label="Pemasukan SPP bulan ini" nilai={rupiah(sppBulanIni)} />
        <KartuStat icon={PiggyBank} label="Total pemasukan keseluruhan" nilai={rupiah(total)} warna="cream" />
        <KartuStat icon={Wallet} label="Total tagihan belum dibayar" nilai={rupiah(belum)} warna="blush" />
        <KartuStat icon={AlertTriangle} label="Total tunggakan (lewat jatuh tempo)" nilai={rupiah(tunggakan)} warna="merah" />
        <KartuStat icon={BadgeCheck} label="Sudah membayar SPP bulan ini" nilai={`${n(["Lunas"])} siswa`} />
        <KartuStat icon={Hourglass} label="Membayar sebagian" nilai={`${n(["Cicilan"])} siswa`} warna="kuning" />
        <KartuStat icon={UserX} label="Belum membayar SPP bulan ini" nilai={`${n(["Belum lunas", "Terlambat"])} siswa`} warna="blush" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel judul="Pemasukan SPP per bulan" ket="6 bulan terakhir, berdasarkan tanggal pembayaran">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataBulan} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="bulan" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => (v >= 1_000_000 ? `${v / 1_000_000} jt` : `${v / 1000} rb`)} />
                <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v) => rupiah(Number(v))} />
                <Bar dataKey="SPP" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel judul="Statistik pembayaran siswa" ket="Status seluruh tagihan SPP">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={dataStatus} dataKey="jumlah" nameKey="nama" innerRadius={55} outerRadius={90} paddingAngle={2}>
                  {dataStatus.map((d) => (
                    <Cell key={d.nama} fill={d.warna} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${String(v)} tagihan`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ================= Tagihan ================= */
export interface PraBayar {
  siswaId: string;
  jenis: JenisBiaya;
  bulan: number;
  tahun: number;
}

export function DaftarTagihan({ bolehUbah, onBayar }: { bolehUbah: boolean; onBayar: (p: PraBayar) => void }) {
  const db = useDB();
  const p = usePengguna();
  const hari = hariIniISO();
  const now = dariISO(hari);
  const [cari, setCari] = useState("");
  const [bulan, setBulan] = useState("");
  const [tahun, setTahun] = useState("");
  const [kelas, setKelas] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState<{ data: TagihanLengkap | null } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [otomatis, setOtomatis] = useState(false);
  const [kuitansi, setKuitansi] = useState<string | null>(null);

  const q = cari.trim().toLowerCase();
  const baris = daftarTagihan(db, hari)
    .filter((t) => p.kelasIds.includes(t.kelasId) || (p.role === "admin" && t.kelasId === ""))
    .filter((t) => !q || t.siswaNama.toLowerCase().includes(q) || t.nis.includes(q))
    .filter((t) => !bulan || t.bulan === Number(bulan))
    .filter((t) => !tahun || t.tahun === Number(tahun))
    .filter((t) => !kelas || t.kelasId === kelas)
    .filter((t) => !status || t.status === status)
    .sort((a, b) => b.tahun * 12 + b.bulan - (a.tahun * 12 + a.bulan) || a.nis.localeCompare(b.nis));
  const e = form?.data ?? null;
  const kolomForm: KolomForm[] = [
    { name: "siswaId", label: "Nama siswa", type: "select", wajib: true, options: db.siswa.map((s) => ({ value: s.id, label: `${s.nama} (${s.nis})` })) },
    { name: "jenis", label: "Jenis pembayaran", type: "select", wajib: true, options: JENIS_BIAYA.map((j) => ({ value: j.kode, label: j.label })) },
    { name: "bulan", label: "Bulan tagihan", type: "select", wajib: true, options: opsiBulan },
    { name: "tahun", label: "Tahun tagihan", type: "select", wajib: true, options: TAHUN.map((t) => ({ value: String(t), label: String(t) })) },
    { name: "nominal", label: "Nominal tagihan (Rp) — kosongkan untuk memakai tarif", type: "number" },
    { name: "jatuhTempo", label: "Jatuh tempo — kosongkan untuk memakai pengaturan", type: "date" },
    { name: "keterangan", label: "Keterangan", type: "textarea" },
  ];
  const awal = e
    ? { siswaId: e.siswaId, jenis: e.jenis, bulan: String(e.bulan), tahun: String(e.tahun), nominal: String(e.nominal), jatuhTempo: e.jatuhTempo, keterangan: e.keterangan }
    : { siswaId: "", jenis: "spp", bulan: String(now.getMonth() + 1), tahun: String(now.getFullYear()), nominal: "", jatuhTempo: "", keterangan: "" };

  const hapus = async (t: TagihanLengkap) => {
    const ya = await konfirmasi(
      "Hapus tagihan?",
      `Tagihan ${labelJenis(t.jenis)} ${namaBulan(t.bulan)} ${t.tahun} atas nama ${t.siswaNama} akan dihapus${t.dibayar > 0 ? " beserta riwayat pembayarannya" : ""}.`,
    );
    if (!ya) return;
    ubah((d) => ({ ...d, tagihan: d.tagihan.filter((x) => x.id !== t.id), pembayaran: d.pembayaran.filter((x) => x.tagihanId !== t.id) }));
    toast.success("Tagihan berhasil dihapus.");
  };
  const tDetail = detail ? daftarTagihan(db, hari).find((t) => t.id === detail) : undefined;
  const bayarDetail = db.pembayaran.filter((x) => x.tagihanId === detail);

  return (
    <Panel
      judul="Tagihan SPP dan biaya sekolah"
      ket={`${baris.length} tagihan · sisa ${rupiah(baris.reduce((a, t) => a + t.sisa, 0))}`}
      aksi={
        bolehUbah ? (
          <>
            <Button variant="outline" onClick={() => setOtomatis(true)}>
              <CalendarPlus /> Buat tagihan SPP otomatis
            </Button>
            <Button onClick={() => setForm({ data: null })}>
              <Plus /> Tambah tagihan
            </Button>
          </>
        ) : undefined
      }
    >
      {!bolehUbah && (
        <p className="mb-3 rounded-xl bg-accent px-3 py-2 text-sm text-accent-foreground">
          Anda melihat status pembayaran siswa di kelas yang diampu. Data keuangan hanya dapat diubah oleh admin.
        </p>
      )}
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari nama siswa…" aria-label="Cari nama siswa" value={cari} onChange={(x) => setCari(x.target.value)} />
        </div>
        <PilihBulanTahun bulan={bulan} tahun={tahun} onBulan={setBulan} onTahun={setTahun} semua />
        <Pilih aria-label="Filter kelompok" value={kelas} onChange={(x) => setKelas(x.target.value)}>
          <option value="">Semua kelompok</option>
          {db.kelas
            .filter((k) => p.kelasIds.includes(k.id))
            .map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
        </Pilih>
        <Pilih aria-label="Filter status" value={status} onChange={(x) => setStatus(x.target.value)}>
          <option value="">Semua status</option>
          {["Lunas", "Cicilan", "Belum lunas", "Terlambat"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Pilih>
      </div>
      <TabelData
        baris={baris}
        kunci={(t) => t.id}
        kosong="Tidak ada tagihan yang cocok."
        kolom={[
          { judul: "NIS", sel: (t) => t.nis },
          { judul: "Nama siswa", sel: (t) => <span className="font-semibold">{t.siswaNama}</span> },
          { judul: "Kelompok", sel: (t) => t.kelasNama },
          { judul: "Jenis", sel: (t) => labelJenis(t.jenis) },
          { judul: "Bulan", sel: (t) => namaBulan(t.bulan) },
          { judul: "Tahun", sel: (t) => t.tahun },
          { judul: "Nominal", kanan: true, sel: (t) => rupiah(t.nominal) },
          { judul: "Dibayar", kanan: true, sel: (t) => rupiah(t.dibayar) },
          { judul: "Sisa", kanan: true, sel: (t) => rupiah(t.sisa) },
          { judul: "Jatuh tempo", sel: (t) => tglPendek(t.jatuhTempo) },
          { judul: "Status", sel: (t) => <LencanaTagihan status={t.status} /> },
          {
            judul: "Aksi",
            kanan: true,
            sel: (t) => (
              <div className="flex items-center justify-end gap-1">
                {bolehUbah && t.sisa > 0 && (
                  <Button size="sm" variant="secondary" onClick={() => onBayar({ siswaId: t.siswaId, jenis: t.jenis, bulan: t.bulan, tahun: t.tahun })}>
                    <Banknote /> Bayar
                  </Button>
                )}
                {bolehUbah ? (
                  <AksiBaris nama={`tagihan ${t.siswaNama}`} onLihat={() => setDetail(t.id)} onEdit={() => setForm({ data: t })} onHapus={() => void hapus(t)} />
                ) : (
                  <AksiBaris nama={`tagihan ${t.siswaNama}`} onLihat={() => setDetail(t.id)} />
                )}
              </div>
            ),
          },
        ]}
      />

      <FormDialog
        buka={form !== null}
        onTutup={() => setForm(null)}
        judul={e ? "Edit tagihan" : "Tambah tagihan"}
        kolom={kolomForm}
        awal={awal}
        onSimpan={(v) => {
          const g = (x: string) => v[x] ?? "";
          const d = getDB();
          const kunci = { siswaId: g("siswaId"), jenis: g("jenis") as JenisBiaya, bulan: Number(g("bulan")), tahun: Number(g("tahun")) };
          if (adaTagihanSama(d, kunci, e?.id)) return "Tagihan yang sama untuk siswa, jenis, bulan, dan tahun ini sudah ada.";
          const nominal = g("nominal") ? Number(g("nominal")) : nominalBiaya(d, kunci.jenis, kunci.siswaId);
          if (nominal <= 0) return "Nominal tagihan harus lebih dari nol.";
          if (e && nominal < e.dibayar) return `Nominal tidak boleh lebih kecil dari jumlah yang sudah dibayar (${rupiah(e.dibayar)}).`;
          const data: Tagihan = {
            id: e?.id ?? uid(),
            ...kunci,
            nominal,
            jatuhTempo: g("jatuhTempo") || jatuhTempoBulan(d.biaya.tanggalJatuhTempo, kunci.bulan, kunci.tahun),
            keterangan: g("keterangan"),
          };
          setDB({ ...d, tagihan: e ? d.tagihan.map((x) => (x.id === e.id ? data : x)) : [...d.tagihan, data] });
          toast.success(e ? "Tagihan berhasil diperbarui." : "Tagihan baru berhasil dibuat.");
        }}
      />

      <FormDialog
        buka={otomatis}
        onTutup={() => setOtomatis(false)}
        judul="Buat tagihan SPP otomatis"
        ket="Tagihan dibuat untuk semua siswa aktif. Siswa yang sudah punya tagihan SPP pada bulan itu dilewati."
        labelSimpan="Buat tagihan"
        kolom={[
          { name: "bulan", label: "Bulan", type: "select", wajib: true, options: opsiBulan },
          { name: "tahun", label: "Tahun", type: "select", wajib: true, options: TAHUN.map((t) => ({ value: String(t), label: String(t) })) },
        ]}
        awal={{ bulan: String(now.getMonth() + 1), tahun: String(now.getFullYear()) }}
        onSimpan={(v) => {
          const hasil = buatTagihanSpp(getDB(), Number(v["bulan"]), Number(v["tahun"]));
          setDB(hasil.db);
          if (hasil.dibuat === 0) toast.info(`Semua siswa sudah memiliki tagihan SPP ${namaBulan(Number(v["bulan"]))} ${v["tahun"] ?? ""}. Tidak ada tagihan ganda yang dibuat.`);
          else toast.success(`${hasil.dibuat} tagihan SPP dibuat, ${hasil.dilewati} dilewati karena sudah ada.`);
        }}
      />

      <Dialog open={detail !== null} onOpenChange={(b) => !b && setDetail(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail tagihan</DialogTitle>
            <DialogDescription>{tDetail ? `${tDetail.siswaNama} · ${labelJenis(tDetail.jenis)} ${namaBulan(tDetail.bulan)} ${tDetail.tahun}` : ""}</DialogDescription>
          </DialogHeader>
          {tDetail && (
            <div className="grid gap-4">
              <div>
                <BarisInfo label="Nomor induk">{tDetail.nis}</BarisInfo>
                <BarisInfo label="Kelompok">{tDetail.kelasNama}</BarisInfo>
                <BarisInfo label="Nominal tagihan">{rupiah(tDetail.nominal)}</BarisInfo>
                <BarisInfo label="Jumlah dibayar">{rupiah(tDetail.dibayar)}</BarisInfo>
                <BarisInfo label="Sisa tagihan">{rupiah(tDetail.sisa)}</BarisInfo>
                <BarisInfo label="Jatuh tempo">{tglPendek(tDetail.jatuhTempo)}</BarisInfo>
                <BarisInfo label="Status">
                  <LencanaTagihan status={tDetail.status} />
                </BarisInfo>
                <BarisInfo label="Keterangan">{tDetail.keterangan || "-"}</BarisInfo>
              </div>
              <TabelData
                baris={bayarDetail}
                kunci={(x) => x.id}
                kosong="Belum ada pembayaran untuk tagihan ini."
                kolom={[
                  { judul: "Tanggal", sel: (x) => tglPendek(x.tanggal) },
                  { judul: "No. transaksi", sel: (x) => x.no },
                  { judul: "Jumlah", kanan: true, sel: (x) => rupiah(x.jumlah) },
                  { judul: "Metode", sel: (x) => x.metode },
                  {
                    judul: "Kuitansi",
                    kanan: true,
                    sel: (x) => (
                      <Button size="sm" variant="outline" onClick={() => setKuitansi(x.id)}>
                        <Receipt /> Kuitansi
                      </Button>
                    ),
                  },
                ]}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <KuitansiDialog pembayaranId={kuitansi} onTutup={() => setKuitansi(null)} />
    </Panel>
  );
}

/* ================= Catat pembayaran ================= */
export function CatatPembayaran({ pra }: { pra: PraBayar | null }) {
  const db = useDB();
  const p = usePengguna();
  const hari = hariIniISO();
  const now = dariISO(hari);
  const [siswaId, setSiswaId] = useState(pra?.siswaId ?? "");
  const [jenis, setJenis] = useState<JenisBiaya>(pra?.jenis ?? "spp");
  const [bulan, setBulan] = useState(String(pra?.bulan ?? now.getMonth() + 1));
  const [tahun, setTahun] = useState(String(pra?.tahun ?? now.getFullYear()));
  const [nominalBaru, setNominalBaru] = useState("");
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(hari);
  const [metode, setMetode] = useState<Metode>("Tunai");
  const [petugas, setPetugas] = useState(p.nama);
  const [keterangan, setKeterangan] = useState("");
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [kuitansi, setKuitansi] = useState<string | null>(null);

  useEffect(() => {
    if (!pra) return;
    setSiswaId(pra.siswaId);
    setJenis(pra.jenis);
    setBulan(String(pra.bulan));
    setTahun(String(pra.tahun));
    setJumlah("");
    setGalat("");
  }, [pra]);

  const tagihan = daftarTagihan(db, hari).find(
    (t) => t.siswaId === siswaId && t.jenis === jenis && t.bulan === Number(bulan) && t.tahun === Number(tahun),
  );
  const tarif = siswaId ? nominalBiaya(db, jenis, siswaId) : db.biaya[jenis];
  const nominal = tagihan ? tagihan.nominal : nominalBaru ? Number(nominalBaru) : tarif;
  const sudah = tagihan?.dibayar ?? 0;
  const sisa = Math.max(0, nominal - sudah);
  const bayar = Number(jumlah) || 0;
  const sisaSetelah = Math.max(0, sisa - bayar);

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sibuk) return;
    setGalat("");
    if (!siswaId) return setGalat("Pilih nama siswa terlebih dahulu.");
    if (!tanggal) return setGalat("Tanggal pembayaran wajib diisi.");
    if (tanggal > hari) return setGalat("Tanggal pembayaran tidak boleh melewati hari ini.");
    if (!petugas.trim()) return setGalat("Nama petugas penerima wajib diisi.");
    if (!(nominal > 0)) return setGalat("Nominal tagihan harus lebih dari nol.");
    if (!(bayar > 0)) return setGalat("Jumlah pembayaran harus lebih dari nol.");
    setSibuk(true);
    try {
      let d = getDB();
      let tagihanId = tagihan?.id;
      if (!tagihanId) {
        tagihanId = uid();
        d = {
          ...d,
          tagihan: [
            ...d.tagihan,
            {
              id: tagihanId,
              siswaId,
              jenis,
              bulan: Number(bulan),
              tahun: Number(tahun),
              nominal,
              jatuhTempo: jatuhTempoBulan(d.biaya.tanggalJatuhTempo, Number(bulan), Number(tahun)),
              keterangan: "",
            },
          ],
        };
      }
      const input = { tagihanId, jumlah: bayar, tanggal, metode, petugas: petugas.trim(), keterangan: keterangan.trim(), paksa: false };
      let hasil = catatPembayaran(d, input);
      if (!hasil.ok && hasil.duplikat) {
        const ya = await konfirmasi("Kemungkinan transaksi ganda", `${hasil.pesan} Tetap catat pembayaran ini?`, "Tetap catat", false);
        if (!ya) return;
        hasil = catatPembayaran(d, { ...input, paksa: true });
      }
      if (!hasil.ok) return setGalat(hasil.pesan);
      setDB(hasil.db);
      const lunas = bayar >= sisa;
      toast.success(lunas ? "Pembayaran tercatat. Tagihan lunas." : `Pembayaran tercatat sebagai cicilan. Sisa ${rupiah(sisa - bayar)}.`);
      setJumlah("");
      setKeterangan("");
      setNominalBaru("");
      setKuitansi(hasil.pembayaran.id);
    } finally {
      setSibuk(false);
    }
  };

  return (
    <Panel judul="Catat pembayaran" ket="Pembayaran dicatat manual oleh admin. Transfer dan QRIS tidak diverifikasi otomatis oleh sistem.">
      <form onSubmit={(e) => void kirim(e)} noValidate className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="grid content-start gap-3 sm:grid-cols-2">
          <Bidang label="Nama siswa *" htmlFor="b-siswa" className="sm:col-span-2">
            <Pilih id="b-siswa" value={siswaId} onChange={(e) => setSiswaId(e.target.value)}>
              <option value="">— Pilih siswa —</option>
              {[...db.siswa]
                .sort((a, b) => a.nama.localeCompare(b.nama))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nama} ({s.nis})
                  </option>
                ))}
            </Pilih>
          </Bidang>
          <Bidang label="Jenis pembayaran *" htmlFor="b-jenis">
            <Pilih id="b-jenis" value={jenis} onChange={(e) => setJenis(e.target.value as JenisBiaya)}>
              {JENIS_BIAYA.map((j) => (
                <option key={j.kode} value={j.kode}>
                  {j.label}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <div className="grid grid-cols-2 gap-3">
            <Bidang label="Bulan *" htmlFor="b-bulan">
              <Pilih id="b-bulan" value={bulan} onChange={(e) => setBulan(e.target.value)}>
                {opsiBulan.map((b) => (
                  <option key={b.value} value={b.value}>
                    {b.label}
                  </option>
                ))}
              </Pilih>
            </Bidang>
            <Bidang label="Tahun *" htmlFor="b-tahun">
              <Pilih id="b-tahun" value={tahun} onChange={(e) => setTahun(e.target.value)}>
                {TAHUN.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Pilih>
            </Bidang>
          </div>
          <Bidang label="Nominal tagihan (Rp)" htmlFor="b-nominal">
            <Input
              id="b-nominal"
              type="number"
              min={0}
              disabled={Boolean(tagihan)}
              value={tagihan ? String(tagihan.nominal) : nominalBaru}
              placeholder={String(tarif)}
              onChange={(e) => setNominalBaru(e.target.value)}
            />
          </Bidang>
          <Bidang label="Jumlah pembayaran (Rp) *" htmlFor="b-jumlah">
            <div className="flex gap-2">
              <Input id="b-jumlah" type="number" min={0} value={jumlah} onChange={(e) => setJumlah(e.target.value)} />
              <Button type="button" variant="outline" onClick={() => setJumlah(String(sisa))} disabled={sisa <= 0}>
                Lunasi
              </Button>
            </div>
          </Bidang>
          <Bidang label="Tanggal pembayaran *" htmlFor="b-tanggal">
            <Input id="b-tanggal" type="date" max={hari} value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          </Bidang>
          <Bidang label="Metode pembayaran *" htmlFor="b-metode">
            <Pilih id="b-metode" value={metode} onChange={(e) => setMetode(e.target.value as Metode)}>
              {METODE.map((m) => (
                <option key={m} value={m}>
                  {m === "QRIS" ? "QRIS (pencatatan manual)" : m}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <Bidang label="Nama petugas penerima *" htmlFor="b-petugas">
            <Input id="b-petugas" value={petugas} onChange={(e) => setPetugas(e.target.value)} />
          </Bidang>
          <Bidang label="Keterangan" htmlFor="b-ket">
            <Textarea id="b-ket" rows={1} value={keterangan} onChange={(e) => setKeterangan(e.target.value)} />
          </Bidang>
        </div>

        <aside className="grid content-start gap-3 rounded-2xl bg-cream p-4">
          <p className="text-sm font-semibold">Ringkasan tagihan</p>
          {!siswaId ? (
            <p className="text-sm text-muted-foreground">Pilih siswa untuk melihat tagihannya.</p>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                {tagihan
                  ? `Tagihan ${labelJenis(jenis)} ${namaBulan(Number(bulan))} ${tahun} sudah ada.`
                  : "Tagihan untuk periode ini belum ada dan akan dibuat otomatis saat pembayaran disimpan."}
              </p>
              <dl className="grid gap-1.5 text-sm">
                {(
                  [
                    ["Nominal tagihan", rupiah(nominal)],
                    ["Sudah dibayar", rupiah(sudah)],
                    ["Sisa sebelum bayar", rupiah(sisa)],
                    ["Pembayaran ini", rupiah(bayar)],
                  ] as const
                ).map(([a, b]) => (
                  <div key={a} className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">{a}</dt>
                    <dd className="font-semibold">{b}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-2 border-t pt-2">
                  <dt className="font-semibold">Sisa tagihan</dt>
                  <dd className="font-display text-lg font-semibold" data-testid="sisa-setelah">
                    {rupiah(sisaSetelah)}
                  </dd>
                </div>
              </dl>
              {tagihan && <LencanaTagihan status={tagihan.status} />}
            </>
          )}
          {galat && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {galat}
            </p>
          )}
          <Button type="submit" disabled={sibuk || (Boolean(tagihan) && sisa <= 0)}>
            <Save /> {tagihan && sisa <= 0 ? "Tagihan sudah lunas" : "Simpan pembayaran"}
          </Button>
        </aside>
      </form>
      <KuitansiDialog pembayaranId={kuitansi} onTutup={() => setKuitansi(null)} />
    </Panel>
  );
}

/* ================= Riwayat ================= */
export function RiwayatPembayaran() {
  const db = useDB();
  const hari = hariIniISO();
  const [cari, setCari] = useState("");
  const [jenis, setJenis] = useState("");
  const [bulan, setBulan] = useState("");
  const [tahun, setTahun] = useState("");
  const [edit, setEdit] = useState<Pembayaran | null>(null);
  const [kuitansi, setKuitansi] = useState<string | null>(null);
  const peta = new Map(daftarTagihan(db, hari).map((t) => [t.id, t]));
  const q = cari.trim().toLowerCase();
  const baris = db.pembayaran
    .map((x) => ({ x, t: peta.get(x.tagihanId) }))
    .filter(({ x, t }) => !q || (t?.siswaNama.toLowerCase().includes(q) ?? false) || x.no.toLowerCase().includes(q))
    .filter(({ t }) => !jenis || t?.jenis === jenis)
    .filter(({ t }) => !bulan || t?.bulan === Number(bulan))
    .filter(({ t }) => !tahun || t?.tahun === Number(tahun))
    .sort((a, b) => b.x.tanggal.localeCompare(a.x.tanggal) || b.x.no.localeCompare(a.x.no));

  const hapus = async (x: Pembayaran) => {
    if (!(await konfirmasi("Hapus transaksi?", `Transaksi ${x.no} sebesar ${rupiah(x.jumlah)} akan dihapus dan sisa tagihan dihitung ulang.`))) return;
    ubah((d) => ({ ...d, pembayaran: d.pembayaran.filter((y) => y.id !== x.id) }));
    toast.success("Transaksi berhasil dihapus.");
  };

  return (
    <Panel judul="Riwayat pembayaran" ket={`${baris.length} transaksi · total ${rupiah(baris.reduce((a, r) => a + r.x.jumlah, 0))}`}>
      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Cari nama atau no. transaksi…" aria-label="Cari transaksi" value={cari} onChange={(e) => setCari(e.target.value)} />
        </div>
        <Pilih aria-label="Filter jenis pembayaran" value={jenis} onChange={(e) => setJenis(e.target.value)}>
          <option value="">Semua jenis</option>
          {JENIS_BIAYA.map((j) => (
            <option key={j.kode} value={j.kode}>
              {j.label}
            </option>
          ))}
        </Pilih>
        <PilihBulanTahun bulan={bulan} tahun={tahun} onBulan={setBulan} onTahun={setTahun} semua />
      </div>
      <TabelData
        baris={baris}
        kunci={(r) => r.x.id}
        kosong="Belum ada transaksi yang cocok."
        kolom={[
          { judul: "Tanggal", sel: (r) => tglPendek(r.x.tanggal) },
          { judul: "No. transaksi", sel: (r) => r.x.no },
          { judul: "Nama siswa", sel: (r) => <span className="font-semibold">{r.t?.siswaNama ?? "-"}</span> },
          { judul: "Kelompok", sel: (r) => r.t?.kelasNama ?? "-" },
          { judul: "Jenis", sel: (r) => (r.t ? labelJenis(r.t.jenis) : "-") },
          { judul: "Periode", sel: (r) => (r.t ? `${namaBulan(r.t.bulan)} ${r.t.tahun}` : "-") },
          { judul: "Total tagihan", kanan: true, sel: (r) => rupiah(r.t?.nominal ?? 0) },
          { judul: "Dibayar", kanan: true, sel: (r) => <span className="font-semibold">{rupiah(r.x.jumlah)}</span> },
          { judul: "Sisa tagihan", kanan: true, sel: (r) => rupiah(r.t?.sisa ?? 0) },
          { judul: "Metode", sel: (r) => r.x.metode },
          { judul: "Status", sel: (r) => (r.t ? <LencanaTagihan status={r.t.status} /> : "-") },
          {
            judul: "Aksi",
            kanan: true,
            sel: (r) => (
              <div className="flex items-center justify-end gap-1">
                <Button size="sm" variant="outline" onClick={() => setKuitansi(r.x.id)}>
                  <Receipt /> Kuitansi
                </Button>
                <AksiBaris nama={`transaksi ${r.x.no}`} onEdit={() => setEdit(r.x)} onHapus={() => void hapus(r.x)} />
              </div>
            ),
          },
        ]}
      />
      <FormDialog
        buka={edit !== null}
        onTutup={() => setEdit(null)}
        judul={`Edit transaksi ${edit?.no ?? ""}`}
        kolom={[
          { name: "jumlah", label: "Jumlah pembayaran (Rp)", type: "number", wajib: true },
          { name: "tanggal", label: "Tanggal pembayaran", type: "date", wajib: true },
          { name: "metode", label: "Metode pembayaran", type: "select", wajib: true, options: METODE.map((m) => ({ value: m, label: m })) },
          { name: "petugas", label: "Nama petugas penerima", wajib: true },
          { name: "keterangan", label: "Keterangan", type: "textarea" },
        ]}
        awal={edit ? { jumlah: String(edit.jumlah), tanggal: edit.tanggal, metode: edit.metode, petugas: edit.petugas, keterangan: edit.keterangan } : {}}
        onSimpan={(v) => {
          if (!edit) return;
          const d = getDB();
          const t = d.tagihan.find((x) => x.id === edit.tagihanId);
          const lain = d.pembayaran.filter((x) => x.tagihanId === edit.tagihanId && x.id !== edit.id).reduce((a, x) => a + x.jumlah, 0);
          const jumlah = Number(v["jumlah"]);
          if (!(jumlah > 0)) return "Jumlah pembayaran harus lebih dari nol.";
          if (t && lain + jumlah > t.nominal) return `Jumlah melebihi sisa tagihan. Maksimal ${rupiah(t.nominal - lain)}.`;
          if ((v["tanggal"] ?? "") > hari) return "Tanggal pembayaran tidak boleh melewati hari ini.";
          setDB({
            ...d,
            pembayaran: d.pembayaran.map((x) =>
              x.id === edit.id
                ? { ...x, jumlah, tanggal: v["tanggal"] ?? x.tanggal, metode: (v["metode"] ?? x.metode) as Metode, petugas: v["petugas"] ?? x.petugas, keterangan: v["keterangan"] ?? "" }
                : x,
            ),
          });
          toast.success("Transaksi berhasil diperbarui.");
        }}
      />
      <KuitansiDialog pembayaranId={kuitansi} onTutup={() => setKuitansi(null)} />
    </Panel>
  );
}

/* ================= Laporan keuangan ================= */
export function LaporanKeuangan() {
  const db = useDB();
  const hari = hariIniISO();
  const [dari, setDari] = useState("");
  const [sampai, setSampai] = useState("");
  const [bulan, setBulan] = useState("");
  const [tahun, setTahun] = useState("");
  const [kelas, setKelas] = useState("");
  const [jenis, setJenis] = useState("");
  const semua = daftarTagihan(db, hari);
  const cocok = (t: TagihanLengkap) =>
    (!bulan || t.bulan === Number(bulan)) && (!tahun || t.tahun === Number(tahun)) && (!kelas || t.kelasId === kelas) && (!jenis || t.jenis === jenis);
  const tagihan = semua.filter(cocok);
  const peta = new Map(tagihan.map((t) => [t.id, t]));
  const bayar = db.pembayaran
    .filter((x) => peta.has(x.tagihanId))
    .filter((x) => (!dari || x.tanggal >= dari) && (!sampai || x.tanggal <= sampai))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const totalJenis = (j: JenisBiaya[]) => bayar.filter((x) => j.includes(peta.get(x.tagihanId)?.jenis ?? "lainnya")).reduce((a, x) => a + x.jumlah, 0);
  const tunggakan = tagihan.filter((t) => t.sisa > 0);
  const perBulan = new Map<string, { jumlah: number; n: number }>();
  const perTa = new Map<string, { jumlah: number; n: number }>();
  for (const x of bayar) {
    const kb = x.tanggal.slice(0, 7);
    const b = perBulan.get(kb) ?? { jumlah: 0, n: 0 };
    perBulan.set(kb, { jumlah: b.jumlah + x.jumlah, n: b.n + 1 });
    const ta = tahunAjaranDari(dariISO(x.tanggal));
    const a = perTa.get(ta) ?? { jumlah: 0, n: 0 };
    perTa.set(ta, { jumlah: a.jumlah + x.jumlah, n: a.n + 1 });
  }
  const barisBulan = [...perBulan.entries()].sort().map(([k, v]) => [`${namaBulan(Number(k.slice(5, 7)))} ${k.slice(0, 4)}`, v.n, v.jumlah] as [string, number, number]);
  const barisTa = [...perTa.entries()].sort().map(([k, v]) => [k, v.n, v.jumlah] as [string, number, number]);
  const ringkas: [string, number][] = [
    ["Total pemasukan SPP", totalJenis(["spp"])],
    ["Total pemasukan pendaftaran", totalJenis(["pendaftaran"])],
    ["Total pemasukan seragam", totalJenis(["seragam"])],
    ["Total pemasukan kegiatan", totalJenis(["kegiatan"])],
    ["Total pemasukan lainnya", totalJenis(["perlengkapan", "lainnya"])],
    ["Total tunggakan", tunggakan.reduce((a, t) => a + t.sisa, 0)],
  ];
  const kolomTrx = ["Tanggal", "No. Transaksi", "NIS", "Nama Siswa", "Kelompok", "Jenis", "Periode", "Metode", "Jumlah (Rp)"];
  const barisTrx = bayar.map((x) => {
    const t = peta.get(x.tagihanId);
    return [tglPendek(x.tanggal), x.no, t?.nis ?? "-", t?.siswaNama ?? "-", t?.kelasNama ?? "-", t ? labelJenis(t.jenis) : "-", t ? `${namaBulan(t.bulan)} ${t.tahun}` : "-", x.metode, x.jumlah];
  });
  const kolomTunggak = ["NIS", "Nama Siswa", "Kelompok", "Jenis", "Periode", "Tagihan (Rp)", "Dibayar (Rp)", "Sisa (Rp)", "Jatuh Tempo", "Status"];
  const barisTunggak = tunggakan.map((t) => [t.nis, t.siswaNama, t.kelasNama, labelJenis(t.jenis), `${namaBulan(t.bulan)} ${t.tahun}`, t.nominal, t.dibayar, t.sisa, tglPendek(t.jatuhTempo), t.status]);
  const sub = [
    dari || sampai ? `Tanggal ${dari ? tglPendek(dari) : "awal"} s.d. ${sampai ? tglPendek(sampai) : "sekarang"}` : "Semua tanggal",
    bulan ? namaBulan(Number(bulan)) : "",
    tahun,
    kelas ? (db.kelas.find((k) => k.id === kelas)?.nama ?? "") : "Semua kelompok",
    jenis ? labelJenis(jenis as JenisBiaya) : "Semua jenis pembayaran",
  ]
    .filter(Boolean)
    .join(" · ");
  const pdf = () =>
    buatPdfLaporan({
      judul: "Laporan Keuangan",
      sub,
      kolom: kolomTrx,
      baris: barisTrx.map((b) => b.map((s, i) => (i === 8 ? rupiah(Number(s)) : s))),
      ringkasan: [...ringkas.map(([a, b]) => `${a}: ${rupiah(b)}`), `Siswa/tagihan belum lunas: ${tunggakan.length}`],
    });
  const excel = () =>
    void eksporExcel("Laporan-Keuangan", [
      { nama: "Ringkasan", kolom: ["Keterangan", "Jumlah (Rp)"], baris: ringkas },
      { nama: "Transaksi", kolom: kolomTrx, baris: barisTrx },
      { nama: "Belum Lunas", kolom: kolomTunggak, baris: barisTunggak },
      { nama: "Rekap per Bulan", kolom: ["Bulan", "Jumlah Transaksi", "Pemasukan (Rp)"], baris: barisBulan },
      { nama: "Rekap per Tahun Ajaran", kolom: ["Tahun Ajaran", "Jumlah Transaksi", "Pemasukan (Rp)"], baris: barisTa },
    ]);

  return (
    <div className="grid gap-4">
      <Panel
        judul="Laporan keuangan"
        ket={sub}
        aksi={<TombolEkspor onExcel={excel} onPdf={() => void pdf().then((d) => unduhPdf(d, "Laporan-Keuangan"))} onCetak={() => void pdf().then(cetakPdf)} />}
      >
        <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
          <Bidang label="Dari tanggal" htmlFor="lk-dari">
            <Input id="lk-dari" type="date" value={dari} onChange={(e) => setDari(e.target.value)} />
          </Bidang>
          <Bidang label="Sampai tanggal" htmlFor="lk-sampai">
            <Input id="lk-sampai" type="date" value={sampai} onChange={(e) => setSampai(e.target.value)} />
          </Bidang>
          <Bidang label="Bulan tagihan">
            <Pilih aria-label="Bulan tagihan" value={bulan} onChange={(e) => setBulan(e.target.value)}>
              <option value="">Semua bulan</option>
              {opsiBulan.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <Bidang label="Tahun tagihan">
            <Pilih aria-label="Tahun tagihan" value={tahun} onChange={(e) => setTahun(e.target.value)}>
              <option value="">Semua tahun</option>
              {TAHUN.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <Bidang label="Kelompok">
            <Pilih aria-label="Kelompok" value={kelas} onChange={(e) => setKelas(e.target.value)}>
              <option value="">Semua kelompok</option>
              {db.kelas.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.nama}
                </option>
              ))}
            </Pilih>
          </Bidang>
          <Bidang label="Jenis pembayaran">
            <Pilih aria-label="Jenis pembayaran" value={jenis} onChange={(e) => setJenis(e.target.value)}>
              <option value="">Semua jenis</option>
              {JENIS_BIAYA.map((j) => (
                <option key={j.kode} value={j.kode}>
                  {j.label}
                </option>
              ))}
            </Pilih>
          </Bidang>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {ringkas.map(([a, b], i) => (
            <div key={a} className={`rounded-xl p-3 ${i === 5 ? "bg-destructive/10" : "bg-muted"}`}>
              <p className="text-xs text-muted-foreground">{a}</p>
              <p className="font-display text-lg font-semibold">{rupiah(b)}</p>
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel judul="Rekap pembayaran per bulan">
          <TabelData
            baris={barisBulan}
            kunci={(r) => r[0]}
            kosong="Belum ada pembayaran."
            kolom={[
              { judul: "Bulan", sel: (r) => r[0] },
              { judul: "Transaksi", kanan: true, sel: (r) => r[1] },
              { judul: "Pemasukan", kanan: true, sel: (r) => rupiah(r[2]) },
            ]}
          />
        </Panel>
        <Panel judul="Rekap pembayaran per tahun ajaran">
          <TabelData
            baris={barisTa}
            kunci={(r) => r[0]}
            kosong="Belum ada pembayaran."
            kolom={[
              { judul: "Tahun ajaran", sel: (r) => r[0] },
              { judul: "Transaksi", kanan: true, sel: (r) => r[1] },
              { judul: "Pemasukan", kanan: true, sel: (r) => rupiah(r[2]) },
            ]}
          />
        </Panel>
      </div>
      <Panel judul="Daftar siswa belum membayar" ket={`${tunggakan.length} tagihan belum lunas`}>
        <TabelData
          baris={tunggakan}
          kunci={(t) => t.id}
          kosong="Semua tagihan sudah lunas."
          kolom={[
            { judul: "NIS", sel: (t) => t.nis },
            { judul: "Nama siswa", sel: (t) => <span className="font-semibold">{t.siswaNama}</span> },
            { judul: "Kelompok", sel: (t) => t.kelasNama },
            { judul: "Jenis", sel: (t) => labelJenis(t.jenis) },
            { judul: "Periode", sel: (t) => `${namaBulan(t.bulan)} ${t.tahun}` },
            { judul: "Sisa", kanan: true, sel: (t) => rupiah(t.sisa) },
            { judul: "Jatuh tempo", sel: (t) => tglPendek(t.jatuhTempo) },
            { judul: "Status", sel: (t) => <LencanaTagihan status={t.status} /> },
          ]}
        />
      </Panel>
    </div>
  );
}

/* ================= Pengaturan biaya ================= */
export function PengaturanBiaya() {
  const db = useDB();
  const [b, setB] = useState<Biaya>(db.biaya);
  const [kSiswa, setKSiswa] = useState("");
  const [kNominal, setKNominal] = useState("");
  const [kKet, setKKet] = useState("");
  const namaSiswa = new Map(db.siswa.map((s) => [s.id, s.nama]));
  const simpan = (e: React.FormEvent) => {
    e.preventDefault();
    if (JENIS_BIAYA.some((j) => !(b[j.kode] >= 0))) return toast.error("Nominal biaya harus berupa angka nol atau lebih.");
    if (!(b.tanggalJatuhTempo >= 1 && b.tanggalJatuhTempo <= 31)) return toast.error("Tanggal jatuh tempo harus antara 1 dan 31.");
    if (!/^\d{4}\/\d{4}$/.test(b.tahunAjaran)) return toast.error("Tahun ajaran ditulis seperti 2026/2027.");
    ubah((d) => ({ ...d, biaya: b }));
    toast.success("Pengaturan biaya berhasil disimpan. Tarif baru berlaku untuk tagihan berikutnya.");
  };
  const tambahKeringanan = () => {
    const n = Number(kNominal);
    if (!kSiswa || !(n > 0)) return toast.error("Pilih siswa dan isi nominal potongan.");
    if (n > b.spp) return toast.error("Potongan tidak boleh melebihi nominal SPP.");
    setB((x) => ({ ...x, keringanan: [...x.keringanan.filter((k) => k.siswaId !== kSiswa), { siswaId: kSiswa, nominal: n, keterangan: kKet.trim() }] }));
    setKSiswa("");
    setKNominal("");
    setKKet("");
  };
  return (
    <form onSubmit={simpan} noValidate className="grid gap-4">
      <Panel judul="Pengaturan biaya sekolah" ket="Nominal contoh ini bebas diubah. Perubahan tidak mengubah tagihan yang sudah dibuat.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {JENIS_BIAYA.map((j) => (
            <Bidang key={j.kode} label={`${j.label} (Rp)`} htmlFor={`pb-${j.kode}`}>
              <Input id={`pb-${j.kode}`} type="number" min={0} value={String(b[j.kode])} onChange={(e) => setB((x) => ({ ...x, [j.kode]: Number(e.target.value) }))} />
              <span className="text-xs text-muted-foreground">{rupiah(b[j.kode] || 0)}</span>
            </Bidang>
          ))}
          <Bidang label="Tanggal jatuh tempo setiap bulan" htmlFor="pb-jt">
            <Input id="pb-jt" type="number" min={1} max={31} value={String(b.tanggalJatuhTempo)} onChange={(e) => setB((x) => ({ ...x, tanggalJatuhTempo: Number(e.target.value) }))} />
          </Bidang>
          <Bidang label="Tahun ajaran" htmlFor="pb-ta">
            <Input id="pb-ta" value={b.tahunAjaran} onChange={(e) => setB((x) => ({ ...x, tahunAjaran: e.target.value }))} />
          </Bidang>
          <div className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <label htmlFor="pb-guru" className="text-sm">
              <span className="font-semibold">Izinkan guru melihat status pembayaran</span>
              <span className="block text-xs text-muted-foreground">Hanya siswa di kelasnya, tanpa bisa mengubah.</span>
            </label>
            <Switch id="pb-guru" checked={b.guruLihatPembayaran} onCheckedChange={(v) => setB((x) => ({ ...x, guruLihatPembayaran: v }))} />
          </div>
        </div>
      </Panel>
      <Panel judul="Potongan atau keringanan SPP" ket="Potongan mengurangi nominal SPP bulanan siswa saat tagihan dibuat">
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_minmax(0,1fr)_auto]">
          <Pilih aria-label="Siswa penerima keringanan" value={kSiswa} onChange={(e) => setKSiswa(e.target.value)}>
            <option value="">— Pilih siswa —</option>
            {db.siswa.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nama}
              </option>
            ))}
          </Pilih>
          <Input type="number" min={0} placeholder="Potongan (Rp)" aria-label="Nominal potongan" value={kNominal} onChange={(e) => setKNominal(e.target.value)} />
          <Input placeholder="Keterangan" aria-label="Keterangan keringanan" value={kKet} onChange={(e) => setKKet(e.target.value)} />
          <Button type="button" variant="outline" onClick={tambahKeringanan}>
            <Plus /> Tambah
          </Button>
        </div>
        {b.keringanan.length === 0 ? (
          <Kosong>Belum ada keringanan.</Kosong>
        ) : (
          <ul className="mt-3 divide-y rounded-xl border text-sm">
            {b.keringanan.map((k) => (
              <li key={k.siswaId} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{namaSiswa.get(k.siswaId) ?? "(siswa dihapus)"}</p>
                  <p className="truncate text-xs text-muted-foreground">{k.keterangan || "Tanpa keterangan"}</p>
                </div>
                <span className="font-semibold">- {rupiah(k.nominal)}</span>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-8 text-destructive"
                  aria-label={`Hapus keringanan ${namaSiswa.get(k.siswaId) ?? ""}`}
                  onClick={() => setB((x) => ({ ...x, keringanan: x.keringanan.filter((y) => y.siswaId !== k.siswaId) }))}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <div className="flex justify-end">
        <Button type="submit">
          <Save /> Simpan pengaturan biaya
        </Button>
      </div>
    </form>
  );
}
