"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Menu, X } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CitySelect } from "@/components/domain/city-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { ShamsiDateInput } from "@/components/ui/shamsi-date-input";
import { api, formatApiError, isAuthError } from "@/lib/api";
import { IRAN_PROVINCES, provinceOf } from "@/lib/geo/iran-provinces";
import { JALALI_MONTHS, toJalali, todayIso } from "@/lib/shamsi";
import { formatDate, formatMoney, formatNumber } from "@/lib/utils";

const STATUS: Record<string, string> = {
  REGISTERED: "ثبت شد",
  IN_WAREHOUSE: "تحویل گرفته شده در انبار",
  ASSIGNED: "راننده اختصاص یافت",
  IN_TRANSIT: "بار به سمت مقصد",
  DELIVERED: "تمام شده",
};

type Account = {
  id: string;
  username: string;
  role: "ADMIN" | "SUPPLIER";
  displayName: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  contractType: string;
};

export type ShidbarLoad = {
  id: string;
  number: string;
  bijakNumber: string;
  invoiceNumber: string;
  brandName: string;
  storeName: string;
  cargoType: string;
  cartonCount: number;
  cargoAmount: number;
  province: string;
  county?: string | null;
  city: string;
  warehouseName: string;
  bayName?: string;
  receiverName?: string;
  receiverPhone?: string;
  address?: string;
  deliveryTime?: string;
  shippingCost?: number;
  dispatch?: {
    nationalId?: string;
    phone2?: string;
    phone3?: string;
    licenseNumber?: string;
    licenseGrade?: string;
    licenseIssuer?: string;
    ownerName?: string;
    ownerNationalId?: string;
    ownerPhone?: string;
    ownerBank?: string;
    ownerSheba?: string;
    contact1Name?: string;
    contact1Phone?: string;
    contact1Relation?: string;
    contact2Name?: string;
    contact2Phone?: string;
    contact2Relation?: string;
  } | null;
  statement?: { id: string; number: string; periodLabel: string; status: string } | null;
  receivedAt?: string | null;
  promisedDeliveryAt?: string | null;
  shipAt: string;
  notes?: string | null;
  status: string;
  driverName?: string | null;
  driverPhone?: string | null;
  vehiclePlate?: string | null;
  vehicleType?: string | null;
  assignmentNumber?: string | null;
  exitReceiptNumber?: string | null;
  contractType?: string | null;
  invoiceIssuedNumber?: string | null;
  invoiceIssuedAmount?: number | null;
  deliveryReceiptName?: string | null;
  createdAt?: string;
  departedAt?: string | null;
  supplier: { id: string; displayName: string; companyName: string; phone: string; contractType: string };
  group?: ShidbarLoad[];
};

