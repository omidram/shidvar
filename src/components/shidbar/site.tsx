"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { groups, marketingNav, services, type NavItem } from "@/components/shidbar/catalog";
import { SUPPORT_PHONES } from "@/lib/support-phones";

type Lang = "fa" | "en";

const copy = {
  fa: { blog: "وبلاگ", news: "اخبار", menu: "منو", submenu: "زیرمنو" },
  en: { blog: "Blog", news: "News", menu: "Menu", submenu: "Submenu" },
} as const;

const home = {
  fa: {
    kicker: "لجستیک تأمین‌کننده",
    title: "بار از ثبت تا رسید مقصد، روی یک میز.",
    body: "شیدبار انبار و پخش را اجرا می‌کند و وضعیت هر بار را برای تأمین‌کننده روشن نگه می‌دارد: بیجک، موجودی، راننده و رسیدن به مقصد.",
    request: "درخواست خدمات",
    portal: "ورود تأمین‌کننده",
    stepsTitle: "سه توقف، بدون جدول درهم",
    steps: [
      ["ثبت", "فاکتور، کارتن، مقصد و تاریخ ارسال روی فرم یا از اکسل وارد می‌شود و بیجک صادر می‌شود."],
      ["انبار", "بعد از تأیید دریافت، بار در موجودی است و می‌شود آن را با راننده و ماشین گروه کرد."],
      ["مقصد", "خروج از انبار رسید جدا دارد. فایل رسید راننده وضعیت را تمام می‌کند."],
    ],
    floor: "کف عملیات",
    desk: "میز هماهنگی",
    all: "همه",
    notesTitle: "چه چیزی در پنل دیده می‌شود",
    notes: [
      ["بیجک", "شماره بار و برگه A4 همان لحظه ثبت"],
      ["وضعیت", "جاری، در مسیر، رسیده"],
      ["صورت‌حساب", "فقط وقتی مدیر آن را صادر کرده باشد"],
    ],
  },
  en: {
    kicker: "Supplier logistics",
    title: "From registration to proof of arrival, on one desk.",
    body: "Shidbar runs the warehouse and the distribution, and keeps each supplier clear on the bijak, the stock, the driver and the arrival.",
    request: "Request a service",
    portal: "Supplier sign-in",
    stepsTitle: "Three stops, not one crowded table",
    steps: [
      ["Register", "Invoice, cartons, destination and ship date go in on the form or from a spreadsheet, and a bijak is issued."],
      ["Warehouse", "After receipt is confirmed, the load is stock and can be grouped with a driver and a vehicle."],
      ["Destination", "Leaving the warehouse has its own receipt. The driver’s file closes the load."],
    ],
    floor: "Operations floor",
    desk: "Coordination desk",
    all: "All",
    notesTitle: "What the panel shows",
    notes: [
      ["Bijak", "A load number and an A4 sheet at registration"],
      ["Status", "Current, on the road, arrived"],
      ["Invoice", "Only after an admin issues it"],
    ],
  },
} as const;

const LangContext = createContext<{ lang: Lang; t: (typeof copy)[Lang]; setLang: (lang: Lang) => void }>({
  lang: "fa",
  t: copy.fa,
  setLang: () => undefined,
});

export function useShidbarCopy() {
  return useContext(LangContext);
}

const posts = [
  {
    kind: "blog" as const,
    slug: "warehouse-care",
    title: "انبارش درست برای کالای پخش",
    body: "قبل از حرکت، هر بار باید در انبار شناسایی شود: نوع کالا، تعداد کارتن، مقصد و تاریخ ارسال. بیجک شیدبار همین مشخصات را روی یک برگه A4 نگه می‌دارد تا موجودی انبار با چیزی که تأمین‌کننده ثبت کرده یکی باشد.",
  },
  {
    kind: "blog" as const,
    slug: "3pl-4pl",
    title: "۳PL و ۴PL برای شرکت پخش",
    body: "۳PL کار انبار و حمل را انجام می‌دهد. ۴PL همان کار را برنامه‌ریزی و گزارش می‌کند. در شیدبار هر دو کنار هم هستند: انبار کالا را تحویل می‌گیرد و پنل به تأمین‌کننده می‌گوید بار کجای مسیر است.",
  },
  {
    kind: "blog" as const,
    slug: "bijak",
    title: "بیجک، رسید خروج و رسید مقصد",
    body: "بعد از ثبت بار بیجک صادر می‌شود. وقتی راننده و ماشین مشخص شد رسید تخصیص چاپ می‌شود. خروج از انبار رسید جدا دارد و نوع قرارداد همان تأمین‌کننده روی آن می‌آید. رسیدن به مقصد با فایل رسیدی که راننده داده و مدیر بارگذاری کرده بسته می‌شود.",
  },
  {
    kind: "news" as const,
    slug: "portal-open",
    title: "پنل تأمین‌کنندگان شیدبار باز شد",
    body: "تأمین‌کننده با نام کاربری و رمزی که مدیر ساخته وارد می‌شود. نمونه آزمایشی tamin1 است. ثبت بار، خروجی اکسل و پیگیری وضعیت از همین پنل انجام می‌شود.",
  },
  {
    kind: "news" as const,
    slug: "warehouse-shift",
    title: "تحویل بار به انبار مرکزی",
    body: "بارهای ثبت‌شده بعد از صدور بیجک به انبار می‌روند. تا وقتی مدیر دریافت در انبار را تأیید نکند، وضعیت برای تأمین‌کننده «ثبت شد» می‌ماند. بعد از تأیید، وضعیت «تحویل گرفته شده در انبار» می‌شود.",
  },
  {
    kind: "news" as const,
    slug: "delivery-proof",
    title: "رسید رسیدن به مقصد",
    body: "راننده برگه رسید را برای مدیر می‌فرستد. مدیر فایل را در پنل می‌گذارد و وضعیت بار «تمام شده» می‌شود. همان بار در فهرست به مقصد رسیده و، اگر صورت‌حساب صادر شده باشد، در فهرست صورت‌حساب‌ها دیده می‌شود.",
  },
];

