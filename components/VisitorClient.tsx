"use client";

import { useState } from "react";
import type { ClassItem, SnsLink } from "@/lib/types";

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

  function onShare() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    // Task 6에서 제출 로직 연결
  }

  const marqueeRun = `★ ${marqueeText} `.repeat(2);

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
          </div>

          <div className="field">
            <label>문의 내용 <span className="req">*</span></label>
            <textarea className="textarea" placeholder="원하는 장르, 희망 일정, 인원, 수업 경험 등을 자유롭게 적어주세요." value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div className="field">
            <label>이름 <span className="req">*</span></label>
            <input className="input" placeholder="이름을 입력해주세요" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="field">
            <label>연락처 <span className="req">*</span></label>
            <input className="input" placeholder="010-0000-0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="field">
            <label>이메일</label>
            <input className="input" placeholder="name@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <button type="button" className="agree" onClick={() => setConsent((v) => !v)}>
            <span className={`box${consent ? "" : " off"}`}><IconCheck /></span>
            <p><b>개인정보 수집·이용</b>에 동의합니다.</p>
          </button>

          <button className="cta" type="submit"><IconSend />문의 보내기</button>
        </form>

        <div className="footer-link"><b>Powered by Linkly</b> · linkly.me/{props.username}</div>
      </div>
    </main>
  );
}
