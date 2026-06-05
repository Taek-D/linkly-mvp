# 링클리(Linkly) MVP 프로토타입 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 남궁서윤 댄스강사용 문의 페이지를 만들어, 방문자가 폼을 제출하면 실제 Slack 알림이 즉시 발송되는 핵심 가치 루프를 동작시킨다.

**Architecture:** Next.js(App Router) 단일 풀스택 앱. 방문자 페이지(`/[username]`)는 승인 다크 디자인 시안을 픽셀 재현하는 클라이언트 컴포넌트 + 서버에서 Page 데이터 로드. 문의 제출은 Server Action에서 검증 → SQLite에 Lead 저장 → Slack 웹훅 발송(실패해도 Lead는 보존). 관리자 영역(`/admin`)은 인증 없이 단일 사용자(`seoyun`)용 편집/설정/리드 기능 위주.

**Tech Stack:** Next.js 15 (App Router, TS), Tailwind CSS v4, Prisma + SQLite, Vitest(순수 로직 단위 테스트), Pretendard/Anton 폰트.

---

## 참고 문서
- 설계: `docs/superpowers/specs/2026-06-06-linkly-mvp-prototype-design.md`
- 승인 디자인(픽셀 재현 기준): `docs/design-reference/남궁서윤 문의 페이지.html`

## File Structure (생성/수정 대상)

```
/ (repo root = Next.js app)
├── package.json / tsconfig.json / next.config.ts / postcss.config.mjs / .gitignore / .env
├── prisma/
│   ├── schema.prisma          # Page, Lead, PageView 모델
│   └── seed.ts                # "seoyun" 페이지 시드
├── app/
│   ├── globals.css            # Tailwind + 디자인 토큰 + 방문자 페이지 스타일(시안 포팅)
│   ├── layout.tsx             # 루트 레이아웃: 폰트 로드, metadata
│   ├── page.tsx               # "/" → "/seoyun" 리다이렉트
│   ├── [username]/page.tsx    # 방문자 페이지(서버): Page 로드 → VisitorClient
│   ├── actions/
│   │   ├── inquiry.ts         # submitInquiry, recordView (Server Action)
│   │   └── admin.ts           # savePage, saveSettings, testSlack (Server Action)
│   └── admin/
│       ├── layout.tsx         # 관리자 상단 네비
│       ├── page.tsx           # 편집 폼 (AdminEditForm)
│       ├── settings/page.tsx  # Slack 웹훅 설정 + 테스트 발송
│       └── leads/
│           ├── page.tsx       # 리드 목록 + 통계
│           └── export/route.ts# CSV 다운로드(Route Handler)
├── components/
│   ├── VisitorClient.tsx      # 방문자 페이지 클라이언트(클래스 선택·폼·완료 전환)
│   ├── AdminEditForm.tsx      # 편집 폼 클라이언트(useActionState)
│   └── AdminSettingsForm.tsx  # 설정 폼 클라이언트
└── lib/
    ├── db.ts                  # Prisma 클라이언트 싱글톤
    ├── constants.ts           # OWNER_USERNAME
    ├── types.ts               # SnsLink, ClassItem, InquiryInput
    ├── validation.ts          # validateInquiry (TDD)
    ├── validation.test.ts
    ├── slack.ts               # buildSlackMessage, sendToSlack (TDD)
    └── slack.test.ts
```

설계 원칙: 순수 로직(검증·Slack 포맷)은 React/Prisma와 분리된 `lib/`에 두어 단위 테스트가 쉽고, Server Action은 이들을 조합만 한다.

---

### Task 1: 프로젝트 스캐폴딩 & 기본 설정

리포지토리 루트에 이미 `docs/`, 기획서 md, 스크린샷, `.git` 등이 있어 `create-next-app .`이 충돌로 거부된다. 임시 폴더에 생성 후 루트로 이동한다.

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `app/layout.tsx`, `app/globals.css`(임시), `.gitignore`, `.env`
- Create: `lib/constants.ts`

- [ ] **Step 1: 임시 폴더에 Next.js 앱 생성**

Run:
```bash
npx create-next-app@latest .linkly-temp --ts --tailwind --app --no-src-dir --eslint --import-alias "@/*" --use-npm --no-turbopack
```
Expected: `.linkly-temp/`에 Next.js 앱 생성 완료.

- [ ] **Step 2: 임시 폴더 내용을 루트로 이동 후 정리 (PowerShell)**

Run (PowerShell):
```powershell
Get-ChildItem -Path ".linkly-temp" -Force | Where-Object { $_.Name -ne ".git" } | ForEach-Object { Move-Item -Path $_.FullName -Destination "." -Force }
Remove-Item -Recurse -Force ".linkly-temp"
```
Expected: 루트에 `package.json`, `app/`, `tsconfig.json` 등이 생기고 `.linkly-temp` 삭제됨. 기존 `docs/`는 보존.

- [ ] **Step 3: 의존성 추가 (Prisma, Vitest, tsx)**

Run:
```bash
npm install prisma @prisma/client
npm install -D vitest tsx
```
Expected: 설치 성공.

- [ ] **Step 4: `.gitignore`에 DB/환경파일 추가**

`.gitignore` 끝에 다음 줄을 추가:
```
# local db & env
/prisma/dev.db
/prisma/dev.db-journal
*.db
.env
```

- [ ] **Step 5: `.env` 생성**

`.env`:
```
DATABASE_URL="file:./dev.db"
```

- [ ] **Step 6: `package.json` 스크립트 추가**

`package.json`의 `"scripts"`에 다음 키를 추가(기존 dev/build/start/lint 유지):
```json
"test": "vitest run",
"db:seed": "tsx prisma/seed.ts"
```
그리고 같은 파일 최상위에 prisma seed 설정 블록 추가:
```json
"prisma": { "seed": "tsx prisma/seed.ts" }
```

- [ ] **Step 7: `lib/constants.ts` 생성**

