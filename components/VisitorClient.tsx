"use client";

import { useState, useEffect } from "react";
import type { ClassItem, SnsLink, InquiryInput } from "@/lib/types";
import { submitInquiry, recordView, type SubmitResult } from "@/app/actions/inquiry";

type Props = {
  username: string;
  stageName: string;
  displayName: string;
  tagline: string;
  marqueeText: string;
  avatarUrl: string | null;
  consentText: string;
  classItems: ClassItem[];
  snsLinks: SnsLink[];
};

const IconInstagram = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" /></svg>
);
const IconMail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M4 7l8 6 8-6" /></svg>
);
const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5" /></svg>
);
const IconSend = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" /></svg>
);
const IconShare = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v13M12 3l-4 4M12 3l4 4" /><path d="M5 13v6a1 1 0 001 1h12a1 1 0 001-1v-6" /></svg>
);
const IconBell = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 01-3.4 0" /></svg>
);

function snsIcon(type: SnsLink["type"]) {
  if (type === "instagram") return <IconInstagram />;
  return <IconMail />;
}

export default function VisitorClient(props: Props) {
  const { classItems, snsLinks, marqueeText } = props;
  const [selected, setSelected] = useState<string>(classItems[0]?.label ?? "");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Extract<SubmitResult, { ok: true }> | null>(null);

  useEffect(() => {
    const key = `viewed:${props.username}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    recordView(props.username).catch(() => {});
  }, [props.username]);

  function onShare() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    const input: InquiryInput = {
      className: selected,
      message,
      name,
      phone,
      email: email.trim() || undefined,
      consent,
    };
    const res = await submitInquiry(props.username, input);
    setSubmitting(false);
    if (res.ok) {
      setDone(res);
      window.scrollTo(0, 0);
    } else {
      setFieldErrors(res.errors as Record<string, string>);
    }
  }

  const marqueeRun = `★ ${marqueeText} `.repeat(2);

  if (done) {
    return (
      <main className="app">
        <div className="page-body">
          <div className="done-screen">
            <div className="burst">
              <div className="core">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6L9 17l-5-5" /></svg>
              </div>
            </div>
            <h2>문의가<br />전송되었어요!</h2>
            <p className="sub"><b>{props.displayName}</b> 강사님께 실시간으로 전달됐어요.<br />보통 <b>24시간 이내</b>에 답변을 드려요.</p>
            <div className="receipt">
              <div className="rrow"><span className="rk">신청 클래스</span><span className="rv accent">{done.className}</span></div>
              <div className="rrow"><span className="rk">이름</span><span className="rv">{done.name}</span></div>
              <div className="rrow"><span className="rk">연락처</span><span className="rv">{done.phone}</span></div>
              <div className="rrow"><span className="rk">접수 번호</span><span className="rv">{done.refNo}</span></div>
            </div>
            <div className="notify-card">
              <div className="nb"><IconSend /></div>
              <div>
                <div className="nt">{done.notifyStatus === "sent" ? "강사에게 알림 발송 완료" : "문의 접수 완료"}</div>
                <div className="nd">{done.notifyStatus === "sent" ? "새 문의가 강사님의 Slack으로 즉시 전송되었습니다." : "문의가 접수되었습니다. 강사님이 곧 확인합니다."}</div>
              </div>
            </div>
            <button className="ghost-btn" type="button" onClick={() => { setDone(null); setMessage(""); setName(""); setPhone(""); setEmail(""); setConsent(true); }}>처음으로 돌아가기</button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="app">
      <div className="marquee">
        <div className="track">
          <span>{marqueeRun}</span>
          <span>{marqueeRun}</span>
        </div>
      </div>

      <div className="page-body">
        <div className="topbar">
          <button className="iconbtn" title="공유" onClick={onShare} type="button"><IconShare /></button>
          <div className="iconbtn" title="알림" aria-hidden="true"><IconBell /></div>
        </div>

        <div className="profile">
          <div className="avatar-ring">
            {props.avatarUrl ? <img src={props.avatarUrl} alt={props.displayName} /> : <img alt="" />}
            <div className="live-dot"><i />모집중</div>
          </div>
          <div className="stage-name">{props.stageName}</div>
          <div className="real-name">{props.displayName} · <b>댄스 클래스</b></div>
          <div className="tagline">{props.tagline}</div>
          <div className="socials">
            {snsLinks.map((s) => (
              <a className="social" key={s.url} href={s.url} title={s.type} target="_blank" rel="noreferrer">
                {snsIcon(s.type)}
              </a>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-label">
            <span className="kicker">Class</span>
            <span className="line" />
            <span className="ko">클래스 선택</span>
          </div>
          {classItems.map((c) => (
            <button
              type="button"
              key={c.id}
              className={`opt${selected === c.label ? " sel" : ""}`}
              disabled={c.soldOut}
              onClick={() => setSelected(c.label)}
            >
              <div className="radio" />
              <div className="txt"><h4>{c.label}</h4><p>{c.desc}</p></div>
              <div className="meta">{c.soldOut ? "마감" : c.meta}</div>
            </button>
          ))}
        </div>

        <form className="card" onSubmit={onSubmit}>
          <div className="card-label">
            <span className="kicker">Inquiry</span>
            <span className="line" />
            <span className="ko">문의 남기기</span>
          </div>

          <div className="field">
            <label>신청 클래스</label>
            <div className="chip-fill"><IconCheck />{selected || "클래스를 선택해주세요"}</div>
            {fieldErrors.className && <p className="err">{fieldErrors.className}</p>}
          </div>

          <div className="field">
            <label>문의 내용 <span className="req">*</span></label>
            <textarea className="textarea" placeholder="원하는 장르, 희망 일정, 인원, 수업 경험 등을 자유롭게 적어주세요." value={message} onChange={(e) => setMessage(e.target.value)} />
            {fieldErrors.message && <p className="err">{fieldErrors.message}</p>}
          </div>
          <div className="field">
            <label>이름 <span className="req">*</span></label>
            <input className="input" placeholder="이름을 입력해주세요" value={name} onChange={(e) => setName(e.target.value)} />
            {fieldErrors.name && <p className="err">{fieldErrors.name}</p>}
          </div>
          <div className="field">
            <label>연락처 <span className="req">*</span></label>
            <input className="input" placeholder="010-0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
            {fieldErrors.phone && <p className="err">{fieldErrors.phone}</p>}
          </div>
          <div className="field">
            <label>이메일</label>
            <input className="input" placeholder="name@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            {fieldErrors.email && <p className="err">{fieldErrors.email}</p>}
          </div>

          <button type="button" className="agree" onClick={() => setConsent((v) => !v)}>
            <span className={`box${consent ? "" : " off"}`}><IconCheck /></span>
            <p><b>개인정보 수집·이용</b>에 동의합니다.</p>
          </button>
          {fieldErrors.consent && <p className="err">{fieldErrors.consent}</p>}

          <button className="cta" type="submit" disabled={submitting}><IconSend />{submitting ? "전송 중…" : "문의 보내기"}</button>
        </form>

        <div className="footer-link"><b>Powered by Linkly</b> · linkly.me/{props.username}</div>
      </div>
    </main>
  );
}
