import Link from "next/link";

import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
import { formatMoment, formatMoney } from "@/lib/format";
import { getOrders, statusLabel } from "@/lib/panel";

export const dynamic = "force-dynamic";

const FILTERS = ["all", "accepted", "diagnostics", "waiting_parts", "repair", "ready", "issued", "cancelled"];

export default async function OrdersPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = await props.searchParams;
  const raw = searchParams.status;
  const status = typeof raw === "string" ? raw : "all";

  const result = await getOrders();
  if (!result.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Заказы</h1>
        <div className="alert alert-error">{result.error}</div>
        <p className="text-sm text-muted">
          Проверьте, что MCP-сервер запущен и переменные MCP_URL и MCP_TOKEN заданы в .env.local.
        </p>
      </div>
    );
  }

  const orders = result.data.orders.filter((order) => status === "all" || order.status === status);

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">Заказы</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Все заказы</h1>
          <p className="mt-1 text-sm text-muted">
            Показано {orders.length} из {result.data.count}. Источник — ресурс{" "}
            <code className="tool-code">repair://orders</code>.
          </p>
        </div>
        <Link href="/orders/new" className="btn btn-primary self-start">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" aria-hidden="true">
            <path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          Принять заказ
        </Link>
      </header>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <Link
            key={item}
            href={item === "all" ? "/orders" : `/orders?status=${item}`}
            className={`chip ${status === item ? "chip-active" : ""}`}
          >
            {item === "all" ? "Все" : statusLabel(item)}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper text-muted">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
              <path
                d="M4 7h16M4 12h16M4 17h10"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <p className="text-sm font-medium text-ink">Заказов с таким статусом нет</p>
            <p className="mt-1 text-sm text-muted">Выберите «Все» или примите новый заказ.</p>
          </div>
          <Link href="/orders/new" className="btn btn-primary btn-sm">
            Принять заказ
          </Link>
        </div>
      ) : (
        <ul className="space-y-2">
          {orders.map((order) => (
            <li key={order.id}>
              <Link href={`/orders/${order.number}`} className="card card-hover group block p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] tracking-tight text-muted">{order.number}</span>
                      <StatusBadge status={order.status} />
                      <PriorityBadge priority={order.priority} />
                    </div>
                    <p className="truncate text-[15px] font-medium text-ink group-hover:text-accent">
                      {order.device}
                    </p>
                    <p className="truncate text-sm text-muted">
                      {order.client_name} · {order.client_phone}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-4 border-t border-line pt-3 sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                    <span className="text-sm font-semibold tabular-nums text-ink">
                      {formatMoney(order.total_rub)}
                    </span>
                    <span className="text-xs text-muted">
                      {order.master_id ? `мастер №${order.master_id}` : "мастер не назначен"} · до{" "}
                      {formatMoment(order.promised_at)}
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
