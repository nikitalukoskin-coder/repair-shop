"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="card p-6">
        <p className="eyebrow">Ошибка</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">Страница не открылась</h1>
        <p className="mt-2 text-sm text-muted">
          Скорее всего, MCP-сервер не запущен или в .env.local не заданы MCP_URL и MCP_TOKEN.
          Панель показывает это сообщение вместо стандартной страницы ошибки Next.js.
        </p>
        <p className="mt-3 rounded-lg bg-paper px-3 py-2 font-mono text-xs text-muted">{error.message}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button type="button" onClick={reset} className="btn btn-primary">
            Повторить
          </button>
          <Link href="/" className="btn btn-ghost">
            На главную
          </Link>
        </div>
      </div>
    </div>
  );
}
