"use client";

import { SUPPORT_PHONES } from "@/lib/support-phones";
import { TextPage } from "@/components/shidbar/site";

export default function Page() {
  return (
    <TextPage
      title="تماس با ما"
      paragraphs={[
        "برای هماهنگی انبار، قرارداد تأمین و پیگیری بار با همین شماره‌ها تماس بگیرید.",
        ...SUPPORT_PHONES.map((phone) => phone),
        "درخواست کتبی را از صفحه درخواست خدمات بفرستید تا در پنل مدیر دیده شود.",
      ]}
      action={{ href: "/shidbar/request", label: "درخواست خدمات" }}
    />
  );
}
