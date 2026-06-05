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
