import type { InquiryInput } from "./types";

export function buildSlackMessage(input: InquiryInput, refNo: string): string {
  const lines = [
    "[링클리 - 신규 문의 유입]",
    `• 신청 상품: ${input.className}`,
    `• 신청자: ${input.name} (${input.phone})`,
    input.email ? `• 이메일: ${input.email}` : null,
    `• 문의 내용: ${input.message}`,
    `• 접수 번호: ${refNo}`,
    "지금 대시보드에서 확인하세요!",
  ].filter((l): l is string => l !== null);
  return lines.join("\n");
}

export async function sendToSlack(webhookUrl: string, text: string): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
