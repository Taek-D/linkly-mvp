# 링클리(Linkly) MVP 프로토타입 — 설계 문서

> 작성일: 2026-06-06
> 출처 기획서: `gemini-code-1780673381872.md`
> 레퍼런스 디자인: `화면 캡처 2026-06-06 003902.png` (방문자 페이지 — FLOWIN 댄스 클래스 신청 페이지)

## 1. 목적과 범위

리틀리/링크트리류 프로필 링크 서비스에 **"실시간 문의 알림"**이라는 차별점을 더한 제품의
**동작하는 핵심 MVP 프로토타입**을 빠르게 만든다.

이 프로토타입이 증명하려는 단 하나의 가치:
> 방문자가 프로필 페이지의 문의 폼을 제출하면 → 운영자에게 **실제 Slack 알림이 즉시 도착**한다.

전체 6주 제품 로드맵(소셜로그인·DnD 빌더·알림엔진·대시보드·결제) 중 **핵심 가치 루프**만
잘라내어 실제로 동작시키는 것이 목표다.

## 2. 확정된 결정 사항

| 항목 | 결정 | 비고 |
|---|---|---|
| 프로토타입 목표 | 동작하는 핵심 MVP | 폼 제출 → 실제 Slack 알림 발송 |
| 페이지 구성 | 간단 편집 폼 | 드래그앤드롭 빌더 제외 |
| 백엔드/저장소 | Next.js 풀스택 + 로컬 SQLite | 외부 계정 불필요, 바로 실행 |
| 인증 | 없음 (단일 사용자) | `/admin` 오픈, 인증 자리만 구조적 분리 |
| 알림 채널 | Slack Incoming Webhook | 설정에서 URL 입력 |
| 이미지 처리 | URL 입력 방식 | 업로드 인프라 불필요 |
| 분석 깊이 | 리드 중심 (가볍) | 문의 목록 + CSV + 카운트, 차트 없음 |

## 3. 기술 스택

- **프레임워크:** Next.js (App Router, TypeScript)
- **스타일:** Tailwind CSS (모바일 우선, 카드형 레이아웃)
- **DB/ORM:** SQLite (`dev.db` 로컬 파일) + Prisma
- **폼 처리:** Next.js Server Action (제출 → 검증 → 저장 → 알림)
- **알림:** Slack Incoming Webhook (`fetch` POST)
- **인증:** 없음

## 4. 화면 구성

### A. 방문자 페이지 — `/[username]`
- 시드 사용자 `demo` 1개. `/`는 `/demo`로 리다이렉트.
- 레퍼런스 스크린샷 디자인 적용: **네이비 + 라이트블루**, 모바일 카드 레이아웃, 라운드 카드, 알약형 버튼.
- 구성(위→아래):
  1. 프로필 헤더: 아바타 이미지, 표시 이름(displayName), 태그라인(tagline)
  2. SNS 아이콘 링크 행 (YouTube / Instagram / 기타 — 타입별 아이콘)
  3. **클래스 선택 카드:** 클래스 항목 라디오 목록 (마감 항목은 비활성·"(마감)" 표기)
  4. **문의 폼 카드:** 이름, 휴대폰, 이메일, 메시지, 개인정보 수집 동의 체크박스, [문의하기] 버튼
- 페이지 진입 시 `PageView` 1건 기록.

### B. 관리자 편집 — `/admin`
- 폼 기반 페이지 콘텐츠 편집(드래그 없음):
  - 프로필: displayName, tagline, avatarUrl(URL 입력)
  - SNS 링크: `{type, url}` 목록 추가/삭제
  - 클래스 항목: `{label, soldOut}` 목록 추가/삭제, 마감 토글
  - 개인정보 동의 문구(consentText)
- [저장] → `Page` 행 업데이트.

### C. 관리자 설정 — `/admin/settings`
- Slack 웹훅 URL 입력 필드
- **[테스트 발송]** 버튼: 입력된 URL로 샘플 메시지 발송하여 연동 확인
- 저장 → `Page.slackWebhookUrl`

### D. 관리자 리드 — `/admin/leads`
- 상단 통계 카드: 누적 문의 수, 오늘 방문수, 총 방문수
- 문의 목록 테이블: 신청 클래스, 이름, 휴대폰, 이메일, 메시지, 알림상태(notifyStatus), 접수일시
- **[CSV 다운로드]** 버튼

