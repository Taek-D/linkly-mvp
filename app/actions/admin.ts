"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { OWNER_USERNAME } from "@/lib/constants";
import { buildSlackMessage, sendToSlack } from "@/lib/slack";

export type ActionState = { ok: boolean; message?: string };

export async function savePage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const stageName = String(formData.get("stageName") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const marqueeText = String(formData.get("marqueeText") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim() || null;
  const consentText = String(formData.get("consentText") ?? "").trim();
  const snsLinks = String(formData.get("snsLinks") ?? "[]");
  const classItems = String(formData.get("classItems") ?? "[]");

  if (!stageName || !displayName) return { ok: false, message: "Stage Name과 표시 이름은 필수입니다." };
  try {
    const sns = JSON.parse(snsLinks);
    const items = JSON.parse(classItems);
    if (!Array.isArray(sns) || !Array.isArray(items)) {
      return { ok: false, message: "SNS/클래스는 JSON 배열([...]) 형식이어야 합니다." };
    }
  } catch {
    return { ok: false, message: "SNS/클래스 JSON 형식이 올바르지 않습니다." };
  }

  await prisma.page.update({
    where: { username: OWNER_USERNAME },
    data: { stageName, displayName, tagline, marqueeText, avatarUrl, consentText, snsLinks, classItems },
  });
  revalidatePath(`/${OWNER_USERNAME}`);
  revalidatePath("/admin");
  return { ok: true, message: "저장되었습니다." };
}

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slackWebhookUrl = String(formData.get("slackWebhookUrl") ?? "").trim() || null;
  await prisma.page.update({ where: { username: OWNER_USERNAME }, data: { slackWebhookUrl } });
  revalidatePath("/admin/settings");
  return { ok: true, message: "설정이 저장되었습니다." };
}

export async function testSlack(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const url = String(formData.get("slackWebhookUrl") ?? "").trim();
  if (!url) return { ok: false, message: "웹훅 URL을 먼저 입력하세요." };
  const text = buildSlackMessage(
    { className: "테스트 클래스", message: "테스트 발송입니다.", name: "테스터", phone: "010-0000-0000", consent: true },
    "#SY-TEST",
  );
  const sent = await sendToSlack(url, text);
  return sent ? { ok: true, message: "테스트 메시지를 발송했습니다." } : { ok: false, message: "발송 실패. URL을 확인하세요." };
}
