"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="rounded-lg border border-rose-300 bg-white p-5">
      <h1 className="text-xl font-semibold text-stone-900">Страница не открылась</h1>
      <p className="mt-2 text-sm text-stone-700">
        Скорее всего, MCP-сервер не запущен или в .env.local не заданы MCP_URL и MCP_TOKEN.
        Панель показывает это сообщение вместо стандартной страницы ошибки Next.js.
      </p>
      <p className="mt-2 rounded bg-stone-100 px-2 py-1 font-mono text-xs text-stone-600">
        {error.message}
      </p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-stone-900 px-3 py-1.5 text-white hover:bg-stone-700"
        >
          Повторить
        </button>
        <Link href="/" className="rounded-md border border-stone-300 px-3 py-1.5 hover:bg-stone-100">
          На главную
        </Link>
      </div>
    </div>
  );
}
