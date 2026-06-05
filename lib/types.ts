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
