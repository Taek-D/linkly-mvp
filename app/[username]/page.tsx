import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import type { ClassItem, SnsLink } from "@/lib/types";
import VisitorClient from "@/components/VisitorClient";

export default async function VisitorPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const page = await prisma.page.findUnique({ where: { username } });
  if (!page) notFound();

  const classItems = JSON.parse(page.classItems) as ClassItem[];
  const snsLinks = JSON.parse(page.snsLinks) as SnsLink[];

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