const NAV = [
  { href: "/shidbar/panel", key: "", label: "داشبورد", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/new", key: "new", label: "ثبت بار", roles: ["SUPPLIER"] },
  { href: "/shidbar/panel/registered", key: "registered", label: "بارهای ثبت شده", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/depots", key: "depots", label: "ثبت انبار و انبارک", roles: ["ADMIN"] },
  { href: "/shidbar/panel/warehouse", key: "warehouse", label: "انبار", roles: ["ADMIN"] },
  { href: "/shidbar/panel/active", key: "active", label: "بارهای فعال", roles: ["ADMIN"] },
  { href: "/shidbar/panel/drivers", key: "drivers", label: "انتخاب راننده", roles: ["ADMIN"] },
  { href: "/shidbar/panel/exit", key: "exit", label: "تحویل از انبار", roles: ["ADMIN"] },
  { href: "/shidbar/panel/pod", key: "pod", label: "رسید تحویل بار", roles: ["ADMIN"] },
  { href: "/shidbar/panel/suppliers", key: "suppliers", label: "تأمین‌کنندگان", roles: ["ADMIN"] },
  { href: "/shidbar/panel/inquiries", key: "inquiries", label: "درخواست خدمات", roles: ["ADMIN"] },
  { href: "/shidbar/panel/reports", key: "reports", label: "گزارشات", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/current", key: "current", label: "لیست بارهای جاری", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/transit", key: "transit", label: "لیست بارها در مسیر", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/arrived", key: "arrived", label: "لیست بارهای به مقصد رسیده", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/invoices", key: "invoices", label: "صورت‌حساب‌های صادر شده", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/savings", key: "savings", label: "صرفه‌جویی و جشنواره", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/settings", key: "settings", label: "تنظیمات", roles: ["ADMIN", "SUPPLIER"] },
  { href: "/shidbar/panel/profile", key: "profile", label: "پروفایل", roles: ["ADMIN", "SUPPLIER"] },
];

const MENU_GROUPS: [string, string[]][] = [
  ["عملیات", ["", "new", "registered", "depots", "warehouse", "active", "drivers", "exit", "pod", "current", "transit", "arrived"]],
  ["مالی", ["invoices", "savings", "reports"]],
  ["حساب", ["suppliers", "inquiries", "settings", "profile"]],
];

function MenuLinks({ items, active, onPick }: { items: typeof NAV; active: string; onPick?: () => void }) {
  return (
    <div className="grid gap-4">
      {MENU_GROUPS.map(([title, keys]) => {
        const group = items.filter((item) => keys.includes(item.key));
        if (!group.length) return null;
        return (
          <div key={title} className="grid gap-1">
            <p className="px-3 text-xs font-bold text-muted">{title}</p>
            {group.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={onPick}
                className={`rounded-xl px-3 py-2 text-sm ${item.key === active ? "bg-primary font-bold text-primary-foreground" : "hover:bg-background"}`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        );
      })}
    </div>
  );
}

function LogoutButton() {
  return (
    <button
      type="button"
      className="mt-4 text-start text-sm text-muted"
      onClick={() => {
        void api("/shidbar/logout", { method: "POST" }).finally(() => {
          window.location.replace("/shidbar/login");
        });
      }}
    >
      خروج
    </button>
  );
}

function saveBase64(base64: string, filename: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const url = URL.createObjectURL(new Blob([bytes]));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function fileBase64(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}

function LoadRows({
  rows,
  selected,
  onToggle,
  extra,
}: {
  rows: ShidbarLoad[];
  selected?: Set<string>;
  onToggle?: (id: string) => void;
  extra?: (row: ShidbarLoad) => React.ReactNode;
}) {
  if (!rows.length) return <p className="rounded-2xl border border-dashed p-8 text-center text-sm text-muted">موردی در این فهرست نیست.</p>;
  return (
    <div className="grid gap-3">
      {rows.map((row) => (
        <Card key={row.id} className="grid gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex items-center gap-2 font-bold">
              {onToggle ? <input type="checkbox" checked={selected?.has(row.id) ?? false} onChange={() => onToggle(row.id)} /> : null}
              <Link href={`/shidbar/panel/load/${row.id}`} className="hover:underline">
                {row.brandName} · {row.number}
              </Link>
            </label>
            <span className="rounded-full bg-primary/10 px-3 py-1 text-sm font-bold text-primary">{STATUS[row.status] ?? row.status}</span>
          </div>
          <p className="text-sm text-muted">
            {row.supplier.companyName} · {row.cargoType} · {formatNumber(row.cartonCount)} کارتن · {row.warehouseName}
            {row.bayName ? ` / ${row.bayName}` : ""} · {row.province}، {row.city} · ارسال {formatDate(row.shipAt)}
          </p>
          <p className="text-sm">بیجک {row.bijakNumber}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href={`/shidbar/print/bijak/${row.id}`}>بیجک</Link>
            </Button>
            {row.assignmentNumber ? (
              <Button asChild variant="secondary">
                <Link href={`/shidbar/print/assignment/${row.id}`}>اعلام بار</Link>
              </Button>
            ) : null}
            {row.assignmentNumber ? (
              <Button asChild variant="secondary">
                <Link href={`/shidbar/print/contract/${row.id}`}>قرارداد</Link>
              </Button>
            ) : null}
            {row.exitReceiptNumber ? (
              <Button asChild variant="secondary">
                <Link href={`/shidbar/print/exit/${row.id}`}>رسید خروج</Link>
              </Button>
            ) : null}
            {extra ? extra(row) : null}
          </div>
        </Card>
      ))}
    </div>
  );
}

export function ShidbarPanel({ section }: { section: string[] }) {
  const qc = useQueryClient();
  const key = section[0] ?? "";
  const loadId = key === "load" ? section[1] : "";
  const me = useQuery({ queryKey: ["shidbar-me"], queryFn: () => api<Account>("/shidbar/me"), retry: false });
  const view = ["registered", "warehouse", "active", "drivers", "exit", "pod", "current", "transit", "arrived"].includes(key) ? key : "";
  const loads = useQuery({
    queryKey: ["shidbar-loads", view || "all"],
    queryFn: () => api<ShidbarLoad[]>(`/shidbar/loads${view ? `?view=${view}` : ""}`),
    enabled: Boolean(me.data) && key !== "load",
  });
  const one = useQuery({
    queryKey: ["shidbar-load", loadId],
    queryFn: () => api<ShidbarLoad>(`/shidbar/loads/${loadId}`),
    enabled: Boolean(loadId),
  });
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (isAuthError(me.error)) window.location.replace("/shidbar/login");
  }, [me.error]);
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  async function run(path: string, body?: unknown, message = "انجام شد") {
    try {
      await api(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });
      toast.success(message);
      await qc.invalidateQueries({ queryKey: ["shidbar-loads"] });
      await qc.invalidateQueries({ queryKey: ["shidbar-load"] });
    } catch (error) {
      toast.error(formatApiError(error));
    }
  }

  if (me.isLoading) return <p className="p-6">در حال بارگذاری…</p>;
  if (!me.data) return <p className="p-6">ورود لازم است.</p>;
  const account = me.data;
  const items = NAV.filter((item) => item.roles.includes(account.role));
  const title = items.find((item) => item.key === key)?.label ?? (key === "load" ? "جزئیات بار" : "داشبورد");

  const who = account.role === "ADMIN" ? "مدیر" : account.companyName || account.displayName;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-card px-4 py-3">
        <Link href="/shidbar" className="text-xl font-black text-primary">
          شیدبار
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:inline">{who}</span>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "بستن منو" : "باز کردن منو"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>
      {menuOpen ? (
        <div className="fixed inset-0 z-40">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="بستن منو" onClick={() => setMenuOpen(false)} />
          <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85%] flex-col overflow-y-auto bg-card p-4 shadow-xl">
            <p className="mb-4 text-sm text-muted">{who}</p>
            <nav>
              <MenuLinks items={items} active={key} />
            </nav>
            <LogoutButton />
          </aside>
        </div>
      ) : null}
      <main className="p-4 md:p-8">
        <h1 className="mb-4 text-2xl font-black">{title}</h1>
        {key === "" ? <Dashboard account={account} rows={loads.data ?? []} loading={loads.isLoading} /> : null}
        {key === "new" && account.role === "SUPPLIER" ? <NewLoad /> : null}
        {view ? (
          <LoadBoard
            rows={loads.data ?? []}
            loading={loads.isLoading}
            mode={key}
            admin={account.role === "ADMIN"}
            onRun={run}
            onExport={async (template) => {
              const file = await api<{ filename: string; base64: string }>(`/shidbar/loads/export${template ? "?template=1" : ""}`);
              saveBase64(file.base64, file.filename);
            }}
          />
        ) : null}
        {key === "depots" && account.role === "ADMIN" ? <Depots /> : null}
        {key === "suppliers" && account.role === "ADMIN" ? <Suppliers /> : null}
        {key === "inquiries" && account.role === "ADMIN" ? <Inquiries /> : null}
        {key === "invoices" ? <Statements admin={account.role === "ADMIN"} /> : null}
        {key === "savings" ? <Savings admin={account.role === "ADMIN"} /> : null}
        {key === "reports" ? <Reports /> : null}
        {key === "settings" || key === "profile" ? <AccountForm account={account} profile={key === "profile"} /> : null}
        {key === "load" && one.data ? <LoadDetail row={one.data} admin={account.role === "ADMIN"} onRun={run} /> : null}
      </main>
    </div>
  );
}

