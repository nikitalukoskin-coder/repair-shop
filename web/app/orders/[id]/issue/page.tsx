import Link from "next/link";

import { IssueForm } from "@/components/IssueForm";
import { StatusBadge } from "@/components/StatusBadge";
import { formatMoney } from "@/lib/format";
import { getOrderCard } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function IssueOrderPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const card = await getOrderCard(id);

  if (!card.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Выдача заказа</h1>
        <div className="alert alert-error">{card.error}</div>
        <Link href="/orders" className="btn btn-ghost btn-sm">
          К списку заказов
        </Link>
      </div>
    );
  }

  const { order, service } = card.data;

  return (
    <div className="space-y-5">
      <nav className="flex items-center gap-2 text-xs text-muted">
        <Link href="/orders" className="hover:text-ink">
          Заказы
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/orders/${order.number}`} className="font-mono hover:text-ink">
          {order.number}
        </Link>
        <span aria-hidden="true">/</span>
        <span>Выдача</span>
      </nav>

      <section className="card overflow-hidden">
        <div className="border-b border-amber-200 bg-amber-50/70 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={order.status} />
            <span className="badge border-amber-200 bg-white text-amber-900">необратимая операция</span>
          </div>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-amber-950">
            Выдать заказ {order.number}
          </h1>
          <p className="mt-1 text-sm text-amber-950/80">
            {order.device} · {order.client_name} · {service.title} · {formatMoney(order.total_rub)}
          </p>
        </div>

        <div className="p-5">
          {order.status === "ready" ? (
            <IssueForm orderNumber={order.number} device={order.device} totalRub={order.total_rub} />
          ) : (
            <p className="alert alert-warn">
              Выдать можно только заказ со статусом «Готов к выдаче». Текущий статус: {order.status}.
            </p>
          )}
          <Link href={`/orders/${order.number}`} className="mt-4 inline-block text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
            Вернуться к карточке заказа
          </Link>
        </div>
      </section>
    </div>
  );
}
