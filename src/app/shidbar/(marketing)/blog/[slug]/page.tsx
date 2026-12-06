"use client";

import { useParams } from "next/navigation";
import { PostPage } from "@/components/shidbar/site";

export default function Page() {
  const params = useParams<{ slug: string }>();
  return <PostPage kind="blog" slug={params.slug} />;
}
