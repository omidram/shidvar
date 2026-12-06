export type LocaleText = { fa: string; en: string };

export type Service = {
  slug: string;
  group: "3pl" | "4pl";
  title: LocaleText;
  summary: LocaleText;
  body: { fa: string[]; en: string[] };
};

export const groups = {
  "3pl": {
    href: "/shidbar/3pl",
    title: { fa: "خدمات لجستیک (3PL)", en: "Logistics services (3PL)" },
    intro: {
      fa: "کار انبار و پخش اینجاست: کالا تحویل گرفته می‌شود، سفارش آماده می‌شود و به فروشگاه یا مشتری می‌رسد. هر بار بیجک دارد و موجودی انبار با همان برگه سنجیده می‌شود.",
      en: "This is the warehouse and distribution floor. Goods are received, orders are prepared, and freight leaves for a store or a customer. Each load has a bijak, and warehouse stock is checked against that sheet.",
    },
  },
  "4pl": {
    href: "/shidbar/4pl",
    title: { fa: "مدیریت لجستیک (4PL)", en: "Logistics management (4PL)" },
    intro: {
      fa: "این بخش هماهنگی است. برنامه‌ریزی، انتخاب راننده، کنترل موجودی و دیدن وضعیت بار از یک میز انجام می‌شود. نوع قرارداد هر تأمین‌کننده روی رسید خروج می‌آید.",
      en: "This layer coordinates the work. Planning, driver choice, stock control and load status sit on one desk. Each supplier’s contract type is printed on the warehouse-exit receipt.",
    },
  },
} as const;

