import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";

export const dynamic = "force-dynamic";

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

const th: React.CSSProperties = { textAlign: "left", padding: "10px 8px", color: "var(--faint)", fontSize: 11, borderBottom: "1px solid var(--line)", whiteSpace: "nowrap" };
const td: React.CSSProperties = { padding: "10px 8px", fontSize: 12.5, borderBottom: "1px solid var(--line)", verticalAlign: "top" };
const stat: React.CSSProperties = { flex: 1, background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14, padding: "16px 18px" };

export default async function AdminLeadsPage() {
  const page = await prisma.page.findUniqueOrThrow({
    where: { username: OWNER_USERNAME },
    include: { leads: { orderBy: { createdAt: "desc" } } },
  });
  const totalLeads = page.leads.length;
  const [totalViews, todayViews] = await Promise.all([
    prisma.pageView.count({ where: { pageId: page.id } }),
    prisma.pageView.count({ where: { pageId: page.id, createdAt: { gte: startOfToday() } } }),
  ]);

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 22 }}>
        <div style={stat}><div style={{ color: "var(--faint)", fontSize: 12 }}>누적 문의</div><div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{totalLeads}</div></div>
        <div style={stat}><div style={{ color: "var(--faint)", fontSize: 12 }}>오늘 방문</div><div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{todayViews}</div></div>
        <div style={stat}><div style={{ color: "var(--faint)", fontSize: 12 }}>총 방문</div><div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{totalViews}</div></div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 12 }}>
        <a className="ghost-btn" href="/admin/leads/export" style={{ width: "auto", marginTop: 0, padding: "10px 16px", display: "inline-block", textDecoration: "none" }}>CSV 다운로드</a>
      </div>

      <div style={{ overflowX: "auto", background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 14 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr><th style={th}>접수번호</th><th style={th}>클래스</th><th style={th}>이름</th><th style={th}>연락처</th><th style={th}>이메일</th><th style={th}>문의 내용</th><th style={th}>알림</th><th style={th}>접수일시</th></tr>
          </thead>
          <tbody>
            {page.leads.length === 0 && (
              <tr><td style={td} colSpan={8}>아직 접수된 문의가 없습니다.</td></tr>
            )}
            {page.leads.map((l) => (
              <tr key={l.id}>
                <td style={td}>#SY-{l.id}</td>
                <td style={td}>{l.className}</td>
                <td style={td}>{l.name}</td>
                <td style={td}>{l.phone}</td>
                <td style={td}>{l.email ?? "-"}</td>
                <td style={{ ...td, maxWidth: 220, whiteSpace: "pre-wrap" }}>{l.message}</td>
                <td style={td}>{l.notifyStatus}</td>
                <td style={td}>{l.createdAt.toLocaleString("ko-KR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
