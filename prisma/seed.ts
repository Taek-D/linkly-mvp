// eslint-disable-next-line @typescript-eslint/no-require-imports
const { PrismaClient } = require(".prisma/client/index.js") as typeof import("@prisma/client");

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
