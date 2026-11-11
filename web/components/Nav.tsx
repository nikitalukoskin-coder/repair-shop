"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Главная" },
  { href: "/orders", label: "Заказы" },
  { href: "/orders/new", label: "Новый заказ" },
  { href: "/reference", label: "Справочник" },
  { href: "/chat", label: "Чат" },
] as const;

export function Nav() {
  const pathname = usePathname() ?? "/";

  const active = LINKS.filter(
    (link) => pathname === link.href || (link.href !== "/" && pathname.startsWith(`${link.href}/`)),
  ).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className="flex items-center gap-1 overflow-x-auto" aria-label="Разделы">
      {LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={active === link.href ? "page" : undefined}
          className={`nav-link ${active === link.href ? "nav-link-active" : ""}`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
