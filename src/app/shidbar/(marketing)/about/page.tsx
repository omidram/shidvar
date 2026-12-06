"use client";

import { TextPage } from "@/components/shidbar/site";
import { SUPPORT_PHONES } from "@/lib/support-phones";

export default function Page() {
  return (
    <TextPage
      title="درباره شیدبار"
      paragraphs={[
        "شیدبار بخش لجستیک و انبارش همین مجموعه است. سایت عمومی، معرفی خدمات و تماس اینجاست. پنل راننده و صاحب بار شیدرو جدا مانده و طرف قرارداد از آن پنل برداشته شده است.",
        "شرکت پخش یا تأمین‌کننده در شیدبار بار ثبت می‌کند. مدیر انبار، راننده و رسید مقصد را در پنل مدیریت دنبال می‌کند. ردیابی بازار بار راننده‌ها همچنان در شیدرو است.",
        `پشتیبانی: ${SUPPORT_PHONES.join("، ")}`,
      ]}
    />
  );
}
