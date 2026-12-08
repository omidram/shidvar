import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { APP_VERSION } from "@/lib/version";
import "./globals.css";

const vazir = localFont({
  src: "../fonts/Vazirmatn-Variable.woff2",
  variable: "--font-vazir",
  display: "swap",
  weight: "100 900",
  adjustFontFallback: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "shidro | تأمین و حمل سازمانی",
  description: "سامانه تأمین عمده، تطبیق تأمین‌کننده و حمل بار برای فروشگاه‌های زنجیره‌ای",
  icons: { icon: "/shidro-logo.png", apple: "/shidro-logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning className={`${vazir.variable} ${vazir.className}`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=localStorage.getItem("shidro_theme")==="dark";var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`,
          }}
        />
      </head>
      <body className={vazir.className}>
        <Providers>{children}</Providers>
        <p className="no-print pointer-events-none fixed inset-x-0 bottom-1 z-20 text-center text-[11px] font-semibold text-muted lg:bottom-2 lg:z-40">نسخه {APP_VERSION}</p>
      </body>
    </html>
  );
}