`lib/constants.ts`:
```ts
export const OWNER_USERNAME = "seoyun";
```

- [ ] **Step 8: dev 서버 부팅 확인**

Run: `npm run dev` (확인 후 종료)
Expected: `http://localhost:3000`에서 기본 Next.js 페이지가 뜸(에러 없음).

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "chore: Next.js + Tailwind + Prisma/Vitest 스캐폴딩"
```

---

### Task 2: Prisma 스키마 · 마이그레이션 · 시드

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/seed.ts`
- Create: `lib/db.ts`

- [ ] **Step 1: `prisma/schema.prisma` 작성**

`prisma/schema.prisma`:
```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model Page {
  id              Int        @id @default(autoincrement())
  username        String     @unique
  stageName       String
  displayName     String
  tagline         String
  marqueeText     String
  avatarUrl       String?
  snsLinks        String     @default("[]")
  classItems      String     @default("[]")
  consentText     String
  slackWebhookUrl String?
  leads           Lead[]
  views           PageView[]
  createdAt       DateTime   @default(now())
  updatedAt       DateTime   @updatedAt
}

model Lead {
  id           Int      @id @default(autoincrement())
  page         Page     @relation(fields: [pageId], references: [id])
  pageId       Int
  className    String
  name         String
  phone        String
  email        String?
  message      String
  consent      Boolean  @default(false)
  notifyStatus String   @default("pending")
  createdAt    DateTime @default(now())
}

model PageView {
  id        Int      @id @default(autoincrement())
  page      Page     @relation(fields: [pageId], references: [id])
  pageId    Int
  createdAt DateTime @default(now())
}
```

- [ ] **Step 2: 마이그레이션 실행**

Run: `npx prisma migrate dev --name init`
Expected: `prisma/migrations/`에 init 생성, `prisma/dev.db` 생성, Prisma Client 생성.

- [ ] **Step 3: `lib/db.ts` 작성 (Prisma 싱글톤)**

`lib/db.ts`:
```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

- [ ] **Step 4: `prisma/seed.ts` 작성**

`prisma/seed.ts`:
```ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const username = "seoyun";
  const snsLinks = JSON.stringify([
    { type: "instagram", url: "https://instagram.com/" },
    { type: "email", url: "mailto:seoyun@example.com" },
  ]);
  const classItems = JSON.stringify([
    { id: "private", label: "개인레슨", desc: "1:1 맞춤 안무·테크닉 · 일정 협의", meta: "60분~" },
    { id: "group", label: "단체레슨", desc: "2인 이상 그룹 · 장르/난이도 선택", meta: "90분~" },
    { id: "etc", label: "기타 문의", desc: "공연·워크샵·안무 제작 등 자유 문의", meta: "협의" },
  ]);

  await prisma.page.upsert({
    where: { username },
    update: {},
    create: {
      username,
      stageName: "DANCER SEOYUN",
      displayName: "남궁서윤",
      tagline: "Official Class Sign-up",
      marqueeText: "SEOYUN DANCE STUDIO · POP · WAVE · CHOREO",
      avatarUrl: "https://placehold.co/256x256/1B1A22/FF2D6B?text=SEOYUN",
      snsLinks,
      classItems,
      consentText: "개인정보 수집·이용에 동의합니다.",
      slackWebhookUrl: null,
    },
  });
  console.log("Seeded page:", username);
}

main().finally(() => prisma.$disconnect());
```

- [ ] **Step 5: 시드 실행 확인**

Run: `npm run db:seed`
Expected: 콘솔에 `Seeded page: seoyun` 출력.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: Prisma 스키마/마이그레이션/시드 + DB 싱글톤"
```

---

### Task 3: 순수 로직 — 타입 · 검증(TDD) · Slack 포맷(TDD)

**Files:**
- Create: `lib/types.ts`
- Create: `lib/validation.ts`, `lib/validation.test.ts`
- Create: `lib/slack.ts`, `lib/slack.test.ts`

- [ ] **Step 1: `lib/types.ts` 작성**

`lib/types.ts`:
```ts
export type SnsLink = { type: "instagram" | "email" | "youtube" | "link"; url: string };

export type ClassItem = {
  id: string;
  label: string;
  desc: string;
  meta: string;
  soldOut?: boolean;
};

export type InquiryInput = {
  className: string;
  message: string;
  name: string;
  phone: string;
  email?: string;
  consent: boolean;
};
```

- [ ] **Step 2: 검증 실패 테스트 작성**

`lib/validation.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { validateInquiry, isValid } from "./validation";

const valid = {
  className: "개인레슨",
  message: "왁킹 배우고 싶어요",
  name: "홍길동",
  phone: "010-1234-5678",
  email: "hong@email.com",
  consent: true,
};

describe("validateInquiry", () => {
  it("유효한 입력은 에러 없음", () => {
    expect(isValid(validateInquiry(valid))).toBe(true);
  });
  it("필수값(문의내용/이름/연락처/클래스/동의) 누락 시 에러", () => {
    const e = validateInquiry({ className: "", message: "", name: "", phone: "", consent: false });
    expect(e.className).toBeDefined();
    expect(e.message).toBeDefined();
    expect(e.name).toBeDefined();
    expect(e.phone).toBeDefined();
    expect(e.consent).toBeDefined();
  });
  it("이메일은 비어있으면 통과, 형식 틀리면 에러", () => {
    expect(validateInquiry({ ...valid, email: "" }).email).toBeUndefined();
    expect(validateInquiry({ ...valid, email: "bad" }).email).toBeDefined();
  });
});
```

- [ ] **Step 3: 테스트 실패 확인**

Run: `npx vitest run lib/validation.test.ts`
Expected: FAIL ("validation" 모듈 없음 / export 없음).

- [ ] **Step 4: `lib/validation.ts` 구현**

