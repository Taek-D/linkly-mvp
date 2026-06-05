# 링클리(Linkly) — 남궁서윤 댄스 클래스 문의 페이지 (MVP 프로토타입)

방문자가 프로필 페이지에서 클래스를 고르고 문의를 남기면, 강사에게 **실시간 Slack 알림**이 발송되는 link-in-bio 스타일 문의 페이지.

## 기술 스택
- Next.js 16 (App Router, TypeScript)
- Prisma 6 + SQLite (로컬 `prisma/dev.db`)
- Tailwind CSS v4
- 다크 "댄서 무드" 디자인 (Anton + Pretendard)

## 빠른 시작
```bash
npm install            # postinstall에서 prisma generate 자동 실행
npx prisma migrate dev # (최초 1회) dev.db 생성 + 스키마 적용
npm run db:seed        # seoyun 페이지 시드 데이터 생성
npm run dev            # http://localhost:3000 (→ /seoyun 로 리다이렉트)
```
`.env`에는 `DATABASE_URL="file:./dev.db"`가 이미 설정돼 있습니다.

## 주요 경로
- `/` → `/seoyun` : 방문자 페이지 (프로필 · 클래스 선택 · 문의 폼 · 제출 완료 화면)
- `/admin` : 페이지 콘텐츠 편집 (프로필/클래스/SNS — JSON 텍스트 편집)
- `/admin/settings` : Slack 웹훅 설정 + 테스트 발송
- `/admin/leads` : 문의 목록 · 통계 · CSV 다운로드

> 관리자 영역은 프로토타입이라 인증이 없습니다(단일 사용자 `seoyun`).

## Slack 실시간 알림 설정
1. Slack에서 Incoming Webhook URL을 발급합니다 (Slack 앱 → Incoming Webhooks → Add to Slack → 채널 선택 → Webhook URL 복사).
2. `/admin/settings`에 URL을 입력하고 [테스트 발송]으로 연동을 확인한 뒤 [저장]합니다.
3. 이후 방문자가 `/seoyun`에서 문의를 제출하면 해당 채널로 즉시 알림이 도착합니다.

웹훅을 설정하지 않아도 문의는 항상 DB에 저장되며 `/admin/leads`에서 확인할 수 있습니다(알림 실패가 접수를 막지 않습니다).

## 테스트
```bash
npm run test   # 검증 로직 + Slack 메시지 포맷 단위 테스트
```

## 범위 밖 (프로토타입 제외)
소셜 로그인 · 드래그앤드롭 빌더 · 카카오 알림톡/SMS · 결제 · 멀티유저 계정 · 이미지 업로드(아바타는 URL 입력).

설계/구현 문서는 `docs/superpowers/specs/` 와 `docs/superpowers/plans/` 를 참고하세요.
