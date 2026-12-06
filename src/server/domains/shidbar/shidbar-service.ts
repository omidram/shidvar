import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import ExcelJS from "exceljs";
import type { NextRequest } from "next/server";
import { JALALI_MONTHS, toFaDigits, toJalali } from "@/lib/shamsi";
import { config } from "@/server/config";
import { prisma } from "@/server/db";
import { Errors } from "@/server/errors";
import { hashPassword, verifyPassword } from "@/server/auth/password";

const COOKIE = "sb_session";
const WEEK = 14 * 24 * 60 * 60;

const COLUMNS = [
  ["invoiceNumber", "شماره فاکتور"],
  ["brandName", "نام شرکت"],
  ["storeName", "نام فروشگاه"],
  ["cargoType", "نوع بار"],
  ["cartonCount", "تعداد کارتن"],
  ["cargoAmount", "مبلغ فاکتور"],
  ["province", "استان"],
  ["county", "شهرستان"],
  ["city", "شهر"],
  ["warehouseName", "انبار"],
  ["bayName", "انبارک"],
  ["receivedAt", "تاریخ تحویل به انبار"],
  ["promisedDeliveryAt", "تاریخ تحویل"],
  ["shipAt", "تاریخ ارسال"],
  ["notes", "توضیحات"],
  ["receiverName", "نام گیرنده"],
  ["receiverPhone", "تلفن گیرنده"],
  ["address", "آدرس"],
  ["deliveryTime", "ساعت تحویل"],
  ["shippingCost", "هزینه ارسال"],
] as const;

export type DispatchPaper = {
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
};

type LoadInput = {
  invoiceNumber: string;
  brandName: string;
  storeName: string;
  cargoType: string;
  cartonCount: number;
  cargoAmount: number;
  province: string;
  county?: string;
  city: string;
  warehouseName?: string;
  warehouseId?: string;
  bayName?: string;
  bayId?: string;
  receivedAt?: string;
  promisedDeliveryAt?: string;
  shipAt: string;
  notes?: string;
  receiverName?: string;
  receiverPhone?: string;
  address?: string;
  deliveryTime?: string;
  shippingCost?: number;
};

type AssignInput = {
  ids: string[];
  driverName: string;
  driverPhone: string;
  vehiclePlate: string;
  vehicleType: string;
} & DispatchPaper;

const VIEWS: Record<string, string[] | "invoices"> = {
  registered: ["REGISTERED"],
  warehouse: ["REGISTERED", "IN_WAREHOUSE", "ASSIGNED"],
  active: ["REGISTERED"],
  drivers: ["IN_WAREHOUSE", "ASSIGNED"],
  exit: ["ASSIGNED"],
  pod: ["IN_TRANSIT"],
  current: ["REGISTERED", "IN_WAREHOUSE", "ASSIGNED"],
  transit: ["IN_TRANSIT"],
  arrived: ["DELIVERED"],
  invoices: "invoices",
};

function digits(value: string) {
  return value
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[,٬\s]/g, "");
}

function asNumber(value: unknown) {
  const number = Number(digits(String(value ?? "")));
  return Number.isFinite(number) ? number : NaN;
}

function asDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${value.getFullYear()}-${month}-${day}`;
  }
  const text = String(value ?? "").trim();
  const match = text.match(/^(\d{4})[-/](\d{2})[-/](\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : "";
}

function atNoon(iso: string) {
  return new Date(`${iso}T12:00:00`);
}

function publicAccount(row: {
  id: string;
  username: string;
  role: string;
  displayName: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  contractType: string;
  status: string;
}) {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: row.displayName,
    companyName: row.companyName,
    phone: row.phone,
    email: row.email,
    address: row.address,
    contractType: row.contractType,
    status: row.status,
  };
}

function mapLoad(row: {
  id: string;
  number: string;
  bijakNumber: string;
  invoiceNumber: string;
  brandName: string;
  storeName: string;
  cargoType: string;
  cartonCount: number;
  cargoAmount: { toString(): string };
  province: string;
  county: string | null;
  city: string;
  warehouseName: string;
  bayName: string;
  receiverName: string;
  receiverPhone: string;
  address: string;
  deliveryTime: string;
  shippingCost: { toString(): string };
  dispatch: unknown;
  statementId: string | null;
  statement?: { id: string; number: string; periodLabel: string; status: string } | null;
  receivedAt: Date | null;
  promisedDeliveryAt: Date | null;
  shipAt: Date;
  notes: string | null;
  status: string;
  driverName: string | null;
  driverPhone: string | null;
  vehiclePlate: string | null;
  vehicleType: string | null;
  assignmentNumber: string | null;
  exitReceiptNumber: string | null;
  contractType: string | null;
  invoiceIssuedNumber: string | null;
  invoiceIssuedAmount: { toString(): string } | null;
  invoiceIssuedAt: Date | null;
  deliveryReceiptName: string | null;
  warehouseReceivedAt: Date | null;
  departedAt: Date | null;
  arrivedAt: Date | null;
  createdAt: Date;
  supplier: { id: string; displayName: string; companyName: string; phone: string; contractType: string };
}) {
  return {
    id: row.id,
    number: row.number,
    bijakNumber: row.bijakNumber,
    invoiceNumber: row.invoiceNumber,
    brandName: row.brandName,
    storeName: row.storeName,
    cargoType: row.cargoType,
    cartonCount: row.cartonCount,
    cargoAmount: Number(row.cargoAmount),
    province: row.province,
    county: row.county,
    city: row.city,
    warehouseName: row.warehouseName,
    bayName: row.bayName,
    receiverName: row.receiverName,
    receiverPhone: row.receiverPhone,
    address: row.address,
    deliveryTime: row.deliveryTime,
    shippingCost: Number(row.shippingCost),
    dispatch: paperOf(row.dispatch),
    statementId: row.statementId,
    statement: row.statement ?? null,
    receivedAt: row.receivedAt?.toISOString() ?? null,
    promisedDeliveryAt: row.promisedDeliveryAt?.toISOString() ?? null,
    shipAt: row.shipAt.toISOString(),
    notes: row.notes,
    status: row.status,
    driverName: row.driverName,
    driverPhone: row.driverPhone,
    vehiclePlate: row.vehiclePlate,
    vehicleType: row.vehicleType,
    assignmentNumber: row.assignmentNumber,
    exitReceiptNumber: row.exitReceiptNumber,
    contractType: row.contractType,
    invoiceIssuedNumber: row.invoiceIssuedNumber,
    invoiceIssuedAmount: row.invoiceIssuedAmount != null ? Number(row.invoiceIssuedAmount) : null,
    invoiceIssuedAt: row.invoiceIssuedAt?.toISOString() ?? null,
    deliveryReceiptName: row.deliveryReceiptName,
    warehouseReceivedAt: row.warehouseReceivedAt?.toISOString() ?? null,
    departedAt: row.departedAt?.toISOString() ?? null,
    arrivedAt: row.arrivedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    supplier: row.supplier,
  };
}

const loadInclude = {
  supplier: { select: { id: true, displayName: true, companyName: true, phone: true, contractType: true } },
  statement: { select: { id: true, number: true, periodLabel: true, status: true } },
} as const;

let seeding: Promise<void> | null = null;

export function ensureShidbarAccounts() {
  if (!seeding) {
    seeding = seedAccounts().finally(() => {
      seeding = null;
    });
  }
  return seeding;
}

async function seedAccounts() {
  const samples = [
    {
      username: "admin",
      password: "admin123",
      role: "ADMIN",
      displayName: "مدیر شیدبار",
      companyName: "شیدبار",
      contractType: "مدیریت",
    },
    {
      username: "tamin1",
      password: "tamin123",
      role: "SUPPLIER",
      displayName: "تأمین‌کننده نمونه",
      companyName: "فروشگاه نمونه",
      contractType: "پخش مویرگی",
    },
  ];
  for (const sample of samples) {
    const existing = await prisma.shidbarAccount.findUnique({ where: { username: sample.username } });
    if (existing) continue;
    await prisma.shidbarAccount.create({
      data: {
        username: sample.username,
        passwordHash: await hashPassword(sample.password),
        role: sample.role,
        displayName: sample.displayName,
        companyName: sample.companyName,
        contractType: sample.contractType,
      },
    });
  }
}

export function sessionCookie(token: string, clear = false) {
  const secure = config.isProd ? "; Secure" : "";
  const maxAge = clear ? 0 : WEEK;
  return `${COOKIE}=${clear ? "" : token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function loginShidbar(username: string, password: string) {
  await ensureShidbarAccounts();
  const account = await prisma.shidbarAccount.findUnique({ where: { username: username.trim().toLowerCase() } });
  if (!account || account.status !== "ACTIVE" || !(await verifyPassword(password, account.passwordHash))) {
    throw Errors.unauthorized("نام کاربری یا رمز عبور اشتباه است");
  }
  const token = randomBytes(32).toString("hex");
  await prisma.shidbarSession.create({
    data: { token, accountId: account.id, expiresAt: new Date(Date.now() + WEEK * 1000) },
  });
  return { token, account: publicAccount(account) };
}

export async function logoutShidbar(req: NextRequest) {
  const token = req.cookies.get(COOKIE)?.value;
  if (token) await prisma.shidbarSession.deleteMany({ where: { token } });
}

export async function currentShidbar(req: NextRequest) {
  return publicAccount(await accountFromRequest(req));
}

export async function accountFromRequest(req: NextRequest) {
  await ensureShidbarAccounts();
  const token = req.cookies.get(COOKIE)?.value;
  if (!token) throw Errors.unauthorized();
  const session = await prisma.shidbarSession.findUnique({ where: { token }, include: { account: true } });
  if (!session || session.expiresAt.getTime() < Date.now() || session.account.status !== "ACTIVE") {
    throw Errors.unauthorized();
  }
  return session.account;
}

function requireAdmin(account: { role: string }) {
  if (account.role !== "ADMIN") throw Errors.forbidden();
}

export async function updateShidbarAccount(
  account: { id: string; role: string },
  input: { displayName?: string; companyName?: string; phone?: string; email?: string; address?: string; contractType?: string },
) {
  const data = {
    displayName: input.displayName?.trim() || undefined,
    companyName: input.companyName?.trim(),
    phone: input.phone?.trim(),
    email: input.email?.trim(),
    address: input.address?.trim(),
    contractType: account.role === "ADMIN" ? input.contractType?.trim() : undefined,
  };
  const updated = await prisma.shidbarAccount.update({ where: { id: account.id }, data });
  return publicAccount(updated);
}

export async function listShidbarSuppliers(account: { role: string }) {
  requireAdmin(account);
  const rows = await prisma.shidbarAccount.findMany({ where: { role: "SUPPLIER" }, orderBy: { createdAt: "desc" } });
  return rows.map(publicAccount);
}

export async function createShidbarSupplier(
  account: { role: string },
  input: { username: string; password: string; displayName: string; companyName: string; phone?: string; contractType: string },
) {
  requireAdmin(account);
  const username = input.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw Errors.validation({ username: ["نام کاربری انگلیسی، حداقل ۳ حرف"] });
  if (input.password.trim().length < 6) throw Errors.validation({ password: ["رمز حداقل ۶ حرف باشد"] });
  try {
    const created = await prisma.shidbarAccount.create({
      data: {
        username,
        passwordHash: await hashPassword(input.password.trim()),
        role: "SUPPLIER",
        displayName: input.displayName.trim(),
        companyName: input.companyName.trim(),
        phone: input.phone?.trim() || "",
        contractType: input.contractType.trim() || "پخش مویرگی",
      },
    });
    return publicAccount(created);
  } catch {
    throw Errors.conflict("این نام کاربری قبلاً ثبت شده است");
  }
}

export async function updateShidbarSupplier(
  account: { role: string },
  id: string,
  input: { displayName?: string; companyName?: string; phone?: string; contractType?: string; status?: string; password?: string },
) {
  requireAdmin(account);
  const data: {
    displayName?: string;
    companyName?: string;
    phone?: string;
    contractType?: string;
    status?: string;
    passwordHash?: string;
  } = {
    displayName: input.displayName?.trim(),
    companyName: input.companyName?.trim(),
    phone: input.phone?.trim(),
    contractType: input.contractType?.trim(),
    status: input.status === "SUSPENDED" || input.status === "ACTIVE" ? input.status : undefined,
  };
  if (input.password?.trim()) data.passwordHash = await hashPassword(input.password.trim());
  const updated = await prisma.shidbarAccount.update({ where: { id }, data });
  return publicAccount(updated);
}

async function nextSerial(prefix: string) {
  const year = new Date().getFullYear();
  const count = await prisma.shidbarLoad.count();
  return { year, count, code: `${prefix}-${year}-${String(count + 1).padStart(6, "0")}` };
}

function actionCode(prefix: string) {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  return `${prefix}-${stamp}-${randomBytes(2).toString("hex")}`;
}

function cleanLoad(input: LoadInput): LoadInput {
  const shipAt = asDate(input.shipAt);
  const cartonCount = asNumber(input.cartonCount);
  const cargoAmount = asNumber(input.cargoAmount);
  if (!input.invoiceNumber?.trim() || !input.brandName?.trim() || !input.storeName?.trim() || !input.cargoType?.trim()) {
    throw Errors.validation({ form: ["شماره فاکتور، شرکت، فروشگاه و نوع بار لازم است"] });
  }
  if (!input.province?.trim() || !input.city?.trim() || !shipAt) {
    throw Errors.validation({ form: ["استان، شهر و تاریخ ارسال لازم است"] });
  }
  if (!(cartonCount > 0) || !(cargoAmount >= 0)) throw Errors.validation({ form: ["تعداد کارتن و مبلغ را درست وارد کنید"] });
  return {
    invoiceNumber: input.invoiceNumber.trim(),
    brandName: input.brandName.trim(),
    storeName: input.storeName.trim(),
    cargoType: input.cargoType.trim(),
    cartonCount,
    cargoAmount,
    province: input.province.trim(),
    county: input.county?.trim() || undefined,
    city: input.city.trim(),
    warehouseName: input.warehouseName?.trim() || "شورآباد",
    bayName: input.bayName?.trim() || "",
    receivedAt: asDate(input.receivedAt) || undefined,
    promisedDeliveryAt: asDate(input.promisedDeliveryAt) || undefined,
    shipAt,
    notes: input.notes?.trim() || undefined,
    receiverName: input.receiverName?.trim() || "",
    receiverPhone: input.receiverPhone?.trim() || "",
    address: input.address?.trim() || "",
    deliveryTime: input.deliveryTime?.trim() || "",
    shippingCost: Math.max(0, asNumber(input.shippingCost) || 0),
  };
}

function paperOf(value: unknown): DispatchPaper {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const source = value as Record<string, unknown>;
  const paper: DispatchPaper = {};
  for (const key of [
    "nationalId",
    "phone2",
    "phone3",
    "licenseNumber",
    "licenseGrade",
    "licenseIssuer",
    "ownerName",
    "ownerNationalId",
    "ownerPhone",
    "ownerBank",
    "ownerSheba",
    "contact1Name",
    "contact1Phone",
    "contact1Relation",
    "contact2Name",
    "contact2Phone",
    "contact2Relation",
  ] as const) {
    const text = String(source[key] ?? "").trim();
    if (text) paper[key] = text;
  }
  return paper;
}

function inJalaliPeriod(date: Date, period: string, now = new Date()) {
  const current = toJalali(now);
  const item = toJalali(date);
  if (period === "day") return item.jy === current.jy && item.jm === current.jm && item.jd === current.jd;
  if (period === "week") return now.getTime() - date.getTime() <= 7 * 86400000 && date.getTime() <= now.getTime() + 86400000;
  if (period === "quarter") return item.jy === current.jy && Math.ceil(item.jm / 3) === Math.ceil(current.jm / 3);
  if (period === "year") return item.jy === current.jy;
  return item.jy === current.jy && item.jm === current.jm;
}

function inJalaliHalf(date: Date, year: number, month: number, half: number) {
  const item = toJalali(date);
  if (item.jy !== year || item.jm !== month) return false;
  return half === 1 ? item.jd <= 15 : item.jd >= 16;
}

async function loadsByIds(ids: string[]) {
  const unique = [...new Set(ids)];
  const rows = await prisma.shidbarLoad.findMany({ where: { id: { in: unique } }, include: loadInclude });
  if (rows.length !== unique.length) throw Errors.notFound("بعضی از بارها پیدا نشد");
  return rows;
}

async function ensureDefaultDepot() {
  const count = await prisma.shidbarDepot.count();
  if (count > 0) return;
  await prisma.shidbarDepot.create({ data: { name: "شورآباد", kind: "WAREHOUSE", city: "تهران", address: "شورآباد" } });
}

async function placeLoad(input: LoadInput) {
  await ensureDefaultDepot();
  const warehouse = input.warehouseId
    ? await prisma.shidbarDepot.findFirst({ where: { id: input.warehouseId, kind: "WAREHOUSE", status: "ACTIVE" } })
    : await prisma.shidbarDepot.findFirst({ where: { kind: "WAREHOUSE", name: input.warehouseName?.trim() || "شورآباد", status: "ACTIVE" } });
  if (!warehouse) throw Errors.validation({ warehouse: ["انبار را از فهرست انتخاب کنید"] });
  const bayKey = input.bayId?.trim() || input.bayName?.trim();
  if (!bayKey) return { warehouseName: warehouse.name, bayName: "" };
  const bay = input.bayId
    ? await prisma.shidbarDepot.findFirst({ where: { id: input.bayId, kind: "BAY", parentId: warehouse.id, status: "ACTIVE" } })
    : await prisma.shidbarDepot.findFirst({ where: { kind: "BAY", parentId: warehouse.id, name: input.bayName?.trim(), status: "ACTIVE" } });
  if (!bay) throw Errors.validation({ bay: ["انبارک مربوط به این انبار نیست"] });
  return { warehouseName: warehouse.name, bayName: bay.name };
}

export async function listShidbarDepots(account: { role: string }) {
  await ensureDefaultDepot();
  return prisma.shidbarDepot.findMany({
    where: account.role === "ADMIN" ? {} : { status: "ACTIVE" },
    orderBy: [{ kind: "asc" }, { name: "asc" }],
  });
}

export async function createShidbarDepot(
  account: { role: string },
  input: { name?: string; kind?: string; parentId?: string; city?: string; address?: string; phone?: string },
) {
  requireAdmin(account);
  const name = input.name?.trim() ?? "";
  if (name.length < 2) throw Errors.validation({ name: ["نام انبار را بنویسید"] });
  const kind = input.kind === "BAY" ? "BAY" : "WAREHOUSE";
  let parentId: string | null = null;
  if (kind === "BAY") {
    if (!input.parentId) throw Errors.validation({ parent: ["انبارک باید زیر یک انبار باشد"] });
    const parent = await prisma.shidbarDepot.findFirst({ where: { id: input.parentId, kind: "WAREHOUSE", status: "ACTIVE" } });
    if (!parent) throw Errors.validation({ parent: ["انبار مادر پیدا نشد"] });
    parentId = parent.id;
  }
  const duplicate = await prisma.shidbarDepot.findFirst({ where: { name, parentId } });
  if (duplicate) throw Errors.conflict("این نام قبلاً ثبت شده است");
  return prisma.shidbarDepot.create({
    data: { name, kind, parentId, city: input.city?.trim() || "", address: input.address?.trim() || "", phone: input.phone?.trim() || "" },
  });
}

export async function updateShidbarDepot(account: { role: string }, id: string, input: { status?: string; name?: string; city?: string; address?: string; phone?: string }) {
  requireAdmin(account);
  const row = await prisma.shidbarDepot.findUnique({ where: { id } });
  if (!row) throw Errors.notFound("انبار پیدا نشد");
  return prisma.shidbarDepot.update({
    where: { id },
    data: {
      name: input.name?.trim() || undefined,
      city: input.city?.trim(),
      address: input.address?.trim(),
      phone: input.phone?.trim(),
      status: input.status === "SUSPENDED" || input.status === "ACTIVE" ? input.status : undefined,
    },
  });
}

export async function createShidbarLoad(account: { id: string; role: string }, input: LoadInput) {
  if (account.role !== "SUPPLIER") throw Errors.forbidden("ثبت بار فقط برای تأمین‌کننده است");
  const placed = await placeLoad(input);
  const clean = cleanLoad({ ...input, warehouseName: placed.warehouseName, bayName: placed.bayName });
  const serial = await nextSerial("SB");
  const created = await prisma.shidbarLoad.create({
    data: {
      number: serial.code,
      bijakNumber: `BJ-${serial.year}-${String(serial.count + 1).padStart(6, "0")}`,
      supplierId: account.id,
      invoiceNumber: clean.invoiceNumber,
      brandName: clean.brandName,
      storeName: clean.storeName,
      cargoType: clean.cargoType,
      cartonCount: clean.cartonCount,
      cargoAmount: clean.cargoAmount,
      province: clean.province,
      county: clean.county,
      city: clean.city,
      warehouseName: clean.warehouseName || "شورآباد",
      bayName: clean.bayName || "",
      receiverName: clean.receiverName || "",
      receiverPhone: clean.receiverPhone || "",
      address: clean.address || "",
      deliveryTime: clean.deliveryTime || "",
      shippingCost: clean.shippingCost || 0,
      receivedAt: clean.receivedAt ? atNoon(clean.receivedAt) : null,
      promisedDeliveryAt: clean.promisedDeliveryAt ? atNoon(clean.promisedDeliveryAt) : null,
      shipAt: atNoon(clean.shipAt),
      notes: clean.notes,
      status: "REGISTERED",
    },
    include: loadInclude,
  });
  return mapLoad(created);
}

export async function listShidbarLoads(account: { id: string; role: string }, view = "all") {
  const scope = account.role === "ADMIN" ? {} : { supplierId: account.id };
  const filter = VIEWS[view];
  const where =
    filter === "invoices"
      ? { ...scope, invoiceIssuedNumber: { not: null } }
      : filter
        ? { ...scope, status: { in: filter } }
        : scope;
  const rows = await prisma.shidbarLoad.findMany({ where, include: loadInclude, orderBy: { createdAt: "desc" }, take: 300 });
  return rows.map(mapLoad);
}

export async function getShidbarLoad(account: { id: string; role: string }, id: string) {
  const row = await prisma.shidbarLoad.findFirst({
    where: { id, ...(account.role === "ADMIN" ? {} : { supplierId: account.id }) },
    include: loadInclude,
  });
  if (!row) throw Errors.notFound();
  let group: ReturnType<typeof mapLoad>[] = [];
  if (row.assignmentNumber) {
    const siblings = await prisma.shidbarLoad.findMany({
      where: { assignmentNumber: row.assignmentNumber },
      include: loadInclude,
      orderBy: { createdAt: "asc" },
    });
    group = siblings.map(mapLoad);
  }
  return { ...mapLoad(row), group };
}

export async function receiveShidbarLoads(account: { role: string }, ids: string[]) {
  requireAdmin(account);
  const rows = await loadsByIds(ids);
  if (rows.some((row) => row.status !== "REGISTERED")) throw Errors.conflict("فقط بار ثبت‌شده را می‌توان در انبار تحویل گرفت");
  const now = new Date();
  await prisma.shidbarLoad.updateMany({
    where: { id: { in: ids } },
    data: { status: "IN_WAREHOUSE", warehouseReceivedAt: now },
  });
  return { updated: ids.length };
}

export async function assignShidbarLoads(account: { role: string }, input: AssignInput) {
  requireAdmin(account);
  if (!input.driverName?.trim() || !input.vehiclePlate?.trim() || !input.vehicleType?.trim()) {
    throw Errors.validation({ driver: ["نام راننده، نوع ماشین و پلاک لازم است"] });
  }
  const rows = await loadsByIds(input.ids);
  if (rows.some((row) => row.status !== "IN_WAREHOUSE")) throw Errors.conflict("اول باید بار در انبار تحویل گرفته شده باشد");
  const assignmentNumber = actionCode("AS");
  const dispatch = paperOf(input);
  await prisma.shidbarLoad.updateMany({
    where: { id: { in: input.ids } },
    data: {
      status: "ASSIGNED",
      driverName: input.driverName.trim(),
      driverPhone: input.driverPhone?.trim() || "",
      vehiclePlate: input.vehiclePlate.trim(),
      vehicleType: input.vehicleType.trim(),
      assignmentNumber,
      dispatch,
    },
  });
  return { assignmentNumber };
}

export async function departShidbarLoads(account: { role: string }, ids: string[]) {
  requireAdmin(account);
  const rows = await loadsByIds(ids);
  if (rows.some((row) => row.status !== "ASSIGNED")) throw Errors.conflict("اول راننده و ماشین را برای بار ثبت کنید");
  const supplierIds = new Set(rows.map((row) => row.supplierId));
  if (supplierIds.size !== 1) throw Errors.conflict("رسید خروج فقط برای بارهای یک تأمین‌کننده صادر می‌شود");
  const exitReceiptNumber = actionCode("EX");
  const contractType = rows[0]?.supplier.contractType || "پخش مویرگی";
  await prisma.shidbarLoad.updateMany({
    where: { id: { in: ids } },
    data: { status: "IN_TRANSIT", exitReceiptNumber, contractType, departedAt: new Date() },
  });
  return { exitReceiptNumber, contractType };
}

export async function uploadShidbarReceipt(
  account: { role: string },
  id: string,
  input: { fileName: string; fileBase64: string },
) {
  requireAdmin(account);
  const row = await prisma.shidbarLoad.findUnique({ where: { id } });
  if (!row) throw Errors.notFound();
  if (row.status !== "IN_TRANSIT") throw Errors.conflict("رسید تحویل برای باری است که به سمت مقصد رفته");
  const safeName = path.basename(input.fileName || "receipt").replace(/[^\w.\-\u0600-\u06FF]/g, "_");
  const buffer = Buffer.from(input.fileBase64, "base64");
  if (!buffer.length || buffer.length > 8_000_000) throw Errors.validation({ file: ["فایل رسید خالی است یا بزرگ‌تر از ۸ مگابایت است"] });
  const dir = path.join(config.storageLocalPath, "shidbar");
  await mkdir(dir, { recursive: true });
  const stored = path.join(dir, `${id}-${safeName}`);
  await writeFile(stored, buffer);
  await prisma.shidbarLoad.update({
    where: { id },
    data: {
      status: "DELIVERED",
      deliveryReceiptName: safeName,
      deliveryReceiptPath: stored,
      arrivedAt: new Date(),
    },
  });
  return { updated: true };
}

export async function readShidbarReceipt(account: { id: string; role: string }, id: string) {
  const row = await prisma.shidbarLoad.findFirst({
    where: { id, ...(account.role === "ADMIN" ? {} : { supplierId: account.id }) },
  });
  if (!row?.deliveryReceiptPath) throw Errors.notFound("رسید تحویل هنوز بارگذاری نشده");
  const bytes = await readFile(row.deliveryReceiptPath);
  return { name: row.deliveryReceiptName || "receipt", bytes };
}

export async function issueShidbarInvoice(account: { role: string }, id: string, amount?: number) {
  requireAdmin(account);
  const row = await prisma.shidbarLoad.findUnique({ where: { id } });
  if (!row) throw Errors.notFound();
  if (row.invoiceIssuedNumber) throw Errors.conflict("برای این بار صورت‌حساب صادر شده است");
  const invoiceIssuedNumber = actionCode("SI");
  const updated = await prisma.shidbarLoad.update({
    where: { id },
    data: {
      invoiceIssuedNumber,
      invoiceIssuedAmount: amount && amount > 0 ? amount : row.cargoAmount,
      invoiceIssuedAt: new Date(),
    },
    include: loadInclude,
  });
  return mapLoad(updated);
}

export async function shidbarWorkbook(account: { id: string; role: string }, template = false) {
  const rows = template ? [] : await listShidbarLoads(account, "all");
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("بارها");
  sheet.addRow(COLUMNS.map((column) => column[1]));
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) {
    sheet.addRow([
      row.invoiceNumber,
      row.brandName,
      row.storeName,
      row.cargoType,
      row.cartonCount,
      row.cargoAmount,
      row.province,
      row.county ?? "",
      row.city,
      row.warehouseName,
      row.bayName,
      row.receivedAt ? row.receivedAt.slice(0, 10) : "",
      row.promisedDeliveryAt ? row.promisedDeliveryAt.slice(0, 10) : "",
      row.shipAt.slice(0, 10),
      row.notes ?? "",
      row.receiverName,
      row.receiverPhone,
      row.address,
      row.deliveryTime,
      row.shippingCost,
    ]);
  }
  const buffer = Buffer.from(await book.xlsx.writeBuffer());
  return { filename: template ? "shidbar-template.xlsx" : "shidbar-loads.xlsx", base64: buffer.toString("base64") };
}