`lib/validation.ts`:
```ts
import type { InquiryInput } from "./types";

export type ValidationErrors = Partial<Record<keyof InquiryInput, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateInquiry(input: Partial<InquiryInput>): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.className?.trim()) errors.className = "클래스를 선택해주세요.";
  if (!input.message?.trim()) errors.message = "문의 내용을 입력해주세요.";
  if (!input.name?.trim()) errors.name = "이름을 입력해주세요.";
  if (!input.phone?.trim()) errors.phone = "연락처를 입력해주세요.";
  if (input.email && input.email.trim() && !EMAIL_RE.test(input.email.trim()))
    errors.email = "이메일 형식이 올바르지 않습니다.";
  if (!input.consent) errors.consent = "개인정보 수집·이용 동의가 필요합니다.";
  return errors;
}

export function isValid(errors: ValidationErrors): boolean {
  return Object.keys(errors).length === 0;
}
```

- [ ] **Step 5: 테스트 통과 확인**

Run: `npx vitest run lib/validation.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Slack 포맷 실패 테스트 작성**

`lib/slack.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { buildSlackMessage } from "./slack";

const input = {
  className: "개인레슨",
  message: "왁킹 배우고 싶어요",
  name: "홍길동",
  phone: "010-1234-5678",
  email: "hong@email.com",
  consent: true,
};

describe("buildSlackMessage", () => {
  it("핵심 정보가 메시지에 포함된다", () => {
    const msg = buildSlackMessage(input, "#SY-1");
    expect(msg).toContain("[링클리 - 신규 문의 유입]");
    expect(msg).toContain("개인레슨");
    expect(msg).toContain("홍길동");
    expect(msg).toContain("010-1234-5678");
    expect(msg).toContain("#SY-1");
  });
  it("이메일이 없으면 이메일 줄을 생략한다", () => {
    const msg = buildSlackMessage({ ...input, email: undefined }, "#SY-2");
    expect(msg).not.toContain("이메일:");
  });
});
```

- [ ] **Step 7: 테스트 실패 확인**

Run: `npx vitest run lib/slack.test.ts`
Expected: FAIL ("slack" 모듈/ export 없음).

- [ ] **Step 8: `lib/slack.ts` 구현**

`lib/slack.ts`:
```ts
import type { InquiryInput } from "./types";

export function buildSlackMessage(input: InquiryInput, refNo: string): string {
  const lines = [
    "[링클리 - 신규 문의 유입]",
    `• 신청 상품: ${input.className}`,
    `• 신청자: ${input.name} (${input.phone})`,
    input.email ? `• 이메일: ${input.email}` : null,
    `• 문의 내용: ${input.message}`,
    `• 접수 번호: ${refNo}`,
    "지금 대시보드에서 확인하세요!",
  ].filter((l): l is string => l !== null);
  return lines.join("\n");
}

