"use client";

import { useParams } from "next/navigation";
import { findService } from "@/components/shidbar/catalog";
import { TextPage, useShidbarCopy } from "@/components/shidbar/site";

export default function Page() {
  const params = useParams<{ slug: string }>();
  const { lang } = useShidbarCopy();
  const service = findService(params.slug);
  if (!service) return <main className="px-4 py-14 text-center">این خدمت پیدا نشد.</main>;
  return (
    <TextPage
      title={service.title[lang]}
      paragraphs={service.body[lang]}
      action={{ href: "/shidbar/request", label: lang === "fa" ? "درخواست این خدمت" : "Request this service" }}
    />
  );
}
