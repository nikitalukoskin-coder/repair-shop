import type { Metadata } from "next";

import { formatMoney } from "@/lib/format";
import { getMasters, getServices } from "@/lib/panel";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Справочник — мастерская" };

export default async function ReferencePage() {
  const [services, masters] = await Promise.all([getServices(), getMasters()]);

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Справочник</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Прайс и мастера</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Данные прочитаны из ресурсов <code className="tool-code">repair://services</code> и{" "}
          <code className="tool-code">repair://masters</code>. Страница работает без модели.
        </p>
      </header>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">Прайс на услуги</h2>
          {services.ok ? <span className="text-xs text-muted">{services.data.count} услуг</span> : null}
        </div>
        {!services.ok ? (
          <p className="alert alert-error m-5">{services.error}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-muted">
                  <th className="px-5 py-2 font-medium">Код</th>
                  <th className="py-2 pr-3 font-medium">Услуга</th>
                  <th className="py-2 pr-3 font-medium">Срок</th>
                  <th className="py-2 pr-5 text-right font-medium">Цена</th>
                </tr>
              </thead>
              <tbody>
                {services.data.services.map((service) => (
                  <tr
                    key={service.code}
                    className="border-t border-line/70 transition-colors hover:bg-paper/60"
                  >
                    <td className="px-5 py-2.5 font-mono text-xs text-muted">{service.code}</td>
                    <td className="py-2.5 pr-3 text-ink">{service.title}</td>
                    <td className="py-2.5 pr-3 text-muted">{service.duration_hours} ч</td>
                    <td className="py-2.5 pr-5 text-right font-medium tabular-nums text-ink">
                      {formatMoney(service.price_rub)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Мастера и специализации</h2>
          {masters.ok ? <span className="text-xs text-muted">{masters.data.count} человек</span> : null}
        </div>
        {!masters.ok ? (
          <p className="alert alert-error mt-3">{masters.error}</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {masters.data.masters.map((master) => (
              <li key={master.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent">
                  {master.id}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{master.full_name}</p>
                  <p className="truncate text-xs text-muted">
                    {master.specialization_label ??
                      masters.data.specializations[master.specialization] ??
                      master.specialization}
                  </p>
                  <p className="text-[11px] text-muted">
                    {master.phone} · открытых: {master.open_orders ?? 0}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
