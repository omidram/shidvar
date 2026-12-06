"use client";

import { useParams } from "next/navigation";
import { PostPage } from "@/components/shidbar/site";

export default function Page() {
  return <News />;
}

function News() {
  const params = useParams<{ slug: string }>();
  return <PostPage kind="news" slug={params.slug} />;
}