type StatementRow = {
  id: string;
  number: string;
  periodLabel: string;
  status: string;
  shippingTotal: number;
  paidAmount: number;
  balance: number;
  note: string;
  supplier: { companyName: string };
};

function Dashboard({ account, rows, loading }: { account: Account; rows: ShidbarLoad[]; loading: boolean }) {
  const statements = useQuery({ queryKey: ["shidbar-statements"], queryFn: () => api<StatementRow[]>("/shidbar/statements") });
  const counts = Object.fromEntries(["REGISTERED", "IN_WAREHOUSE", "ASSIGNED", "IN_TRANSIT", "DELIVERED"].map((status) => [status, rows.filter((row) => row.status === status).length]));
  const shipping = rows.reduce((sum, row) => sum + (row.shippingCost ?? 0), 0);
  const balance = (statements.data ?? []).reduce((sum, row) => sum + row.balance, 0);
  const cards = NAV.filter((item) => item.key && item.roles.includes(account.role)).slice(0, 6);
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-muted">بارها</p>
          <p className="text-3xl font-black">{loading ? "…" : formatNumber(rows.length)}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">هزینه ارسال ثبت‌شده</p>
          <p className="text-2xl font-black">{formatMoney(shipping)}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">مانده صورت‌حساب‌ها</p>
          <p className="text-2xl font-black">{formatMoney(balance)}</p>
        </Card>
      </div>
      <Card>
        <h2 className="font-bold">مسیر بار</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-5">
          {Object.entries(counts).map(([status, count]) => (
            <div key={status} className="rounded-2xl bg-background px-3 py-3">
              <p className="text-xs text-muted">{STATUS[status]}</p>
              <p className="text-xl font-black">{formatNumber(count)}</p>
            </div>
          ))}
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-3xl border border-border bg-card p-5 font-bold hover:border-primary">
            {item.label}
          </Link>
        ))}
      </div>
    </div>
  );
}

type Depot = {
  id: string;
  name: string;
  kind: "WAREHOUSE" | "BAY";
  parentId: string | null;
  city: string;
  address: string;
  phone: string;
  status: string;
};

