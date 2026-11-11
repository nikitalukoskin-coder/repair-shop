/**
 * Подписи статусов и разрешённые следующие шаги.
 * Модуль без "server-only": его читают и серверные страницы, и клиентские формы.
 */

export const STATUS_LABELS: Record<string, string> = {
  accepted: "Принят",
  diagnostics: "Диагностика",
  waiting_parts: "Ожидает запчасти",
  repair: "В ремонте",
  ready: "Готов к выдаче",
  issued: "Выдан",
  cancelled: "Отменён",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export const NEXT_STATUS: Record<string, { code: string; label: string }[]> = {
  accepted: [{ code: "diagnostics", label: "Начать диагностику" }],
  diagnostics: [
    { code: "repair", label: "Взять в ремонт" },
    { code: "waiting_parts", label: "Ждём запчасти" },
  ],
  waiting_parts: [{ code: "repair", label: "Запчасти пришли, в ремонт" }],
  repair: [
    { code: "ready", label: "Готов к выдаче" },
    { code: "waiting_parts", label: "Ждём запчасти" },
  ],
  ready: [{ code: "repair", label: "Вернуть в ремонт" }],
  issued: [],
  cancelled: [],
};
