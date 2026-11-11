import Link from "next/link";

import { StatusBadge } from "@/components/StatusBadge";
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
      <div className="rounded-lg border border-rose-300 bg-white p-5">
        <h1 className="text-xl font-semibold text-stone-900">Список заказов</h1>
        <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{result.error}</p>
        <p className="mt-3 text-sm text-stone-600">
          Проверьте, что MCP-сервер запущен и переменные MCP_URL и MCP_TOKEN заданы в .env.local.
        </p>
      </div>
    );
  }

  const orders = result.data.orders.filter((order) => status === "all" || order.status === status);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-xl font-semibold text-stone-900">Заказы мастерской</h1>
        <Link href="/orders/new" className="rounded-md bg-stone-900 px-3 py-1.5 text-sm text-white hover:bg-stone-700">
          Принять заказ
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 text-sm">
        {FILTERS.map((item) => (
          <Link
            key={item}
            href={item === "all" ? "/orders" : `/orders?status=${item}`}
            className={`rounded-full border px-3 py-1 ${
              status === item
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {item === "all" ? "Все" : statusLabel(item)}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <p className="rounded-lg border border-stone-300 bg-white p-4 text-sm text-stone-600">
          Заказов с таким статусом нет. Выберите «Все» или примите новый заказ.
        </p>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                href={`/orders/${order.number}`}
                className="block rounded-lg border border-stone-300 bg-white p-4 hover:border-stone-500"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm text-stone-500">{order.number}</span>
                    <StatusBadge status={order.status} />
                    {order.priority === "urgent" ? (
                      <span className="rounded-full border border-orange-300 bg-orange-50 px-2 py-0.5 text-xs text-orange-800">
                        срочный
                      </span>
                    ) : null}
                  </div>
                  <span className="text-sm font-medium text-stone-900">{formatMoney(order.total_rub)}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-stone-900">{order.device}</p>
                <p className="text-sm text-stone-600">{order.client_name} · {order.client_phone}</p>
                <p className="mt-1 text-xs text-stone-500">
                  Плановая готовность: {formatMoment(order.promised_at)}
                  {order.master_id ? ` · мастер №${order.master_id}` : " · мастер не назначен"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