function DepotFields({
  warehouseId,
  bayId,
  onWarehouse,
  onBay,
}: {
  warehouseId: string;
  bayId: string;
  onWarehouse: (id: string) => void;
  onBay: (id: string) => void;
}) {
  const q = useQuery({ queryKey: ["shidbar-depots"], queryFn: () => api<Depot[]>("/shidbar/depots") });
  const warehouses = (q.data ?? []).filter((row) => row.kind === "WAREHOUSE" && row.status === "ACTIVE");
  const bays = (q.data ?? []).filter((row) => row.kind === "BAY" && row.parentId === warehouseId && row.status === "ACTIVE");
  useEffect(() => {
    if (!warehouseId && warehouses.length) onWarehouse(warehouses[0].id);
  }, [warehouseId, warehouses, onWarehouse]);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="انبار">
        <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={warehouseId} onChange={(event) => onWarehouse(event.target.value)} required>
          <option value="">انتخاب انبار</option>
          {warehouses.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
              {row.city ? ` · ${row.city}` : ""}
            </option>
          ))}
        </select>
      </Field>
      <Field label="انبارک">
        <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={bayId} onChange={(event) => onBay(event.target.value)}>
          <option value="">بدون انبارک</option>
          {bays.map((row) => (
            <option key={row.id} value={row.id}>
              {row.name}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

function Depots() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["shidbar-depots"], queryFn: () => api<Depot[]>("/shidbar/depots") });
  const warehouses = (q.data ?? []).filter((row) => row.kind === "WAREHOUSE");
  const [form, setForm] = useState({ name: "", kind: "WAREHOUSE", parentId: "", city: "", address: "", phone: "" });
  async function save() {
    try {
      await api("/shidbar/depots", { method: "POST", body: JSON.stringify({ ...form, parentId: form.kind === "BAY" ? form.parentId : undefined }) });
      toast.success(form.kind === "BAY" ? "انبارک ثبت شد" : "انبار ثبت شد");
      setForm({ name: "", kind: "WAREHOUSE", parentId: "", city: "", address: "", phone: "" });
      await qc.invalidateQueries({ queryKey: ["shidbar-depots"] });
    } catch (error) {
      toast.error(formatApiError(error));
    }
  }
  async function toggle(row: Depot) {
    try {
      await api(`/shidbar/depots/${row.id}`, { method: "PATCH", body: JSON.stringify({ status: row.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" }) });
      await qc.invalidateQueries({ queryKey: ["shidbar-depots"] });
    } catch (error) {
      toast.error(formatApiError(error));
    }
  }
  return (
    <div className="grid gap-4">
      <Card className="grid gap-3 sm:grid-cols-2">
        <h2 className="font-bold sm:col-span-2">ثبت انبار یا انبارک</h2>
        <Field label="نوع">
          <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.kind} onChange={(event) => setForm({ ...form, kind: event.target.value, parentId: "" })}>
            <option value="WAREHOUSE">انبار</option>
            <option value="BAY">انبارک</option>
          </select>
        </Field>
        {form.kind === "BAY" ? (
          <Field label="انبار مادر">
            <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.parentId} onChange={(event) => setForm({ ...form, parentId: event.target.value })}>
              <option value="">انتخاب انبار</option>
              {warehouses
                .filter((row) => row.status === "ACTIVE")
                .map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.name}
                  </option>
                ))}
            </select>
          </Field>
        ) : null}
        <Field label="نام">
          <Input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </Field>
        <Field label="شهر">
          <Input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
        </Field>
        <Field label="آدرس">
          <Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
        </Field>
        <Field label="تلفن">
          <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
        </Field>
        <Button type="button" onClick={() => void save()}>
          ثبت
        </Button>
      </Card>
      {warehouses.map((warehouse) => {
        const bays = (q.data ?? []).filter((row) => row.parentId === warehouse.id);
        return (
          <Card key={warehouse.id} className="grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold">انبار {warehouse.name}</p>
                <p className="text-sm text-muted">
                  {[warehouse.city, warehouse.address, warehouse.phone].filter(Boolean).join(" · ") || "بدون نشانی"}
                  {warehouse.status === "SUSPENDED" ? " · غیرفعال" : ""}
                </p>
              </div>
              <Button type="button" variant="secondary" onClick={() => void toggle(warehouse)}>
                {warehouse.status === "ACTIVE" ? "غیرفعال" : "فعال"}
              </Button>
            </div>
            {bays.length ? (
              <div className="grid gap-2">
                {bays.map((bay) => (
                  <div key={bay.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-background px-3 py-2">
                    <p>
                      انبارک {bay.name}
                      <span className="text-sm text-muted">
                        {" "}
                        {[bay.city, bay.address].filter(Boolean).join(" · ")}
                        {bay.status === "SUSPENDED" ? " · غیرفعال" : ""}
                      </span>
                    </p>
                    <Button type="button" variant="secondary" onClick={() => void toggle(bay)}>
                      {bay.status === "ACTIVE" ? "غیرفعال" : "فعال"}
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">هنوز انبارکی زیر این انبار نیست.</p>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function NewLoad() {
  const [form, setForm] = useState({
    invoiceNumber: "",
    brandName: "",
    storeName: "",
    cargoType: "",
    cartonCount: "",
    cargoAmount: "",
    province: "",
    county: "",
    city: "",
    warehouseId: "",
    bayId: "",
    receivedAt: todayIso(),
    promisedDeliveryAt: todayIso(),
    shipAt: todayIso(),
    notes: "",
    receiverName: "",
    receiverPhone: "",
    address: "",
    deliveryTime: "",
    shippingCost: "",
  });
  const [saving, setSaving] = useState(false);
  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      const created = await api<ShidbarLoad>("/shidbar/loads", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          cartonCount: Number(form.cartonCount),
          cargoAmount: Number(form.cargoAmount),
          shippingCost: Number(form.shippingCost || 0),
        }),
      });
      toast.success("بار ثبت شد و بیجک صادر شد");
      window.location.href = `/shidbar/print/bijak/${created.id}`;
    } catch (error) {
      toast.error(formatApiError(error, "ثبت بار انجام نشد"));
      setSaving(false);
    }
  }
  return (
    <form className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
      <Card className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              const file = await api<{ filename: string; base64: string }>("/shidbar/loads/export?template=1");
              saveBase64(file.base64, file.filename);
            }}
          >
            دانلود الگوی اکسل
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-2xl border border-border px-4 py-2 text-sm font-bold">
            ورود از اکسل
            <input
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                void fileBase64(file).then(async (encoded) => {
                  try {
                    const result = await api<{ created: number; errors: string[] }>("/shidbar/loads/import", {
                      method: "POST",
                      body: JSON.stringify({ fileBase64: encoded }),
                    });
                    toast.success(`${result.created} بار ثبت شد`);
                    if (result.errors.length) toast.error(result.errors.slice(0, 3).join(" · "));
                  } catch (error) {
                    toast.error(formatApiError(error, "ورود اکسل انجام نشد"));
                  }
                });
              }}
            />
          </label>
        </div>
        <Field label="شماره فاکتور">
          <Input value={form.invoiceNumber} onChange={(event) => set("invoiceNumber", event.target.value)} required />
        </Field>
        <Field label="نام شرکت (برند)">
          <Input value={form.brandName} onChange={(event) => set("brandName", event.target.value)} required />
        </Field>
        <Field label="نام فروشگاه">
          <Input value={form.storeName} onChange={(event) => set("storeName", event.target.value)} required />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="نام گیرنده">
            <Input value={form.receiverName} onChange={(event) => set("receiverName", event.target.value)} />
          </Field>
          <Field label="تلفن گیرنده">
            <Input value={form.receiverPhone} onChange={(event) => set("receiverPhone", event.target.value)} />
          </Field>
        </div>
        <Field label="آدرس فروشگاه">
          <Input value={form.address} onChange={(event) => set("address", event.target.value)} />
        </Field>
        <Field label="نوع بار">
          <Input value={form.cargoType} onChange={(event) => set("cargoType", event.target.value)} required />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="تعداد کارتن">
            <Input inputMode="numeric" value={form.cartonCount} onChange={(event) => set("cartonCount", event.target.value)} required />
          </Field>
          <Field label="مبلغ فاکتور (ریال)">
            <Input inputMode="numeric" value={form.cargoAmount} onChange={(event) => set("cargoAmount", event.target.value)} required />
          </Field>
          <Field label="هزینه ارسال (ریال)">
            <Input inputMode="numeric" value={form.shippingCost} onChange={(event) => set("shippingCost", event.target.value)} />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <CitySelect label="استان مقصد" value={form.province} onChange={(value) => set("province", value)} options={IRAN_PROVINCES} required />
          <CitySelect label="شهرستان" value={form.county} onChange={(value) => set("county", value)} />
          <CitySelect
            label="شهر مقصد"
            value={form.city}
            onChange={(value) => {
              set("city", value);
              const province = provinceOf(value);
              if (province && !form.province) set("province", province);
            }}
            required
          />
        </div>
        <DepotFields
          warehouseId={form.warehouseId}
          bayId={form.bayId}
          onWarehouse={(value) => {
            set("warehouseId", value);
            set("bayId", "");
          }}
          onBay={(value) => set("bayId", value)}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="تاریخ تحویل به انبار">
            <ShamsiDateInput value={form.receivedAt} onChange={(value) => set("receivedAt", value)} />
          </Field>
          <Field label="تاریخ تحویل">
            <ShamsiDateInput value={form.promisedDeliveryAt} onChange={(value) => set("promisedDeliveryAt", value)} />
          </Field>
          <Field label="تاریخ ارسال">
            <ShamsiDateInput value={form.shipAt} onChange={(value) => set("shipAt", value)} />
          </Field>
          <Field label="ساعت تحویل">
            <Input value={form.deliveryTime} onChange={(event) => set("deliveryTime", event.target.value)} placeholder="۱۴:۳۰" />
          </Field>
        </div>
        <Field label="توضیحات">
          <Input value={form.notes} onChange={(event) => set("notes", event.target.value)} />
        </Field>
        <Button type="submit" disabled={saving}>
          {saving ? "در حال ثبت…" : "ثبت بار و صدور بیجک"}
        </Button>
      </Card>
    </form>
  );
}

function LoadBoard({
  rows,
  loading,
  mode,
  admin,
  onRun,
  onExport,
}: {
  rows: ShidbarLoad[];
  loading: boolean;
  mode: string;
  admin?: boolean;
  onRun: (path: string, body?: unknown, message?: string) => Promise<void>;
  onExport: (template?: boolean) => Promise<void>;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<"shipAt" | "cartonCount" | "cargoType" | "city">("shipAt");
  const [driver, setDriver] = useState({
    driverName: "",
    driverPhone: "",
    vehiclePlate: "",
    vehicleType: "",
    nationalId: "",
    phone2: "",
    phone3: "",
    licenseNumber: "",
    licenseGrade: "",
    licenseIssuer: "",
    ownerName: "",
    ownerNationalId: "",
    ownerPhone: "",
    ownerBank: "",
    ownerSheba: "",
    contact1Name: "",
    contact1Phone: "",
    contact1Relation: "",
    contact2Name: "",
    contact2Phone: "",
    contact2Relation: "",
  });
  const sorted = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (sort === "cartonCount") return b.cartonCount - a.cartonCount;
      if (sort === "cargoType") return a.cargoType.localeCompare(b.cargoType, "fa");
      if (sort === "city") return a.city.localeCompare(b.city, "fa");
      return a.shipAt.localeCompare(b.shipAt);
    });
  }, [rows, sort]);
  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  if (loading) return <p>در حال بارگذاری…</p>;
  const ids = [...selected];
  return (
    <div className="grid gap-4">
      {mode === "warehouse" ? <Inventory rows={rows} /> : null}
      <div className="flex flex-wrap gap-2">
        {mode === "registered" ? (
          <Button type="button" variant="secondary" onClick={() => void onExport(false)}>
            خروجی اکسل
          </Button>
        ) : null}
        {mode === "drivers" || mode === "exit"
          ? (["shipAt", "cartonCount", "cargoType", "city"] as const).map((item) => (
              <Button key={item} type="button" variant={sort === item ? "default" : "secondary"} onClick={() => setSort(item)}>
                {item === "shipAt" ? "زمان ارسال" : item === "cartonCount" ? "مقدار" : item === "cargoType" ? "نوع بار" : "مقصد"}
              </Button>
            ))
          : null}
      </div>
      {mode === "active" && ids.length ? (
        <Button type="button" onClick={() => void onRun("/shidbar/loads/receive", { ids }, "تحویل انبار ثبت شد")}>
          تحویل در انبار گرفته شد
        </Button>
      ) : null}
      {mode === "drivers" ? (
        <Card className="grid gap-3 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">اعلام بار</h2>
          {(
            [
              ["driverName", "نام راننده"],
              ["nationalId", "شماره ملی"],
              ["driverPhone", "تلفن ۱"],
              ["phone2", "تلفن ۲"],
              ["phone3", "تلفن ۳"],
              ["vehicleType", "نوع ماشین"],
              ["vehiclePlate", "پلاک"],
              ["licenseGrade", "پایه گواهینامه"],
              ["licenseNumber", "شماره گواهینامه"],
              ["licenseIssuer", "محل صدور"],
              ["ownerName", "صاحب خودرو"],
              ["ownerNationalId", "کد ملی صاحب"],
              ["ownerPhone", "تلفن صاحب"],
              ["ownerBank", "بانک"],
              ["ownerSheba", "شماره شبا"],
              ["contact1Name", "بستگان ۱"],
              ["contact1Relation", "نسبت ۱"],
              ["contact1Phone", "تلفن بستگان ۱"],
              ["contact2Name", "بستگان ۲"],
              ["contact2Relation", "نسبت ۲"],
              ["contact2Phone", "تلفن بستگان ۲"],
            ] as const
          ).map(([field, label]) => (
            <Field key={field} label={label}>
              <Input value={driver[field]} onChange={(event) => setDriver({ ...driver, [field]: event.target.value })} />
            </Field>
          ))}
          <Button
            type="button"
            className="sm:col-span-2"
            disabled={!ids.length}
            onClick={() => void onRun("/shidbar/loads/assign", { ids, ...driver }, "اعلام بار صادر شد").then(() => setSelected(new Set()))}
          >
            صدور اعلام بار برای بارهای انتخاب‌شده
          </Button>
        </Card>
      ) : null}
      {mode === "exit" && ids.length ? (
        <Button type="button" onClick={() => void onRun("/shidbar/loads/depart", { ids }, "رسید خروج صادر شد و بار به سمت مقصد رفت")}>
          صدور رسید خروج از انبار
        </Button>
      ) : null}
      <LoadRows
        rows={sorted}
        selected={mode === "active" || mode === "drivers" || mode === "exit" ? selected : undefined}
        onToggle={
          mode === "active" || mode === "drivers" || mode === "exit"
            ? (id) => {
                const row = rows.find((item) => item.id === id);
                const allowed =
                  (mode === "active" && row?.status === "REGISTERED") ||
                  (mode === "drivers" && row?.status === "IN_WAREHOUSE") ||
                  (mode === "exit" && row?.status === "ASSIGNED");
                if (allowed) toggle(id);
              }
            : undefined
        }
        extra={
          mode === "pod"
            ? (row) => (
                <label className="inline-flex cursor-pointer items-center rounded-2xl border border-border px-3 py-2 text-sm font-bold">
                  بارگذاری رسید راننده
                  <input
                    type="file"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      void fileBase64(file).then((encoded) => onRun(`/shidbar/loads/${row.id}/receipt`, { fileName: file.name, fileBase64: encoded }, "بار به مقصد رسید"));
                    }}
                  />
                </label>
              )
            : mode === "invoices"
              ? (row) =>
                  row.invoiceIssuedNumber ? (
                    <span className="text-sm">
                      {row.invoiceIssuedNumber} · {formatMoney(row.invoiceIssuedAmount)}
                    </span>
                  ) : admin ? (
                    <Button type="button" variant="secondary" onClick={() => void onRun(`/shidbar/loads/${row.id}/invoice`, {}, "صورت‌حساب صادر شد")}>
                      صدور صورت‌حساب
                    </Button>
                  ) : (
                    <span className="text-sm text-muted">هنوز صادر نشده</span>
                  )
              : undefined
        }
      />
    </div>
  );
}