export async function importShidbarWorkbook(account: { id: string; role: string }, fileBase64: string) {
  if (account.role !== "SUPPLIER") throw Errors.forbidden("درون‌ریزی فقط برای تأمین‌کننده است");
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(Buffer.from(fileBase64, "base64") as unknown as ExcelJS.Buffer);
  const sheet = book.worksheets[0];
  if (!sheet) throw Errors.validation({ file: ["فایل اکسل برگه‌ای ندارد"] });
  const header = sheet.getRow(1).values as unknown[];
  const index = new Map<string, number>();
  header.forEach((cell, position) => {
    const label = String(cell ?? "").trim();
    const column = COLUMNS.find((item) => item[1] === label || item[0] === label);
    if (column) index.set(column[0], position);
  });
  if (!index.has("invoiceNumber") || !index.has("shipAt")) {
    throw Errors.validation({ file: ["ردیف اول باید عنوان ستون‌های فرم ثبت بار باشد"] });
  }
  const created = [];
  const errors: string[] = [];
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    const value = (key: string) => {
      const position = index.get(key);
      return position ? row.getCell(position).value : undefined;
    };
    const text = (key: string) => {
      const cell = value(key);
      if (cell && typeof cell === "object" && "text" in cell) return String(cell.text ?? "");
      return cell == null ? "" : String(cell);
    };
    if (!text("invoiceNumber") && !text("brandName") && !text("city")) continue;
    try {
      created.push(
        await createShidbarLoad(account, {
          invoiceNumber: text("invoiceNumber"),
          brandName: text("brandName"),
          storeName: text("storeName"),
          cargoType: text("cargoType"),
          cartonCount: asNumber(value("cartonCount")),
          cargoAmount: asNumber(value("cargoAmount")),
          province: text("province"),
          county: text("county"),
          city: text("city"),
          warehouseName: text("warehouseName"),
          bayName: text("bayName"),
          receivedAt: asDate(value("receivedAt")),
          promisedDeliveryAt: asDate(value("promisedDeliveryAt")),
          shipAt: asDate(value("shipAt")),
          notes: text("notes"),
          receiverName: text("receiverName"),
          receiverPhone: text("receiverPhone"),
          address: text("address"),
          deliveryTime: text("deliveryTime"),
          shippingCost: asNumber(value("shippingCost")) || 0,
        }),
      );
    } catch (error) {
      errors.push(`ردیف ${rowNumber}: ${error instanceof Error ? error.message : "نامعتبر"}`);
    }
  }
  return { created: created.length, errors };
}

