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

const STATUS_COLORS: Record<string, string> = {
  accepted: "#a8a29e",
  diagnostics: "#0ea5e9",
  waiting_parts: "#f59e0b",
  repair: "#6366f1",
  ready: "#10b981",
  issued: "#78716c",
  cancelled: "#f43f5e",
};

export default async function HomePage() {
  const [orders, model] = await Promise.all([getOrders(), modelStatus()]);

  const counts = new Map<string, number>();
  if (orders.ok) {
    for (const order of orders.data.orders) {
      counts.set(order.status, (counts.get(order.status) ?? 0) + 1);
    }
  }
  const total = orders.ok ? orders.data.count : 0;
  const openCount = orders.ok
    ? orders.data.orders.filter((order) => !["issued", "cancelled"].includes(order.status)).length
    : 0;
  const readyCount = counts.get("ready") ?? 0;
  const urgentCount = orders.ok
    ? orders.data.orders.filter((order) => order.priority === "urgent" && !["issued", "cancelled"].includes(order.status))
        .length
    : 0;
  const revenue = orders.ok
    ? orders.data.orders
        .filter((order) => order.status === "issued")
        .reduce((sum, order) => sum + order.paid_rub, 0)
    : 0;

  const kpis = [
    { label: "Всего заказов", value: String(total), hint: "в базе мастерской" },
    { label: "В работе", value: String(openCount), hint: "не выданы и не отменены" },
    { label: "Готовы к выдаче", value: String(readyCount), hint: "ждут клиента" },
    { label: "Выручка", value: formatMoney(revenue), hint: "по выданным заказам" },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Панель управления</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-[28px]">
            Мастерская сегодня
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted">
            Заказы, загрузка мастеров и выручка. Данные читаются из MCP-сервера напрямую — модель
            для панели не нужна.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`badge ${
              orders.ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <span className="badge-dot" aria-hidden="true" />
            MCP {orders.ok ? "подключён" : "недоступен"}
          </span>
          <span
            className={`badge ${
              model.online
                ? "border-sky-200 bg-sky-50 text-sky-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <span className="badge-dot" aria-hidden="true" />
            {model.provider} · {model.online ? "доступна" : "недоступна"}
          </span>
          {urgentCount > 0 ? (
            <span className="badge border-orange-200 bg-orange-50 text-orange-800">
              срочных: {urgentCount}
            </span>
          ) : null}
        </div>
      </section>

      {!orders.ok ? (
        <div className="alert alert-error">
          {orders.error}
          {"\n"}Запустите сервер: python mcp-server/server.py (порт 8000).
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="card p-4">
            <p className="text-xs font-medium text-muted">{kpi.label}</p>
            <p className="stat-value mt-1.5 text-2xl font-semibold text-ink">{kpi.value}</p>
            <p className="mt-1 text-xs text-muted">{kpi.hint}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <section className="card p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-ink">Заказы по статусам</h2>
            <span className="text-xs text-muted">
              всего {total}, открытых {openCount}
            </span>
          </div>

          <div className="meter mt-4">
            {ORDER_OF_STATUS.map((status) => {
              const count = counts.get(status) ?? 0;
              if (!count || !total) return null;
              return (
                <span
                  key={status}
                  className="meter-segment"
                  style={{ width: `${(count / total) * 100}%`, backgroundColor: STATUS_COLORS[status] }}
                  title={`${statusLabel(status)}: ${count}`}
                />
              );
            })}
          </div>

          <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ORDER_OF_STATUS.map((status) => (
              <li key={status} className="flex items-center justify-between gap-2 rounded-lg bg-paper/70 px-2.5 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-xs text-muted">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_COLORS[status] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{statusLabel(status)}</span>
                </span>
                <span className="text-xs font-semibold text-ink">{counts.get(status) ?? 0}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Быстрые действия</h2>
            <div className="mt-3 flex flex-col gap-2">
              <Link href="/orders/new" className="btn btn-primary justify-start">
                Принять заказ
              </Link>
              <Link href="/orders?status=ready" className="btn btn-ghost justify-start">
                Готовые к выдаче
              </Link>
              <Link href="/chat" className="btn btn-ghost justify-start">
                Спросить ассистента
              </Link>
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-semibold text-ink">Модель</h2>
            <p className="mt-2 text-sm text-ink">
              {model.provider} · <code className="tool-code">{model.model}</code>
            </p>
            <p className={`mt-1 text-xs ${model.online ? "text-emerald-700" : "text-amber-700"}`}>
              {model.online ? "Доступна" : "Недоступна"} — {model.hint}
            </p>
            <p className="mt-2 text-xs text-muted">
              Проверка: <code className="tool-code">web\check-model.cmd</code>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
