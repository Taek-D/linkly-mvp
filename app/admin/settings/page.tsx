import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";
import AdminSettingsForm from "@/components/AdminSettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const page = await prisma.page.findUniqueOrThrow({ where: { username: OWNER_USERNAME } });
  return <AdminSettingsForm webhookUrl={page.slackWebhookUrl ?? ""} />;
}
