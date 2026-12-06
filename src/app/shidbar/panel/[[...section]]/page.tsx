"use client";

import { useParams } from "next/navigation";
import { ShidbarPanel } from "@/components/shidbar/panel";

export default function Page() {
  const params = useParams<{ section?: string[] }>();
  return <ShidbarPanel section={params.section ?? []} />;
}
