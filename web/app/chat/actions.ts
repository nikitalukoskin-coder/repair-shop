"use server";

import { withMcp } from "@/lib/mcp";

/**
 * Промпт живёт на MCP-сервере: приложение только просит сервер подставить
 * аргументы и отдаёт готовый текст в чат.
 */
export async function loadPromptText(
  name: string,
  args: Record<string, string>,
): Promise<{ ok: boolean; text: string }> {
  try {
    const text = await withMcp(async (client) => {
      const result = await client.experimental_getPrompt({ name, arguments: args });
      const message = result.messages?.[0];
      const content = message?.content;
      if (content && typeof content === "object" && "text" in content) {
        return String(content.text);
      }
      return "";
    });
    if (!text) {
      return { ok: false, text: "Сервер вернул пустой промпт." };
    }
    return { ok: true, text };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Не удалось получить промпт.";
    return { ok: false, text: `Промпт недоступен: ${message}` };
  }
}
