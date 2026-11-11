"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createOrderAction, IDLE } from "@/app/orders/actions";
import { formatMoney } from "@/lib/format";
import type { Master, Service } from "@/types";

const label = "block text-sm font-medium text-stone-700";
const input =
  "mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500";

export function OrderForm({ services, masters }: { services: Service[]; masters: Master[] }) {
  const [state, formAction, pending] = useActionState(createOrderAction, IDLE);

  return (
    <form action={formAction} className="space-y-4">
      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900"
        >
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="client_name">
            ФИО клиента
          </label>
          <input id="client_name" name="client_name" required minLength={2} maxLength={80} className={input} />
        </div>
        <div>
          <label className={label} htmlFor="client_phone">
            Телефон
          </label>
          <input
            id="client_phone"
            name="client_phone"
            required
            placeholder="+7 913 555-01-01"
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="device">
            Устройство
          </label>
          <input
            id="device"
            name="device"
            required
            minLength={2}
            maxLength={80}
            placeholder="Ноутбук ASUS ZenBook 14"
            className={input}
          />
        </div>
        <div>
          <label className={label} htmlFor="service_code">
            Услуга
          </label>
          <select id="service_code" name="service_code" required className={input} defaultValue="DIAG">
            {services.map((service) => (
              <option key={service.code} value={service.code}>
                {service.title} — {formatMoney(service.price_rub)}, {service.duration_hours} ч
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="priority">
            Приоритет
          </label>
          <select id="priority" name="priority" className={input} defaultValue="normal">
            <option value="normal">обычный</option>
            <option value="urgent">срочный (+25% к работе)</option>
          </select>
        </div>
        <div>
          <label className={label} htmlFor="master_id">
            Мастер
          </label>
          <select id="master_id" name="master_id" className={input} defaultValue="0">
            <option value="0">не назначать</option>
            {masters.map((master) => (
              <option key={master.id} value={master.id}>
                №{master.id} {master.full_name} — {master.specialization_label ?? master.specialization}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className={label} htmlFor="issue">
          Неисправность
        </label>
        <textarea
          id="issue"
          name="issue"
          required
          minLength={5}
          maxLength={400}
          rows={3}
          className={input}
          placeholder="Что случилось с устройством"
        />
      </div>

      <div>
        <label className={label} htmlFor="notes">
          Примечание (необязательно)
        </label>
        <input id="notes" name="notes" maxLength={300} className={input} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
        >
          {pending ? "Создаём…" : "Принять заказ"}
        </button>
        <Link href="/orders" className="text-sm text-stone-600 underline hover:text-stone-900">
          Отменить
        </Link>
      </div>
    </form>
  );
}
