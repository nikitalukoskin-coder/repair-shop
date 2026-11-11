import Link from "next/link";

import { OrderForm } from "@/components/OrderForm";
import { getMasters, getServices } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  const [services, masters] = await Promise.all([getServices(), getMasters()]);

  if (!services.ok) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Новый заказ</h1>
        <div className="alert alert-error">{services.error}</div>
        <Link href="/orders" className="btn btn-ghost btn-sm">
          К списку заказов
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <nav className="flex items-center gap-2 text-xs text-muted">
        <Link href="/orders" className="hover:text-ink">
          Заказы
        </Link>
        <span aria-hidden="true">/</span>
        <span>Новый заказ</span>
      </nav>

      <header>
        <p className="eyebrow">Приём заказа</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Новая заявка</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Заполните карточку приёма: сервер проверит аргументы, посчитает стоимость и плановую дату
          готовности. Отказ сервера появится над формой без изменений.
        </p>
      </header>

      <section className="card p-5 sm:p-6">
        <OrderForm
          services={services.data.services}
          masters={masters.ok ? masters.data.masters : []}
        />
      </section>
    </div>
  );
}