function Inventory({ rows }: { rows: ShidbarLoad[] }) {
  const stock = new Map<string, number>();
  for (const row of rows) {
    if (row.status === "IN_TRANSIT" || row.status === "DELIVERED") continue;
    stock.set(row.cargoType, (stock.get(row.cargoType) ?? 0) + row.cartonCount);
  }
  return (
    <Card>
      <h2 className="font-bold">موجودی کالاهای ثبت‌شده در انبار</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {[...stock.entries()].map(([name, count]) => (
          <span key={name} className="rounded-full bg-background px-3 py-1 text-sm">
            {name}: {formatNumber(count)} کارتن
          </span>
        ))}
        {!stock.size ? <span className="text-sm text-muted">هنوز موجودی ثبت نشده است.</span> : null}
      </div>
    </Card>
  );
}

function Suppliers() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["shidbar-suppliers"], queryFn: () => api<Account[]>("/shidbar/suppliers") });
  const [form, setForm] = useState({ username: "", password: "", displayName: "", companyName: "", phone: "", contractType: "پخش مویرگی" });
  return (
    <div className="grid gap-4">
      <Card className="grid gap-3">
        <h2 className="font-bold">ساخت حساب تأمین‌کننده</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["username", "نام کاربری"],
              ["password", "رمز"],
              ["displayName", "نام"],
              ["companyName", "شرکت"],
              ["phone", "تلفن"],
              ["contractType", "نوع قرارداد"],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={label}>
              <Input value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />
            </Field>
          ))}
        </div>
        <Button
          type="button"
          onClick={() => {
            void api("/shidbar/suppliers", { method: "POST", body: JSON.stringify(form) })
              .then(() => {
                toast.success("حساب ساخته شد");
                void qc.invalidateQueries({ queryKey: ["shidbar-suppliers"] });
              })
              .catch((error) => toast.error(formatApiError(error)));
          }}
        >
          ساخت حساب
        </Button>
      </Card>
      {(q.data ?? []).map((row) => (
        <Card key={row.id}>
          <p className="font-bold">
            {row.companyName} · {row.username}
          </p>
          <p className="text-sm text-muted">
            {row.displayName} · قرارداد {row.contractType} · {row.phone || "بدون تلفن"}
          </p>
        </Card>
      ))}
    </div>
  );
}

