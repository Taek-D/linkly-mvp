import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import type { ClassItem, SnsLink } from "@/lib/types";
import VisitorClient from "@/components/VisitorClient";

function safeArray<T>(json: string): T[] {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

export default async function VisitorPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const page = await prisma.page.findUnique({ where: { username } });
  if (!page) notFound();

  const classItems = safeArray<ClassItem>(page.classItems);
  const snsLinks = safeArray<SnsLink>(page.snsLinks);

  return (
    <VisitorClient
      username={page.username}
      stageName={page.stageName}
      displayName={page.displayName}
      tagline={page.tagline}
      marqueeText={page.marqueeText}
      avatarUrl={page.avatarUrl}
      consentText={page.consentText}
      classItems={classItems}
      snsLinks={snsLinks}
    />
  );
}
