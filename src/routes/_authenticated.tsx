import { Link, Outlet, createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { Bell, ChevronDown, LogOut } from "lucide-react";
import { Logo } from "@/components/app/Logo";
import { MENU, judulHalaman } from "@/components/app/menu";
import { KonfirmasiHost } from "@/components/app/ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { daftarTagihan } from "@/lib/sipaud/calc";
import { muatPustaka } from "@/lib/sipaud/export";
import { hariIniISO, inisial, rupiah, tglPendek } from "@/lib/sipaud/format";
import { getSesi, keluar, siswaTerlihat, useDB, usePengguna, useSesi } from "@/lib/sipaud/store";

export const Route = createFileRoute("/_authenticated")({
  // Seluruh data ada di LocalStorage peramban, jadi bagian ini tidak dirender di server.
  ssr: false,
  beforeLoad: () => {
    if (!getSesi()) throw redirect({ to: "/" });
  },
  component: TataLetak,
});

function Menu() {
  const p = usePengguna();
  const db = useDB();
  const { state, setOpenMobile } = useSidebar();
  const ciut = state === "collapsed";
  const path = useRouterState({ select: (r) => r.location.pathname });
  const item = MENU.filter((m) => (m.peran as readonly string[]).includes(p.role)).filter(
    (m) => m.to !== "/keuangan" || p.role === "admin" || db.biaya.guruLihatPembayaran,
  );
  const grup = [...new Set(item.map((m) => m.grup))];
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1 py-2">
          <Logo className="size-9 shrink-0" />
          {!ciut && (
            <div className="min-w-0 leading-tight">
              <p className="truncate font-display text-[15px] font-semibold">SIPAUD AL WAHID</p>
              <p className="truncate text-[11px] text-muted-foreground">PAUD Al Wahid</p>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {grup.map((g) => (
          <SidebarGroup key={g}>
            <SidebarGroupLabel>{g}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {item
                  .filter((m) => m.grup === g)
                  .map((m) => (
                    <SidebarMenuItem key={m.to}>
                      <SidebarMenuButton asChild isActive={path.startsWith(m.to)} tooltip={m.label}>
                        <Link to={m.to} onClick={() => setOpenMobile(false)}>
                          <m.icon />
                          <span>{m.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}

function Notifikasi() {
  const db = useDB();
  const p = usePengguna();
  const ids = new Set(siswaTerlihat(db, p).map((s) => s.id));
  const bolehKeuangan = p.role !== "guru";
  const tunggakan = bolehKeuangan
    ? daftarTagihan(db, hariIniISO()).filter((t) => ids.has(t.siswaId) && t.status === "Terlambat")
    : [];
  const info = [...db.pengumuman].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 4);
  const jumlah = info.length + (tunggakan.length > 0 ? 1 : 0);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifikasi">
          <Bell />
          {jumlah > 0 && (
            <span className="absolute -top-0.5 -right-0.5 grid size-4.5 place-items-center rounded-full bg-blush text-[10px] font-bold text-blush-foreground">
              {jumlah}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <p className="border-b px-4 py-3 text-sm font-semibold">Notifikasi</p>
        <div className="max-h-80 divide-y overflow-y-auto">
          {tunggakan.length > 0 && (
            <div className="px-4 py-3 text-sm">
              <p className="font-semibold text-destructive">{tunggakan.length} tagihan terlambat</p>
              <p className="text-xs text-muted-foreground">
                Total {rupiah(tunggakan.reduce((a, t) => a + t.sisa, 0))} belum dibayar melewati jatuh tempo.
              </p>
            </div>
          )}
          {info.map((n) => (
            <div key={n.id} className="px-4 py-3 text-sm">
              <p className="font-medium">{n.judul}</p>
              <p className="text-xs text-muted-foreground">
                {n.kategori} · {tglPendek(n.tanggal)}
              </p>
            </div>
          ))}
          {jumlah === 0 && <p className="px-4 py-6 text-center text-sm text-muted-foreground">Belum ada notifikasi.</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function TataLetak() {
  const sesi = useSesi();
  const p = usePengguna();
  const navigate = useNavigate();
  const path = useRouterState({ select: (r) => r.location.pathname });
  useEffect(() => {
    void muatPustaka();
  }, []);
  useEffect(() => {
    if (!sesi) void navigate({ to: "/" });
  }, [sesi, navigate]);
  if (!sesi) return null;
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <Menu />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-15 items-center gap-2 border-b bg-card/90 px-3 backdrop-blur-sm sm:px-5">
            <SidebarTrigger aria-label="Buka atau tutup menu" />
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{judulHalaman(path)}</h1>
            <Notifikasi />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-11 gap-2 px-1.5 sm:px-2" aria-label="Menu profil">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">
                    {inisial(p.nama)}
                  </span>
                  <span className="hidden min-w-0 text-left leading-tight sm:block">
                    <span className="block max-w-40 truncate text-sm font-semibold">{p.nama}</span>
                    <span className="block max-w-40 truncate text-[11px] text-muted-foreground">{p.labelPeran}</span>
                  </span>
                  <ChevronDown className="hidden text-muted-foreground sm:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel>
                  <p className="truncate">{p.nama}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{p.labelPeran}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{p.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    keluar();
                    void navigate({ to: "/" });
                  }}
                >
                  <LogOut /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>
          <main className="min-w-0 flex-1 p-3 sm:p-5">
            <div className="mx-auto grid w-full max-w-7xl gap-4">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
      <KonfirmasiHost />
    </SidebarProvider>
  );
}
