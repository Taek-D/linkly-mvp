"use client";

import { useActionState, useState } from "react";
import { saveSettings, testSlack, type ActionState } from "@/app/actions/admin";

const inp: React.CSSProperties = { width: "100%", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 10, color: "var(--ink)", padding: "10px 12px", fontSize: 14, fontFamily: "var(--font)" };

export default function AdminSettingsForm({ webhookUrl }: { webhookUrl: string }) {
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(saveSettings, { ok: false });
  const [testState, testAction, testing] = useActionState<ActionState, FormData>(testSlack, { ok: false });
  const [url, setUrl] = useState(webhookUrl);

  return (
    <div>
      <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 14 }}>
        Slack Incoming Webhook URL을 입력하세요. 방문자가 문의를 보내면 이 채널로 알림이 발송됩니다.
      </p>
      <form action={saveAction}>
        <input style={inp} name="slackWebhookUrl" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://hooks.slack.com/services/..." />
        <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
          <button className="cta" type="submit" disabled={saving} style={{ flex: 1 }}>{saving ? "저장 중…" : "저장"}</button>
          <button className="ghost-btn" type="submit" formAction={testAction} disabled={testing} style={{ flex: 1, marginTop: 0 }}>{testing ? "발송 중…" : "테스트 발송"}</button>
        </div>
      </form>
      {saveState.message && <p style={{ marginTop: 12, color: saveState.ok ? "#33D17A" : "#FF6E97", fontSize: 13 }}>{saveState.message}</p>}
      {testState.message && <p style={{ marginTop: 6, color: testState.ok ? "#33D17A" : "#FF6E97", fontSize: 13 }}>{testState.message}</p>}
    </div>
  );
}
