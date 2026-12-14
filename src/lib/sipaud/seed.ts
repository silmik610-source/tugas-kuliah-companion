// Data contoh untuk demonstrasi. Dibuat sekali saat aplikasi pertama dibuka, bukan transaksi nyata.
import { jatuhTempoBulan, nomorTransaksi } from "./calc";
import { tahunAjaranDari, toISO } from "./format";
import type {
  Agenda,
  AspekKey,
  DB,
  JenisBiaya,
  Kegiatan,
  Metode,
  Nilai,
  Pembayaran,
  Pengumuman,
  Perkembangan,
  Presensi,
  Siswa,
  StatusHadir,
  Tagihan,
} from "./types";

function acak(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SISWA: [string, "L" | "P", string, string, string, string, string][] = [
  ["Aisyah Putri Ramadhani", "P", "Bandung", "2021-04-12", "Budi Ramadhan", "081234560101", "Jl. Melati No. 12, RT 03/RW 05"],
  ["Muhammad Rafa Alfarizi", "L", "Jakarta", "2021-08-03", "Hendra Alfarizi", "081234560102", "Jl. Kenanga No. 7, RT 01/RW 02"],
  ["Kirana Larasati", "P", "Yogyakarta", "2021-11-21", "Sri Wahyuni", "081234560103", "Jl. Anggrek No. 25, RT 04/RW 01"],
  ["Dimas Aditya Pratama", "L", "Surabaya", "2022-01-15", "Agus Pratama", "081234560104", "Jl. Cempaka No. 3, RT 02/RW 06"],
  ["Nabila Zahra Khairunnisa", "P", "Bogor", "2021-06-30", "Lina Marlina", "081234560105", "Jl. Dahlia No. 18, RT 05/RW 03"],
  ["Bagas Wicaksono", "L", "Semarang", "2021-09-09", "Joko Wicaksono", "081234560106", "Jl. Mawar No. 41, RT 01/RW 04"],
  ["Salsabila Nur Azizah", "P", "Tasikmalaya", "2022-02-27", "Ujang Saepudin", "081234560107", "Jl. Flamboyan No. 9, RT 03/RW 02"],
  ["I Made Arya Wiguna", "L", "Denpasar", "2021-12-05", "I Wayan Wiguna", "081234560108", "Jl. Teratai No. 14, RT 02/RW 01"],
  ["Zahra Amelia Putri", "P", "Bandung", "2020-05-18", "Rudi Hartono", "081234560109", "Jl. Melati No. 30, RT 03/RW 05"],
  ["Fathan Al Ghifari", "L", "Depok", "2020-07-22", "Fajar Nugroho", "081234560110", "Jl. Bougenville No. 5, RT 06/RW 02"],
  ["Cahaya Maharani", "P", "Malang", "2020-10-11", "Dian Maharani", "081234560111", "Jl. Kamboja No. 22, RT 01/RW 03"],
  ["Yohanes Kevin Simanjuntak", "L", "Medan", "2020-03-29", "Robert Simanjuntak", "081234560112", "Jl. Seruni No. 16, RT 04/RW 04"],
  ["Keisha Anindita", "P", "Cirebon", "2020-12-02", "Wulan Sari", "081234560113", "Jl. Tulip No. 8, RT 02/RW 05"],
  ["Raka Bimantara", "L", "Solo", "2020-08-14", "Bambang Bimantara", "081234560114", "Jl. Kenanga No. 33, RT 05/RW 01"],
  ["Hana Humaira", "P", "Padang", "2021-01-07", "Yusuf Rahman", "081234560115", "Jl. Anggrek No. 2, RT 03/RW 03"],
  ["Arjuna Satria Nugraha", "L", "Makassar", "2020-06-25", "Andi Nugraha", "081234560116", "Jl. Dahlia No. 27, RT 01/RW 06"],
];

export function buatDataAwal(now: Date): DB {
  const r = acak(20261214);
  const hariIni = toISO(now);
  const ta = tahunAjaranDari(now);
  const tahunMulai = Number(ta.split("/")[0]);

  const kelas = [
    { id: "k-a", nama: "Kelompok A", waliId: "g2", tahunAjaran: ta, jadwal: "Senin–Jumat, 07.30–10.30", ruang: "Ruang Melati" },
    { id: "k-b", nama: "Kelompok B", waliId: "g3", tahunAjaran: ta, jadwal: "Senin–Jumat, 07.30–11.00", ruang: "Ruang Mawar" },
  ];
  const guru = [
    { id: "g1", kode: "GR-001", nama: "Silmi Kaffah, S.Pd.", nip: "19880412 201001 2 001", jabatan: "Kepala Sekolah", pendidikan: "S1 PG-PAUD", hp: "081298760001", email: "admin@alwahid.sch.id", kelasId: "", status: "Tetap Yayasan" },
    { id: "g2", kode: "GR-002", nama: "Siti Nurhaliza, S.Pd.", nip: "19920817 201503 2 002", jabatan: "Wali Kelas", pendidikan: "S1 PG-PAUD", hp: "081298760002", email: "guru@alwahid.sch.id", kelasId: "k-a", status: "Tetap Yayasan" },
    { id: "g3", kode: "GR-003", nama: "Dewi Anggraini, S.Pd.", nip: "19900305 201407 2 003", jabatan: "Wali Kelas", pendidikan: "S1 PG-PAUD", hp: "081298760003", email: "dewi@alwahid.sch.id", kelasId: "k-b", status: "Tetap Yayasan" },
    { id: "g4", kode: "GR-004", nama: "Rina Marlina", nip: "GTY-2019-004", jabatan: "Guru Pendamping", pendidikan: "SMA/Sederajat", hp: "081298760004", email: "rina@alwahid.sch.id", kelasId: "k-a", status: "Honorer" },
    { id: "g5", kode: "GR-005", nama: "Fitriani Rahma, S.Pd.", nip: "GTY-2020-005", jabatan: "Guru Pendamping", pendidikan: "S1 Pendidikan Islam Anak Usia Dini", hp: "081298760005", email: "fitri@alwahid.sch.id", kelasId: "k-b", status: "Honorer" },
    { id: "g6", kode: "GR-006", nama: "Ahmad Fauzi, S.Pd.I.", nip: "GTY-2018-006", jabatan: "Guru Agama", pendidikan: "S1 Pendidikan Agama Islam", hp: "081298760006", email: "fauzi@alwahid.sch.id", kelasId: "", status: "Tetap Yayasan" },
    { id: "g7", kode: "GR-007", nama: "Nurul Hidayah, A.Md.", nip: "TU-2021-007", jabatan: "Tenaga Administrasi", pendidikan: "D3 Administrasi", hp: "081298760007", email: "tu@alwahid.sch.id", kelasId: "", status: "Kontrak" },
  ];
  const siswa: Siswa[] = SISWA.map((s, i) => ({
    id: `s${String(i + 1).padStart(2, "0")}`,
    nis: `${String(tahunMulai).slice(2)}${i < 8 ? "1" : "2"}${String(i + 1).padStart(3, "0")}`,
    nama: s[0],
    jk: s[1],
    tempatLahir: s[2],
    tanggalLahir: s[3],
    namaOrtu: s[4],
    hpOrtu: s[5],
    alamat: s[6],
    kelasId: i < 8 ? "k-a" : "k-b",
    tahunAjaran: ta,
  }));

  // Presensi hari sekolah selama kurang lebih lima minggu terakhir
  const presensi: Presensi[] = [];
  for (let mundur = 34; mundur >= 0; mundur--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - mundur);
    if (d.getDay() === 0 || d.getDay() === 6) continue;
    const tanggal = toISO(d);
    siswa.forEach((s, i) => {
      const peluang = i === 5 ? 0.62 : i === 12 ? 0.76 : 0.9;
      const x = r();
      const sisa = (1 - peluang) / 3;
      const status: StatusHadir =
        x < peluang ? "Hadir" : x < peluang + sisa ? "Izin" : x < peluang + sisa * 2 ? "Sakit" : "Alpa";
      presensi.push({ id: `p-${tanggal}-${s.id}`, siswaId: s.id, tanggal, status });
    });
  }

  // Tagihan dan pembayaran
  const biaya = {
    spp: 150000,
    pendaftaran: 300000,
    seragam: 350000,
    kegiatan: 100000,
    perlengkapan: 125000,
    lainnya: 50000,
    tanggalJatuhTempo: 20,
    tahunAjaran: ta,
    guruLihatPembayaran: true,
    keringanan: [{ siswaId: "s07", nominal: 50000, keterangan: "Keringanan keluarga" }],
  };
  const tagihan: Tagihan[] = [];
  const pembayaran: Pembayaran[] = [];
  const metode: Metode[] = ["Tunai", "Transfer bank", "QRIS", "Tunai"];
  const bayar = (t: Tagihan, jumlah: number, tanggal: string, i: number, ket: string) => {
    const tg = tanggal > hariIni ? hariIni : tanggal;
    pembayaran.push({
      id: `b-${t.id}-${pembayaran.length}`,
      no: nomorTransaksi(pembayaran, tg),
      tagihanId: t.id,
      jumlah,
      tanggal: tg,
      metode: metode[i % metode.length] ?? "Tunai",
      petugas: "Nurul Hidayah, A.Md.",
      keterangan: ket,
    });
  };
  const tambah = (s: Siswa, jenis: JenisBiaya, bulan: number, tahun: number, nominal: number): Tagihan => {
    const t: Tagihan = {
      id: `t-${s.id}-${jenis}-${tahun}-${bulan}`,
      siswaId: s.id,
      jenis,
      bulan,
      tahun,
      nominal,
      jatuhTempo: jatuhTempoBulan(biaya.tanggalJatuhTempo, bulan, tahun),
      keterangan: "",
    };
    tagihan.push(t);
    return t;
  };
  const tgl = (tahun: number, bulan: number, hari: number) =>
    `${tahun}-${String(bulan).padStart(2, "0")}-${String(hari).padStart(2, "0")}`;

  siswa.forEach((s, i) => {
    const daftar = tambah(s, "pendaftaran", 7, tahunMulai, biaya.pendaftaran);
    bayar(daftar, daftar.nominal, tgl(tahunMulai, 7, 8 + (i % 6)), i, "Lunas saat pendaftaran");
    const seragam = tambah(s, "seragam", 7, tahunMulai, biaya.seragam);
    if (i % 6 === 2) bayar(seragam, 200000, tgl(tahunMulai, 7, 15), i, "Cicilan pertama seragam");
    else bayar(seragam, seragam.nominal, tgl(tahunMulai, 7, 12 + (i % 5)), i, "");
  });
  for (let k = -3; k <= 0; k++) {
    const d = new Date(now.getFullYear(), now.getMonth() + k, 1);
    const bulan = d.getMonth() + 1;
    const tahun = d.getFullYear();
    siswa.forEach((s, i) => {
      const potongan = biaya.keringanan.find((x) => x.siswaId === s.id)?.nominal ?? 0;
      const t = tambah(s, "spp", bulan, tahun, biaya.spp - potongan);
      const hari = 3 + (i % 9);
      if (k <= -2) {
        if (!(i === 5 && k === -2)) bayar(t, t.nominal, tgl(tahun, bulan, hari), i, "");
      } else if (k === -1) {
        if (i === 5) return;
        if (i % 5 === 3) bayar(t, 75000, tgl(tahun, bulan, hari), i, "Cicilan SPP");
        else bayar(t, t.nominal, tgl(tahun, bulan, hari), i, "");
      } else if (i % 3 === 0) {
        bayar(t, t.nominal, tgl(tahun, bulan, hari), i, "");
      } else if (i === 1 || i === 7) {
        bayar(t, 50000, tgl(tahun, bulan, hari), i, "Cicilan SPP");
      }
    });
    if (k === -1) {
      siswa.forEach((s, i) => {
        const t = tambah(s, "kegiatan", bulan, tahun, biaya.kegiatan);
        if (i % 4 !== 0) bayar(t, t.nominal, tgl(tahun, bulan, 5 + (i % 10)), i, "Kunjungan edukasi");
      });
    }
  }

  const mundur = (n: number) => toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() - n));
  const maju = (n: number) => toISO(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

  const kegiatan: Kegiatan[] = [
    { id: "kg1", tanggal: mundur(0), kelasId: "k-a", tema: "Tanaman", subtema: "Bagian-bagian tanaman", tujuan: "Anak mengenal akar, batang, daun, dan bunga.", pembukaan: "Berdoa, bernyanyi “Lihat Kebunku”, dan bercakap-cakap tentang tanaman di rumah.", inti: "Mengamati tanaman di halaman, menempel daun kering, dan menanam biji kacang hijau.", penutup: "Menceritakan hasil karya, berdoa pulang.", guruId: "g2", catatan: "Anak antusias saat menanam biji." },
    { id: "kg2", tanggal: mundur(1), kelasId: "k-b", tema: "Kendaraan", subtema: "Kendaraan darat", tujuan: "Anak menyebutkan jenis kendaraan darat dan kegunaannya.", pembukaan: "Senam pagi, berdoa, tebak suara kendaraan.", inti: "Menyusun balok menjadi bus, menghitung roda, mewarnai gambar kereta.", penutup: "Tanya jawab dan pesan keselamatan di jalan.", guruId: "g3", catatan: "" },
    { id: "kg3", tanggal: mundur(4), kelasId: "k-a", tema: "Binatang", subtema: "Binatang peliharaan", tujuan: "Anak menyayangi binatang ciptaan Tuhan.", pembukaan: "Bernyanyi “Kucingku Belang Tiga”.", inti: "Menirukan gerak binatang, meronce bentuk ikan, mengenal huruf awal nama binatang.", penutup: "Bercerita tentang binatang kesayangan.", guruId: "g2", catatan: "Perlu pendampingan saat meronce." },
    { id: "kg4", tanggal: mundur(6), kelasId: "k-b", tema: "Alam Semesta", subtema: "Matahari, bulan, dan bintang", tujuan: "Anak mengenal benda langit dan waktu siang-malam.", pembukaan: "Berdoa dan mengamati langit pagi.", inti: "Membuat kolase bintang, percobaan bayangan dengan senter.", penutup: "Menyanyikan “Bintang Kecil”.", guruId: "g5", catatan: "" },
    { id: "kg5", tanggal: mundur(8), kelasId: "k-a", tema: "Keluargaku", subtema: "Anggota keluarga", tujuan: "Anak menyebutkan anggota keluarga dan perannya.", pembukaan: "Bercakap-cakap tentang keluarga.", inti: "Menggambar keluarga, bermain peran di sudut rumah-rumahan.", penutup: "Mengucapkan terima kasih kepada orang tua.", guruId: "g4", catatan: "" },
    { id: "kg6", tanggal: mundur(11), kelasId: "k-b", tema: "Diriku", subtema: "Panca indra", tujuan: "Anak mengenal fungsi panca indra.", pembukaan: "Tepuk anggota tubuh.", inti: "Menebak rasa, meraba benda dalam kotak misteri.", penutup: "Bersyukur atas panca indra.", guruId: "g3", catatan: "Kegiatan kotak misteri sangat disukai." },
    { id: "kg7", tanggal: mundur(13), kelasId: "k-a", tema: "Lingkunganku", subtema: "Sekolahku", tujuan: "Anak mengenal lingkungan sekolah dan menjaga kebersihan.", pembukaan: "Jalan pagi keliling sekolah.", inti: "Memilah sampah, membersihkan kelas bersama.", penutup: "Evaluasi dan doa.", guruId: "g2", catatan: "" },
  ];

  const pola: Nilai[][] = [
    ["BSH", "BSH", "MB", "BSH", "BSB", "BSH", "MB"],
    ["BSB", "BSH", "BSH", "BSH", "BSH", "BSB", "BSH"],
    ["BSH", "MB", "MB", "BSH", "BSH", "MB", "BSH"],
    ["BSH", "BSH", "BSB", "MB", "BSH", "BSH", "BSH"],
  ];
  const kunci: AspekKey[] = ["agama", "jatiDiri", "literasi", "sosial", "motorik", "bahasa", "mandiri"];
  const nilaiDari = (n: Nilai[]) =>
    Object.fromEntries(kunci.map((k, i) => [k, n[i] ?? "MB"])) as Record<AspekKey, Nilai>;
  const perkembangan: Perkembangan[] = siswa.map((s, i) => ({
    id: `pk-${s.id}`,
    siswaId: s.id,
    tanggal: mundur(20 + (i % 5)),
    periode: "Semester 1 — Tengah Semester",
    nilai: nilaiDari(pola[i % pola.length] ?? []),
    catatan: `${s.nama.split(" ")[0]} menunjukkan perkembangan yang baik, senang mengikuti kegiatan kelas dan mulai terbiasa bekerja sama dengan teman.`,
    rekomendasi: "Biasakan membaca buku cerita bersama di rumah dan beri kesempatan anak merapikan mainannya sendiri.",
    guruNama: i < 8 ? "Siti Nurhaliza, S.Pd." : "Dewi Anggraini, S.Pd.",
  }));
  perkembangan.push({
    id: "pk-s01-2",
    siswaId: "s01",
    tanggal: mundur(3),
    periode: "Semester 1 — Akhir Semester",
    nilai: nilaiDari(["BSB", "BSH", "BSH", "BSH", "BSB", "BSH", "BSH"]),
    catatan: "Aisyah semakin percaya diri bercerita di depan kelas dan mampu menyelesaikan tugas tanpa bantuan.",
    rekomendasi: "Lanjutkan kebiasaan bercerita sebelum tidur dan ajak anak menulis namanya sendiri.",
    guruNama: "Siti Nurhaliza, S.Pd.",
  });

  const agenda: Agenda[] = [
    { id: "a1", judul: "Upacara dan senam pagi bersama", tanggal: maju(0), kategori: "Kegiatan Mingguan", deskripsi: "Seluruh kelompok berkumpul di halaman pukul 07.30." },
    { id: "a2", judul: "Sentra bermain peran", tanggal: maju(1), kategori: "Jadwal Pembelajaran", deskripsi: "Kelompok A dan B bergantian menggunakan sudut bermain peran." },
    { id: "a3", judul: "Makan sehat bersama", tanggal: maju(2), kategori: "Kegiatan Harian", deskripsi: "Anak membawa bekal sayur dan buah." },
    { id: "a4", judul: "Pertemuan orang tua dan pembagian laporan perkembangan", tanggal: maju(4), kategori: "Pertemuan Orang Tua", deskripsi: "Pukul 09.00 di aula. Mohon hadir tepat waktu." },
    { id: "a5", judul: "Kunjungan edukasi ke kebun sayur", tanggal: maju(7), kategori: "Kegiatan Khusus", deskripsi: "Anak mengenakan seragam olahraga dan topi." },
    { id: "a6", judul: "Libur akhir semester", tanggal: maju(10), kategori: "Hari Libur", deskripsi: "Kegiatan belajar diliburkan." },
    { id: "a7", judul: "Peringatan hari besar keagamaan", tanggal: maju(16), kategori: "Hari Besar", deskripsi: "Lomba mewarnai dan cerita islami." },
    { id: "a8", judul: "Praktik mencuci tangan", tanggal: mundur(3), kategori: "Kegiatan Harian", deskripsi: "Pembiasaan hidup bersih dan sehat." },
    { id: "a9", judul: "Kelas parenting: pola asuh positif", tanggal: mundur(9), kategori: "Pertemuan Orang Tua", deskripsi: "Narasumber psikolog anak." },
  ];
  const pengumuman: Pengumuman[] = [
    { id: "n1", judul: "Jatuh tempo pembayaran SPP bulan ini", isi: `Pembayaran SPP bulan ini paling lambat tanggal ${biaya.tanggalJatuhTempo}. Pembayaran dapat dilakukan tunai di ruang tata usaha atau melalui transfer bank.`, kategori: "Jatuh Tempo", tanggal: mundur(2), penulis: "Silmi Kaffah", penulisRole: "admin" },
    { id: "n2", judul: "Pertemuan orang tua dan pembagian laporan perkembangan", isi: "Orang tua/wali dimohon hadir pada pertemuan akhir semester di aula sekolah pukul 09.00.", kategori: "Kegiatan Sekolah", tanggal: mundur(1), penulis: "Silmi Kaffah", penulisRole: "admin" },
    { id: "n3", judul: "Perlengkapan kunjungan ke kebun sayur", isi: "Anak membawa topi, botol minum, dan baju ganti. Bekal makan disediakan sekolah.", kategori: "Perlengkapan Sekolah", tanggal: mundur(3), penulis: "Siti Nurhaliza, S.Pd.", penulisRole: "guru" },
    { id: "n4", judul: "Jadwal libur akhir semester", isi: "Kegiatan belajar diliburkan selama dua minggu dan masuk kembali pada awal bulan depan.", kategori: "Jadwal Libur", tanggal: mundur(5), penulis: "Silmi Kaffah", penulisRole: "admin" },
    { id: "n5", judul: "Kelas parenting bulan depan", isi: "Tema: membangun kemandirian anak sejak dini. Terbuka untuk semua orang tua.", kategori: "Parenting", tanggal: mundur(8), penulis: "Dewi Anggraini, S.Pd.", penulisRole: "guru" },
    { id: "n6", judul: "Informasi pembayaran melalui transfer", isi: "Pembayaran melalui transfer atau QRIS dicatat secara manual oleh tata usaha setelah bukti diterima.", kategori: "Pembayaran SPP", tanggal: mundur(12), penulis: "Silmi Kaffah", penulisRole: "admin" },
  ];

  return { versi: 1, siswa, guru, kelas, presensi, kegiatan, perkembangan, biaya, tagihan, pembayaran, agenda, pengumuman };
}