const PERIODS = ["day", "week", "month", "quarter", "year"] as const;

export async function shidbarReports(account: { id: string; role: string }, period = "month") {
  const selected = PERIODS.includes(period as (typeof PERIODS)[number]) ? period : "month";
  const rows = await listShidbarLoads(account, "all");
  const picked = rows.filter((row) => inJalaliPeriod(new Date(row.shipAt), selected));
  const byStatus: Record<string, number> = {};
  const byCity: Record<string, number> = {};
  const byCargo: Record<string, number> = {};
  const byWarehouse: Record<string, number> = {};
  let amount = 0;
  let cartons = 0;
  let shipping = 0;
  for (const row of picked) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    byCity[row.city] = (byCity[row.city] ?? 0) + row.cartonCount;
    byCargo[row.cargoType] = (byCargo[row.cargoType] ?? 0) + row.cartonCount;
    const place = row.bayName ? `${row.warehouseName} / ${row.bayName}` : row.warehouseName;
    byWarehouse[place] = (byWarehouse[place] ?? 0) + row.cartonCount;
    amount += row.cargoAmount;
    cartons += row.cartonCount;
    shipping += row.shippingCost;
  }
  const now = toJalali(new Date());
  const labels: Record<string, string> = {
    day: "امروز",
    week: "هفت روز اخیر",
    month: JALALI_MONTHS[now.jm - 1] ?? "این ماه",
    quarter: `فصل ${Math.ceil(now.jm / 3)}`,
    year: String(now.jy),
  };
  return { period: selected, label: labels[selected] ?? selected, total: picked.length, amount, cartons, shipping, byStatus, byCity, byCargo, byWarehouse };
}