export async function sendToSlack(webhookUrl: string, text: string): Promise<boolean> {
  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
```

- [ ] **Step 9: 전체 테스트 통과 확인**

Run: `npm run test`
Expected: PASS (validation 3 + slack 2 = 5 tests).

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: 타입/검증/Slack 포맷 순수 로직 + 단위 테스트"
```

---

### Task 4: 디자인 토큰 & 방문자 페이지 스타일(시안 포팅)

승인 시안(`docs/design-reference/남궁서윤 문의 페이지.html`)의 `<style>`을 포팅하되, **목업 스캐폴딩(폰 프레임/상태바/프레젠테이션 래퍼)은 제외**하고 페이지 레벨로 변환한다. 글로우/그레인은 전체 배경 앰비언스로 유지.

**Files:**
- Modify: `app/globals.css` (전체 교체)

- [ ] **Step 1: `app/globals.css` 전체 교체**

`app/globals.css`:
```css
@import "tailwindcss";

:root{
  --bg:#08080B; --bg2:#0E0E13; --surface:#141319; --surface-2:#1B1A22;
  --line:rgba(255,255,255,.08); --line-strong:rgba(255,255,255,.14);
  --ink:#F6F5F8; --muted:#9A98A6; --faint:#6A6875;
  --accent:#FF2D6B; --accent-2:#8B5CF6; --accent-soft:rgba(255,45,107,.14);
  --font-disp:'Anton', sans-serif;
  --font:'Pretendard', sans-serif;
}
*{box-sizing:border-box;}
html,body{height:100%;}
body{font-family:var(--font);background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;min-height:100vh;overflow-x:hidden;}

/* backdrop */
.glow{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;}
.glow::before{content:"";position:absolute;left:50%;top:4%;width:680px;height:680px;transform:translateX(-50%);background:radial-gradient(circle, rgba(255,45,107,.20), rgba(255,45,107,0) 62%);filter:blur(8px);}
.glow::after{content:"";position:absolute;right:-10%;bottom:0;width:560px;height:560px;background:radial-gradient(circle, rgba(139,92,246,.16), rgba(139,92,246,0) 65%);}
.grain{position:fixed;inset:0;z-index:1;pointer-events:none;opacity:.5;mix-blend-mode:overlay;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");}

/* app container (replaces phone screen) */
.app{position:relative;z-index:2;width:100%;max-width:440px;margin:0 auto;min-height:100vh;display:flex;flex-direction:column;background:linear-gradient(180deg,var(--bg2),var(--bg) 40%);}

/* marquee */
.marquee{overflow:hidden;white-space:nowrap;border-top:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--accent);}
.marquee .track{display:inline-block;padding:7px 0;font-family:var(--font-disp);font-size:13px;letter-spacing:.18em;color:#0A0A0C;animation:mq 18s linear infinite;}
.marquee .track span{margin:0 18px;}
@keyframes mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}

.page-body{padding:0 22px 28px;flex:1;}

/* profile header */
.topbar{display:flex;justify-content:space-between;align-items:center;padding:18px 2px 6px;}
.iconbtn{width:38px;height:38px;border-radius:50%;border:1px solid var(--line-strong);background:rgba(255,255,255,.03);display:flex;align-items:center;justify-content:center;color:var(--ink);cursor:pointer;}
.iconbtn svg{width:17px;height:17px;}
.profile{display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:6px;}
.avatar-ring{position:relative;width:132px;height:132px;border-radius:50%;padding:3px;background:conic-gradient(from 210deg,var(--accent),var(--accent-2),var(--accent));}
.avatar-ring img{width:126px;height:126px;border-radius:50%;object-fit:cover;display:block;background:var(--surface-2);}
.live-dot{position:absolute;right:6px;bottom:8px;display:flex;align-items:center;gap:5px;background:#0A0A0C;border:1px solid var(--line-strong);border-radius:999px;padding:4px 9px 4px 7px;font-size:10px;font-weight:700;letter-spacing:.04em;}
.live-dot i{width:6px;height:6px;border-radius:50%;background:#33D17A;box-shadow:0 0 0 3px rgba(51,209,122,.2);}
.stage-name{font-family:var(--font-disp);font-size:29px;letter-spacing:.03em;margin-top:18px;line-height:1;white-space:nowrap;}
.real-name{margin-top:9px;font-size:14px;color:var(--muted);font-weight:500;}
.real-name b{color:var(--ink);font-weight:600;}
.tagline{margin-top:4px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--accent);font-weight:700;}
.socials{display:flex;gap:12px;margin-top:20px;}
.social{width:46px;height:46px;border-radius:14px;border:1px solid var(--line-strong);background:var(--surface);display:flex;align-items:center;justify-content:center;color:var(--ink);}
.social svg{width:21px;height:21px;}

/* cards */
.card{background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:20px;margin-top:18px;}
.card-label{display:flex;align-items:center;gap:9px;margin-bottom:16px;}
.card-label .kicker{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--accent);font-weight:700;}
.card-label .line{flex:1;height:1px;background:var(--line);}
.card-label .ko{font-size:13px;color:var(--muted);font-weight:600;}

/* class options */
.opt{display:flex;gap:13px;align-items:flex-start;padding:14px;border-radius:16px;border:1px solid var(--line);background:var(--bg2);margin-bottom:10px;cursor:pointer;transition:border-color .15s,background .15s;width:100%;text-align:left;color:inherit;font-family:inherit;}
.opt:last-child{margin-bottom:0;}
.opt .radio{flex:0 0 20px;width:20px;height:20px;border-radius:50%;border:2px solid var(--faint);margin-top:2px;position:relative;transition:border-color .15s;}
.opt .txt h4{font-size:15px;font-weight:700;margin-bottom:3px;}
.opt .txt p{font-size:12.5px;color:var(--muted);line-height:1.5;}
.opt .meta{margin-left:auto;font-size:11px;color:var(--faint);font-weight:600;white-space:nowrap;}
.opt.sel{border-color:var(--accent);background:linear-gradient(180deg,var(--accent-soft),rgba(255,45,107,.04));}
.opt.sel .radio{border-color:var(--accent);}
.opt.sel .radio::after{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--accent);}
.opt:disabled{opacity:.5;cursor:not-allowed;}

/* form */
.field{margin-bottom:14px;}
.field:last-of-type{margin-bottom:0;}
.field label{display:block;font-size:12px;font-weight:600;color:var(--muted);margin-bottom:7px;}
.field label .req{color:var(--accent);margin-left:2px;}
.input,.textarea{width:100%;background:var(--bg2);border:1px solid var(--line);border-radius:13px;color:var(--ink);font-family:var(--font);font-size:14px;padding:13px 14px;outline:none;transition:border-color .15s;}
.input::placeholder,.textarea::placeholder{color:var(--faint);}
.input:focus,.textarea:focus{border-color:var(--accent);}
.textarea{min-height:84px;resize:none;line-height:1.5;}
.chip-fill{display:inline-flex;align-items:center;gap:7px;background:var(--accent-soft);border:1px solid rgba(255,45,107,.35);color:#FF6E97;border-radius:11px;padding:11px 13px;font-size:13.5px;font-weight:600;}
.chip-fill svg{width:14px;height:14px;}
.err{color:#FF6E97;font-size:11.5px;margin-top:6px;}

.agree{display:flex;align-items:center;gap:11px;margin-top:18px;padding:13px 14px;border-radius:13px;background:var(--bg2);border:1px solid var(--line);cursor:pointer;width:100%;text-align:left;}
.agree .box{width:20px;height:20px;border-radius:6px;background:var(--accent);display:flex;align-items:center;justify-content:center;flex:0 0 20px;}
.agree .box.off{background:transparent;border:2px solid var(--faint);}
.agree .box svg{width:12px;height:12px;color:#0A0A0C;}
.agree .box.off svg{display:none;}
.agree p{font-size:12.5px;color:var(--muted);line-height:1.4;}
.agree p b{color:var(--ink);font-weight:600;}

.cta{width:100%;margin-top:18px;border:none;border-radius:16px;padding:17px;cursor:pointer;font-family:var(--font);font-size:15.5px;font-weight:700;color:#fff;background:linear-gradient(100deg,var(--accent),#FF5C57);box-shadow:0 12px 30px -10px rgba(255,45,107,.6);display:flex;align-items:center;justify-content:center;gap:9px;}
.cta svg{width:18px;height:18px;}
.cta:disabled{opacity:.6;cursor:not-allowed;}
.footer-link{text-align:center;margin-top:22px;font-size:11px;color:var(--faint);}
.footer-link b{color:var(--muted);font-weight:600;}

/* completion */
.done-screen{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:48px 30px 40px;}
.burst{width:108px;height:108px;border-radius:50%;display:flex;align-items:center;justify-content:center;position:relative;background:radial-gradient(circle at 50% 40%, rgba(255,45,107,.30), rgba(255,45,107,0) 70%);}
.burst .core{width:80px;height:80px;border-radius:50%;background:linear-gradient(150deg,var(--accent),#FF5C57);display:flex;align-items:center;justify-content:center;box-shadow:0 16px 40px -12px rgba(255,45,107,.8);}
.burst .core svg{width:38px;height:38px;color:#fff;}
.done-screen h2{font-family:var(--font);font-weight:800;font-size:29px;margin-top:26px;letter-spacing:-.02em;line-height:1.15;}
.done-screen .sub{margin-top:14px;font-size:14px;color:var(--muted);line-height:1.65;max-width:280px;}
.done-screen .sub b{color:var(--ink);font-weight:600;}
.receipt{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:18px 18px 6px;margin-top:28px;text-align:left;}
.receipt .rrow{display:flex;justify-content:space-between;align-items:center;padding-bottom:14px;margin-bottom:14px;border-bottom:1px dashed var(--line);}
.receipt .rrow:last-child{border-bottom:none;}
.receipt .rk{font-size:12px;color:var(--faint);font-weight:600;}
.receipt .rv{font-size:13.5px;color:var(--ink);font-weight:600;}
.receipt .rv.accent{color:#FF6E97;}
.notify-card{width:100%;display:flex;gap:12px;align-items:flex-start;background:var(--surface-2);border:1px solid var(--line-strong);border-radius:16px;padding:14px;margin-top:16px;text-align:left;}
.notify-card .nb{width:34px;height:34px;border-radius:9px;background:#33D17A;display:flex;align-items:center;justify-content:center;flex:0 0 34px;}
.notify-card .nb svg{width:18px;height:18px;color:#0A0A0C;}
.notify-card .nt{font-size:12.5px;font-weight:700;margin-bottom:2px;}
.notify-card .nd{font-size:11.5px;color:var(--muted);line-height:1.45;}
.ghost-btn{width:100%;margin-top:22px;border:1px solid var(--line-strong);border-radius:16px;padding:16px;background:transparent;color:var(--ink);font-family:var(--font);font-size:14.5px;font-weight:600;cursor:pointer;}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "style: 디자인 토큰 + 방문자 페이지 스타일(시안 포팅)"
```

---

### Task 5: 루트 레이아웃 · 폰트 · 리다이렉트 · 방문자 페이지(메인 상태)

이 태스크에서는 제출 동작 없이 **01 메인 상태 렌더**까지만 만든다(제출은 Task 6).

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/page.tsx`
- Create: `app/[username]/page.tsx`
- Create: `components/VisitorClient.tsx`

- [ ] **Step 1: `app/layout.tsx` 교체 (폰트 로드 + metadata)**

`app/layout.tsx`:
```tsx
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
```

- [ ] **Step 2: `app/page.tsx` (루트 리다이렉트)**

`app/page.tsx`:
```tsx
import { redirect } from "next/navigation";
import { OWNER_USERNAME } from "@/lib/constants";

export default function Home() {
  redirect(`/${OWNER_USERNAME}`);
}
```

- [ ] **Step 3: `app/[username]/page.tsx` (서버: Page 로드)**

`app/[username]/page.tsx`:
```tsx
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import type { ClassItem, SnsLink } from "@/lib/types";
import VisitorClient from "@/components/VisitorClient";

export default async function VisitorPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const page = await prisma.page.findUnique({ where: { username } });
  if (!page) notFound();

  const classItems = JSON.parse(page.classItems) as ClassItem[];
  const snsLinks = JSON.parse(page.snsLinks) as SnsLink[];

  return (
    <VisitorClient
      username={page.username}
      stageName={page.stageName}
      displayName={page.displayName}
      tagline={page.tagline}
      marqueeText={page.marqueeText}
      avatarUrl={page.avatarUrl}
      consentText={page.consentText}
      classItems={classItems}
      snsLinks={snsLinks}
    />
  );
}
```

- [ ] **Step 4: `components/VisitorClient.tsx` (메인 상태만; 제출 핸들러는 다음 태스크에서 채움)**

`components/VisitorClient.tsx`:
```tsx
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
          <div className="iconbtn" title="알림"><IconBell /></div>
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
            {snsLinks.map((s, i) => (
              <a className="social" key={i} href={s.url} title={s.type} target="_blank" rel="noreferrer">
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
```

- [ ] **Step 5: 메인 상태 시각 확인**

Run: `npm run dev` 후 브라우저에서 `http://localhost:3000` 접속(자동으로 `/seoyun`).
Expected: 다크 배경 + 마젠타 글로우, 마키 스크롤, DANCER SEOYUN 프로필, 클래스 3종(개인레슨 선택됨), 문의 폼, 푸터가 시안과 동일하게 보임. 클래스 클릭 시 선택 이동, 동의 박스 토글 동작.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: 방문자 페이지 메인 상태 픽셀 재현 + 폰트/레이아웃/리다이렉트"
```

---

### Task 6: 문의 제출 Server Action + 완료 화면(핵심 루프)

**Files:**
- Create: `app/actions/inquiry.ts`
- Modify: `components/VisitorClient.tsx` (제출 연결 + 완료 화면)

- [ ] **Step 1: `app/actions/inquiry.ts` 작성**

`app/actions/inquiry.ts`:
```ts
"use server";

import { prisma } from "@/lib/db";
import { validateInquiry, isValid, type ValidationErrors } from "@/lib/validation";
import { buildSlackMessage, sendToSlack } from "@/lib/slack";
import type { InquiryInput } from "@/lib/types";

export type SubmitResult =
  | { ok: true; refNo: string; className: string; name: string; phone: string; notifyStatus: string }
  | { ok: false; errors: ValidationErrors };

export async function submitInquiry(username: string, input: InquiryInput): Promise<SubmitResult> {
  const errors = validateInquiry(input);
  if (!isValid(errors)) return { ok: false, errors };

  const page = await prisma.page.findUnique({ where: { username } });
  if (!page) return { ok: false, errors: { className: "페이지를 찾을 수 없습니다." } };

  const lead = await prisma.lead.create({
    data: {
      pageId: page.id,
      className: input.className,
      name: input.name,
      phone: input.phone,
      email: input.email || null,
      message: input.message,
      consent: input.consent,
      notifyStatus: "pending",
    },
  });
  const refNo = `#SY-${lead.id}`;

  let notifyStatus = "skipped";
  if (page.slackWebhookUrl) {
    const sent = await sendToSlack(page.slackWebhookUrl, buildSlackMessage(input, refNo));
    notifyStatus = sent ? "sent" : "failed";
  }
  await prisma.lead.update({ where: { id: lead.id }, data: { notifyStatus } });

  return { ok: true, refNo, className: input.className, name: input.name, phone: input.phone, notifyStatus };
}

export async function recordView(username: string): Promise<void> {
  const page = await prisma.page.findUnique({ where: { username } });
  if (page) await prisma.pageView.create({ data: { pageId: page.id } });
}
```

- [ ] **Step 2: `components/VisitorClient.tsx` 상단 import/상태 추가**

`components/VisitorClient.tsx`의 import 블록에 추가:
```tsx
import { useEffect } from "react";
import type { InquiryInput } from "@/lib/types";
import { submitInquiry, recordView, type SubmitResult } from "@/app/actions/inquiry";
```
(기존 `import { useState } from "react";`는 `import { useState, useEffect } from "react";`로 합쳐도 됨.)

컴포넌트 본문 상태 선언부(예: `const [consent, setConsent] = ...` 아래)에 추가:
```tsx
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<Extract<SubmitResult, { ok: true }> | null>(null);
```

- [ ] **Step 3: 조회 기록 effect + 제출 핸들러 구현**

`components/VisitorClient.tsx`에서 기존 빈 `onSubmit`를 다음으로 교체하고, effect를 추가:
```tsx
  useEffect(() => {
    const key = `viewed:${props.username}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    recordView(props.username);
  }, [props.username]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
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
```

- [ ] **Step 4: 완료 화면 분기 + 에러 표시 + 버튼 비활성화 추가**

`components/VisitorClient.tsx`에서 `return (`(메인 마크업) 직전에 완료 분기 추가:
```tsx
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
            <button className="ghost-btn" type="button" onClick={() => { setDone(null); setMessage(""); setName(""); setPhone(""); setEmail(""); }}>처음으로 돌아가기</button>
          </div>
        </div>
      </main>
    );
  }
```

그리고 각 입력 `field` 아래에 에러 표시를 추가(문의내용/이름/연락처/이메일):
```tsx
{fieldErrors.message && <p className="err">{fieldErrors.message}</p>}
```
(label/입력 컴포넌트에 맞춰 `message`→`name`/`phone`/`email`/`className`/`consent`로 각각.)

CTA 버튼을 제출 중 비활성화:
```tsx
<button className="cta" type="submit" disabled={submitting}><IconSend />{submitting ? "전송 중…" : "문의 보내기"}</button>
```

- [ ] **Step 5: 동작 확인 (웹훅 미설정 상태)**

Run: `npm run dev` 후 `/seoyun`에서 문의 내용·이름·연락처 입력 → 문의 보내기.
Expected: 완료 화면으로 전환, 접수번호 `#SY-1` 표시, 알림카드 "문의 접수 완료"(웹훅 미설정 → skipped). 필수값 비우고 제출 시 해당 필드에 에러 메시지.

- [ ] **Step 6: DB 저장 확인**

Run: `npx prisma studio` (또는 `npx prisma db execute --stdin <<< "SELECT id, className, name, notifyStatus FROM Lead;"` 사용 불가 시 Studio로 확인)
Expected: `Lead` 테이블에 방금 제출한 행 존재, `notifyStatus = "skipped"`.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: 문의 제출 Server Action + 완료 화면(핵심 루프)"
```

---

### Task 7: 관리자 레이아웃 + 편집 폼

관리자 영역은 기능 위주(다크 톤만 맞춤). SNS/클래스 목록은 빠른 프로토타입을 위해 **JSON textarea로 편집**(서버에서 JSON 파싱 검증).

**Files:**
- Create: `app/admin/layout.tsx`
- Create: `app/admin/page.tsx`
- Create: `components/AdminEditForm.tsx`
- Create: `app/actions/admin.ts`

- [ ] **Step 1: `app/actions/admin.ts` 작성 (savePage)**

`app/actions/admin.ts`:
```ts
"use server";

import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { OWNER_USERNAME } from "@/lib/constants";
import { buildSlackMessage, sendToSlack } from "@/lib/slack";

export type ActionState = { ok: boolean; message?: string };

export async function savePage(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const stageName = String(formData.get("stageName") ?? "").trim();
  const displayName = String(formData.get("displayName") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim();
  const marqueeText = String(formData.get("marqueeText") ?? "").trim();
  const avatarUrl = String(formData.get("avatarUrl") ?? "").trim() || null;
  const consentText = String(formData.get("consentText") ?? "").trim();
  const snsLinks = String(formData.get("snsLinks") ?? "[]");
  const classItems = String(formData.get("classItems") ?? "[]");

  if (!stageName || !displayName) return { ok: false, message: "표시 이름은 필수입니다." };
  try {
    JSON.parse(snsLinks);
    JSON.parse(classItems);
  } catch {
    return { ok: false, message: "SNS/클래스 JSON 형식이 올바르지 않습니다." };
  }

  await prisma.page.update({
    where: { username: OWNER_USERNAME },
    data: { stageName, displayName, tagline, marqueeText, avatarUrl, consentText, snsLinks, classItems },
  });
  revalidatePath(`/${OWNER_USERNAME}`);
  revalidatePath("/admin");
  return { ok: true, message: "저장되었습니다." };
}

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const slackWebhookUrl = String(formData.get("slackWebhookUrl") ?? "").trim() || null;
  await prisma.page.update({ where: { username: OWNER_USERNAME }, data: { slackWebhookUrl } });
  revalidatePath("/admin/settings");
  return { ok: true, message: "설정이 저장되었습니다." };
}

export async function testSlack(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const url = String(formData.get("slackWebhookUrl") ?? "").trim();
  if (!url) return { ok: false, message: "웹훅 URL을 먼저 입력하세요." };
  const text = buildSlackMessage(
    { className: "테스트 클래스", message: "테스트 발송입니다.", name: "테스터", phone: "010-0000-0000", consent: true },
    "#SY-TEST",
  );
  const sent = await sendToSlack(url, text);
  return sent ? { ok: true, message: "테스트 메시지를 발송했습니다." } : { ok: false, message: "발송 실패. URL을 확인하세요." };
}
```

- [ ] **Step 2: `app/admin/layout.tsx` 작성**

`app/admin/layout.tsx`:
```tsx
import Link from "next/link";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ position: "relative", zIndex: 2, maxWidth: 720, margin: "0 auto", padding: "32px 20px 64px" }}>
      <h1 style={{ fontSize: 22, fontWeight: 800, marginBottom: 16 }}>링클리 관리자</h1>
      <nav style={{ display: "flex", gap: 16, marginBottom: 28, fontSize: 14, color: "var(--muted)" }}>
        <Link href="/admin">편집</Link>
        <Link href="/admin/settings">설정</Link>
        <Link href="/admin/leads">리드</Link>
        <Link href="/seoyun" target="_blank">방문자 페이지 ↗</Link>
      </nav>
      {children}
    </div>
  );
}
```

- [ ] **Step 3: `components/AdminEditForm.tsx` 작성**

`components/AdminEditForm.tsx`:
```tsx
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
```

- [ ] **Step 4: `app/admin/page.tsx` 작성**

`app/admin/page.tsx`:
```tsx
import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";
import AdminEditForm from "@/components/AdminEditForm";

export const dynamic = "force-dynamic";

export default async function AdminEditPage() {
  const page = await prisma.page.findUniqueOrThrow({ where: { username: OWNER_USERNAME } });
  return (
    <AdminEditForm
      page={{
        stageName: page.stageName,
        displayName: page.displayName,
        tagline: page.tagline,
        marqueeText: page.marqueeText,
        avatarUrl: page.avatarUrl,
        consentText: page.consentText,
        snsLinks: page.snsLinks,
        classItems: page.classItems,
      }}
    />
  );
}
```

- [ ] **Step 5: 편집 동작 확인**

Run: `npm run dev` 후 `/admin` 접속 → 태그라인 변경 후 저장 → "저장되었습니다" 표시. `/seoyun` 새로고침 시 반영 확인. 클래스 JSON에 일부러 깨진 값 넣고 저장 시 형식 오류 메시지.
Expected: 정상 저장/반영, JSON 오류 시 차단.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: 관리자 레이아웃 + 편집 폼(savePage)"
```

---

### Task 8: 관리자 설정 + Slack 테스트 발송

**Files:**
- Create: `app/admin/settings/page.tsx`
- Create: `components/AdminSettingsForm.tsx`
- (재사용: `app/actions/admin.ts`의 `saveSettings`, `testSlack`)

- [ ] **Step 1: `components/AdminSettingsForm.tsx` 작성**

`components/AdminSettingsForm.tsx`:
```tsx
"use client";

import { useActionState } from "react";
import { saveSettings, testSlack, type ActionState } from "@/app/actions/admin";

const inp: React.CSSProperties = { width: "100%", background: "var(--bg2)", border: "1px solid var(--line)", borderRadius: 10, color: "var(--ink)", padding: "10px 12px", fontSize: 14, fontFamily: "var(--font)" };

export default function AdminSettingsForm({ webhookUrl }: { webhookUrl: string }) {
  const [saveState, saveAction, saving] = useActionState<ActionState, FormData>(saveSettings, { ok: false });
  const [testState, testAction, testing] = useActionState<ActionState, FormData>(testSlack, { ok: false });

  return (
    <div>
      <p style={{ color: "var(--muted)", fontSize: 13, marginBottom: 14 }}>
        Slack Incoming Webhook URL을 입력하세요. 방문자가 문의를 보내면 이 채널로 알림이 발송됩니다.
      </p>
      <form action={saveAction}>
        <input style={inp} name="slackWebhookUrl" defaultValue={webhookUrl} placeholder="https://hooks.slack.com/services/..." />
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
```
> 참고: `formAction`을 쓰면 같은 입력값(`slackWebhookUrl`)으로 테스트 발송 액션이 호출된다(저장 없이도 현재 입력값으로 테스트 가능).

- [ ] **Step 2: `app/admin/settings/page.tsx` 작성**

`app/admin/settings/page.tsx`:
```tsx
import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";
import AdminSettingsForm from "@/components/AdminSettingsForm";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const page = await prisma.page.findUniqueOrThrow({ where: { username: OWNER_USERNAME } });
  return <AdminSettingsForm webhookUrl={page.slackWebhookUrl ?? ""} />;
}
```

- [ ] **Step 3: 설정/테스트 발송 확인 (실제 Slack 웹훅 필요)**

준비: Slack 워크스페이스에서 Incoming Webhook URL 발급(앱 디렉터리 → Incoming Webhooks → Add to Slack → 채널 선택 → Webhook URL 복사).
Run: `/admin/settings`에 URL 입력 → [테스트 발송] → Slack 채널에 테스트 메시지 도착 확인 → [저장].
Expected: "테스트 메시지를 발송했습니다." + Slack 채널에 `[링클리 - 신규 문의 유입]` 메시지 수신. 잘못된 URL이면 "발송 실패".

- [ ] **Step 4: 핵심 루프 E2E 확인**

Run: `/seoyun`에서 실제 문의 제출 → Slack 채널에 신규 문의 메시지 도착 + 완료 화면 알림카드 "강사에게 알림 발송 완료".
Expected: 실제 Slack 알림 도착(notifyStatus = sent).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: 관리자 설정 + Slack 테스트 발송 (핵심 알림 루프 완성)"
```

---

### Task 9: 관리자 리드 목록 + 통계 + CSV 다운로드

**Files:**
- Create: `app/admin/leads/page.tsx`
- Create: `app/admin/leads/export/route.ts`

- [ ] **Step 1: `app/admin/leads/page.tsx` 작성**

`app/admin/leads/page.tsx`:
```tsx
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
  const totalViews = await prisma.pageView.count({ where: { pageId: page.id } });
  const todayViews = await prisma.pageView.count({ where: { pageId: page.id, createdAt: { gte: startOfToday() } } });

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
```

- [ ] **Step 2: `app/admin/leads/export/route.ts` 작성 (CSV)**

`app/admin/leads/export/route.ts`:
```ts
import { prisma } from "@/lib/db";
import { OWNER_USERNAME } from "@/lib/constants";

function cell(v: string): string {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export async function GET() {
  const page = await prisma.page.findUnique({
    where: { username: OWNER_USERNAME },
    include: { leads: { orderBy: { createdAt: "desc" } } },
  });
  const leads = page?.leads ?? [];
  const header = ["접수번호", "신청클래스", "이름", "연락처", "이메일", "문의내용", "알림상태", "접수일시"];
  const rows = leads.map((l) => [
    `#SY-${l.id}`,
    l.className,
    l.name,
    l.phone,
    l.email ?? "",
    l.message.replace(/\r?\n/g, " "),
    l.notifyStatus,
    l.createdAt.toISOString(),
  ]);
  const csv = [header, ...rows].map((r) => r.map((c) => cell(String(c))).join(",")).join("\n");
  const body = "﻿" + csv; // Excel 한글 깨짐 방지 BOM

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="linkly-leads.csv"',
    },
  });
}
```

- [ ] **Step 3: 리드/통계/CSV 확인**

Run: `/admin/leads` 접속.
Expected: 통계 카드(누적 문의/오늘 방문/총 방문) 숫자 표시, 앞 태스크에서 제출한 문의가 테이블에 보임. [CSV 다운로드] 클릭 시 `linkly-leads.csv`가 받아지고 Excel에서 한글이 깨지지 않음.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: 관리자 리드 목록 + 통계 + CSV 다운로드"
```

