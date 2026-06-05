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
