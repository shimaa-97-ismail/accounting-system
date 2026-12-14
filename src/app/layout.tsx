import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeInitScript } from "@/components/theme/ThemeInitScript";
import { SessionProvider } from "next-auth/react";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: "رِكاز المحاسبي — نظام إدارة الحسابات ",
  description:
    "نظام محاسبي سحابي متكامل للمؤسسات الأهلية والجمعيات",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl" data-theme="emerald" suppressHydrationWarning>
      <head>
        <ThemeInitScript />
      </head>
      <body className={`${cairo.variable} font-sans antialiased`} suppressHydrationWarning >
        <SessionProvider>
          <ThemeProvider>{children}</ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}