export function findPost(kind: "blog" | "news", slug: string) {
  return posts.find((post) => post.kind === kind && post.slug === slug) ?? null;
}

function labelOf(item: { fa: string; en: string }, lang: Lang) {
  return item[lang];
}

function DesktopNav({ lang, open, setOpen }: { lang: Lang; open: string | null; setOpen: (href: string | null) => void }) {
  const pathname = usePathname();
  return (
    <nav className="mx-auto hidden max-w-6xl flex-wrap items-center gap-0.5 px-3 lg:flex">
      {marketingNav().map((item) => (
        <div
          key={item.href}
          className="relative"
          onMouseEnter={() => setOpen(item.children ? item.href : null)}
          onMouseLeave={() => setOpen(null)}
        >
          <div className="flex items-center">
            <Link
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={`rounded-lg px-2.5 py-3 text-[13px] font-semibold leading-5 ${pathname === item.href ? "text-[#8d6a2f]" : "text-[#172033] hover:text-[#8d6a2f]"}`}
            >
              {labelOf(item, lang)}
            </Link>
            {item.children ? (
              <button
                type="button"
                className="grid h-7 w-7 place-items-center rounded-md text-[#172033]/70 hover:bg-[#f4f0e8]"
                aria-expanded={open === item.href}
                aria-label={`${labelOf(item, lang)}`}
                onClick={() => setOpen(open === item.href ? null : item.href)}
              >
                <span className={`text-[10px] transition ${open === item.href ? "rotate-180" : ""}`}>▼</span>
              </button>
            ) : null}
          </div>
          {item.children && open === item.href ? <MenuPanel lang={lang} items={item.children} /> : null}
        </div>
      ))}
    </nav>
  );
}

