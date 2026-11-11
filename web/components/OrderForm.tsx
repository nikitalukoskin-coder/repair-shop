"use client";

import Link from "next/link";
import { useActionState } from "react";

import { createOrderAction } from "@/app/orders/actions";
import { IDLE } from "@/lib/action-state";
import { formatMoney } from "@/lib/format";
import type { Master, Service } from "@/types";

export function OrderForm({ services, masters }: { services: Service[]; masters: Master[] }) {
  const [state, formAction, pending] = useActionState(createOrderAction, IDLE);

  return (
    <form action={formAction} className="space-y-5">
      {state.status === "error" ? (
        <p role="alert" className="alert alert-error">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="client_name">
            ФИО клиента
          </label>
          <input
            id="client_name"
            name="client_name"
            required
            minLength={2}
            maxLength={80}
            className="field"
            placeholder="Иванов Иван"
          />
        </div>
        <div>
          <label className="label" htmlFor="client_phone">
            Телефон
          </label>
          <input
            id="client_phone"
            name="client_phone"
            required
            placeholder="+7 913 555-01-01"
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="device">
            Устройство
          </label>
          <input
            id="device"
            name="device"
            required
            minLength={2}
            maxLength={80}
            placeholder="Ноутбук ASUS ZenBook 14"
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="service_code">
            Услуга
          </label>
          <select id="service_code" name="service_code" required className="field" defaultValue="DIAG">
            {services.map((service) => (
              <option key={service.code} value={service.code}>
                {service.title} — {formatMoney(service.price_rub)}, {service.duration_hours} ч
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="priority">
            Приоритет
          </label>
          <select id="priority" name="priority" className="field" defaultValue="normal">
            <option value="normal">обычный</option>
            <option value="urgent">срочный (+25% к работе)</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="master_id">
            Мастер
          </label>
          <select id="master_id" name="master_id" className="field" defaultValue="0">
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
        <label className="label" htmlFor="issue">
          Неисправность
        </label>
        <textarea
          id="issue"
          name="issue"
          required
          minLength={5}
          maxLength={400}
          rows={3}
          className="field resize-y"
          placeholder="Что случилось с устройством"
        />
      </div>

      <div>
        <label className="label" htmlFor="notes">
          Примечание <span className="font-normal text-muted">(необязательно)</span>
        </label>
        <input id="notes" name="notes" maxLength={300} className="field" />
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Создаём…" : "Принять заказ"}
        </button>
        <Link href="/orders" className="btn btn-ghost">
          Отменить
        </Link>
        <span className="hint">Форма вызывает инструмент сервера create_order.</span>
      </div>
    </form>
  );
}
