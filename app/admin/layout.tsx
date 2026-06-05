import Link from "next/link";
import { OWNER_USERNAME } from "@/lib/constants";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "relative", zIndex: 2, maxWidth: 720, margin: "0 auto", padding: "32px 20px 64px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>링클리 관리자</h1>
      <nav style={{ display: "flex", gap: 16, marginBottom: 28, fontSize: 14, color: "var(--muted)" }}>
        <Link href="/admin">편집</Link>
        <Link href="/admin/settings">설정</Link>
        <Link href="/admin/leads">리드</Link>
        <Link href={`/${OWNER_USERNAME}`} target="_blank">방문자 페이지 ↗</Link>
      </nav>
      {children}
    </div>
  );
}
