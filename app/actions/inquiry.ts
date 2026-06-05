"use server";

import { prisma } from "@/lib/db";
import { validateInquiry, isValid, type ValidationErrors } from "@/lib/validation";
import { buildSlackMessage, sendToSlack } from "@/lib/slack";
import type { InquiryInput } from "@/lib/types";

export type SubmitResult =
  | { ok: true; refNo: string; className: string; name: string; phone: string; notifyStatus: string }
  | { ok: false; errors: ValidationErrors };

export async function submitInquiry(username: string, input: InquiryInput): Promise<SubmitResult> {
  const errors = validateInquiry(input);
  if (!isValid(errors)) return { ok: false, errors };

  const page = await prisma.page.findUnique({ where: { username } });
  if (!page) return { ok: false, errors: { className: "페이지를 찾을 수 없습니다." } };

  const lead = await prisma.lead.create({
    data: {
      pageId: page.id,
      className: input.className,
      name: input.name,
      phone: input.phone,
      email: input.email || null,
      message: input.message,
      consent: input.consent,
      notifyStatus: "pending",
    },
  });
  const refNo = `#SY-${lead.id}`;

  let notifyStatus = "skipped";
  if (page.slackWebhookUrl) {
    const sent = await sendToSlack(page.slackWebhookUrl, buildSlackMessage(input, refNo));
    notifyStatus = sent ? "sent" : "failed";
  }
  try {
    await prisma.lead.update({ where: { id: lead.id }, data: { notifyStatus } });
  } catch {
    // non-fatal: lead is already persisted; notify status update is best-effort
  }

  return { ok: true, refNo, className: input.className, name: input.name, phone: input.phone, notifyStatus };
}

export async function recordView(username: string): Promise<void> {
  const page = await prisma.page.findUnique({ where: { username } });
  if (page) await prisma.pageView.create({ data: { pageId: page.id } });
}
