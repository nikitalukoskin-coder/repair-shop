import Link from "next/link";

import { formatMoney } from "@/lib/format";
import { modelStatus } from "@/lib/llm";
import { getOrders, statusLabel } from "@/lib/panel";

export const dynamic = "force-dynamic";

const ORDER_OF_STATUS = [
  "accepted",
  "diagnostics",
  "waiting_parts",
  "repair",
  "ready",
  "issued",
  "cancelled",
];

export default async function HomePage() {
  const [orders, model] = await Promise.all([getOrders(), modelStatus()]);

  const counts = new Map<string, number>();
  if (orders.ok) {
    for (const order of orders.data.orders) {
      counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    }
  }
  const openCount = orders.ok
    ? orders.data.orders.filter((order) => !["issued", "cancelled"].includes(order.status)).length
    : 0;
  const revenue = orders.ok
    ? orders.data.orders
        .filter((order) => order.status === "issued")
        .reduce((sum, order) => sum + order.paid_rub, 0)
    : 0;

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-2xl font-semibold text-stone-900">Панель мастерской</h1>
        <p className="mt-1 text-sm text-stone-600">
          Панель работает без языковой модели: она сама читает ресурсы и вызывает инструменты
          MCP-сервера. Чат с ассистентом — на отдельной странице.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-stone-300 bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
            MCP-сервер
          </h2>
          {orders.ok ? (
            <>
              <p className="mt-2 text-sm font-medium text-emerald-700">Подключён</p>
              <p className="mt-1 text-sm text-stone-600">
                Заказов в базе: {orders.data.count}. Открытых: {openCount}.
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm font-medium text-rose-700">Недоступен</p>
              <p className="mt-1 whitespace-pre-line text-sm text-stone-600">{orders.error}</p>
              <p className="mt-2 text-xs text-stone-500">
                Запустите сервер:{" "}
                <code className="rounded bg-stone-100 px-1">python mcp-server/server.py</code>.
              </p>
            </>
          )}
        </div>

        <div className="rounded-lg border border-stone-300 bg-white p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
            Языковая модель
          </h2>
          <p className="mt-2 text-sm text-stone-800">
            {model.provider}: <code className="rounded bg-stone-100 px-1">{model.model}</code>
          </p>
          <p className={`mt-1 text-sm font-medium ${model.online ? "text-emerald-700" : "text-amber-700"}`}>
            {model.online ? "Доступна" : "Недоступна"}
          </p>
          <p className="mt-1 text-sm text-stone-600">{model.hint}</p>
        </div>
      </section>

      {orders.ok ? (
        <section className="rounded-lg border border-stone-300 bg-white p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
              Заказы по статусам
            </h2>
            <p className="text-sm text-stone-600">
              Выручка по выданным: <span className="font-medium">{formatMoney(revenue)}</span>
            </p>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ORDER_OF_STATUS.map((status) => (
              <li key={status} className="flex items-center justify-between rounded border border-stone-200 px-3 py-2 text-sm">
                <span className="text-stone-700">{statusLabel(status)}</span>
                <span className="font-semibold text-stone-900">{counts.get(status) ?? 0}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link href="/orders" className="rounded-md bg-stone-900 px-3 py-1.5 text-white hover:bg-stone-700">
              Открыть заказы
            </Link>
            <Link href="/orders/new" className="rounded-md border border-stone-300 px-3 py-1.5 hover:bg-stone-100">
              Принять заказ
            </Link>
            <Link href="/chat" className="rounded-md border border-stone-300 px-3 py-1.5 hover:bg-stone-100">
              Чат-ассистент
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
