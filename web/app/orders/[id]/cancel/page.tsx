import Link from "next/link";

import { CancelForm } from "@/components/CancelForm";
import { formatMoney } from "@/lib/format";
import { getOrderCard, statusLabel } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function CancelOrderPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const card = await getOrderCard(id);

  if (!card.ok) {
    return (
      <div className="rounded-lg border border-rose-300 bg-white p-5">
        <h1 className="text-xl font-semibold">Отмена заказа</h1>
        <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{card.error}</p>
        <Link href="/orders" className="mt-3 inline-block text-sm underline">
          К списку заказов
        </Link>
      </div>
    );
  }

  const { order, service } = card.data;
  const closed = order.status === "issued" || order.status === "cancelled";

  return (
    <div className="space-y-4">
      <Link href={`/orders/${order.number}`} className="text-sm text-stone-600 underline hover:text-stone-900">
        ← К заказу {order.number}
      </Link>

      <section className="rounded-lg border border-rose-300 bg-white p-5">
        <h1 className="text-xl font-semibold text-rose-900">Отмена заказа {order.number}</h1>
        <p className="mt-2 text-sm text-stone-700">
          {order.device} · {order.client_name} · {service.title} · {formatMoney(order.total_rub)}
        </p>
        <p className="mt-1 text-sm text-stone-600">Текущий статус: {statusLabel(order.status)}.</p>

        <div className="mt-4">
          {closed ? (
            <p className="rounded-md border border-stone-300 bg-stone-50 px-3 py-2 text-sm text-stone-700">
              Заказ уже в конечном статусе, отменять нечего.
            </p>
          ) : (
            <CancelForm orderNumber={order.number} device={order.device} />
          )}
        </div>
      </section>
    </div>
  );
}
