import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GraduationCap, Heart, LogIn, ShieldCheck } from "lucide-react";
import ilustrasi from "@/assets/ilustrasi-login.jpg.asset.json";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AKUN_DEMO, PASSWORD_DEMO, getSesi, masuk } from "@/lib/sipaud/store";

const DESKRIPSI =
  "Masuk ke SIPAUD AL WAHID untuk mengelola data peserta didik, presensi, perkembangan anak, dan pembayaran SPP PAUD Al Wahid.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Masuk — SIPAUD AL WAHID" },
      { name: "description", content: DESKRIPSI },
      { property: "og:title", content: "Masuk — SIPAUD AL WAHID" },
      { property: "og:description", content: DESKRIPSI },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HalamanLogin,
});

const IKON = { admin: ShieldCheck, guru: GraduationCap, orangtua: Heart } as const;

function HalamanLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [galat, setGalat] = useState("");

  useEffect(() => {
    if (getSesi()) void navigate({ to: "/dashboard" });
  }, [navigate]);

  const kirim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setGalat("Email/username dan password wajib diisi.");
      return;
    }
    if (!masuk(email, password)) {
      setGalat("Email/username atau password salah. Gunakan salah satu akun demo di bawah.");
      return;
    }
    void navigate({ to: "/dashboard" });
  };

  return (
    <main className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-cream p-10 lg:flex">
        <div className="flex items-center gap-3">
          <Logo className="size-11" />
          <div className="leading-tight">
            <p className="font-display text-lg font-semibold">PAUD Al Wahid</p>
            <p className="text-xs text-muted-foreground">Bermain, belajar, dan tumbuh bersama</p>
          </div>
        </div>
        <img
          src={ilustrasi.url}
          alt="Ilustrasi dua anak bermain balok dan buku cerita"
          width={900}
          height={1125}
          fetchPriority="high"
          className="mx-auto max-h-[62vh] w-auto object-contain"
        />
        <p className="max-w-md text-sm text-muted-foreground">
          Satu tempat untuk administrasi sekolah: data anak, presensi harian, catatan perkembangan, hingga
          pembayaran SPP.
        </p>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-7 flex flex-col items-center text-center">
            <Logo className="size-16" />
            <p className="mt-4 text-sm font-semibold tracking-wide text-primary">PAUD AL WAHID</p>
            <h1 className="mt-1 text-3xl font-semibold">SIPAUD AL WAHID</h1>
            <p className="mt-1 text-sm text-muted-foreground">Sistem Informasi Manajemen PAUD</p>
          </div>

          <form onSubmit={kirim} noValidate className="grid gap-4 rounded-3xl border bg-card p-6 shadow-soft">
            <div className="grid gap-1.5">
              <Label htmlFor="email">Username atau email</Label>
              <Input
                id="email"
                autoComplete="username"
                placeholder="admin@alwahid.sch.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            {galat ? (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {galat}
              </p>
            ) : null}
            <Button type="submit" size="lg" className="w-full">
              <LogIn /> Masuk
            </Button>
          </form>

          <div className="mt-6">
            <p className="mb-2 text-center text-xs font-semibold text-muted-foreground">
              Akun demo — klik untuk mengisi otomatis (password: {PASSWORD_DEMO})
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {AKUN_DEMO.map((a) => {
                const Ikon = IKON[a.role];
                return (
                  <button
                    key={a.role}
                    type="button"
                    onClick={() => {
                      setEmail(a.email);
                      setPassword(PASSWORD_DEMO);
                      setGalat("");
                    }}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border bg-card px-2 py-3 text-center transition-colors hover:border-primary hover:bg-accent"
                  >
                    <Ikon className="size-5 text-primary" />
                    <span className="text-xs font-semibold">{a.label}</span>
                    <span className="max-w-full truncate text-[10px] text-muted-foreground">{a.email}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