export const services: Service[] = [
  {
    slug: "warehousing",
    group: "3pl",
    title: { fa: "انبارداری تخصصی", en: "Specialized warehousing" },
    summary: {
      fa: "دریافت، چیدمان، برداشت، بسته‌بندی دوباره، لیبل و پک.",
      en: "Receiving, putaway, picking, repacking, labeling and kitting.",
    },
    body: {
      fa: [
        "کالا با مشخصات فاکتور وارد انبار می‌شود: نوع بار، تعداد کارتن، مبلغ و مقصد. تا وقتی مدیر دریافت را تأیید نکند، برای تأمین‌کننده وضعیت «ثبت شد» می‌ماند.",
        "بعد از تأیید، همان بار در موجودی انبار دیده می‌شود. چیدمان، برداشت سفارش، لیبل و پک روی همین رکورد انجام می‌شود تا برگه بیجک با قفسه یکی باشد. انبار پیش‌فرض شورآباد است و برای هر بار می‌توان انبار دیگری نوشت.",
      ],
      en: [
        "Freight enters the warehouse with the invoice details: cargo type, carton count, amount and destination. Until an admin confirms receipt, the supplier still sees the load as registered.",
        "After confirmation it becomes warehouse stock. Putaway, picking, labeling and kitting stay on that same record so the bijak matches the shelf. Shoorabad is the default warehouse, and another site can be written on each load.",
      ],
    },
  },
  {
    slug: "cross-dock",
    group: "3pl",
    title: { fa: "انبار عبوری", en: "Cross-dock" },
    summary: {
      fa: "تجمیع یا تفکیک بار بدون خواب طولانی روی قفسه.",
      en: "Consolidate or split freight without a long stay on the shelf.",
    },
    body: {
      fa: [
        "بعضی بارها نباید در انبار بمانند. چند مبدأ برای یک مقصد جمع می‌شود، یا یک محموله برای چند فروشگاه جدا می‌شود و همان روز به سمت خروج می‌رود.",
        "در شیدبار این بارها هم بیجک می‌گیرند، ولی مسیرشان از موجودی ماندگار جداست: دریافت، تخصیص راننده و خروج پشت سر هم ثبت می‌شود.",
      ],
      en: [
        "Some freight should not sit. Several origins are gathered for one destination, or one shipment is split across stores and leaves the same day.",
        "Those loads still get a bijak, but they are kept apart from long-stay stock. Receipt, driver assignment and exit are recorded one after another.",
      ],
    },
  },
  {
    slug: "chain-stores",
    group: "3pl",
    title: { fa: "توزیع فروشگاه‌های زنجیره‌ای", en: "Chain-store distribution" },
    summary: {
      fa: "آماده‌سازی سفارش فروشگاه و گرفتن رسید تحویل.",
      en: "Prepare the store order and keep the delivery receipt.",
    },
    body: {
      fa: [
        "سفارش فروشگاه زنجیره‌ای با نام فروشگاه، شهر و تاریخ تحویل ثبت می‌شود. آماده‌سازی در انبار انجام می‌شود و رسید خروج، راننده و ماشین را مشخص می‌کند.",
        "وقتی راننده برگه رسیدن را برگرداند، مدیر فایل را می‌گذارد و وضعیت «تمام شده» می‌شود. تأمین‌کننده همان بار را در فهرست به مقصد رسیده می‌بیند.",
      ],
      en: [
        "A chain-store order is registered with the store name, city and delivery date. The warehouse prepares it, and the exit receipt names the driver and the vehicle.",
        "When the driver returns the arrival sheet, an admin uploads the file and the status becomes finished. The supplier sees that load on the arrived list.",
      ],
    },
  },
  {
    slug: "retail",
    group: "3pl",
    title: { fa: "توزیع مویرگی و مشتریان خاص", en: "Retail and key-account distribution" },
    summary: {
      fa: "مسیر پخش برای فروشگاه، نمایندگی و مشتری پراکنده.",
      en: "Routes for scattered stores, agents and key accounts.",
    },
    body: {
      fa: [
        "پخش مویرگی تعداد مقصد زیاد و مقدار هر توقف کمتر دارد. بارها را می‌شود بر اساس شهر، نوع کالا، تعداد کارتن و زمان ارسال کنار هم گذاشت.",
        "مدیر برای یک گروه هم‌مسیر یک راننده و یک ماشین انتخاب می‌کند. رسید تخصیص، همان گروه را با هم نشان می‌دهد.",
      ],
      en: [
        "Retail distribution has many stops and a smaller drop at each one. Loads can be grouped by city, cargo type, carton count and ship time.",
        "An admin assigns one driver and one vehicle to a group that shares a route. The assignment receipt lists that group together.",
      ],
    },
  },
  {
    slug: "planning",
    group: "4pl",
    title: { fa: "برنامه‌ریزی زنجیره تأمین", en: "Supply chain planning" },
    summary: {
      fa: "زمان ارسال، مقصد و نوع قرارداد قبل از حرکت ماشین.",
      en: "Ship time, destination and contract type before the vehicle moves.",
    },
    body: {
      fa: [
        "قبل از خروج، مشخص است هر بار کی باید به انبار برسد، کی ارسال شود و به کدام شهر برود. این تاریخ‌ها روی فرم ثبت و در فایل اکسل هم هستند.",
        "نوع قرارداد برای هر تأمین‌کننده جداست و فقط مدیر آن را در تنظیمات حساب عوض می‌کند. همان متن روی رسید خروج چاپ می‌شود.",
      ],
      en: [
        "Before exit, each load has a warehouse date, a ship date and a destination city. Those dates are on the form and in the spreadsheet.",
        "Contract type belongs to the supplier account and only an admin changes it. The same text is printed on the exit receipt.",
      ],
    },
  },
  {
    slug: "inventory",
    group: "4pl",
    title: { fa: "مدیریت موجودی و انبار (برنامه‌ریزی، کنترل و اجرا)", en: "Inventory and warehouse management" },
    summary: {
      fa: "از بیجک تا تأیید دریافت، موجودی با برگه یکی است.",
      en: "From bijak to receipt confirmation, stock matches the sheet.",
    },
    body: {
      fa: [
        "فهرست انبار فقط بارهایی را نشان می‌دهد که ثبت شده‌اند، در انبارند، یا به راننده سپرده شده‌اند و هنوز خارج نشده‌اند.",
        "جمع کارتن به تفکیک نوع کالا کنار همین فهرست است تا مدیر ببیند چه چیزی آماده گروه‌بندی و خروج است.",
      ],
      en: [
        "The warehouse list shows loads that are registered, already in the warehouse, or assigned to a driver and not yet departed.",
        "Carton totals by cargo type sit beside that list, so an admin can see what is ready to group and release.",
      ],
    },
  },
  {
    slug: "transport",
    group: "4pl",
    title: { fa: "مدیریت حمل و نقل (برنامه‌ریزی، کنترل و اجرا)", en: "Transportation management" },
    summary: {
      fa: "راننده، پلاک و نوع ماشین روی یک رسید.",
      en: "Driver, plate and vehicle type on one receipt.",
    },
    body: {
      fa: [
        "بارهای داخل انبار را می‌شود بر اساس مقدار، نوع کالا، مقصد و زمان ارسال مرتب کرد. انتخاب راننده فقط برای بارهایی است که تحویل انبار شده‌اند.",
        "با ثبت نام راننده، تلفن، پلاک و نوع خودرو، یک شماره رسید تخصیص صادر می‌شود. خروج از انبار رسید جدا دارد و وضعیت را به «بار به سمت مقصد» می‌برد.",
      ],
      en: [
        "Warehouse loads can be sorted by quantity, cargo type, destination and ship time. Driver assignment is only for loads the warehouse has received.",
        "Saving the driver name, phone, plate and vehicle type issues an assignment number. Leaving the warehouse uses a separate receipt and moves the status to on the way.",
      ],
    },
  },
  {
    slug: "contractors",
    group: "4pl",
    title: { fa: "ارزیابی و شناسایی پیمانکاران خدمات لجستیکی", en: "Logistics contractor selection" },
    summary: {
      fa: "انتخاب راننده و ناوگان بر اساس بار واقعی، نه یک فهرست کلی.",
      en: "Pick a driver and a vehicle from the loads actually waiting.",
    },
    body: {
      fa: [
        "پیمانکار حمل وقتی معنا دارد که بار، مقصد و زمان معلوم باشد. مدیر چند بار هم‌گروه را انتخاب می‌کند و یک راننده را به همان گروه وصل می‌کند.",
        "رسید تخصیص نام راننده و مشخصات خودرو را نگه می‌دارد تا بعداً معلوم باشد کدام بار با کدام ماشین رفته است.",
      ],
      en: [
        "A carrier only matters once the freight, destination and time are known. An admin selects a group of loads and attaches one driver to that group.",
        "The assignment receipt keeps the driver and the vehicle, so it stays clear which load left with which truck.",
      ],
    },
  },
  {
    slug: "diagnosis",
    group: "4pl",
    title: { fa: "عارضه‌یابی فرایندهای لجستیکی و حل مسئله", en: "Logistics process diagnosis" },
    summary: {
      fa: "جایی که بار معطل مانده از روی وضعیتش پیدا می‌شود.",
      en: "A stalled load shows up in the status it is stuck in.",
    },
    body: {
      fa: [
        "هر توقف اسم دارد: ثبت بدون تأیید انبار، موجودی بدون راننده، تخصیص بدون خروج، یا مسیر بدون فایل رسید.",
        "فهرست‌های جدا همین گره‌ها را نشان می‌دهند. لازم نیست همهٔ بارها در یک جدول طولانی جست‌وجو شود.",
      ],
      en: [
        "Each delay has a name: registered but not received, in stock without a driver, assigned but not departed, or on the road without a receipt file.",
        "Separate lists show those knots. There is no need to hunt through one long table of every load.",
      ],
    },
  },
  {
    slug: "control-tower",
    group: "4pl",
    title: { fa: "داشبورد لجستیک (برج مراقبت)", en: "Logistics dashboard (control tower)" },
    summary: {
      fa: "بار جاری، در مسیر و رسیده، برای تأمین‌کننده و مدیر.",
      en: "Current, in-transit and arrived loads for the supplier and the admin.",
    },
    body: {
      fa: [
        "داشبورد هر دو نقش سه فهرست مشترک دارد: بارهای جاری، بارهای در مسیر، و بارهایی که به مقصد رسیده‌اند. صورت‌حساب صادرشده فهرست چهارم است.",
        "گزارش، جمع تعداد و مبلغ همین بارهاست. تأمین‌کننده فقط بار خودش را می‌بیند و مدیر همه را.",
      ],
      en: [
        "Both roles share three lists: current loads, loads on the road, and loads that have arrived. Issued invoices are the fourth list.",
        "The report totals quantity and amount. A supplier sees only their own freight. An admin sees every account.",
      ],
    },
  },
  {
    slug: "smart",
    group: "4pl",
    title: { fa: "لجستیک هوشمند", en: "Connected logistics" },
    summary: {
      fa: "ثبت از فرم یا اکسل، شماره بیجک، و فایل رسید مقصد.",
      en: "Register from a form or a spreadsheet, then keep the bijak and the proof file.",
    },
    body: {
      fa: [
        "تأمین‌کننده می‌تواند بار را تکی ثبت کند یا همان ستون‌های فرم را از اکسل بیاورد. خروجی اکسل هم از بارهای ثبت‌شده گرفته می‌شود.",
        "شماره بار و شماره بیجک خودکار است. رسید رسیدن فایل است، نه یک تیک دستی، و بعد از بارگذاری وضعیت تمام‌شده می‌شود.",
      ],
      en: [
        "A supplier can register one load or import the same columns from a spreadsheet. Registered loads can be exported back out.",
        "Load numbers and bijak numbers are issued automatically. Proof of arrival is a file, and the status becomes finished only after that upload.",
      ],
    },
  },
];

