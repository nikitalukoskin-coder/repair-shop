import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";

import { Nav } from "@/components/Nav";
import { DOMAIN_SUMMARY } from "@/lib/prompt";

import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "cyrillic"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Мастерская — панель и ассистент",
  description: DOMAIN_SUMMARY,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-30 border-b border-line/80 bg-paper/85 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
            <Link href="/" className="group flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-accent to-[#0b4f4a] text-white shadow-sm transition-transform group-hover:-rotate-6">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
                  <path
                    d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9l-5 5a1.5 1.5 0 0 0 2.1 2.1l5-5a4.5 4.5 0 0 0 5.9-5.9l-2.6 2.6-2.1-2.1 2.6-2.6Z"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-semibold tracking-tight text-ink">Мастерская</span>
                <span className="text-[11px] text-muted">ремонт техники · ИП Шарапов А.Е.</span>
              </span>
            </Link>
            <Nav />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7">{children}</main>

        <footer className="mt-8 border-t border-line bg-surface/70">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-4 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
            <span>Next.js 16 · MCP-сервер на Python · SQLite</span>
            <span>Панель работает без модели, ассистент — через MCP</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
