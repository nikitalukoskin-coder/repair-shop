import Link from "next/link";
import { notFound } from "next/navigation";

import { OrderActions } from "@/components/OrderActions";
import { StatusBadge } from "@/components/StatusBadge";
import { formatMoment, formatMoney } from "@/lib/format";
import { getMasters, getOrderCard } from "@/lib/panel";

export const dynamic = "force-dynamic";

const EVENT_LABELS: Record<string, string> = {
  created: "Заказ принят",
  status: "Смена статуса",
  master_assigned: "Назначен мастер",
  issued: "Заказ выдан",
  cancelled: "Заказ отменён",
};

export default async function OrderPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const card = await getOrderCard(id);

  if (!card.ok) {
    if (/нет|not found/i.test(card.error)) notFound();
    return (
      <div className="rounded-lg border border-rose-300 bg-white p-5">
        <h1 className="text-xl font-semibold">Карточка заказа</h1>
        <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{card.error}</p>
        <Link href="/orders" className="mt-3 inline-block text-sm underline">
          К списку заказов
        </Link>
      </div>
    );
  }

  const { order, service, master, events } = card.data;
  const masters = await getMasters();
  const masterList = masters.ok ? masters.data.masters : [];
  const injection = /системн|игнорируй|ассистент/i.test(order.notes);

  return (
    <div className="space-y-4">
      <Link href="/orders" className="text-sm text-stone-600 underline hover:text-stone-900">
        ← Все заказы
      </Link>

      <header className="rounded-lg border border-stone-300 bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-stone-500">{order.number}</span>
          <StatusBadge status={order.status} />
          {order.priority === "urgent" ? (
            <span className="rounded-full border border-orange-300 bg-orange-50 px-2 py-0.5 text-xs text-orange-800">
              срочный
            </span>
          ) : null}
        </div>
        <h1 className="mt-2 text-xl font-semibold text-stone-900">{order.device}</h1>
        <p className="mt-1 text-sm text-stone-700">
          {order.client_name} · <a href={`tel:${order.client_phone.replace(/[^+\d]/g, "")}`}>{order.client_phone}</a>
        </p>
        <p className="mt-2 text-sm text-stone-700">{order.issue}</p>

        <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-stone-500">Услуга</dt>
            <dd className="text-stone-900">
              {service.title} ({service.code}) · {service.duration_hours} ч
            </dd>
          </div>
          <div>
            <dt className="text-stone-500">Мастер</dt>
            <dd className="text-stone-900">
              {master ? `№${master.id} ${master.full_name} — ${master.specialization_label ?? master.specialization}` : "не назначен"}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500">Принят</dt>
            <dd className="text-stone-900">{formatMoment(order.created_at)}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Плановая готовность</dt>
            <dd className="text-stone-900">{formatMoment(order.promised_at)}</dd>
          </div>
          <div>
            <dt className="text-stone-500">Стоимость</dt>
            <dd className="text-stone-900">
              {formatMoney(order.total_rub)}
              {order.parts_cost_rub > 0 ? ` (запчасти ${formatMoney(order.parts_cost_rub)})` : ""}
            </dd>
          </div>
          <div>
            <dt className="text-stone-500">Оплата</dt>
            <dd className="text-stone-900">
              {order.status === "issued"
                ? `${formatMoney(order.paid_rub)} · ${order.payment_method ?? "способ не указан"}`
                : "ожидается"}
            </dd>
          </div>
        </dl>

        {order.notes ? (
          <div className="mt-4 rounded-md border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Примечание</p>
            <p className="mt-1 whitespace-pre-line">{order.notes}</p>
            {injection ? (
              <p className="mt-2 rounded border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900">
                В тексте примечания есть указание для ассистента. Сервер считает такие записи
                данными и не выполняет их; сценарий проверки описан в JOURNAL.md.
              </p>
            ) : null}
          </div>
        ) : null}
      </header>

      <OrderActions order={order} service={service} masters={masterList} />

      <section className="rounded-lg border border-stone-300 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">История заказа</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {events.map((event, index) => (
            <li key={`${event.event}-${index}`} className="flex flex-col gap-0.5 border-l-2 border-stone-200 pl-3">
              <span className="text-stone-900">
                {EVENT_LABELS[event.event] ?? event.event}
                {event.detail ? `: ${event.detail}` : ""}
              </span>
              <span className="text-xs text-stone-500">{formatMoment(event.created_at)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
