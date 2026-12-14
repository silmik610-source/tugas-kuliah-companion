// Penyimpanan data di peramban (LocalStorage). Hanya dipakai dari halaman setelah masuk.
import { useSyncExternalStore } from "react";
import { buatDataAwal } from "./seed";
import type { DB, Guru, Role, Sesi, Siswa } from "./types";

const KUNCI_DB = "sipaud_alwahid_db_v1";
const KUNCI_SESI = "sipaud_alwahid_sesi_v1";
export const PASSWORD_DEMO = "alwahid123";
export const AKUN_DEMO: { role: Role; email: string; label: string }[] = [
  { role: "admin", email: "admin@alwahid.sch.id", label: "Admin / Kepala Sekolah" },
  { role: "guru", email: "guru@alwahid.sch.id", label: "Guru" },
  { role: "orangtua", email: "orangtua@alwahid.sch.id", label: "Orang Tua" },
];

const DB_KOSONG: DB = {
  versi: 1,
  siswa: [],
  guru: [],
  kelas: [],
  presensi: [],
  kegiatan: [],
  perkembangan: [],
  biaya: {
    spp: 0,
    pendaftaran: 0,
    seragam: 0,
    kegiatan: 0,
    perlengkapan: 0,
    lainnya: 0,
    tanggalJatuhTempo: 10,
    tahunAjaran: "",
    guruLihatPembayaran: false,
    keringanan: [],
  },
  tagihan: [],
  pembayaran: [],
  agenda: [],
  pengumuman: [],
};

const pendengar = new Set<() => void>();
let db: DB | null = null;
let sesi: Sesi | null | undefined;

function kabari() {
  pendengar.forEach((l) => l());
}
function langganan(l: () => void) {
  pendengar.add(l);
  return () => {
    pendengar.delete(l);
  };
}

export function validDB(x: unknown): x is DB {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return (
    ["siswa", "guru", "kelas", "presensi", "kegiatan", "perkembangan", "tagihan", "pembayaran", "agenda", "pengumuman"].every(
      (k) => Array.isArray(o[k]),
    ) &&
    typeof o["biaya"] === "object" &&
    o["biaya"] !== null
  );
}

export function getDB(): DB {
  if (db) return db;
  if (typeof window === "undefined") return DB_KOSONG;
  try {
    const mentah = window.localStorage.getItem(KUNCI_DB);
    if (mentah) {
      const isi: unknown = JSON.parse(mentah);
      if (validDB(isi)) db = isi;
    }
  } catch {
    db = null;
  }
  if (!db) {
    db = buatDataAwal(new Date());
    window.localStorage.setItem(KUNCI_DB, JSON.stringify(db));
  }
  return db;
}
export function setDB(baru: DB) {
  db = baru;
  window.localStorage.setItem(KUNCI_DB, JSON.stringify(baru));
  kabari();
}
export function ubah(fn: (d: DB) => DB) {
  setDB(fn(getDB()));
}
export function resetData() {
  setDB(buatDataAwal(new Date()));
}
export function useDB(): DB {
  return useSyncExternalStore(langganan, getDB, () => DB_KOSONG);
}

export function getSesi(): Sesi | null {
  if (typeof window === "undefined") return null;
  if (sesi === undefined) {
    try {
      const mentah = window.localStorage.getItem(KUNCI_SESI);
      sesi = mentah ? (JSON.parse(mentah) as Sesi) : null;
    } catch {
      sesi = null;
    }
  }
  return sesi;
}
export function useSesi(): Sesi | null {
  return useSyncExternalStore(langganan, getSesi, () => null);
}
export function masuk(pengenal: string, password: string): Sesi | null {
  const p = pengenal.trim().toLowerCase();
  const akun = AKUN_DEMO.find((a) => a.email === p || a.email.split("@")[0] === p);
  if (!akun || password !== PASSWORD_DEMO) return null;
  sesi = { role: akun.role, email: akun.email };
  window.localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi));
  kabari();
  return sesi;
}
export function keluar() {
  sesi = null;
  window.localStorage.removeItem(KUNCI_SESI);
  kabari();
}

export interface Pengguna {
  role: Role;
  email: string;
  nama: string;
  labelPeran: string;
  guru: Guru | null;
  anak: Siswa | null;
  /** Kelas yang boleh dikelola. Untuk admin: semua kelas. */
  kelasIds: string[];
}
export function infoPengguna(d: DB, s: Sesi | null): Pengguna {
  if (!s || s.role === "orangtua") {
    const anak = s ? (d.siswa.find((x) => x.id === "s01") ?? d.siswa[0] ?? null) : null;
    return {
      role: "orangtua",
      email: s?.email ?? "",
      nama: anak?.namaOrtu ?? "Orang Tua",
      labelPeran: anak ? `Orang tua ${anak.nama.split(" ")[0]}` : "Orang Tua",
      guru: null,
      anak,
      kelasIds: anak ? [anak.kelasId] : [],
    };
  }
  if (s.role === "guru") {
    const guru =
      d.guru.find((g) => g.email === s.email) ?? d.guru.find((g) => g.kelasId !== "") ?? null;
    const kelasIds = d.kelas
      .filter((k) => guru && (k.waliId === guru.id || k.id === guru.kelasId))
      .map((k) => k.id);
    return {
      role: "guru",
      email: s.email,
      nama: guru?.nama ?? "Guru",
      labelPeran: guru?.jabatan ?? "Guru",
      guru,
      anak: null,
      kelasIds,
    };
  }
  return {
    role: "admin",
    email: s.email,
    nama: "Silmi Kaffah",
    labelPeran: "Admin / Kepala Sekolah",
    guru: null,
    anak: null,
    kelasIds: d.kelas.map((k) => k.id),
  };
}
export function usePengguna(): Pengguna {
  const d = useDB();
  const s = useSesi();
  return infoPengguna(d, s);
}
/** Siswa yang boleh dilihat akun ini. */
export function siswaTerlihat(d: DB, p: Pengguna): Siswa[] {
  if (p.role === "admin") return d.siswa;
  if (p.role === "guru") return d.siswa.filter((s) => p.kelasIds.includes(s.kelasId));
  return p.anak ? d.siswa.filter((s) => s.id === p.anak?.id) : [];
}
