/**
 * Состояние формы для useActionState.
 * Лежит отдельно от "use server"-файла: такие файлы могут экспортировать
 * только async-функции, а константа IDLE — обычный объект.
 */

export interface ActionState {
  status: "idle" | "error" | "success";
  message: string;
}

export const IDLE: ActionState = { status: "idle", message: "" };