---

### Task 10: 마무리 — 전체 검증 & 정리

**Files:** (수정 없음, 검증 위주. 발견 시 해당 파일 수정)

- [ ] **Step 1: 단위 테스트 전체 통과**

Run: `npm run test`
Expected: 5 tests PASS.

- [ ] **Step 2: 프로덕션 빌드 통과**

Run: `npm run build`
Expected: 타입 에러/빌드 에러 없이 완료.

- [ ] **Step 3: 수동 E2E 체크리스트**

다음을 순서대로 확인:
1. `/` 접속 → `/seoyun`로 리다이렉트, 시안과 동일한 다크 디자인.
2. 클래스 선택 이동, 동의 토글, 필수값 누락 시 인라인 에러.
3. `/admin/settings`에 실제 Slack 웹훅 저장.
4. `/seoyun`에서 문의 제출 → Slack 채널에 알림 도착 + 완료 화면(알림카드 "발송 완료").
5. `/admin/leads`에 해당 리드 표시(notifyStatus=sent) + CSV 다운로드 정상.
6. 웹훅을 빈 값으로 바꾼 뒤 제출 → 완료 화면은 "문의 접수 완료", 리드는 저장됨(notifyStatus=skipped) → 알림 실패가 접수를 막지 않음 확인.

Expected: 모든 항목 통과.

