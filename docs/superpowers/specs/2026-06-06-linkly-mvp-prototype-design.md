# 링클리(Linkly) MVP 프로토타입 — 설계 문서

> 작성일: 2026-06-06
> 출처 기획서: `gemini-code-1780673381872.md`
> **승인된 UI 디자인:** `docs/design-reference/남궁서윤 문의 페이지.html` (Claude Design 핸드오프 번들)
> 디자인 의도 출처: 디자인 도구 채팅 transcript (오너 = 남궁서윤 댄스강사)

## 1. 목적과 범위

리틀리/링크트리류 프로필 링크 서비스에 **"실시간 문의 알림"**이라는 차별점을 더한 제품의
**동작하는 핵심 MVP 프로토타입**을 빠르게 만든다. 첫 실제 사용자는 **남궁서윤(댄스강사)**.

이 프로토타입이 증명하려는 단 하나의 가치:
> 방문자가 문의 폼을 제출하면 → 운영자(강사)에게 **실제 Slack 알림이 즉시 도착**한다.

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
| **UI 디자인** | **승인된 다크 디자인 시안 픽셀 재현** | `docs/design-reference/남궁서윤 문의 페이지.html` |

## 3. 기술 스택

- **프레임워크:** Next.js (App Router, TypeScript)
- **스타일:** Tailwind CSS (CSS 변수로 디자인 토큰 정의, 모바일 우선)
- **폰트:** Anton(디스플레이, 영문 전용) + Pretendard(본문/한글) — 둘 다 CDN
- **DB/ORM:** SQLite (`dev.db` 로컬 파일) + Prisma
- **폼 처리:** Next.js Server Action (제출 → 검증 → 저장 → 알림)
- **알림:** Slack Incoming Webhook (`fetch` POST)
- **인증:** 없음

## 4. 디자인 시스템 (승인된 시안 기준)

무드: **어둡고 에너지틱한 댄서 무드.** 스튜디오 조명 글로우 + 미세 그레인.

**컬러 토큰**
| 토큰 | 값 | 용도 |
|---|---|---|
| `--bg` | `#08080B` | 페이지 배경(니어블랙) |
| `--bg2` | `#0E0E13` | 입력/옵션 배경 |
| `--surface` | `#141319` | 카드 |
| `--surface-2` | `#1B1A22` | 알림 카드 등 |
| `--line` / `--line-strong` | `rgba(255,255,255,.08)` / `.14` | 보더 |
| `--ink` / `--muted` / `--faint` | `#F6F5F8` / `#9A98A6` / `#6A6875` | 텍스트 |
| `--accent` | `#FF2D6B` | **일렉트릭 마젠타**(메인 강조) |
| `--accent-2` | `#8B5CF6` | **바이올렛**(서브) |
| `--accent-soft` | `rgba(255,45,107,.14)` | 선택 상태 배경 |

**타이포그래피**
- 디스플레이: **Anton** — 마키, "DANCER SEOYUN" 등 **영문 전용** (⚠️ 한글 미지원)
- 본문/한글: **Pretendard** — 한글 헤드라인은 Anton 대신 Pretendard weight 800 사용

**형태**: 카드 radius 24px, 큰 라운드. 글로우(상단 마젠타·우하단 바이올렛 radial) + SVG 그레인 오버레이를 페이지 배경 앰비언스로 유지.

> ⚠️ 시안의 **목업 스캐폴딩은 구현에서 제외**한다: 스튜디오 프레젠테이션 래퍼(`.stage` doc-head, `.phones`, `.legend`), 폰 프레임(`.phone`/`.screen`/`.island`), iPhone 상태바(`9:41`). 실제 웹앱은 폰 콘텐츠(마키→프로필→카드)만 렌더한다. 두 폰(01 메인 / 02 완료)은 **같은 화면의 두 상태**다.

## 5. 화면 구성

### A. 방문자 페이지 — `/[username]` (시드: `seoyun`, `/`는 `/seoyun`로 리다이렉트)
승인 시안의 **01 메인** 상태를 픽셀 재현. 구성(위→아래):
1. **마키 스트립**: 마젠타 배경, Anton — `★ SEOYUN DANCE STUDIO ★ POP · WAVE · CHOREO` (좌→우 스크롤 애니메이션)
2. **상단바**: 공유 버튼(실동작: 링크 복사/Web Share), 알림 벨 아이콘(장식)
3. **프로필**: conic-gradient 링 아바타(URL 이미지) + "모집중" 라이브 닷(그린) · `DANCER SEOYUN`(Anton) · `남궁서윤 · 댄스 클래스`(Pretendard) · `Official Class Sign-up` 태그라인(마젠타) · SNS(Instagram, 이메일)
4. **클래스 선택 카드** (`Class / 클래스 선택`): 라디오 옵션 목록. 각 항목 = 제목 + 설명 + meta(시간). 선택 시 마젠타 보더 + soft 배경. 시드: 개인레슨(1:1 맞춤 안무·테크닉, 60분~), 단체레슨(2인+ 그룹, 90분~), 기타 문의(공연·워크샵·안무 제작, 협의)
5. **문의 폼 카드** (`Inquiry / 문의 남기기`): 신청 클래스 칩(선택 항목 자동 반영) · 문의 내용(textarea, 필수) · 이름(필수) · 연락처(필수) · 이메일(선택) · 개인정보 수집·이용 동의 체크(필수) · `문의 보내기` CTA(마젠타 그라데이션 + send 아이콘)
6. **푸터**: `Powered by Linkly · linkly.me/seoyun`