function MenuPanel({ lang, items }: { lang: Lang; items: NonNullable<NavItem["children"]> }) {
  return (
    <div className="absolute start-0 top-full z-50 w-80 rounded-2xl border border-[#e6dfd2] bg-white p-2 shadow-[0_18px_50px_rgba(20,27,39,0.12)]">
      {items.map((child) => (
        <Link key={child.href} href={child.href} className="block rounded-xl px-3 py-2.5 text-sm leading-6 text-[#172033] hover:bg-[#f4f0e8]">
          {labelOf(child, lang)}
        </Link>
      ))}
    </div>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<Lang>("fa");
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    setOpen(null);
    setMobile(false);
  }, [pathname]);
  useEffect(() => {
    const saved = window.localStorage.getItem("shidbar_lang");
    if (saved === "en" || saved === "fa") setLangState(saved);
  }, []);
  function setLang(next: Lang) {
    setLangState(next);
    window.localStorage.setItem("shidbar_lang", next);
  }
  const t = copy[lang];
  return (
    <LangContext.Provider value={{ lang, t, setLang }}>
      <div dir={lang === "fa" ? "rtl" : "ltr"} className="min-h-screen bg-[#f7f4ee] text-[#172033]" style={{ colorScheme: "light" }}>
        <header className="sticky top-0 z-40 border-b border-[#e6dfd2] bg-[#f7f4ee]/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/shidbar" className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#172033] text-sm font-black text-[#d4b483]">ش</span>
              <span>
                <span className="block text-lg font-black leading-5">شیدبار</span>
                <span className="block text-[11px] font-medium text-[#172033]/60">{lang === "fa" ? "انبار و پخش" : "Warehouse and distribution"}</span>
              </span>
            </Link>
            <div className="flex items-center gap-3 text-sm">
              <a href={`tel:${SUPPORT_PHONES[0]}`} className="hidden font-semibold text-[#172033] sm:inline">
                {SUPPORT_PHONES[0]}
              </a>
              <button type="button" className={lang === "fa" ? "font-bold text-[#8d6a2f]" : "text-[#172033]/60"} onClick={() => setLang("fa")}>
                فارسی
              </button>
              <button type="button" className={lang === "en" ? "font-bold text-[#8d6a2f]" : "text-[#172033]/60"} onClick={() => setLang("en")}>
                English
              </button>
              <button type="button" className="rounded-lg border border-[#e6dfd2] px-3 py-1.5 font-bold lg:hidden" onClick={() => setMobile((value) => !value)}>
                {t.menu}
              </button>
            </div>
          </div>
          <DesktopNav lang={lang} open={open} setOpen={setOpen} />
          {mobile ? (
            <div className="border-t border-[#e6dfd2] px-3 py-2 lg:hidden">
              {marketingNav().map((item) => (
                <div key={item.href} className="border-b border-[#e6dfd2]/80 last:border-0">
                  <div className="flex items-center justify-between">
                    <Link href={item.href} className="px-2 py-3 text-sm font-bold">
                      {labelOf(item, lang)}
                    </Link>
                    {item.children ? (
                      <button
                        type="button"
                        className="px-3 py-2 text-xs font-bold text-[#8d6a2f]"
                        aria-expanded={open === item.href}
                        onClick={() => setOpen(open === item.href ? null : item.href)}
                      >
                        {t.submenu}
                      </button>
                    ) : null}
                  </div>
                  {item.children && open === item.href ? (
                    <div className="grid pb-2">
                      {item.children.map((child) => (
                        <Link key={child.href} href={child.href} className="rounded-lg px-4 py-2 text-sm leading-6 text-[#172033]/80">
                          {labelOf(child, lang)}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </header>
        {children}
        <footer className="bg-[#141b27] px-4 py-12 text-sm text-[#f7f1e6]">
          <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-3">
            <div>
              <p className="text-lg font-black">شیدبار</p>
              <p className="mt-3 leading-7 text-[#f7f1e6]/70">{lang === "fa" ? "انبار، پخش و هماهنگی حمل برای تأمین‌کننده." : "Warehousing, distribution and freight coordination for suppliers."}</p>
            </div>
            <div className="grid gap-2">
              <p className="font-bold text-[#d4b483]">{groups["3pl"].title[lang]}</p>
              {services
                .filter((service) => service.group === "3pl")
                .map((service) => (
                  <Link key={service.slug} href={`/shidbar/services/${service.slug}`} className="text-[#f7f1e6]/80 hover:text-white">
                    {service.title[lang]}
                  </Link>
                ))}
            </div>
            <div className="grid gap-2">
              <p className="font-bold text-[#d4b483]">{lang === "fa" ? "تماس" : "Contact"}</p>
              {SUPPORT_PHONES.map((phone) => (
                <a key={phone} href={`tel:${phone}`} className="text-[#f7f1e6]/80 hover:text-white">
                  {phone}
                </a>
              ))}
              <Link href="/shidbar/request" className="mt-2 font-bold text-[#d4b483]">
                {lang === "fa" ? "درخواست خدمات" : "Service request"}
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </LangContext.Provider>
  );
}

export function HomePage() {
  const { lang } = useShidbarCopy();
  const h = home[lang];
  const floor = services.filter((service) => service.group === "3pl");
  const desk = services.filter((service) => service.group === "4pl");
  return (
    <main>
      <section className="relative overflow-hidden bg-[#141b27] text-[#f7f1e6]">
        <div className="pointer-events-none absolute -start-16 top-8 h-64 w-64 rounded-full bg-[#8d6a2f]/25 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 end-0 h-40 w-2/3 bg-[linear-gradient(135deg,transparent_0%,rgba(212,180,131,0.08)_100%)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-[1.15fr_0.85fr] md:py-24">
          <div>
            <p className="text-sm font-semibold text-[#d4b483]">{h.kicker}</p>
            <h1 className="mt-4 max-w-xl text-4xl font-black leading-[1.35] md:text-5xl">{h.title}</h1>
            <p className="mt-5 max-w-xl text-lg leading-9 text-[#f7f1e6]/75">{h.body}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shidbar/request" className="rounded-full bg-[#d4b483] px-5 py-3 font-bold text-[#141b27]">
                {h.request}
              </Link>
              <Link href="/shidbar/login" className="rounded-full border border-white/20 px-5 py-3 font-bold">
                {h.portal}
              </Link>
            </div>
          </div>
          <div className="grid gap-3">
            {h.notes.map(([title, body], index) => (
              <article key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                <p className="text-xs font-bold text-[#d4b483]">0{index + 1}</p>
                <h2 className="mt-1 text-xl font-black">{title}</h2>
                <p className="mt-2 leading-7 text-[#f7f1e6]/75">{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="border-b border-[#e6dfd2] bg-[#f4f0e8]">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-black">{h.stepsTitle}</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {h.steps.map(([title, body], index) => (
              <li key={title} className="rounded-2xl bg-white p-5 shadow-[0_10px_30px_rgba(23,32,51,0.04)]">
                <span className="text-sm font-black text-[#8d6a2f]">0{index + 1}</span>
                <h3 className="mt-2 text-xl font-black">{title}</h3>
                <p className="mt-2 leading-8 text-[#172033]/75">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl gap-12 px-4 py-16">
        <div>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-black">{h.floor}</h2>
            <Link href="/shidbar/3pl" className="text-sm font-bold text-[#8d6a2f]">
              {h.all}
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {floor.map((service) => (
              <Link key={service.slug} href={`/shidbar/services/${service.slug}`} className="rounded-2xl border border-[#e6dfd2] bg-white p-5 hover:border-[#8d6a2f]">
                <h3 className="text-lg font-black">{service.title[lang]}</h3>
                <p className="mt-2 leading-7 text-[#172033]/70">{service.summary[lang]}</p>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-black">{h.desk}</h2>
            <Link href="/shidbar/4pl" className="text-sm font-bold text-[#8d6a2f]">
              {h.all}
            </Link>
          </div>
          <div className="mt-5 divide-y divide-[#e6dfd2] border-y border-[#e6dfd2]">
            {desk.map((service) => (
              <Link key={service.slug} href={`/shidbar/services/${service.slug}`} className="flex items-baseline justify-between gap-6 py-4 hover:bg-white">
                <span className="font-bold">{service.title[lang]}</span>
                <span className="hidden text-sm text-[#172033]/60 sm:block">{service.summary[lang]}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export function ServiceGroup({ group }: { group: "3pl" | "4pl" }) {
  const { lang } = useShidbarCopy();
  const meta = groups[group];
  const rows = services.filter((service) => service.group === group);
  return (
    <main className="mx-auto max-w-4xl px-4 py-14">
      <p className="text-sm font-bold text-[#8d6a2f]">{group === "3pl" ? "3PL" : "4PL"}</p>
      <h1 className="mt-2 text-4xl font-black">{meta.title[lang]}</h1>
      <p className="mt-5 text-lg leading-9 text-[#172033]/75">{meta.intro[lang]}</p>
      <div className="mt-8 grid gap-3">
        {rows.map((service) => (
          <Link key={service.slug} href={`/shidbar/services/${service.slug}`} className="rounded-2xl border border-[#e6dfd2] bg-white p-5 hover:border-[#8d6a2f]">
            <h2 className="text-xl font-black">{service.title[lang]}</h2>
            <p className="mt-2 leading-8 text-[#172033]/70">{service.summary[lang]}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}

export function TextPage({ title, paragraphs, action }: { title: string; paragraphs: string[]; action?: { href: string; label: string } }) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-14">
      <h1 className="text-4xl font-black text-[#172033]">{title}</h1>
      {paragraphs.map((paragraph) => (
        <p key={paragraph} className="mt-5 text-lg leading-9 text-slate-700">
          {paragraph}
        </p>
      ))}
      {action ? (
        <Link href={action.href} className="mt-8 inline-flex rounded-full bg-[#172033] px-5 py-3 font-bold text-[#f7f1e6]">
          {action.label}
        </Link>
      ) : null}
    </main>
  );
}

export function PostList({ kind }: { kind: "blog" | "news" }) {
  const { t } = useShidbarCopy();
  const rows = posts.filter((post) => post.kind === kind);
  return (
    <main className="mx-auto grid max-w-4xl gap-4 px-4 py-14">
      <h1 className="text-4xl font-black text-[#172033]">{kind === "blog" ? t.blog : t.news}</h1>
      {rows.map((post) => (
        <Link key={post.slug} href={`/shidbar/${kind}/${post.slug}`} className="rounded-2xl border border-[#e6dfd2] bg-white p-5 hover:border-[#8d6a2f]">
          <h2 className="text-xl font-bold">{post.title}</h2>
          <p className="mt-2 leading-8 text-slate-600">{post.body.slice(0, 140)}…</p>
        </Link>
      ))}
    </main>
  );
}

export function PostPage({ kind, slug }: { kind: "blog" | "news"; slug: string }) {
  const post = findPost(kind, slug);
  if (!post) return <main className="px-4 py-14 text-center">این مطلب پیدا نشد.</main>;
  return <TextPage title={post.title} paragraphs={[post.body]} />;
}
