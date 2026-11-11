import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";

import { DOMAIN_SUMMARY } from "@/lib/prompt";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Мастерская — панель и ассистент",
  description: DOMAIN_SUMMARY,
};

const links = [
  { href: "/", label: "Главная" },
  { href: "/orders", label: "Заказы" },
  { href: "/orders/new", label: "Новый заказ" },
  { href: "/reference", label: "Справочник" },
  { href: "/chat", label: "Чат" },
] as const;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="border-b border-stone-300 bg-white">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href="/" className="text-base font-semibold text-stone-900">
              Мастерская по ремонту техники
            </Link>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-stone-600">
              {links.map((link) => (
                <Link key={link.href} href={link.href} className="hover:text-stone-900 hover:underline">
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
        <footer className="border-t border-stone-300 bg-white px-4 py-3 text-xs text-stone-500">
          <div className="mx-auto max-w-5xl">
            Учебный проект: Next.js + MCP-сервер на Python. Данные мастерской хранятся в SQLite.
          </div>
        </footer>
      </body>
    </html>
  );
}
