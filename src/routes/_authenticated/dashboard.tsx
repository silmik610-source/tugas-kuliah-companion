import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  CircleDollarSign,
  GraduationCap,
  HeartPulse,
  Mail,
  Percent,
  School,
  UserCheck,
  UserX,
  Users,
  Wallet,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import ilustrasi from "@/assets/ilustrasi-dashboard.jpg.asset.json";
import { KartuStat, Kosong, LencanaHadir, LencanaTagihan, Lencana, Panel } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import { daftarTagihan, persenHadir, rekapPresensi } from "@/lib/sipaud/calc";
import { BULAN, dariISO, hariIniISO, labelJenis, namaBulan, rupiah, tgl, tglPendek } from "@/lib/sipaud/format";
import { siswaTerlihat, useDB, usePengguna } from "@/lib/sipaud/store";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — SIPAUD AL WAHID" }] }),
  component: Dashboard,
});

function Sambutan({ nama, ket }: { nama: string; ket: string }) {
  return (
    <section className="grid items-center gap-4 overflow-hidden rounded-3xl border bg-cream p-5 shadow-soft sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-primary">{tgl(hariIniISO())}</p>
        <h2 className="mt-1 text-2xl font-semibold sm:text-3xl">Selamat datang, {nama}</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">{ket}</p>
      </div>
      <img
        src={ilustrasi.url}
        alt="Ilustrasi guru membacakan buku cerita kepada anak-anak"
        width={1100}
        height={733}
        fetchPriority="high"
        className="hidden h-36 w-auto rounded-2xl object-cover sm:block lg:h-44"
      />
    </section>
  );
}

