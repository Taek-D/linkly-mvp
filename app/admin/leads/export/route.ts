import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";

function cell(v: string): string {
  // CSV formula injection guard: neutralize values starting with = + - @ tab CR
  const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export async function GET() {
  const page = await prisma.page.findUnique({
    where: { username: OWNER_USERNAME },
    include: { leads: { orderBy: { createdAt: "desc" } } },
  });
  const leads = page?.leads ?? [];
  const header = ["접수번호", "신청클래스", "이름", "연락처", "이메일", "문의내용", "알림상태", "접수일시"];
  const rows = leads.map((l) => [
    `#SY-${l.id}`,
    l.className,
    l.name,
    l.phone,
    l.email ?? "",
    l.message.replace(/\r?\n/g, " "),
    l.notifyStatus,
    l.createdAt.toISOString(),
  ]);
  const csv = [header, ...rows].map((r) => r.map((c) => cell(String(c))).join(",")).join("\n");
  const body = "﻿" + csv; // Excel 한글 깨짐 방지 BOM

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="linkly-leads.csv"',
    },
  });
}
