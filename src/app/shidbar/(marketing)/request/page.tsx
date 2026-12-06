"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "@/lib/api";

export default function Page() {
  const [sending, setSending] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", company: "", email: "", message: "" });

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    try {
      await api("/shidbar/inquiries", { method: "POST", body: JSON.stringify(form) });
      toast.success("درخواست ثبت شد");
      setForm({ name: "", phone: "", company: "", email: "", message: "" });
    } catch (error) {
      toast.error(formatApiError(error, "ثبت درخواست انجام نشد"));
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-14">
      <h1 className="text-4xl font-black text-[#172033]">درخواست خدمات</h1>
      <p className="mt-4 leading-8 text-slate-600">نوع خدمت انبارش، پخش یا مدیریت لجستیک را بنویسید. مدیر شیدبار درخواست را در پنل می‌بیند.</p>
      <form className="mt-8 grid gap-3" onSubmit={(event) => void onSubmit(event)}>
        {[
          ["name", "نام"],
          ["phone", "تلفن"],
          ["company", "شرکت"],
          ["email", "ایمیل"],
        ].map(([key, label]) => (
          <label key={key} className="grid gap-1 text-sm font-bold">
            {label}
            <input
              className="rounded-xl border border-slate-300 px-3 py-2 font-normal"
              value={form[key as keyof typeof form]}
              onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
              required={key === "name" || key === "phone"}
            />
          </label>
        ))}
        <label className="grid gap-1 text-sm font-bold">
          شرح درخواست
          <textarea
            className="min-h-32 rounded-xl border border-slate-300 px-3 py-2 font-normal"
            value={form.message}
            onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
            required
          />
        </label>
        <button type="submit" disabled={sending} className="rounded-full bg-[#172033] px-4 py-3 font-bold text-[#f7f1e6]">
          {sending ? "در حال ارسال…" : "ثبت درخواست"}
        </button>
      </form>
    </main>
  );
}