### A-2. 제출 완료 상태 (같은 페이지의 전환 상태)
승인 시안의 **02 완료** 화면 재현:
- 체크 버스트 아이콘 → `문의가 전송되었어요!`(Pretendard 800) → `남궁서윤 강사님께 실시간으로 전달됐어요. 보통 24시간 이내에 답변을 드려요.`
- **영수증 카드**: 신청 클래스 / 이름 / 연락처 / 접수 번호(`#SY-<id>` 형식 생성)
- **알림 발송 카드**: 그린 아이콘 + `강사에게 알림 발송 완료` · `새 문의가 강사님의 Slack으로 즉시 전송되었습니다.` (시안의 "카카오톡" 문구는 MVP 범위상 제거)
- `처음으로 돌아가기` 고스트 버튼

### B. 관리자 편집 — `/admin`
폼 기반 콘텐츠 편집(드래그 없음):
- 프로필: stageName(DANCER SEOYUN), displayName(남궁서윤), tagline, avatarUrl(URL 입력)
- SNS 링크: `{type, url}` 목록 추가/삭제 (type: instagram/email/youtube 등)
- 클래스 항목: `{label, desc, meta, soldOut}` 목록 추가/삭제, 마감 토글
- 개인정보 동의 문구(consentText)
- 마키 문구(marqueeText)
- [저장] → `Page` 행 업데이트

### C. 관리자 설정 — `/admin/settings`
- Slack 웹훅 URL 입력 + **[테스트 발송]** 버튼(샘플 메시지로 연동 확인) → `Page.slackWebhookUrl`

### D. 관리자 리드 — `/admin/leads`
- 통계 카드: 누적 문의 수, 오늘 방문수, 총 방문수
- 문의 목록 테이블: 접수번호, 신청 클래스, 이름, 연락처, 이메일, 문의 내용, 알림상태(notifyStatus), 접수일시
- **[CSV 다운로드]** 버튼

> 관리자 화면은 기능 위주(다크 톤 정도만 맞춤). 픽셀 재현은 방문자 페이지에만 적용.

## 6. 데이터 모델 (Prisma)

```prisma
model Page {
  id              Int       @id @default(autoincrement())
  username        String    @unique          // 시드: "seoyun"
  stageName       String                      // "DANCER SEOYUN"
  displayName     String                      // "남궁서윤"
  tagline         String                      // "Official Class Sign-up"
  marqueeText     String
  avatarUrl       String?
  snsLinks        String    @default("[]")   // JSON: [{ type, url }]
  classItems      String    @default("[]")   // JSON: [{ id, label, desc, meta, soldOut }]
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
  message      String                         // 문의 내용 (필수)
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
접수 번호는 별도 컬럼 없이 `#SY-<Lead.id>`로 표기.

## 7. 핵심 흐름 — 문의 제출 → Slack 알림

1. 방문자가 클래스 선택 + 폼 입력 + 동의 체크 후 `문의 보내기` 클릭
2. Server Action:
   1. **검증** (8절)
   2. `Lead` 저장 (`notifyStatus = "pending"`)
   3. `slackWebhookUrl` 존재 시 Slack POST → `sent` / 실패 `failed` / 미설정 `skipped`
   4. 결과와 무관하게 방문자에게 **완료 상태(A-2)** 표시 (접수번호 포함)
3. Slack 메시지 포맷:
```
[링클리 - 신규 문의 유입]
• 신청 상품: 개인레슨
• 신청자: 홍길동 (010-1234-5678)
• 이메일: hong@email.com
• 문의 내용: ...
지금 대시보드에서 확인하세요!
```

## 8. 검증 & 에러 처리

- **폼 검증:** 문의 내용·이름·연락처·개인정보 동의는 필수. 이메일은 입력 시 형식 검증. 클래스 미선택 시 제출 불가.
- **알림 유실 방지:** 웹훅 미설정/실패 시에도 `Lead`는 **무조건 저장**. `notifyStatus`에 사유 기록.
- **관리자 가시성:** 리드 목록에서 `notifyStatus`로 알림 실패 건 식별.
- **방문자 경험:** 알림 발송 실패가 방문자 제출 성공을 막지 않는다.

## 9. 범위 밖 (명시적 제외)

소셜 로그인 · 드래그앤드롭 빌더 · 카카오 알림톡/SMS · 토스 결제 · 멀티유저 계정 ·
버튼별 클릭 분석 및 차트 · S3 이미지 업로드 · 시안의 폰 목업/프레젠테이션 스캐폴딩.
(추후 확장을 막지 않도록 `/admin`·알림 발송 로직은 모듈로 분리.)

## 10. 테스트 접근

- **자동 (가볍게):** Slack 메시지 포맷 빌더 + 폼 검증 로직 단위 테스트 1~2개.
- **수동 (핵심 검증):** `/admin/settings`에 실제 Slack 웹훅 URL 입력 → `/seoyun`에서 폼 제출
  → Slack 채널에 메시지 도착 + 완료 화면 표시 + `/admin/leads`에 리드 표시 확인.

## 11. 빌드 순서 (제안)

1. 프로젝트 스캐폴딩 (Next.js + Tailwind + Prisma/SQLite) + 디자인 토큰/폰트 설정 + 스키마 마이그레이션 + `seoyun` 시드
2. 방문자 페이지 **01 메인** 픽셀 재현 (마키·프로필·클래스·폼, 시드 데이터)
3. 문의 폼 Server Action: 검증 + Lead 저장 + 완료 상태(02) 전환
4. Slack 웹훅 발송 연동 + `notifyStatus` 처리 (**핵심 루프 완성**)
5. 관리자 편집 폼 (`/admin`)
6. 설정 화면 + 테스트 발송 (`/admin/settings`)
7. 리드 목록 + 통계 + CSV (`/admin/leads`)
8. 마무리: 검증/에러 처리 점검, 수동 E2E 확인
