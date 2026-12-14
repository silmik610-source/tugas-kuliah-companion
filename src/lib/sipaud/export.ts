// Ekspor Excel dan PDF. Pustaka dimuat di peramban saja, lalu disimpan agar klik berikutnya langsung jalan.
import type { jsPDF as JsPDF } from "jspdf";
import { labelJenis, namaBulan, rupiah, terbilang, tgl } from "./format";
import { ASPEK, NILAI, type JenisBiaya, type Perkembangan } from "./types";

type Pustaka = {
  XLSX: typeof import("xlsx");
  jsPDF: typeof JsPDF;
  autoTable: (typeof import("jspdf-autotable"))["default"];
};
let pustaka: Pustaka | null = null;
export async function muatPustaka(): Promise<Pustaka> {
  if (!pustaka) {
    const [x, j, a] = await Promise.all([import("xlsx"), import("jspdf"), import("jspdf-autotable")]);
    pustaka = { XLSX: x, jsPDF: j.jsPDF, autoTable: a.default };
  }
  return pustaka;
}

export type Sel = string | number;
export interface Lembar {
  nama: string;
  kolom: string[];
  baris: Sel[][];
}

export async function eksporExcel(namaFile: string, lembar: Lembar[]) {
  const { XLSX } = await muatPustaka();
  const wb = XLSX.utils.book_new();
  for (const l of lembar) {
    const ws = XLSX.utils.aoa_to_sheet([l.kolom, ...l.baris]);
    ws["!cols"] = l.kolom.map((k, i) => ({
      wch: Math.min(40, Math.max(k.length, ...l.baris.map((b) => String(b[i] ?? "").length)) + 2),
    }));
    XLSX.utils.book_append_sheet(wb, ws, l.nama.slice(0, 31));
  }
  XLSX.writeFile(wb, `${namaFile}.xlsx`);
}

const SAGE: [number, number, number] = [110, 140, 112];
const BLUSH: [number, number, number] = [232, 170, 170];
const TINTA: [number, number, number] = [45, 55, 48];

function logo(doc: JsPDF, x: number, y: number, r: number) {
  doc.setFillColor(...SAGE);
  doc.circle(x, y, r, "F");
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(x - r * 0.62, y - r * 0.12, r * 0.58, r * 0.62, 0.6, 0.6, "F");
  doc.roundedRect(x + r * 0.04, y - r * 0.12, r * 0.58, r * 0.62, 0.6, 0.6, "F");
  doc.setFillColor(...BLUSH);
  doc.circle(x, y - r * 0.45, r * 0.22, "F");
}
function kop(doc: JsPDF, judul: string, sub: string): number {
  const w = doc.internal.pageSize.getWidth();
  logo(doc, 22, 19, 8);
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("PAUD AL WAHID", 34, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("SIPAUD AL WAHID — Sistem Informasi Manajemen PAUD", 34, 22.5);
  doc.setDrawColor(...SAGE);
  doc.setLineWidth(0.6);
  doc.line(14, 30, w - 14, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12.5);
  doc.text(judul, 14, 39);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(95, 105, 98);
  if (sub) doc.text(sub, 14, 44.5);
  doc.setTextColor(...TINTA);
  return sub ? 50 : 45;
}

export interface LaporanPdf {
  judul: string;
  sub: string;
  kolom: string[];
  baris: Sel[][];
  ringkasan: string[];
}
export async function buatPdfLaporan(l: LaporanPdf): Promise<JsPDF> {
  const { jsPDF, autoTable } = await muatPustaka();
  const doc = new jsPDF({ orientation: l.kolom.length > 6 ? "landscape" : "portrait", unit: "mm", format: "a4" });
  let y = kop(doc, l.judul, l.sub);
  doc.setFontSize(9.5);
  for (const r of l.ringkasan) {
    doc.text(r, 14, y + 2);
    y += 5;
  }
  autoTable(doc, {
    startY: y + 3,
    head: [l.kolom],
    body: l.baris.map((b) => b.map((s) => String(s))),
    styles: { fontSize: 8, cellPadding: 1.8, textColor: TINTA },
    headStyles: { fillColor: SAGE, textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [249, 245, 236] },
    margin: { left: 14, right: 14 },
  });
  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(130, 135, 130);
    doc.text(
      `Dicetak ${tgl(new Date().toISOString().slice(0, 10))} · Halaman ${i} dari ${n}`,
      14,
      doc.internal.pageSize.getHeight() - 8,
    );
  }
  return doc;
}

export function unduhPdf(doc: JsPDF, namaFile: string) {
  doc.save(`${namaFile}.pdf`);
}
export function cetakPdf(doc: JsPDF) {
  doc.autoPrint();
  const url = doc.output("bloburl");
  const w = window.open(String(url), "_blank");
  if (!w) doc.save("cetak.pdf");
}

