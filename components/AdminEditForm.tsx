"use client";

import { useActionState } from "react";
import { savePage, type ActionState } from "@/app/actions/admin";

type Page = {
  stageName: string;
  displayName: string;
  tagline: string;
  marqueeText: string;
  avatarUrl: string | null;
  consentText: string;
  snsLinks: string;
  classItems: string;
};

const lbl: React.CSSProperties = { display: "block", fontSize: 12, color: "var(--muted)", margin: "14px 0 6px" };
const inp: React.CSSProperties = { width: "100%", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 10, color: "var(--ink)", padding: "10px 12px", fontSize: 14, fontFamily: "var(--font)" };

export default function AdminEditForm({ page }: { page: Page }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(savePage, { ok: false });
  return (
    <form action={action}>
      <label style={lbl}>Stage Name (영문)</label>
      <input style={inp} name="stageName" defaultValue={page.stageName} />
      <label style={lbl}>표시 이름</label>
      <input style={inp} name="displayName" defaultValue={page.displayName} />
      <label style={lbl}>태그라인</label>
      <input style={inp} name="tagline" defaultValue={page.tagline} />
      <label style={lbl}>마키 문구</label>
      <input style={inp} name="marqueeText" defaultValue={page.marqueeText} />
      <label style={lbl}>아바타 이미지 URL</label>
      <input style={inp} name="avatarUrl" defaultValue={page.avatarUrl ?? ""} />
      <label style={lbl}>개인정보 동의 문구</label>
      <input style={inp} name="consentText" defaultValue={page.consentText} />
      <label style={lbl}>SNS 링크 (JSON: [{`{ "type": "instagram", "url": "..." }`}])</label>
      <textarea style={{ ...inp, minHeight: 80 }} name="snsLinks" defaultValue={page.snsLinks} />
      <label style={lbl}>클래스 항목 (JSON: [{`{ "id","label","desc","meta","soldOut" }`}])</label>
      <textarea style={{ ...inp, minHeight: 120 }} name="classItems" defaultValue={page.classItems} />
      <button className="cta" type="submit" disabled={pending} style={{ marginTop: 20 }}>{pending ? "저장 중…" : "저장"}</button>
      {state.message && <p style={{ marginTop: 12, color: state.ok ? "#33D17A" : "#FF6E97", fontSize: 13 }}>{state.message}</p>}
    </form>
  );
}
