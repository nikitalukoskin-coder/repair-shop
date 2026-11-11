"use client";

import Link from "next/link";

export default function OrdersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-4">
      <p className="eyebrow">Заказы</p>
      <div className="card p-6">
        <h1 className="text-xl font-semibold tracking-tight text-ink">Заказы недоступны</h1>
        <p className="mt-2 text-sm text-muted">
          Панель не смогла прочитать данные мастерской. Проверьте, что MCP-сервер запущен на
          порту 8000, а MCP_URL и MCP_TOKEN заданы в web/.env.local.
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
