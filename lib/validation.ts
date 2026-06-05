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