- [ ] **Step 4: 최종 Commit**

```bash
git add -A
git commit -m "chore: 빌드/테스트/E2E 검증 완료"
```

---

## Self-Review (작성자 체크)

**Spec coverage**
- 동작하는 핵심 MVP(폼→Slack 실발송): Task 6 + Task 8 ✓
- 방문자 페이지 시안 픽셀 재현: Task 4(스타일) + Task 5(마크업) + Task 6(완료 화면) ✓
- 간단 편집 폼: Task 7 ✓
- 로컬 SQLite: Task 2 ✓
- 인증 없음(단일 사용자 seoyun): `OWNER_USERNAME` 상수, /admin 오픈 ✓
- Slack 웹훅 + 테스트 발송: Task 8 ✓
- 이미지 URL 입력: 시드 avatarUrl + 편집 폼 avatarUrl ✓
- 리드 중심 대시보드(목록+CSV+카운트, 차트 없음): Task 9 ✓
- 알림 유실 방지(웹훅 실패해도 Lead 저장): Task 6 submitInquiry + Task 10 Step3-6 ✓
- 문의 내용 필수: validation + 시드/모델 ✓
- 디자인 토큰/폰트(Anton 영문·Pretendard 한글): Task 4 + Task 5 layout ✓
- 목업 스캐폴딩 제외: Task 4 주석 + .app 컨테이너로 대체 ✓

**Type consistency**
- `InquiryInput`(lib/types) → validation/slack/inquiry action 전반 동일 사용 ✓
- `SubmitResult`(inquiry.ts) → VisitorClient에서 `Extract<…,{ok:true}>`로 done 상태 사용 ✓
- `ActionState`(admin.ts) → AdminEditForm/AdminSettingsForm useActionState 동일 ✓
- `ClassItem`/`SnsLink` → seed(JSON) ↔ visitor 파싱 형태 일치 ✓
- `OWNER_USERNAME` → 모든 관리자 액션/페이지/라우트 동일 사용 ✓

**Placeholder scan**
- TBD/TODO/미완 코드 없음. 모든 step에 실제 코드/명령/기대 출력 포함 ✓