export interface DataKuitansi {
  no: string;
  siswaNama: string;
  nis: string;
  kelasNama: string;
  jenis: JenisBiaya;
  bulan: number;
  tahun: number;
  jumlah: number;
  tanggal: string;
  metode: string;
  petugas: string;
  keterangan: string;
  nominalTagihan: number;
  sisa: number;
}
export async function buatKuitansi(k: DataKuitansi): Promise<JsPDF> {
  const { jsPDF } = await muatPustaka();
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a5" });
  const w = doc.internal.pageSize.getWidth();
  doc.setDrawColor(...SAGE);
  doc.setLineWidth(0.8);
  doc.roundedRect(8, 8, w - 16, 132, 3, 3, "S");
  logo(doc, 24, 23, 9);
  doc.setTextColor(...TINTA);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("PAUD AL WAHID", 38, 21);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Sistem Informasi Manajemen PAUD · Administrasi Keuangan", 38, 27);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("KUITANSI PEMBAYARAN", w - 16, 20, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text(`No. ${k.no}`, w - 16, 26.5, { align: "right" });
  doc.setLineWidth(0.4);
  doc.line(14, 36, w - 14, 36);

  const kiri: [string, string][] = [
    ["Nama Siswa", k.siswaNama],
    ["Nomor Induk", k.nis],
    ["Kelompok", k.kelasNama],
    ["Jenis Pembayaran", labelJenis(k.jenis)],
    ["Periode", `${namaBulan(k.bulan)} ${k.tahun}`],
  ];
  const kanan: [string, string][] = [
    ["Tanggal Bayar", tgl(k.tanggal)],
    ["Metode", k.metode],
    ["Petugas Penerima", k.petugas],
    ["Nominal Tagihan", rupiah(k.nominalTagihan)],
    ["Sisa Tagihan", k.sisa <= 0 ? "Rp 0 (Lunas)" : rupiah(k.sisa)],
  ];
  doc.setFontSize(10);
  kiri.forEach(([a, b], i) => {
    const y = 46 + i * 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(95, 105, 98);
    doc.text(a, 16, y);
    doc.setTextColor(...TINTA);
    doc.setFont("helvetica", "bold");
    doc.text(`: ${b}`, 52, y);
  });
  kanan.forEach(([a, b], i) => {
    const y = 46 + i * 8;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(95, 105, 98);
    doc.text(a, 112, y);
    doc.setTextColor(...TINTA);
    doc.setFont("helvetica", "bold");
    doc.text(`: ${b}`, 148, y);
  });

  doc.setFillColor(238, 244, 237);
  doc.roundedRect(14, 88, w - 28, 20, 2, 2, "F");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(95, 105, 98);
  doc.text("Jumlah dibayar", 18, 95);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...TINTA);
  doc.text(rupiah(k.jumlah), 18, 103.5);
  doc.setFont("helvetica", "italic");
  doc.setFontSize(9);
  doc.text(doc.splitTextToSize(`Terbilang: ${terbilang(k.jumlah)}`, 100), 82, 96);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(doc.splitTextToSize(`Keterangan: ${k.keterangan || "-"}`, 110), 16, 116);
  doc.text(tgl(k.tanggal), w - 50, 114, { align: "center" });
  doc.text("Petugas Penerima,", w - 50, 119, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.text(k.petugas, w - 50, 134, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(130, 135, 130);
  doc.text("Kuitansi ini sah sebagai bukti pembayaran yang dicatat oleh administrasi sekolah.", 16, 135);
  return doc;
}

export async function buatLaporanPerkembangan(
  anak: { nama: string; nis: string; kelas: string },
  catatan: Perkembangan[],
): Promise<JsPDF> {
  const { jsPDF, autoTable } = await muatPustaka();
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = kop(doc, "Laporan Perkembangan Anak", `${anak.nama} · NIS ${anak.nis} · ${anak.kelas}`);
  const lebar = doc.internal.pageSize.getWidth() - 28;
  for (const c of catatan) {
    if (y > 200) {
      doc.addPage();
      y = 20;
    }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(`${c.periode} — ${tgl(c.tanggal)}`, 14, y + 3);
    autoTable(doc, {
      startY: y + 6,
      head: [["Aspek Perkembangan", "Capaian"]],
      body: ASPEK.map((a) => {
        const n = c.nilai[a.key];
        return [a.label, `${n} — ${NILAI.find((x) => x.kode === n)?.label ?? ""}`];
      }),
      styles: { fontSize: 9, cellPadding: 2, textColor: TINTA },
      headStyles: { fillColor: SAGE, textColor: 255 },
      margin: { left: 14, right: 14 },
    });
    y = ((doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY ?? y) + 6;
    doc.setFontSize(9.5);
    for (const [judul, isi] of [
      ["Catatan guru", c.catatan],
      ["Rekomendasi stimulasi", c.rekomendasi],
    ] as const) {
      doc.setFont("helvetica", "bold");
      doc.text(judul, 14, y);
      doc.setFont("helvetica", "normal");
      const baris = doc.splitTextToSize(isi || "-", lebar) as string[];
      doc.text(baris, 14, y + 5);
      y += 5 + baris.length * 4.6 + 3;
    }
    doc.setFontSize(9);
    doc.text(`Guru: ${c.guruNama}`, 14, y);
    y += 10;
  }
  doc.setFontSize(8);
  doc.setTextColor(130, 135, 130);
  doc.text(
    "Penilaian bersifat deskriptif untuk memantau tumbuh kembang anak, bukan untuk membandingkan antarsiswa.",
    14,
    doc.internal.pageSize.getHeight() - 8,
  );
  return doc;
}

export async function eksporLaporan(aksi: "excel" | "pdf" | "cetak", l: LaporanPdf, namaFile: string) {
  if (aksi === "excel") {
    await eksporExcel(namaFile, [{ nama: l.judul, kolom: l.kolom, baris: l.baris }]);
    return;
  }
  const doc = await buatPdfLaporan(l);
  if (aksi === "pdf") unduhPdf(doc, namaFile);
  else cetakPdf(doc);
}
