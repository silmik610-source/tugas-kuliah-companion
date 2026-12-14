import {
  Baby,
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  School,
  Settings,
  Sprout,
  Users,
  Wallet,
} from "lucide-react";
import type { Role } from "@/lib/sipaud/types";

export const MENU = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, peran: ["admin", "guru", "orangtua"], grup: "Utama" },
  { to: "/anak", label: "Anak Saya", icon: Baby, peran: ["orangtua"], grup: "Utama" },
  { to: "/siswa", label: "Peserta Didik", icon: Users, peran: ["admin", "guru"], grup: "Data Sekolah" },
  { to: "/guru", label: "Guru & Tendik", icon: GraduationCap, peran: ["admin"], grup: "Data Sekolah" },
  { to: "/kelas", label: "Data Kelas", icon: School, peran: ["admin", "guru"], grup: "Data Sekolah" },
  { to: "/presensi", label: "Presensi Siswa", icon: ClipboardCheck, peran: ["admin", "guru"], grup: "Kegiatan Belajar" },
  { to: "/rekap-presensi", label: "Rekap Presensi", icon: BarChart3, peran: ["admin", "guru"], grup: "Kegiatan Belajar" },
  { to: "/kegiatan", label: "Kegiatan Pembelajaran", icon: BookOpen, peran: ["admin", "guru"], grup: "Kegiatan Belajar" },
  { to: "/perkembangan", label: "Perkembangan Anak", icon: Sprout, peran: ["admin", "guru"], grup: "Kegiatan Belajar" },
  { to: "/keuangan", label: "Pembayaran SPP", icon: Wallet, peran: ["admin", "guru"], grup: "Administrasi" },
  { to: "/jadwal", label: "Jadwal & Kalender", icon: CalendarDays, peran: ["admin", "guru", "orangtua"], grup: "Administrasi" },
  { to: "/pengumuman", label: "Pengumuman", icon: Megaphone, peran: ["admin", "guru", "orangtua"], grup: "Administrasi" },
  { to: "/laporan", label: "Laporan Sekolah", icon: FileText, peran: ["admin"], grup: "Administrasi" },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings, peran: ["admin"], grup: "Administrasi" },
] as const satisfies readonly { to: string; label: string; icon: unknown; peran: readonly Role[]; grup: string }[];

export function judulHalaman(path: string): string {
  return MENU.find((m) => path.startsWith(m.to))?.label ?? "SIPAUD AL WAHID";
}