function statementView(row: {
  id: string;
  number: string;
  periodLabel: string;
  year: number;
  month: number;
  half: number;
  status: string;
  shippingTotal: { toString(): string };
  paidAmount: { toString(): string };
  note: string;
  issuedAt: Date;
  supplier: { id: string; companyName: string; displayName: string };
}) {
  const shippingTotal = Number(row.shippingTotal);
  const paidAmount = Number(row.paidAmount);
  return {
    id: row.id,
    number: row.number,
    periodLabel: row.periodLabel,
    year: row.year,
    month: row.month,
    half: row.half,
    status: row.status,
    shippingTotal,
    paidAmount,
    balance: shippingTotal - paidAmount,
    note: row.note,
    issuedAt: row.issuedAt.toISOString(),
    supplier: row.supplier,
  };
}

const statementInclude = { supplier: { select: { id: true, companyName: true, displayName: true } } } as const;

export async function listShidbarStatements(account: { id: string; role: string }) {
  const rows = await prisma.shidbarStatement.findMany({
    where: account.role === "ADMIN" ? {} : { supplierId: account.id },
    include: statementInclude,
    orderBy: { issuedAt: "desc" },
    take: 100,
  });
  return rows.map(statementView);
}

export async function getShidbarStatement(account: { id: string; role: string }, id: string) {
  const row = await prisma.shidbarStatement.findFirst({
    where: { id, ...(account.role === "ADMIN" ? {} : { supplierId: account.id }) },
    include: statementInclude,
  });
  if (!row) throw Errors.notFound("صورت‌حساب پیدا نشد");
  const loads = await prisma.shidbarLoad.findMany({ where: { statementId: id }, include: loadInclude, orderBy: { shipAt: "asc" } });
  return { ...statementView(row), loads: loads.map(mapLoad) };
}

