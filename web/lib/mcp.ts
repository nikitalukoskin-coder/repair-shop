import "server-only";

import { createMCPClient, type MCPClient } from "@ai-sdk/mcp";

/**
 * Единственный модуль, который знает адрес MCP-сервера и токен.
 * Строка import "server-only" выше роняет сборку, если файл случайно
 * импортирует клиентский компонент: токен не должен попасть в бандл браузера.
 */

export class McpConfigError extends Error {}

export function mcpTransport(): {
  type: "http";
  url: string;
  headers: Record<string, string>;
} {
  const url = process.env.MCP_URL?.trim();
  const token = process.env.MCP_TOKEN?.trim();
  const missing: string[] = [];
  if (!url) missing.push("MCP_URL");
  if (!token) missing.push("MCP_TOKEN");
  if (!url || !token) {
    throw new McpConfigError(
      `Не заданы переменные окружения: ${missing.join(", ")}. ` +
        "Скопируйте .env.example в .env.local и заполните значения.",
    );
  }
  return {
    type: "http",
    url,
    headers: { Authorization: `Bearer ${token}` },
  };
}

// Один клиент на один запрос: открыть, поработать, закрыть — в том числе при ошибке.
export async function openMcp(): Promise<MCPClient> {
  return createMCPClient({
    transport: mcpTransport(),
    clientName: "repair-shop-web",
    version: "1.0.0",
    maxRetries: 0,
  });
}

export async function withMcp<T>(work: (client: MCPClient) => Promise<T>): Promise<T> {
  const client = await openMcp();
  try {
    return await work(client);
  } finally {
    await client.close().catch(() => undefined);
  }
}
