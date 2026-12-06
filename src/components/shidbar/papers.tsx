"use client";

import { formatDate, formatMoney, formatNumber } from "@/lib/utils";
import type { ShidbarLoad } from "@/components/shidbar/panel";

export const COMPANY = {
  name: "شرکت شیدور تجارت ایرانیان",
  line: "تهران، جاده قدیم قم، کیلومتر ۶، شرکت حمل و نقل تهران، فاز ۱، خیابان پنجم، پلاک ۶۷",
  phone: "۰۲۱۵۶۹۰۳۸۳۹",
  mobile: "۰۹۱۲۳۲۴۵۵۴۱",
};

export function PaperFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="print-doc bg-white text-neutral-900">
      <div className="no-print sticky top-0 flex justify-end border-b bg-white p-3">
        <button type="button" className="rounded-xl bg-neutral-900 px-4 py-2 font-bold text-white" onClick={() => window.print()}>
          چاپ و ذخیره PDF
        </button>
      </div>
      <article className="mx-auto w-full max-w-[210mm] p-6 print:p-0">{children}</article>
    </div>
  );
}

function Letterhead({ kicker, number, date }: { kicker: string; number?: string | null; date?: string | null }) {
  return (
    <header className="border-b-2 border-neutral-900 pb-3 text-center">
      <p className="text-xs tracking-wide">به نام خدا</p>
      <h1 className="mt-1 text-2xl font-black">{COMPANY.name}</h1>
      <p className="mt-1 text-xs leading-6">{COMPANY.line}</p>
      <p className="text-xs">
        تلفن: {COMPANY.phone} · موبایل: {COMPANY.mobile}
      </p>
      <div className="mt-3 flex items-end justify-between text-sm">
        <p>شماره: {number || "—"}</p>
        <p className="text-lg font-black">{kicker}</p>
        <p>تاریخ: {date ? formatDate(date) : "—"}</p>
      </div>
    </header>
  );
}

function FieldLine({ label, value }: { label: string; value?: string | null }) {
  return (
    <p className="flex gap-2 border-b border-dotted border-neutral-400 py-1 text-sm">
      <span className="font-bold">{label}:</span>
      <span>{value || "………………"}</span>
    </p>
  );
}

function Signs({ labels }: { labels: string[] }) {
  return (
    <div className={`mt-8 grid gap-4 text-center text-sm`} style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((label) => (
        <div key={label}>
          <div className="h-16 border-b border-neutral-800" />
          <p className="mt-2">{label}</p>
        </div>
      ))}
    </div>
  );
}

