"use client";

import Link from "next/link";
import { useActionState } from "react";

import { cancelOrderAction, IDLE } from "@/app/orders/actions";

export function CancelForm({ orderNumber, device }: { orderNumber: string; device: string }) {
  const [state, formAction, pending] = useActionState(cancelOrderAction, IDLE);

  if (state.status === "success") {
    return (
      <div className="space-y-3">
        <p className="whitespace-pre-line rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          {state.message}
        </p>
        <Link href={`/orders/${orderNumber}`} className="text-sm underline">
          Вернуться к заказу {orderNumber}
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="order_number" value={orderNumber} />
      {state.status === "error" ? (
        <p
          role="alert"
          className="whitespace-pre-line rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900"
        >
          {state.message}
        </p>
      ) : null}

      <div>
        <label className="block text-sm font-medium text-stone-700" htmlFor="reason">
          Причина отмены
        </label>
        <textarea
          id="reason"
          name="reason"
          required
          minLength={5}
          maxLength={200}
          rows={3}
          className="mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
          placeholder={`Например: клиент отказался ремонтировать ${device}`}
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-stone-700">
        <input type="checkbox" name="confirmed" value="yes" required className="mt-1" />
        <span>
          Подтверждаю отмену заказа {orderNumber}. Вернуть заказ в работу после отмены нельзя.
        </span>
      </label>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-rose-700 px-4 py-2 text-sm font-medium text-white hover:bg-rose-800 disabled:opacity-60"
        >
          {pending ? "Отменяем…" : "Отменить заказ"}
        </button>
        <Link href={`/orders/${orderNumber}`} className="text-sm text-stone-600 underline">
          Не отменять
        </Link>
      </div>
    </form>
  );
}
