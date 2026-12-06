"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { StatementPaper, type StatementSheet } from "@/components/shidbar/papers";
import { api } from "@/lib/api";

export default function Page() {
  const params = useParams<{ id: string }>();
  const q = useQuery({ queryKey: ["shidbar-statement", params.id], queryFn: () => api<StatementSheet>(`/shidbar/statements/${params.id}`) });
  if (q.isLoading) return <p className="p-8">در حال آماده‌سازی صورتحساب…</p>;
  if (!q.data) return <p className="p-8">این صورتحساب در دسترس نیست.</p>;
  return <StatementPaper sheet={q.data} />;
}
