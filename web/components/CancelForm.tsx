"use client";

import Link from "next/link";
import { useActionState } from "react";

import { cancelOrderAction } from "@/app/orders/actions";
import { IDLE } from "@/lib/action-state";

export function CancelForm({ orderNumber, device }: { orderNumber: string; device: string }) {
  const [state, formAction, pending] = useActionState(cancelOrderAction, IDLE);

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

      <div>
        <label className="label" htmlFor="reason">
          Причина отмены
        </label>
        <textarea
          id="reason"
          name="reason"
          required
          minLength={5}
          maxLength={200}
          rows={3}
          className="field resize-y"
          placeholder={`Например: клиент отказался ремонтировать ${device}`}
        />
        <p className="hint mt-1">Причина попадёт в историю заказа.</p>
      </div>

      <label className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50/60 p-3 text-sm text-rose-900">
        <input type="checkbox" name="confirmed" value="yes" required className="mt-0.5 h-4 w-4 accent-[#b42318]" />
        <span>
          Подтверждаю отмену заказа {orderNumber}. Вернуть заказ в работу после отмены нельзя.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-danger">
          {pending ? "Отменяем…" : "Отменить заказ"}
        </button>
        <Link href={`/orders/${orderNumber}`} className="btn btn-ghost">
          Не отменять
        </Link>
      </div>
    </form>
  );
}
