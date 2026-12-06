"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AnnouncementPaper, BijakPaper, ContractPaper, ExitPaper } from "@/components/shidbar/papers";
import { api } from "@/lib/api";
import type { ShidbarLoad } from "@/components/shidbar/panel";

export default function Page() {
  const params = useParams<{ kind: string; id: string }>();
  const q = useQuery({ queryKey: ["shidbar-load", params.id], queryFn: () => api<ShidbarLoad>(`/shidbar/loads/${params.id}`) });
  if (q.isLoading) return <p className="p-8">در حال آماده‌سازی برگه…</p>;
  if (!q.data) return <p className="p-8">این برگه در دسترس نیست.</p>;
  if (params.kind === "assignment") return <AnnouncementPaper row={q.data} />;
  if (params.kind === "contract") return <ContractPaper row={q.data} />;
  if (params.kind === "exit") return <ExitPaper row={q.data} />;
  return <BijakPaper row={q.data} />;
}