export async function issueShidbarStatement(
  account: { role: string },
  input: { supplierId?: string; year?: number; month?: number; half?: number; note?: string },
) {
  requireAdmin(account);
  const year = Number(input.year);
  const month = Number(input.month);
  const half = Number(input.half) === 2 ? 2 : 1;
  if (!input.supplierId || !(year > 1300) || month < 1 || month > 12) {
    throw Errors.validation({ form: ["تأمین‌کننده، سال و ماه شمسی لازم است"] });
  }
  const supplier = await prisma.shidbarAccount.findFirst({ where: { id: input.supplierId, role: "SUPPLIER" } });
  if (!supplier) throw Errors.notFound("تأمین‌کننده پیدا نشد");
  const candidates = await prisma.shidbarLoad.findMany({ where: { supplierId: supplier.id, statementId: null } });
  const picked = candidates.filter((row) => inJalaliHalf(row.shipAt, year, month, half));
  if (!picked.length) throw Errors.conflict("در این نیمه باری بدون صورت‌حساب نیست");
  const shippingTotal = picked.reduce((sum, row) => sum + Number(row.shippingCost), 0);
  const periodLabel = `صورتحساب ${half === 1 ? "نیمه اول" : "نیمه دوم"} ${JALALI_MONTHS[month - 1]} ${toFaDigits(year)}`;
  const number = actionCode("ST");
  const statement = await prisma.shidbarStatement.create({
    data: {
      number,
      supplierId: supplier.id,
      periodLabel,
      year,
      month,
      half,
      shippingTotal,
      note: input.note?.trim() || "",
    },
  });
  for (const row of picked) {
    await prisma.shidbarLoad.update({
      where: { id: row.id },
      data: {
        statementId: statement.id,
        invoiceIssuedNumber: number,
        invoiceIssuedAmount: Number(row.shippingCost),
        invoiceIssuedAt: new Date(),
      },
    });
  }
  return getShidbarStatement({ id: supplier.id, role: "ADMIN" }, statement.id);
}

