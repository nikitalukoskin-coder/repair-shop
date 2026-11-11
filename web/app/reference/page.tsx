import type { Metadata } from "next";

import { formatMoney } from "@/lib/format";
import { getMasters, getServices } from "@/lib/panel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Справочник — мастерская" };

export default async function ReferencePage() {
  const [services, masters] = await Promise.all([getServices(), getMasters()]);

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-xl font-semibold text-stone-900">Справочник</h1>
        <p className="mt-1 text-sm text-stone-600">
          Данные прочитаны из ресурсов сервера repair://services и repair://masters. Страница
          работает без модели.
        </p>
      </section>

      <section className="rounded-lg border border-stone-300 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Прайс на услуги</h2>
        {!services.ok ? (
          <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{services.error}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-stone-300 text-left text-stone-500">
                  <th className="py-2 pr-3 font-medium">Код</th>
                  <th className="py-2 pr-3 font-medium">Услуга</th>
                  <th className="py-2 pr-3 font-medium">Срок</th>
                  <th className="py-2 font-medium">Цена</th>
                </tr>
              </thead>
              <tbody>
                {services.data.services.map((service) => (
                  <tr key={service.code} className="border-b border-stone-100">
                    <td className="py-2 pr-3 font-mono text-xs text-stone-500">{service.code}</td>
                    <td className="py-2 pr-3 text-stone-900">{service.title}</td>
                    <td className="py-2 pr-3 text-stone-700">{service.duration_hours} ч</td>
                    <td className="py-2 font-medium text-stone-900">{formatMoney(service.price_rub)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-lg border border-stone-300 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">
          Мастера и специализации
        </h2>
        {!masters.ok ? (
          <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{masters.error}</p>
        ) : (
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {masters.data.masters.map((master) => (
              <li key={master.id} className="rounded border border-stone-200 p-3 text-sm">
                <p className="font-medium text-stone-900">
                  №{master.id} {master.full_name}
                </p>
                <p className="text-stone-600">
                  {master.specialization_label ?? masters.data.specializations[master.specialization] ?? master.specialization}
                </p>
                <p className="text-xs text-stone-500">
                  {master.phone} · открытых заказов: {master.open_orders ?? 0}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
