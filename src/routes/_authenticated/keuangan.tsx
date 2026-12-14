import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import {
  CatatPembayaran,
  DaftarTagihan,
  LaporanKeuangan,
  PengaturanBiaya,
  RingkasanKeuangan,
  RiwayatPembayaran,
  type PraBayar,
} from "@/components/app/keuangan";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { wajibAksesKeuangan } from "@/lib/sipaud/akses";
import { usePengguna } from "@/lib/sipaud/store";

export const Route = createFileRoute("/_authenticated/keuangan")({
  validateSearch: z.object({ tab: z.string().optional() }),
  beforeLoad: () => wajibAksesKeuangan(),
  head: () => ({ meta: [{ title: "Pembayaran SPP — SIPAUD AL WAHID" }] }),
  component: HalamanKeuangan,
});

function HalamanKeuangan() {
  const p = usePengguna();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [pra, setPra] = useState<PraBayar | null>(null);
  const keTab = (t: string) => void navigate({ to: ".", search: { tab: t } });
  if (p.role !== "admin") return <DaftarTagihan bolehUbah={false} onBayar={() => undefined} />;
  return (
    <Tabs value={tab ?? "ringkasan"} onValueChange={keTab}>
      <TabsList className="h-auto flex-wrap justify-start">
        <TabsTrigger value="ringkasan">Ringkasan</TabsTrigger>
        <TabsTrigger value="tagihan">Tagihan</TabsTrigger>
        <TabsTrigger value="bayar">Catat Pembayaran</TabsTrigger>
        <TabsTrigger value="riwayat">Riwayat</TabsTrigger>
        <TabsTrigger value="laporan">Laporan Keuangan</TabsTrigger>
        <TabsTrigger value="biaya">Pengaturan Biaya</TabsTrigger>
      </TabsList>
      <TabsContent value="ringkasan" className="mt-4">
        <RingkasanKeuangan />
      </TabsContent>
      <TabsContent value="tagihan" className="mt-4">
        <DaftarTagihan
          bolehUbah
          onBayar={(x) => {
            setPra(x);
            keTab("bayar");
          }}
        />
      </TabsContent>
      <TabsContent value="bayar" className="mt-4">
        <CatatPembayaran pra={pra} />
      </TabsContent>
      <TabsContent value="riwayat" className="mt-4">
        <RiwayatPembayaran />
      </TabsContent>
      <TabsContent value="laporan" className="mt-4">
        <LaporanKeuangan />
      </TabsContent>
      <TabsContent value="biaya" className="mt-4">
        <PengaturanBiaya />
      </TabsContent>
    </Tabs>
  );
}
