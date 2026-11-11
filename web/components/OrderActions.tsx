"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  advanceStatusAction,
  assignMasterAction,
  IDLE,
  issueOrderAction,
} from "@/app/orders/actions";
import { formatMoney } from "@/lib/format";
import { NEXT_STATUS } from "@/lib/status";
import type { Master, Order, Service } from "@/types";

const input =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500";
const button =
  "rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-800 hover:bg-stone-100 disabled:opacity-60";
const primary =
  "rounded-md bg-stone-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60";

function Message({ state }: { state: { status: string; message: string } }) {
  if (state.status === "idle" || !state.message) return null;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={`mt-3 whitespace-pre-line rounded-md border px-3 py-2 text-sm ${
        state.status === "error"
          ? "border-rose-300 bg-rose-50 text-rose-900"
          : "border-emerald-300 bg-emerald-50 text-emerald-900"
      }`}
    >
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
    <section className="mt-6 space-y-6 rounded-lg border border-stone-300 bg-white p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
        Действия панели
      </h2>

      {closed ? (
        <p className="text-sm text-stone-600">
          Заказ в конечном статусе: изменить его нельзя. При необходимости создайте новый заказ.
        </p>
      ) : null}

      {!closed ? (
        <div>
          <h3 className="text-sm font-medium text-stone-800">Назначить мастера</h3>
          <form action={assignAction} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="order_number" value={order.number} />
            <select name="master_id" className={input} defaultValue={String(order.master_id ?? "")}>
              <option value="" disabled>
                выберите мастера
              </option>
              {suitableMasters.map((master) => (
                <option key={master.id} value={master.id}>
                  №{master.id} {master.full_name} — {master.specialization_label ?? master.specialization}
                </option>
              ))}
            </select>
            <button type="submit" disabled={assignPending} className={button}>
              {assignPending ? "Назначаем…" : "Назначить"}
            </button>
          </form>
          <p className="mt-1 text-xs text-stone-500">
            Показаны только мастера нужной специализации: сервер отклонит чужую.
          </p>
          <Message state={assignState} />
        </div>
      ) : null}

      {!closed && next.length > 0 ? (
        <div>
          <h3 className="text-sm font-medium text-stone-800">Сменить статус ремонта</h3>
          <form action={statusAction} className="mt-2 space-y-2">
            <input type="hidden" name="order_number" value={order.number} />
            <div className="flex flex-col gap-2 sm:flex-row">
              <select name="status" className={input} defaultValue={next[0].code}>
                {next.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
              <input
                name="comment"
                className={input}
                placeholder="Комментарий (обязателен для «ждём запчасти»)"
              />
              <button type="submit" disabled={statusPending} className={primary}>
                {statusPending ? "Сохраняем…" : "Применить"}
              </button>
            </div>
          </form>
          <Message state={statusState} />
        </div>
      ) : null}

      {order.status === "ready" ? (
        <div>
          <h3 className="text-sm font-medium text-stone-800">Выдать заказ</h3>
          <p className="mt-1 text-xs text-amber-800">
            Выдача необратима: после неё заказ закрыт. Нажмите «Выдать» только после оплаты.
          </p>
          <form action={issueAction} className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
            <input type="hidden" name="order_number" value={order.number} />
            <select name="payment_method" className={input} defaultValue="Карта">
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
              className={input}
              aria-label="Принято рублей"
            />
            <button type="submit" disabled={issuePending} className={primary}>
              {issuePending ? "Выдаём…" : `Выдать за ${formatMoney(order.total_rub)}`}
            </button>
          </form>
          <Message state={issueState} />
        </div>
      ) : null}

      {!closed ? (
        <div className="border-t border-stone-200 pt-4">
          <Link
            href={`/orders/${order.number}/cancel`}
            className="text-sm font-medium text-rose-700 underline hover:text-rose-900"
          >
            Отменить заказ (необратимо)
          </Link>
          <p className="mt-1 text-xs text-stone-500">
            Отмена выполняется на отдельной странице подтверждения.
          </p>
        </div>
      ) : null}
    </section>
  );
}