function Inquiries() {
  const q = useQuery({
    queryKey: ["shidbar-inquiries"],
    queryFn: () => api<Array<{ id: string; name: string; phone: string; company: string; message: string; createdAt: string }>>("/shidbar/inquiries"),
  });
  return (
    <div className="grid gap-3">
      {(q.data ?? []).map((row) => (
        <Card key={row.id}>
          <p className="font-bold">
            {row.name} · {row.phone}
          </p>
          <p className="text-sm text-muted">{row.company}</p>
          <p className="mt-2 leading-7">{row.message}</p>
        </Card>
      ))}
      {!q.data?.length && !q.isLoading ? <p className="text-sm text-muted">درخواستی از سایت نرسیده است.</p> : null}
    </div>
  );
}

function Reports() {
  const [period, setPeriod] = useState("month");
  const q = useQuery({
    queryKey: ["shidbar-reports", period],
    queryFn: () =>
      api<{
        label: string;
        total: number;
        amount: number;
        cartons: number;
        shipping: number;
        byStatus: Record<string, number>;
        byCity: Record<string, number>;
        byCargo: Record<string, number>;
        byWarehouse: Record<string, number>;
      }>(`/shidbar/reports?period=${period}`),
  });
  const periods = [
    ["day", "روزانه"],
    ["week", "هفتگی"],
    ["month", "ماهانه"],
    ["quarter", "فصلی"],
    ["year", "سالانه"],
  ] as const;
  const blocks = q.data
    ? ([
        ["وضعیت", q.data.byStatus, true],
        ["مقصد (کارتن)", q.data.byCity, false],
        ["نوع بار (کارتن)", q.data.byCargo, false],
        ["انبار (کارتن)", q.data.byWarehouse, false],
      ] as const)
    : [];
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        {periods.map(([value, label]) => (
          <Button key={value} type="button" variant={period === value ? "default" : "secondary"} onClick={() => setPeriod(value)}>
            {label}
          </Button>
        ))}
      </div>
      {!q.data ? <p>در حال بارگذاری…</p> : null}
      {q.data ? <p className="text-sm text-muted">بازه: {q.data.label}</p> : null}
      <div className="grid gap-3 sm:grid-cols-4">
        {[
          ["تعداد بار", formatNumber(q.data?.total)],
          ["جمع کارتن", formatNumber(q.data?.cartons)],
          ["مبلغ فاکتور", formatMoney(q.data?.amount)],
          ["هزینه ارسال", formatMoney(q.data?.shipping)],
        ].map(([label, value]) => (
          <Card key={label}>
            <p className="text-sm text-muted">{label}</p>
            <p className="text-2xl font-black">{value}</p>
          </Card>
        ))}
      </div>
      {blocks.map(([title, values, status]) => (
        <Card key={title}>
          <h2 className="font-bold">{title}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(values).length ? (
              Object.entries(values).map(([name, count]) => (
                <span key={name} className="rounded-full bg-background px-3 py-1 text-sm">
                  {status ? STATUS[name] ?? name : name}: {formatNumber(count)}
                </span>
              ))
            ) : (
              <span className="text-sm text-muted">در این بازه باری نیست.</span>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Statements({ admin }: { admin: boolean }) {
  const qc = useQueryClient();
  const today = toJalali(new Date());
  const q = useQuery({ queryKey: ["shidbar-statements"], queryFn: () => api<StatementRow[]>("/shidbar/statements") });
  const suppliers = useQuery({ queryKey: ["shidbar-suppliers"], queryFn: () => api<Account[]>("/shidbar/suppliers"), enabled: admin });
  const [form, setForm] = useState({ supplierId: "", year: String(today.jy), month: String(today.jm), half: today.jd <= 15 ? "1" : "2", note: "" });
  async function issue() {
    try {
      await api("/shidbar/statements", { method: "POST", body: JSON.stringify({ ...form, year: Number(form.year), month: Number(form.month), half: Number(form.half) }) });
      toast.success("صورت‌حساب دوره صادر شد");
      await qc.invalidateQueries({ queryKey: ["shidbar-statements"] });
    } catch (error) {
      toast.error(formatApiError(error));
    }
  }
  return (
    <div className="grid gap-4">
      {admin ? (
        <Card className="grid gap-3 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">صدور صورتحساب نیمه ماه</h2>
          <Field label="تأمین‌کننده">
            <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
              <option value="">انتخاب کنید</option>
              {(suppliers.data ?? []).map((row) => (
                <option key={row.id} value={row.id}>
                  {row.companyName || row.displayName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="سال شمسی">
            <Input value={form.year} onChange={(event) => setForm({ ...form, year: event.target.value })} />
          </Field>
          <Field label="ماه">
            <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.month} onChange={(event) => setForm({ ...form, month: event.target.value })}>
              {JALALI_MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="نیمه">
            <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.half} onChange={(event) => setForm({ ...form, half: event.target.value })}>
              <option value="1">نیمه اول</option>
              <option value="2">نیمه دوم</option>
            </select>
          </Field>
          <Field label="توضیح / جشنواره">
            <Input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
          </Field>
          <Button type="button" onClick={() => void issue()}>
            صدور صورتحساب
          </Button>
        </Card>
      ) : null}
      {(q.data ?? []).map((row) => (
        <Card key={row.id} className="grid gap-2">
          <p className="font-bold">
            {row.periodLabel} · {row.supplier.companyName}
          </p>
          <p className="text-sm">
            {row.number} · ارسال {formatMoney(row.shippingTotal)} · واریزی {formatMoney(row.paidAmount)} · مانده {formatMoney(row.balance)}
          </p>
          <p className="text-sm text-muted">{row.status === "PAID" ? "تسویه شده" : "صادر شده"}</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="secondary">
              <Link href={`/shidbar/print/statement/${row.id}`}>چاپ صورتحساب</Link>
            </Button>
            {admin ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const paid = window.prompt("مبلغ واریزی این دوره", String(row.paidAmount));
                  if (paid == null) return;
                  void api(`/shidbar/statements/${row.id}/pay`, { method: "POST", body: JSON.stringify({ paidAmount: Number(paid) }) })
                    .then(() => qc.invalidateQueries({ queryKey: ["shidbar-statements"] }))
                    .catch((error) => toast.error(formatApiError(error)));
                }}
              >
                ثبت واریز
              </Button>
            ) : null}
          </div>
        </Card>
      ))}
      {!q.data?.length && !q.isLoading ? <p className="text-sm text-muted">صورت‌حسابی صادر نشده است.</p> : null}
    </div>
  );
}

function Savings({ admin }: { admin: boolean }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["shidbar-savings"],
    queryFn: () => api<Array<StatementRow & { amount: number }>>("/shidbar/savings"),
  });
  const suppliers = useQuery({ queryKey: ["shidbar-suppliers"], queryFn: () => api<Account[]>("/shidbar/suppliers"), enabled: admin });
  const [form, setForm] = useState({ supplierId: "", periodLabel: "", amount: "", paidAmount: "", note: "" });
  return (
    <div className="grid gap-4">
      <Card>
        <p className="leading-8">هزینه صرفه‌جویی به نسبت کالا در پنل شیدرو ثبت می‌شود. مبلغ واریزی و اضافه حساب کنار همان دوره دیده می‌شود. جشنواره را در توضیح بنویسید.</p>
      </Card>
      {admin ? (
        <Card className="grid gap-3 sm:grid-cols-2">
          <Field label="تأمین‌کننده">
            <select className="h-11 w-full rounded-2xl border border-border bg-background px-3" value={form.supplierId} onChange={(event) => setForm({ ...form, supplierId: event.target.value })}>
              <option value="">انتخاب کنید</option>
              {(suppliers.data ?? []).map((row) => (
                <option key={row.id} value={row.id}>
                  {row.companyName || row.displayName}
                </option>
              ))}
            </select>
          </Field>
          <Field label="دوره">
            <Input value={form.periodLabel} onChange={(event) => setForm({ ...form, periodLabel: event.target.value })} placeholder="نیمه دوم آبان" />
          </Field>
          <Field label="مبلغ صرفه‌جویی">
            <Input value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} />
          </Field>
          <Field label="مبلغ واریزی">
            <Input value={form.paidAmount} onChange={(event) => setForm({ ...form, paidAmount: event.target.value })} />
          </Field>
          <Field label="جشنواره / توضیح">
            <Input value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} />
          </Field>
          <Button
            type="button"
            onClick={() => {
              void api("/shidbar/savings", { method: "POST", body: JSON.stringify({ ...form, amount: Number(form.amount || 0), paidAmount: Number(form.paidAmount || 0) }) })
                .then(() => {
                  toast.success("ردیف صرفه‌جویی ثبت شد");
                  setForm({ supplierId: "", periodLabel: "", amount: "", paidAmount: "", note: "" });
                  return qc.invalidateQueries({ queryKey: ["shidbar-savings"] });
                })
                .catch((error) => toast.error(formatApiError(error)));
            }}
          >
            ثبت
          </Button>
        </Card>
      ) : null}
      <div className="overflow-x-auto rounded-3xl border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-card text-muted">
            <tr>
              {["دوره", "شرکت", "مبلغ", "واریزی", "اضافه حساب", "جشنواره"].map((label) => (
                <th key={label} className="px-3 py-3 text-start font-bold">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(q.data ?? []).map((row) => (
              <tr key={row.id} className="border-t border-border">
                <td className="px-3 py-3">{row.periodLabel}</td>
                <td className="px-3 py-3">{row.supplier.companyName}</td>
                <td className="px-3 py-3">{formatMoney(row.amount)}</td>
                <td className="px-3 py-3">{formatMoney(row.paidAmount)}</td>
                <td className="px-3 py-3">{formatMoney(row.balance)}</td>
                <td className="px-3 py-3">{row.note || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AccountForm({ account, profile }: { account: Account; profile: boolean }) {
  const [form, setForm] = useState(account);
  return (
    <Card className="grid max-w-xl gap-3">
      {profile ? (
        <>
          <Field label="نام">
            <Input value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
          </Field>
          <Field label="شرکت">
            <Input value={form.companyName} onChange={(event) => setForm({ ...form, companyName: event.target.value })} />
          </Field>
          <Field label="نوع قرارداد">
            <Input value={form.contractType} onChange={(event) => setForm({ ...form, contractType: event.target.value })} disabled={account.role !== "ADMIN"} />
          </Field>
        </>
      ) : (
        <>
          <Field label="تلفن">
            <Input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} />
          </Field>
          <Field label="ایمیل">
            <Input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </Field>
          <Field label="آدرس">
            <Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
          </Field>
        </>
      )}
      <Button
        type="button"
        onClick={() => {
          void api("/shidbar/me", { method: "PATCH", body: JSON.stringify(form) })
            .then(() => toast.success("ذخیره شد"))
            .catch((error) => toast.error(formatApiError(error)));
        }}
      >
        ذخیره
      </Button>
    </Card>
  );
}

function LoadDetail({ row, admin, onRun }: { row: ShidbarLoad; admin: boolean; onRun: (path: string, body?: unknown, message?: string) => Promise<void> }) {
  const lines = [
    ["تأمین‌کننده", row.supplier.companyName],
    ["نوع قرارداد", row.contractType || row.supplier.contractType],
    ["فاکتور", row.invoiceNumber],
    ["فروشگاه", row.storeName],
    ["نوع بار", row.cargoType],
    ["کارتن", formatNumber(row.cartonCount)],
    ["مبلغ", formatMoney(row.cargoAmount)],
    ["مقصد", [row.province, row.county, row.city].filter(Boolean).join("، ")],
    ["گیرنده", [row.receiverName, row.receiverPhone].filter(Boolean).join(" · ") || "—"],
    ["آدرس", row.address || "—"],
    ["هزینه ارسال", formatMoney(row.shippingCost)],
    ["انبار", row.bayName ? `${row.warehouseName} / ${row.bayName}` : row.warehouseName],
    ["ارسال", formatDate(row.shipAt)],
    ["راننده", row.driverName || "—"],
    ["ماشین", [row.vehicleType, row.vehiclePlate].filter(Boolean).join(" · ") || "—"],
    ["وضعیت", STATUS[row.status] ?? row.status],
  ];
  return (
    <Card className="grid gap-2">
      {lines.map(([label, value]) => (
        <p key={label}>
          <span className="text-muted">{label}: </span>
          {value}
        </p>
      ))}
      {row.notes ? <p>توضیح: {row.notes}</p> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild variant="secondary">
          <Link href={`/shidbar/print/bijak/${row.id}`}>چاپ بیجک</Link>
        </Button>
        {row.assignmentNumber ? (
          <Button asChild variant="secondary">
            <Link href={`/shidbar/print/assignment/${row.id}`}>چاپ اعلام بار</Link>
          </Button>
        ) : null}
        {row.assignmentNumber ? (
          <Button asChild variant="secondary">
            <Link href={`/shidbar/print/contract/${row.id}`}>چاپ قرارداد</Link>
          </Button>
        ) : null}
        {row.statement ? (
          <Button asChild variant="secondary">
            <Link href={`/shidbar/print/statement/${row.statement.id}`}>صورتحساب دوره</Link>
          </Button>
        ) : null}
        {row.exitReceiptNumber ? (
          <Button asChild variant="secondary">
            <Link href={`/shidbar/print/exit/${row.id}`}>چاپ رسید خروج</Link>
          </Button>
        ) : null}
        {row.deliveryReceiptName ? (
          <Button asChild variant="secondary">
            <a href={`/api/v1/shidbar/loads/${row.id}/file`}>دانلود رسید مقصد</a>
          </Button>
        ) : null}
        {admin && !row.invoiceIssuedNumber ? (
          <Button type="button" onClick={() => void onRun(`/shidbar/loads/${row.id}/invoice`, {}, "صورت‌حساب صادر شد")}>
            صدور صورت‌حساب
          </Button>
        ) : null}
      </div>
    </Card>
  );
}
