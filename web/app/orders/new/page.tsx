import Link from "next/link";

import { OrderForm } from "@/components/OrderForm";
import { getMasters, getServices } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function NewOrderPage() {
  const [services, masters] = await Promise.all([getServices(), getMasters()]);

  if (!services.ok) {
    return (
      <div className="rounded-lg border border-rose-300 bg-white p-5">
        <h1 className="text-xl font-semibold">Новый заказ</h1>
        <p className="mt-2 whitespace-pre-line text-sm text-rose-800">{services.error}</p>
        <Link href="/orders" className="mt-3 inline-block text-sm underline">
          К списку заказов
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/orders" className="text-sm text-stone-600 underline hover:text-stone-900">
        ← Все заказы
      </Link>
      <section className="rounded-lg border border-stone-300 bg-white p-5">
        <h1 className="text-xl font-semibold text-stone-900">Приём заказа</h1>
        <p className="mt-1 text-sm text-stone-600">
          Форма вызывает инструмент сервера create_order. Отказ сервера показывается над формой
          без изменений.
        </p>
        <div className="mt-4">
          <OrderForm
            services={services.data.services}
            masters={masters.ok ? masters.data.masters : []}
          />
        </div>
      </section>
    </div>
  );
}