export async function payShidbarStatement(account: { role: string }, id: string, input: { paidAmount?: number; note?: string }) {
  requireAdmin(account);
  const row = await prisma.shidbarStatement.findUnique({ where: { id } });
  if (!row) throw Errors.notFound("صورت‌حساب پیدا نشد");
  const paidAmount = Math.max(0, asNumber(input.paidAmount) || 0);
  const updated = await prisma.shidbarStatement.update({
    where: { id },
    data: {
      paidAmount,
      status: paidAmount >= Number(row.shippingTotal) ? "PAID" : "ISSUED",
      note: input.note?.trim() || row.note,
    },
    include: statementInclude,
  });
  return statementView(updated);
}

export async function listShidbarSavings(account: { id: string; role: string }) {
  const rows = await prisma.shidbarSaving.findMany({
    where: account.role === "ADMIN" ? {} : { supplierId: account.id },
    include: { supplier: { select: { id: true, companyName: true, displayName: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((row) => ({
    id: row.id,
    number: row.number,
    periodLabel: row.periodLabel,
    amount: Number(row.amount),
    paidAmount: Number(row.paidAmount),
    balance: Number(row.paidAmount) - Number(row.amount),
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    supplier: row.supplier,
  }));
}

export async function createShidbarSaving(
  account: { role: string },
  input: { supplierId?: string; periodLabel?: string; amount?: number; paidAmount?: number; note?: string },
) {
  requireAdmin(account);
  if (!input.supplierId || !input.periodLabel?.trim()) throw Errors.validation({ form: ["تأمین‌کننده و دوره لازم است"] });
  const created = await prisma.shidbarSaving.create({
    data: {
      number: actionCode("SV"),
      supplierId: input.supplierId,
      periodLabel: input.periodLabel.trim(),
      amount: Math.max(0, asNumber(input.amount) || 0),
      paidAmount: Math.max(0, asNumber(input.paidAmount) || 0),
      note: input.note?.trim() || "",
    },
    include: { supplier: { select: { id: true, companyName: true, displayName: true } } },
  });
  return {
    id: created.id,
    number: created.number,
    periodLabel: created.periodLabel,
    amount: Number(created.amount),
    paidAmount: Number(created.paidAmount),
    balance: Number(created.paidAmount) - Number(created.amount),
    note: created.note,
    supplier: created.supplier,
  };
}

export async function createShidbarInquiry(input: { name: string; phone: string; company?: string; email?: string; message: string }) {
  if (!input.name.trim() || !input.phone.trim() || !input.message.trim()) {
    throw Errors.validation({ form: ["نام، تلفن و متن درخواست لازم است"] });
  }
  return prisma.shidbarInquiry.create({
    data: {
      name: input.name.trim(),
      phone: input.phone.trim(),
      company: input.company?.trim() || "",
      email: input.email?.trim() || "",
      message: input.message.trim(),
    },
  });
}

export async function listShidbarInquiries(account: { role: string }) {
  requireAdmin(account);
  return prisma.shidbarInquiry.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
}
