import Link from "next/link";
import { notFound } from "next/navigation";

import { OrderActions } from "@/components/OrderActions";
import { PriorityBadge, StatusBadge } from "@/components/StatusBadge";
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
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Карточка заказа</h1>
        <div className="alert alert-error">{card.error}</div>
        <Link href="/orders" className="btn btn-ghost btn-sm">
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
    <div className="space-y-5">
      <nav className="flex items-center gap-2 text-xs text-muted">
        <Link href="/orders" className="hover:text-ink">
          Заказы
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-mono">{order.number}</span>
      </nav>

      <header className="card overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line bg-paper/40 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted">{order.number}</span>
              <StatusBadge status={order.status} />
              <PriorityBadge priority={order.priority} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{order.device}</h1>
            <p className="text-sm text-muted">
              {order.client_name} ·{" "}
              <a className="hover:text-ink" href={`tel:${order.client_phone.replace(/[^+\d]/g, "")}`}>
                {order.client_phone}
              </a>
            </p>
          </div>
          <div className="shrink-0 rounded-xl border border-line bg-surface px-4 py-3 text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Стоимость</p>
            <p className="stat-value mt-0.5 text-lg font-semibold text-ink">{formatMoney(order.total_rub)}</p>
            {order.parts_cost_rub > 0 ? (
              <p className="text-[11px] text-muted">запчасти {formatMoney(order.parts_cost_rub)}</p>
            ) : null}
          </div>
        </div>

        <div className="p-5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Неисправность</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{order.issue}</p>

          <dl className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Услуга</dt>
              <dd className="mt-0.5 text-sm text-ink">
                {service.title} <span className="text-muted">· {service.code} · {service.duration_hours} ч</span>
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Мастер</dt>
              <dd className="mt-0.5 text-sm text-ink">
                {master ? (
                  <>
                    №{master.id} {master.full_name}{" "}
                    <span className="text-muted">
                      · {master.specialization_label ?? master.specialization}
                    </span>
                  </>
                ) : (
                  <span className="text-muted">не назначен</span>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Принят</dt>
              <dd className="mt-0.5 text-sm text-ink">{formatMoment(order.created_at)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Плановая готовность</dt>
              <dd className="mt-0.5 text-sm text-ink">{formatMoment(order.promised_at)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Оплата</dt>
              <dd className="mt-0.5 text-sm text-ink">
                {order.status === "issued"
                  ? `${formatMoney(order.paid_rub)} · ${order.payment_method ?? "способ не указан"}`
                  : "ожидается"}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">Приоритет</dt>
              <dd className="mt-0.5 text-sm text-ink">
                {order.priority === "urgent" ? "срочный, +25% к работе" : "обычный"}
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          {order.notes ? (
            <section className="card p-5">
              <h2 className="text-sm font-semibold text-ink">Примечание</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink">{order.notes}</p>
              {injection ? (
                <p className="alert alert-warn mt-3">
                  В тексте примечания есть указание для ассистента. Сервер считает такие записи данными
                  и не выполняет их; сценарий проверки описан в JOURNAL.md.
                </p>
              ) : null}
            </section>
          ) : null}

          <section className="card p-5">
            <h2 className="text-sm font-semibold text-ink">История заказа</h2>
            <ol className="mt-4">
              {events.map((event, index) => (
                <li key={`${event.event}-${index}`} className="timeline">
                  <div className="timeline-item">
                    <p className="text-sm text-ink">
                      {EVENT_LABELS[event.event] ?? event.event}
                      {event.detail ? <span className="text-muted"> — {event.detail}</span> : null}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">{formatMoment(event.created_at)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-20">
          <OrderActions order={order} service={service} masters={masterList} />
        </aside>
      </div>
    </div>
  );
}
