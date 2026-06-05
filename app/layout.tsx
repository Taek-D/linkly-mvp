import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "남궁서윤 · 댄스 클래스 문의",
  description: "클래스를 고르고 문의를 남기면 강사에게 실시간 알림이 전송됩니다.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Anton&display=swap" rel="stylesheet" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body>
        <div className="glow" />
        <div className="grain" />
        {children}
      </body>
    </html>
  );
}