export type NavChild = { href: string; fa: string; en: string };
export type NavItem = { href: string; fa: string; en: string; children?: NavChild[] };

export function marketingNav(): NavItem[] {
  const children = (group: "3pl" | "4pl"): NavChild[] =>
    services
      .filter((service) => service.group === group)
      .map((service) => ({ href: `/shidbar/services/${service.slug}`, fa: service.title.fa, en: service.title.en }));

  return [
    { href: "/shidbar", fa: "صفحه اصلی", en: "Home" },
    { href: groups["3pl"].href, fa: groups["3pl"].title.fa, en: groups["3pl"].title.en, children: children("3pl") },
    { href: groups["4pl"].href, fa: groups["4pl"].title.fa, en: groups["4pl"].title.en, children: children("4pl") },
    { href: "/shidbar/blog", fa: "وبلاگ", en: "Blog" },
    { href: "/shidbar/news", fa: "اخبار", en: "News" },
    { href: "/shidbar/about", fa: "درباره ما", en: "About" },
    { href: "/shidbar/contact", fa: "تماس با ما", en: "Contact" },
    { href: "/shidbar/request", fa: "درخواست خدمات", en: "Service request" },
    { href: "/shidbar/login", fa: "پورتال تامین کنندگان", en: "Supplier portal" },
  ];
}

export function findService(slug: string) {
  return services.find((service) => service.slug === slug) ?? null;
}
