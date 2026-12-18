"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { callTool } from "@/lib/panel";
import type { ActionState } from "@/lib/action-state";

function read(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function revalidateOrder(ref?: string) {
  revalidatePath("/orders");
  revalidatePath("/");
  if (ref) revalidatePath(`/orders/${ref}`);
}

/**
 * Server Actions вызывают инструменты MCP-сервера и возвращают его текст
 * без изменений: отказ написан и для человека, и для модели.
 */
export async function createOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const result = await callTool("create_order", {
    client_name: read(formData, "client_name"),
    client_phone: read(formData, "client_phone"),
    device: read(formData, "device"),
    issue: read(formData, "issue"),
    service_code: read(formData, "service_code"),
    priority: read(formData, "priority") || "normal",
    master_id: Number(read(formData, "master_id") || 0),
    notes: read(formData, "notes"),
  });

  if (!result.ok) {
    return { status: "error", message: result.text };
  }

  const number = result.text.match(/R-\d{4}-\d{4}/)?.[0];
  revalidateOrder(number);
  if (number) redirect(`/orders/${number}`);
  return { status: "success", message: result.text };
}

export async function assignMasterAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = read(formData, "order_number");
  const result = await callTool("assign_master", {
    order_number: orderNumber,
    master_id: Number(read(formData, "master_id") || 0),
  });
  revalidateOrder(orderNumber);
  return { status: result.ok ? "success" : "error", message: result.text };
}

export async function advanceStatusAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = read(formData, "order_number");
  const status = read(formData, "status");
  const comment = read(formData, "comment");
  const result = await callTool("change_status", {
    order_number: orderNumber,
    status,
    comment,
  });
  revalidateOrder(orderNumber);
  return { status: result.ok ? "success" : "error", message: result.text };
}

export async function issueOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = read(formData, "order_number");
  const confirmed = read(formData, "confirmed") === "yes";
  if (!confirmed) {
    return { status: "error", message: "Выдача не подтверждена: отметьте подтверждение." };
  }
  const result = await callTool("issue_order", {
    order_number: orderNumber,
    payment_method: read(formData, "payment_method"),
    paid_rub: Number(read(formData, "paid_rub") || 0),
  });
  revalidateOrder(orderNumber);
  return { status: result.ok ? "success" : "error", message: result.text };
}

export async function cancelOrderAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const orderNumber = read(formData, "order_number");
  const reason = read(formData, "reason");
  const confirmed = read(formData, "confirmed") === "yes";
  if (!confirmed) {
    return { status: "error", message: "Отмена не подтверждена: отметьте подтверждение." };
  }
  const result = await callTool("cancel_order", {
    order_number: orderNumber,
    reason,
  });
  revalidateOrder(orderNumber);
  return { status: result.ok ? "success" : "error", message: result.text };
}
