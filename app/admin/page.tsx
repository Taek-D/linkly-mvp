import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";
import AdminEditForm from "@/components/AdminEditForm";

export const dynamic = "force-dynamic";

export default async function AdminEditPage() {
  const page = await prisma.page.findUniqueOrThrow({ where: { username: OWNER_USERNAME } });
  return (
    <AdminEditForm
      page={{
        stageName: page.stageName,
        displayName: page.displayName,
        tagline: page.tagline,
        marqueeText: page.marqueeText,
        avatarUrl: page.avatarUrl,
        consentText: page.consentText,
        snsLinks: page.snsLinks,
        classItems: page.classItems,
      }}
    />
  );
}
