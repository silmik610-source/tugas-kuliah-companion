import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SiswaProfil } from "@/components/app/SiswaProfil";
import { Kosong, Panel } from "@/components/app/ui";
import { wajibPeran } from "@/lib/sipaud/akses";
import { useDB, usePengguna } from "@/lib/sipaud/store";

export const Route = createFileRoute("/_authenticated/anak")({
  validateSearch: z.object({ tab: z.string().optional() }),
  beforeLoad: () => wajibPeran(["orangtua"]),
  head: () => ({ meta: [{ title: "Anak Saya — SIPAUD AL WAHID" }] }),
  component: HalamanAnak,
});

function HalamanAnak() {
  const db = useDB();
  const p = usePengguna();
  const { tab } = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!p.anak) return <Kosong>Data anak belum tersedia.</Kosong>;
  const kelas = db.kelas.find((k) => k.id === p.anak?.kelasId);
  return (
    <Panel judul={p.anak.nama} ket={`NIS ${p.anak.nis} · ${kelas?.nama ?? "-"} · Tahun ajaran ${p.anak.tahunAjaran}`}>
      <SiswaProfil
        siswaId={p.anak.id}
        kontrol={{ tab: tab ?? "profil", onTab: (t) => void navigate({ to: ".", search: { tab: t } }) }}
      />
    </Panel>
  );
}