function AgendaDanInfo() {
  const db = useDB();
  const hari = hariIniISO();
  const agenda = db.agenda.filter((a) => a.tanggal >= hari).sort((a, b) => a.tanggal.localeCompare(b.tanggal)).slice(0, 5);
  const info = [...db.pengumuman].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 4);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        judul="Jadwal kegiatan sekolah"
        ket="Agenda terdekat"
        aksi={
          <Button asChild size="sm" variant="outline">
            <Link to="/jadwal">Lihat kalender</Link>
          </Button>
        }
      >
        {agenda.length === 0 ? (
          <Kosong>Belum ada agenda mendatang.</Kosong>
        ) : (
          <ul className="grid gap-2">
            {agenda.map((a) => {
              const d = dariISO(a.tanggal);
              return (
                <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl bg-muted p-2.5">
                  <div className="grid w-12 place-items-center rounded-lg bg-card py-1 text-center leading-tight">
                    <span className="font-display text-lg font-semibold">{d.getDate()}</span>
                    <span className="text-[10px] text-muted-foreground">{BULAN[d.getMonth()]?.slice(0, 3)}</span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{a.judul}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.kategori}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
      <Panel
        judul="Informasi dan pengumuman"
        ket="Kabar terbaru dari sekolah"
        aksi={
          <Button asChild size="sm" variant="outline">
            <Link to="/pengumuman">Semua pengumuman</Link>
          </Button>
        }
      >
        {info.length === 0 ? (
          <Kosong>Belum ada pengumuman.</Kosong>
        ) : (
          <ul className="grid gap-2">
            {info.map((n) => (
              <li key={n.id} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Lencana warna="blush">{n.kategori}</Lencana>
                  <span className="text-xs text-muted-foreground">{tglPendek(n.tanggal)}</span>
                </div>
                <p className="mt-1.5 text-sm font-semibold">{n.judul}</p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{n.isi}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function DashboardOrangTua() {
  const db = useDB();
  const p = usePengguna();
  const anak = p.anak;
  if (!anak) return <Kosong>Data anak belum tersedia.</Kosong>;
  const kelas = db.kelas.find((k) => k.id === anak.kelasId);
  const rekap = rekapPresensi([anak], db.presensi, { bulan: null, tahunAjaran: null })[0];
  const tagihan = daftarTagihan(db, hariIniISO()).filter((t) => t.siswaId === anak.id);
  const belum = tagihan.filter((t) => t.status !== "Lunas").sort((a, b) => a.jatuhTempo.localeCompare(b.jatuhTempo));
  const hariIni = db.presensi.find((x) => x.siswaId === anak.id && x.tanggal === hariIniISO());
  const kembang = db.perkembangan.filter((x) => x.siswaId === anak.id).sort((a, b) => b.tanggal.localeCompare(a.tanggal))[0];
  return (
    <>
      <Sambutan
        nama={p.nama}
        ket={`Pantau kehadiran, perkembangan, dan pembayaran ${anak.nama} di ${kelas?.nama ?? "PAUD Al Wahid"}.`}
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KartuStat icon={Users} label="Nama anak" nilai={anak.nama} ket={`NIS ${anak.nis} · ${kelas?.nama ?? "-"}`} />
        <KartuStat icon={UserCheck} label="Kehadiran hari ini" nilai={hariIni?.status ?? "Belum diisi"} warna="cream" />
        <KartuStat
          icon={Percent}
          label="Persentase kehadiran"
          nilai={`${(rekap?.persen ?? 0).toLocaleString("id-ID")}%`}
          ket={`${rekap?.hadir ?? 0} hadir dari ${rekap?.total ?? 0} hari belajar`}
        />
        <KartuStat
          icon={Wallet}
          label="Total tunggakan"
          nilai={rupiah(belum.reduce((a, t) => a + t.sisa, 0))}
          ket={`${belum.length} tagihan belum lunas`}
          warna={belum.length > 0 ? "blush" : "sage"}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          judul="Tagihan yang perlu dibayar"
          ket="Pembayaran dicatat oleh tata usaha sekolah"
          aksi={
            <Button asChild size="sm" variant="outline">
              <Link to="/anak" search={{ tab: "pembayaran" }}>
                Lihat riwayat
              </Link>
            </Button>
          }
        >
          {belum.length === 0 ? (
            <Kosong>Semua tagihan sudah lunas. Terima kasih.</Kosong>
          ) : (
            <ul className="grid gap-2">
              {belum.map((t) => (
                <li key={t.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {labelJenis(t.jenis)} {namaBulan(t.bulan)} {t.tahun}
                    </p>
                    <p className="text-xs text-muted-foreground">Jatuh tempo {tglPendek(t.jatuhTempo)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">{rupiah(t.sisa)}</p>
                    <LencanaTagihan status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel
          judul="Perkembangan terbaru"
          aksi={
            <Button asChild size="sm" variant="outline">
              <Link to="/anak" search={{ tab: "perkembangan" }}>
                Lihat lengkap
              </Link>
            </Button>
          }
        >
          {kembang ? (
            <div className="text-sm">
              <p className="font-semibold">{kembang.periode}</p>
              <p className="text-xs text-muted-foreground">
                {tgl(kembang.tanggal)} · {kembang.guruNama}
              </p>
              <p className="mt-2">{kembang.catatan}</p>
              <p className="mt-2 rounded-xl bg-accent p-3 text-accent-foreground">
                <span className="font-semibold">Rekomendasi stimulasi: </span>
                {kembang.rekomendasi}
              </p>
            </div>
          ) : (
            <Kosong>Belum ada catatan perkembangan.</Kosong>
          )}
        </Panel>
      </div>
      <AgendaDanInfo />
    </>
  );
}

function Dashboard() {
  const db = useDB();
  const p = usePengguna();
  if (p.role === "orangtua") return <DashboardOrangTua />;

  const hari = hariIniISO();
  const siswa = siswaTerlihat(db, p);
  const ids = new Set(siswa.map((s) => s.id));
  const presensi = db.presensi.filter((x) => ids.has(x.siswaId));
  const hariIni = presensi.filter((x) => x.tanggal === hari);
  const hitung = (s: string) => hariIni.filter((x) => x.status === s).length;
  const rata = persenHadir(presensi.filter((x) => x.status === "Hadir").length, presensi.length);
  const lihatKeuangan = p.role === "admin" || db.biaya.guruLihatPembayaran;
  const tagihan = daftarTagihan(db, hari).filter((t) => ids.has(t.siswaId));
  const idTagihan = new Map(tagihan.map((t) => [t.id, t]));
  const bayar = db.pembayaran.filter((x) => idTagihan.has(x.tagihanId));
  const awalan = hari.slice(0, 7);
  const sppBulanIni = bayar
    .filter((x) => x.tanggal.startsWith(awalan) && idTagihan.get(x.tagihanId)?.jenis === "spp")
    .reduce((a, x) => a + x.jumlah, 0);
  const now = dariISO(hari);
  const sppKini = tagihan.filter((t) => t.jenis === "spp" && t.bulan === now.getMonth() + 1 && t.tahun === now.getFullYear());
  const sudah = sppKini.filter((t) => t.status === "Lunas").length;

  const tanggalUnik = [...new Set(presensi.map((x) => x.tanggal))].sort().slice(-10);
  const dataHadir = tanggalUnik.map((t) => {
    const r = presensi.filter((x) => x.tanggal === t);
    const d = dariISO(t);
    return {
      tanggal: `${d.getDate()}/${d.getMonth() + 1}`,
      Hadir: r.filter((x) => x.status === "Hadir").length,
      Izin: r.filter((x) => x.status === "Izin").length,
      Sakit: r.filter((x) => x.status === "Sakit").length,
      Alpa: r.filter((x) => x.status === "Alpa").length,
    };
  });
  const dataUang = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const kunci = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      bulan: BULAN[d.getMonth()]?.slice(0, 3) ?? "",
      Pemasukan: bayar.filter((x) => x.tanggal.startsWith(kunci)).reduce((a, x) => a + x.jumlah, 0),
    };
  });
  const namaSiswa = new Map(siswa.map((s) => [s.id, s.nama]));
  const presensiBaru = [...presensi].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 7);
  const bayarBaru = [...bayar].sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.no.localeCompare(a.no)).slice(0, 6);
  const jumlahKelas = p.role === "admin" ? db.kelas.length : p.kelasIds.length;

  return (
    <>
      <Sambutan
        nama={p.nama}
        ket={
          p.role === "admin"
            ? "Ringkasan administrasi dan kegiatan PAUD Al Wahid hari ini."
            : "Ringkasan kelas yang Anda ampu hari ini. Jangan lupa mengisi presensi."
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KartuStat icon={Users} label="Total peserta didik" nilai={siswa.length} />
        <KartuStat icon={GraduationCap} label="Total guru" nilai={db.guru.length} warna="blush" />
        <KartuStat icon={School} label="Total kelas" nilai={jumlahKelas} warna="cream" />
        <KartuStat icon={Percent} label="Rata-rata kehadiran" nilai={`${rata.toLocaleString("id-ID")}%`} />
        <KartuStat icon={UserCheck} label="Hadir hari ini" nilai={hitung("Hadir")} />
        <KartuStat icon={Mail} label="Izin hari ini" nilai={hitung("Izin")} warna="blush" />
        <KartuStat icon={HeartPulse} label="Sakit hari ini" nilai={hitung("Sakit")} warna="kuning" />
        <KartuStat icon={UserX} label="Alpa hari ini" nilai={hitung("Alpa")} warna="merah" />
        {lihatKeuangan && (
          <>
            <KartuStat icon={CircleDollarSign} label="Pemasukan SPP bulan ini" nilai={rupiah(sppBulanIni)} />
            <KartuStat
              icon={AlertCircle}
              label="Tagihan belum dibayar"
              nilai={rupiah(tagihan.reduce((a, t) => a + t.sisa, 0))}
              warna="merah"
            />
            <KartuStat icon={BadgeCheck} label="Sudah bayar SPP bulan ini" nilai={`${sudah} siswa`} />
            <KartuStat icon={Wallet} label="Belum bayar SPP bulan ini" nilai={`${sppKini.length - sudah} siswa`} warna="blush" />
          </>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel judul="Statistik kehadiran siswa" ket="10 hari belajar terakhir">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dataHadir} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                <XAxis dataKey="tanggal" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "var(--muted)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Hadir" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="Izin" stackId="a" fill="var(--chart-2)" />
                <Bar dataKey="Sakit" stackId="a" fill="var(--chart-3)" />
                <Bar dataKey="Alpa" stackId="a" fill="var(--chart-4)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        {lihatKeuangan ? (
          <Panel judul="Pemasukan keuangan bulanan" ket="Semua jenis pembayaran, 6 bulan terakhir">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dataUang} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                  <XAxis dataKey="bulan" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v: number) => (v >= 1_000_000 ? `${v / 1_000_000} jt` : `${v / 1000} rb`)}
                  />
                  <Tooltip cursor={{ fill: "var(--muted)" }} formatter={(v) => rupiah(Number(v))} />
                  <Bar dataKey="Pemasukan" fill="var(--chart-2)" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        ) : (
          <Panel judul="Kalender" ket="Lihat agenda sekolah bulan ini">
            <div className="grid h-64 place-items-center">
              <Button asChild>
                <Link to="/jadwal">
                  <CalendarDays /> Buka jadwal dan kalender
                </Link>
              </Button>
            </div>
          </Panel>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          judul="Riwayat presensi terbaru"
          aksi={
            <Button asChild size="sm" variant="outline">
              <Link to="/presensi">Isi presensi</Link>
            </Button>
          }
        >
          {presensiBaru.length === 0 ? (
            <Kosong>Belum ada presensi.</Kosong>
          ) : (
            <ul className="divide-y text-sm">
              {presensiBaru.map((x) => (
                <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{namaSiswa.get(x.siswaId) ?? "-"}</p>
                    <p className="text-xs text-muted-foreground">{tglPendek(x.tanggal)}</p>
                  </div>
                  <LencanaHadir status={x.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {lihatKeuangan && (
          <Panel
            judul="Riwayat pembayaran SPP terbaru"
            aksi={
              <Button asChild size="sm" variant="outline">
                <Link to="/keuangan">Buka keuangan</Link>
              </Button>
            }
          >
            {bayarBaru.length === 0 ? (
              <Kosong>Belum ada pembayaran.</Kosong>
            ) : (
              <ul className="divide-y text-sm">
                {bayarBaru.map((x) => {
                  const t = idTagihan.get(x.tagihanId);
                  return (
                    <li key={x.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{t?.siswaNama ?? "-"}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {t ? `${labelJenis(t.jenis)} ${namaBulan(t.bulan)} ${t.tahun}` : ""} · {tglPendek(x.tanggal)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold">{rupiah(x.jumlah)}</p>
                        {t && <LencanaTagihan status={t.status} />}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}
      </div>
      <AgendaDanInfo />
    </>
  );
}
