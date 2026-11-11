"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  advanceStatusAction,
  assignMasterAction,
  issueOrderAction,
} from "@/app/orders/actions";
import { IDLE } from "@/lib/action-state";
import { formatMoney } from "@/lib/format";
import { NEXT_STATUS } from "@/lib/status";
import type { Master, Order, Service } from "@/types";

function Message({ state }: { state: { status: string; message: string } }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p className={state.status === "error" ? "alert alert-error mt-3" : "alert alert-ok mt-3"}>
      {state.message}
    </p>
  );
}

export function OrderActions({
  order,
  service,
  masters,
}: {
  order: Order;
  service: Service;
  masters: Master[];
}) {
  const [assignState, assignAction, assignPending] = useActionState(assignMasterAction, IDLE);
  const [statusState, statusAction, statusPending] = useActionState(advanceStatusAction, IDLE);
  const [issueState, issueAction, issuePending] = useActionState(issueOrderAction, IDLE);

  const closed = order.status === "issued" || order.status === "cancelled";
  const next = NEXT_STATUS[order.status] ?? [];
  const suitableMasters = masters.filter(
    (master) => service.category === "diagnostics" || master.specialization === service.category,
  );

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Действия</h2>
        <span className="text-[11px] text-muted">панель → MCP</span>
      </div>

      {closed ? (
        <p className="alert alert-warn mt-3">
          Заказ в конечном статусе: изменить его нельзя. При необходимости создайте новый заказ.
        </p>
      ) : null}

      {!closed ? (
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Мастер</h3>
          <form action={assignAction} className="mt-2 space-y-2">
            <input type="hidden" name="order_number" value={order.number} />
            <select name="master_id" className="field" defaultValue={String(order.master_id ?? "")}>
              <option value="" disabled>
                выберите мастера
              </option>
              {suitableMasters.map((master) => (
                <option key={master.id} value={master.id}>
                  №{master.id} {master.full_name} — {master.specialization_label ?? master.specialization}
                </option>
              ))}
            </select>
            <button type="submit" disabled={assignPending} className="btn btn-ghost w-full">
              {assignPending ? "Назначаем…" : "Назначить"}
            </button>
          </form>
          <p className="hint mt-1.5">Показаны только мастера нужной специализации.</p>
          <Message state={assignState} />
        </div>
      ) : null}

      {!closed && next.length > 0 ? (
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Статус ремонта</h3>
          <form action={statusAction} className="mt-2 space-y-2">
            <input type="hidden" name="order_number" value={order.number} />
            <select name="status" className="field" defaultValue={next[0].code}>
              {next.map((item) => (
                <option key={item.code} value={item.code}>
                  {item.label}
                </option>
              ))}
            </select>
            <input
              name="comment"
              className="field"
              placeholder="Комментарий (нужен для «ждём запчасти»)"
            />
            <button type="submit" disabled={statusPending} className="btn btn-primary w-full">
              {statusPending ? "Сохраняем…" : "Применить"}
            </button>
          </form>
          <Message state={statusState} />
        </div>
      ) : null}

      {order.status === "ready" ? (
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Выдача</h3>
          <p className="alert alert-warn mt-2">
            Операция необратима: после выдачи заказ закрыт. Нажмите кнопку только после оплаты.
          </p>
          <form action={issueAction} className="mt-2 space-y-2">
            <input type="hidden" name="order_number" value={order.number} />
            <select name="payment_method" className="field" defaultValue="Карта">
              <option value="Карта">Карта</option>
              <option value="Наличные">Наличные</option>
              <option value="Перевод">Перевод</option>
            </select>
            <input
              name="paid_rub"
              type="number"
              min={0}
              step={1}
              defaultValue={order.total_rub}
              className="field"
              aria-label="Принято рублей"
            />
            <button type="submit" disabled={issuePending} className="btn btn-accent w-full">
              {issuePending ? "Выдаём…" : `Выдать за ${formatMoney(order.total_rub)}`}
            </button>
          </form>
          <Message state={issueState} />
        </div>
      ) : null}

      {!closed ? (
        <div className="mt-4 border-t border-line pt-4">
          <Link
            href={`/orders/${order.number}/cancel`}
            className="text-sm font-medium text-danger underline-offset-2 hover:underline"
          >
            Отменить заказ (необратимо)
          </Link>
          <p className="hint mt-1">Отмена выполняется на отдельной странице подтверждения.</p>
        </div>
      ) : null}
    </section>
  );
}