> 관리자 네비게이션: `/admin`(편집) · `/admin/settings` · `/admin/leads` 간 상단 탭/링크.

## 5. 데이터 모델 (Prisma)

```prisma
model Page {
  id              Int       @id @default(autoincrement())
  username        String    @unique          // 시드: "demo"
  displayName     String
  tagline         String
  avatarUrl       String?
  snsLinks        String    @default("[]")   // JSON: [{ type, url }]
  classItems      String    @default("[]")   // JSON: [{ id, label, soldOut }]
  consentText     String
  slackWebhookUrl String?
  leads           Lead[]
  views           PageView[]
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt
}

model Lead {
  id           Int      @id @default(autoincrement())
  page         Page     @relation(fields: [pageId], references: [id])
  pageId       Int
  className    String                         // 선택한 클래스 라벨
  name         String
  phone        String
  email        String?
  message      String?
  consent      Boolean  @default(false)
  notifyStatus String   @default("pending")  // sent | failed | skipped
  createdAt    DateTime @default(now())
}

model PageView {
  id        Int      @id @default(autoincrement())
  page      Page     @relation(fields: [pageId], references: [id])
  pageId    Int
  createdAt DateTime @default(now())
}
```

## 6. 핵심 흐름 — 문의 제출 → Slack 알림

1. 방문자가 클래스 선택 + 폼 입력 + 동의 체크 후 [문의하기] 클릭
2. Server Action 호출:
   1. **검증** (아래 7절)
   2. `Lead` 저장 (`notifyStatus = "pending"`)
   3. `slackWebhookUrl` 존재 시 Slack으로 POST → 성공 `sent` / 실패 `failed` / 미설정 `skipped`
   4. 결과와 무관하게 방문자에게 **"신청 완료"** 확인 표시
3. Slack 메시지 포맷:
```
[링클리 - 신규 문의 유입]
• 신청 상품: [5월] 웨이브 초급 클래스
• 신청자: 홍길동 (010-1234-5678)
• 이메일: hong@email.com
• 메시지: ...
지금 대시보드에서 확인하세요!
```

## 7. 검증 & 에러 처리

- **폼 검증:** 이름·휴대폰·개인정보 동의는 필수. 이메일은 입력 시 형식 검증. 클래스 미선택 시 제출 불가.
- **알림 유실 방지:** 웹훅 미설정/실패 시에도 `Lead`는 **무조건 저장**. `notifyStatus`에 사유 기록.
- **관리자 가시성:** 리드 목록에서 `notifyStatus`로 알림 실패 건을 식별 가능.
- **방문자 경험:** 알림 발송 실패가 방문자 제출 성공을 막지 않는다(서버 내부 처리).

## 8. 범위 밖 (명시적 제외)

소셜 로그인 · 드래그앤드롭 빌더 · 카카오 알림톡/SMS · 토스 결제 · 멀티유저 계정 ·
버튼별 클릭 분석 및 차트 · S3 이미지 업로드.
(추후 확장을 막지 않도록 `/admin`·알림 발송 로직은 모듈로 분리.)

## 9. 테스트 접근

- **자동 (가볍게):** Slack 메시지 포맷 빌더 + 폼 검증 로직 단위 테스트 1~2개.
- **수동 (핵심 검증):** `/admin/settings`에 실제 Slack 웹훅 URL 입력 → `/demo`에서 폼 제출
  → Slack 채널에 메시지 도착 + `/admin/leads`에 리드 표시 확인.

## 10. 빌드 순서 (제안)

1. 프로젝트 스캐폴딩 (Next.js + Tailwind + Prisma/SQLite) + 스키마 마이그레이션 + `demo` 시드
2. 방문자 페이지 정적 렌더 (레퍼런스 디자인 적용, 시드 데이터 표시)
3. 문의 폼 Server Action: 검증 + Lead 저장 (알림 전 단계까지)
4. Slack 웹훅 발송 연동 + `notifyStatus` 처리 (**핵심 루프 완성**)
5. 관리자 편집 폼 (`/admin`)
6. 설정 화면 + 테스트 발송 (`/admin/settings`)
7. 리드 목록 + 통계 + CSV (`/admin/leads`)
8. 마무리: 검증/에러 처리 점검, 수동 E2E 확인
