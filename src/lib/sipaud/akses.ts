import { redirect } from "@tanstack/react-router";
import { getDB, getSesi } from "./store";
import type { Role } from "./types";

/** Dipanggil di beforeLoad halaman: menolak akun yang perannya tidak diizinkan. */
export function wajibPeran(izin: Role[]) {
  const s = getSesi();
  if (!s) throw redirect({ to: "/" });
  if (!izin.includes(s.role)) throw redirect({ to: "/dashboard" });
}
export function wajibAksesKeuangan() {
  const s = getSesi();
  if (!s) throw redirect({ to: "/" });
  if (s.role === "admin") return;
  if (s.role === "guru" && getDB().biaya.guruLihatPembayaran) return;
  throw redirect({ to: "/dashboard" });
}
