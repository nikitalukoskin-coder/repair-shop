"use client";

import Link from "next/link";
import { useActionState } from "react";

import { issueOrderAction } from "@/app/orders/actions";
import { IDLE } from "@/lib/action-state";
import { formatMoney } from "@/lib/format";

export function IssueForm({
  orderNumber,
  device,
  totalRub,
}: {
  orderNumber: string;
  device: string;
  totalRub: number;
}) {
  const [state, formAction, pending] = useActionState(issueOrderAction, IDLE);

  if (state.status === "success") {
    return (
      <div className="space-y-3">
        <p className="alert alert-ok">{state.message}</p>
        <Link href={`/orders/${orderNumber}`} className="btn btn-ghost btn-sm">
          Вернуться к заказу {orderNumber}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="order_number" value={orderNumber} />
      {state.status === "error" ? (
        <p role="alert" className="alert alert-error">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="payment_method">
            Способ оплаты
          </label>
          <select id="payment_method" name="payment_method" defaultValue="Карта" className="field">
            <option value="Карта">Карта</option>
            <option value="Наличные">Наличные</option>
            <option value="Перевод">Перевод</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="paid_rub">
            Принято рублей
          </label>
          <input
            id="paid_rub"
            name="paid_rub"
            type="number"
            min={0}
            step={1}
            required
            defaultValue={totalRub}
            className="field"
          />
          <p className="hint mt-1">К оплате: {formatMoney(totalRub)}.</p>
        </div>
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-sm text-amber-950">
        <input type="checkbox" name="confirmed" value="yes" required className="mt-0.5 h-4 w-4 accent-[#b45309]" />
        <span>
          Подтверждаю выдачу заказа {orderNumber} ({device}) после оплаты. После выдачи заказ закрыт,
          вернуть его в работу или отменить нельзя.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Выдаём…" : "Подтвердить выдачу"}
        </button>
        <Link href={`/orders/${orderNumber}`} className="btn btn-ghost">
          Не выдавать
        </Link>
      </div>
    </form>
  );
}