export function BijakPaper({ row }: { row: ShidbarLoad }) {
  return (
    <PaperFrame>
      <Letterhead kicker="بیجک بار" number={row.bijakNumber} date={row.createdAt} />
      <div className="mt-4 grid grid-cols-2 gap-x-6">
        <FieldLine label="فرستنده / شرکت" value={row.brandName} />
        <FieldLine label="تأمین‌کننده" value={row.supplier.companyName} />
        <FieldLine label="گیرنده / فروشگاه" value={row.storeName} />
        <FieldLine label="تلفن گیرنده" value={row.receiverPhone} />
        <FieldLine label="مقصد" value={[row.province, row.county, row.city].filter(Boolean).join("، ")} />
        <FieldLine label="انبار" value={row.bayName ? `${row.warehouseName} / ${row.bayName}` : row.warehouseName} />
      </div>
      <p className="mt-2 text-sm">آدرس: {row.address || "—"}</p>
      <table className="mt-4 w-full border-collapse text-xs">
        <thead>
          <tr className="bg-neutral-100">
            {["ردیف", "شماره فاکتور", "ریال فاکتور", "نوع کالا", "تعداد", "مبلغ (ریال)", "بیمه", "کرایه حمل (ریال)"].map((label) => (
              <th key={label} className="border border-neutral-800 px-1 py-2">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-neutral-800 px-1 py-2 text-center">۱</td>
            <td className="border border-neutral-800 px-1 py-2">{row.invoiceNumber}</td>
            <td className="border border-neutral-800 px-1 py-2">{formatNumber(row.cargoAmount)}</td>
            <td className="border border-neutral-800 px-1 py-2">{row.cargoType}</td>
            <td className="border border-neutral-800 px-1 py-2 text-center">{formatNumber(row.cartonCount)}</td>
            <td className="border border-neutral-800 px-1 py-2">{formatNumber(row.cargoAmount)}</td>
            <td className="border border-neutral-800 px-1 py-2" />
            <td className="border border-neutral-800 px-1 py-2">{formatNumber(row.shippingCost)}</td>
          </tr>
          {[2, 3, 4, 5].map((index) => (
            <tr key={index} className="h-8">
              <td className="border border-neutral-800 text-center">{index}</td>
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
              <td className="border border-neutral-800" />
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-[11px] leading-6">
        صدور بیجک با مشخصات کامل فرستنده الزامی است. اگر ارزش کالا از حد اعلام‌شده بیشتر باشد، فرستنده فاکتور رسمی را به متصدی حمل می‌دهد. اعتراض به نرسیدن کالا حداکثر تا سی روز پس از تاریخ این برگه پذیرفته می‌شود. شکستگی و روندگی کالا بر عهده صاحب کالاست، مگر خلاف آن در توضیحات نوشته شده باشد.
      </p>
      {row.notes ? <p className="mt-2 text-sm">توضیح: {row.notes}</p> : null}
      <Signs labels={["مهر و امضای فرستنده", "مهر و امضای شرکت", "امضای گیرنده"]} />
    </PaperFrame>
  );
}

export function AnnouncementPaper({ row }: { row: ShidbarLoad }) {
  const group = row.group?.length ? row.group : [row];
  const paper = row.dispatch ?? {};
  return (
    <PaperFrame>
      <Letterhead kicker="اعلام بار" number={row.assignmentNumber} date={row.shipAt} />
      <h2 className="mt-4 text-sm font-black">مشخصات راننده</h2>
      <div className="grid grid-cols-2 gap-x-6">
        <FieldLine label="نام راننده" value={row.driverName} />
        <FieldLine label="شماره ملی" value={paper.nationalId} />
        <FieldLine label="تلفن ۱" value={row.driverPhone} />
        <FieldLine label="تلفن ۲" value={paper.phone2} />
        <FieldLine label="تلفن ۳" value={paper.phone3} />
        <FieldLine label="خودرو" value={row.vehicleType} />
        <FieldLine label="پلاک" value={row.vehiclePlate} />
        <FieldLine label="گواهینامه" value={[paper.licenseGrade, paper.licenseNumber, paper.licenseIssuer].filter(Boolean).join(" · ")} />
      </div>
      <h2 className="mt-4 text-sm font-black">صاحب خودرو و بستگان</h2>
      <div className="grid grid-cols-2 gap-x-6">
        <FieldLine label="صاحب خودرو" value={paper.ownerName} />
        <FieldLine label="کد ملی صاحب" value={paper.ownerNationalId} />
        <FieldLine label="تلفن صاحب" value={paper.ownerPhone} />
        <FieldLine label="بانک" value={paper.ownerBank} />
        <FieldLine label="شبا" value={paper.ownerSheba} />
        <FieldLine label="نسبت ۱" value={[paper.contact1Name, paper.contact1Relation, paper.contact1Phone].filter(Boolean).join(" · ")} />
        <FieldLine label="نسبت ۲" value={[paper.contact2Name, paper.contact2Relation, paper.contact2Phone].filter(Boolean).join(" · ")} />
      </div>
      <table className="mt-4 w-full border-collapse text-xs">
        <thead>
          <tr className="bg-neutral-100">
            {["ردیف", "فرستنده", "گیرنده", "نوع محموله", "کارتن", "تاریخ تحویل", "ساعت"].map((label) => (
              <th key={label} className="border border-neutral-800 px-1 py-2">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {group.map((item, index) => (
            <tr key={item.id}>
              <td className="border border-neutral-800 px-1 py-2 text-center">{index + 1}</td>
              <td className="border border-neutral-800 px-1 py-2">{item.brandName}</td>
              <td className="border border-neutral-800 px-1 py-2">{item.receiverName || item.storeName}</td>
              <td className="border border-neutral-800 px-1 py-2">{item.cargoType}</td>
              <td className="border border-neutral-800 px-1 py-2 text-center">{formatNumber(item.cartonCount)}</td>
              <td className="border border-neutral-800 px-1 py-2">{formatDate(item.promisedDeliveryAt || item.shipAt)}</td>
              <td className="border border-neutral-800 px-1 py-2">{item.deliveryTime || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-4 text-[11px] leading-6">
        راننده متعهد است کالاهای این اعلام بار را درست، سالم و کامل، در تاریخ و ساعت نوشته‌شده به فروشگاه برساند و رسید هر فاکتور را روشن و خوانا برگرداند. اگر کالا در زمان مقرر نرسد، باید با هزینه خودش به مبدأ بارگیری برگردد. خسارت ناشی از تأخیر طبق قرارداد از کرایه کسر می‌شود.
      </p>
      <Signs labels={["امضای راننده", "امضای صاحب خودرو", "مهر شرکت"]} />
    </PaperFrame>
  );
}

export function ContractPaper({ row }: { row: ShidbarLoad }) {
  const group = row.group?.length ? row.group : [row];
  const paper = row.dispatch ?? {};
  return (
    <PaperFrame>
      <Letterhead kicker="قرارداد همکاری حمل" number={row.assignmentNumber} date={row.departedAt || row.shipAt} />
      <p className="mt-4 text-sm leading-8">
        این قرارداد بین {COMPANY.name} و راننده {row.driverName || "………………"} برای حمل بارهای زیر بسته می‌شود. نوع همکاری تأمین‌کننده «{row.contractType || row.supplier.contractType}» است. صاحب خودرو {paper.ownerName || "………………"} و خودرو {row.vehicleType || "………………"} به پلاک {row.vehiclePlate || "………………"} است.
      </p>
      <ul className="mt-3 list-disc pe-5 text-sm leading-7">
        {group.map((item) => (
          <li key={item.id}>
            {item.bijakNumber} · {item.storeName} · {item.city} · {formatNumber(item.cartonCount)} کارتن · کرایه {formatMoney(item.shippingCost)}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm leading-8">
        راننده کالا را فقط به گیرنده معرفی‌شده تحویل می‌دهد و یک نسخه از این برگه را با رسید فروشگاه برمی‌گرداند. شرکت کرایه را پس از رسیدن رسید و کسر خسارت توافق‌شده می‌پردازد. صاحب خودرو مسئولیت معرفی راننده و در دسترس بودن خودرو را می‌پذیرد.
      </p>
      <Signs labels={["محل امضای شرکت", "محل امضای صاحب خودرو", "محل امضای راننده"]} />
    </PaperFrame>
  );
}

export function ExitPaper({ row }: { row: ShidbarLoad }) {
  return (
    <PaperFrame>
      <Letterhead kicker="رسید خروج از انبار" number={row.exitReceiptNumber} date={row.departedAt} />
      <div className="mt-4 grid grid-cols-2 gap-x-6">
        <FieldLine label="تأمین‌کننده" value={row.supplier.companyName} />
        <FieldLine label="نوع قرارداد" value={row.contractType || row.supplier.contractType} />
        <FieldLine label="انبار" value={row.bayName ? `${row.warehouseName} / ${row.bayName}` : row.warehouseName} />
        <FieldLine label="راننده" value={row.driverName} />
        <FieldLine label="خودرو" value={[row.vehicleType, row.vehiclePlate].filter(Boolean).join(" · ")} />
        <FieldLine label="مقصد" value={row.city} />
      </div>
      <p className="mt-4 text-sm">
        {row.bijakNumber} · {row.cargoType} · {formatNumber(row.cartonCount)} کارتن · {row.storeName}
      </p>
      <p className="mt-4 text-sm leading-8">کالا از انبار خارج شد و وضعیت آن «بار به سمت مقصد» است.</p>
      <Signs labels={["انباردار", "راننده"]} />
    </PaperFrame>
  );
}

export type StatementSheet = {
  number: string;
  periodLabel: string;
  issuedAt: string;
  shippingTotal: number;
  paidAmount: number;
  balance: number;
  note: string;
  supplier: { companyName: string };
  loads: ShidbarLoad[];
};

export function StatementPaper({ sheet }: { sheet: StatementSheet }) {
  const cartons = sheet.loads.reduce((sum, row) => sum + row.cartonCount, 0);
  return (
    <PaperFrame>
      <Letterhead kicker={sheet.periodLabel} number={sheet.number} date={sheet.issuedAt} />
      <p className="mt-3 text-sm">تأمین‌کننده: {sheet.supplier.companyName}</p>
      <table className="mt-3 w-full border-collapse text-[11px]">
        <thead>
          <tr className="bg-neutral-100">
            {["ردیف", "تاریخ", "شماره فاکتور", "شهر", "فروشگاه", "کارتن", "مبلغ هر کارتن", "هزینه ارسال", "بیجک"].map((label) => (
              <th key={label} className="border border-neutral-800 px-1 py-2">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sheet.loads.map((row, index) => (
            <tr key={row.id}>
              <td className="border border-neutral-800 px-1 py-1 text-center">{index + 1}</td>
              <td className="border border-neutral-800 px-1 py-1">{formatDate(row.shipAt)}</td>
              <td className="border border-neutral-800 px-1 py-1">{row.invoiceNumber}</td>
              <td className="border border-neutral-800 px-1 py-1">{row.city}</td>
              <td className="border border-neutral-800 px-1 py-1">{row.storeName}</td>
              <td className="border border-neutral-800 px-1 py-1 text-center">{formatNumber(row.cartonCount)}</td>
              <td className="border border-neutral-800 px-1 py-1">{formatNumber(row.cartonCount ? row.cargoAmount / row.cartonCount : 0)}</td>
              <td className="border border-neutral-800 px-1 py-1">{formatNumber(row.shippingCost)}</td>
              <td className="border border-neutral-800 px-1 py-1">{row.bijakNumber}</td>
            </tr>
          ))}
          <tr className="bg-neutral-100 font-bold">
            <td className="border border-neutral-800 px-1 py-2" colSpan={5}>
              جمع
            </td>
            <td className="border border-neutral-800 px-1 py-2 text-center">{formatNumber(cartons)}</td>
            <td className="border border-neutral-800" />
            <td className="border border-neutral-800 px-1 py-2">{formatNumber(sheet.shippingTotal)}</td>
            <td className="border border-neutral-800" />
          </tr>
        </tbody>
      </table>
      <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
        <p>هزینه ارسال: {formatMoney(sheet.shippingTotal)}</p>
        <p>مبلغ واریزی: {formatMoney(sheet.paidAmount)}</p>
        <p>مانده / اضافه حساب: {formatMoney(sheet.balance)}</p>
      </div>
      {sheet.note ? <p className="mt-2 text-sm">توضیح: {sheet.note}</p> : null}
      <Signs labels={["مهر تأمین‌کننده", "مهر شرکت"]} />
    </PaperFrame>
  );
}
