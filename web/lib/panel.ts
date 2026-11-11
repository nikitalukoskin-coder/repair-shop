import "server-only";

import type { MCPClient } from "@ai-sdk/mcp";

import { McpConfigError, withMcp } from "@/lib/mcp";
import type {
  MastersPayload,
  OrderCard,
  OrdersPayload,
  PromptInfo,
  ServicesPayload,
} from "@/types";

/**
 * Чтение данных мастерской для панели: приложение само обращается к MCP-серверу,
 * модель для этого не нужна. Ошибки не выбрасываются наружу, а возвращаются
 * значением, чтобы страница показала понятное сообщение вместо белого экрана.
 */

export { STATUS_LABELS, statusLabel, NEXT_STATUS } from "@/lib/status";

export type PanelResult<T> = { ok: true; data: T } | { ok: false; error: string };

function describe(error: unknown): string {
  if (error instanceof McpConfigError) return error.message;
  if (error instanceof Error) {
    const message = error.message;
    if (/fetch failed|ECONNREFUSED|connect|удал/i.test(message)) {
      return (
        "MCP-сервер не отвечает. Проверьте, что он запущен: " +
        "python mcp-server/server.py на порту 8000."
      );
    }
    return `Не удалось получить данные от MCP-сервера: ${message}`;
  }
  return "Неизвестная ошибка при обращении к MCP-серверу.";
}

async function readJson<T>(client: MCPClient, uri: string): Promise<T> {
  const result = await client.readResource({ uri });
  const text = result.contents?.[0]?.text;
  if (typeof text !== "string") {
    throw new Error(`Ресурс ${uri} вернул пустой ответ.`);
  }
  return JSON.parse(text) as T;
}

export async function getOrders(): Promise<PanelResult<OrdersPayload>> {
  try {
    const data = await withMcp((client) => readJson<OrdersPayload>(client, "repair://orders"));
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}

export async function getOrderCard(ref: string): Promise<PanelResult<OrderCard>> {
  try {
    const data = await withMcp((client) =>
      readJson<OrderCard>(client, `repair://orders/${encodeURIComponent(ref)}`),
    );
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}

export async function getServices(): Promise<PanelResult<ServicesPayload>> {
  try {
    const data = await withMcp((client) => readJson<ServicesPayload>(client, "repair://services"));
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}

export async function getMasters(): Promise<PanelResult<MastersPayload>> {
  try {
    const data = await withMcp((client) => readJson<MastersPayload>(client, "repair://masters"));
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}

export interface ToolCallOutcome {
  ok: boolean;
  text: string;
}

/** Прямой вызов инструмента из панели: текст берётся у сервера без изменений. */
export async function callTool(
  name: string,
  args: Record<string, unknown>,
): Promise<ToolCallOutcome> {
  try {
    return await withMcp(async (client) => {
      const result = await client.callTool({ name, arguments: args });
      const parts = (result.content ?? []) as { type?: string; text?: string }[];
      const text = parts
        .map((part) => (typeof part.text === "string" ? part.text : ""))
        .join("\n")
        .trim();
      const isError = Boolean((result as { isError?: boolean }).isError);
      return {
        ok: !isError,
        text: text || (isError ? "Инструмент отказал без текста." : "Инструмент выполнен."),
      };
    });
  } catch (error) {
    return { ok: false, text: describe(error) };
  }
}

/** Список промптов сервера: кнопки-заготовки над полем ввода чата. */
export async function getPrompts(): Promise<PanelResult<PromptInfo[]>> {
  try {
    const data = await withMcp(async (client) => {
      const result = await client.experimental_listPrompts();
      return (result.prompts ?? []).map((prompt) => ({
        name: prompt.name,
        title: prompt.title,
        description: prompt.description,
        arguments: (prompt.arguments ?? []).map((argument) => ({
          name: argument.name,
          description: argument.description,
          required: argument.required,
        })),
      }));
    });
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: describe(error) };
  }
}
