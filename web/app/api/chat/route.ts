import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  type ModelMessage,
  type UIMessage,
} from "ai";

import { APPROVAL_DENIED_TEXT, TOOL_APPROVAL } from "@/lib/approvals";
import { chatModel } from "@/lib/llm";
import { openMcp } from "@/lib/mcp";
import { SYSTEM_PROMPT } from "@/lib/prompt";

export const runtime = "nodejs";
// Первый ответ локальной модели идёт дольше: она загружается в память.
export const maxDuration = 300;

/**
 * Заменяет результат «человек отказался» текстом, понятным модели.
 * Иначе маленькие модели получают пустой результат и пишут, что операция
 * выполнена, хотя вызов до сервера не дошёл.
 */
function withDenialText(messages: ModelMessage[]): ModelMessage[] {
  return messages.map((message) => {
    if (message.role !== "tool") return message;
    return {
      ...message,
      content: message.content.map((part) => {
        if (part.type === "tool-result" && part.output.type === "execution-denied") {
          return { ...part, output: { type: "text" as const, value: APPROVAL_DENIED_TEXT } };
        }
        return part;
      }),
    };
  });
}

export async function POST(request: Request) {
  let payload: { messages?: UIMessage[] };
  try {
    payload = (await request.json()) as { messages?: UIMessage[] };
  } catch {
    return Response.json({ error: "Тело запроса не является JSON." }, { status: 400 });
  }

  const messages = payload.messages ?? [];
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "В запросе нет сообщений." }, { status: 400 });
  }

  let mcp;
  try {
    mcp = await openMcp();
  } catch (error) {
    const raw = error instanceof Error ? error.message : "";
    const message =
      !raw || /fetch failed|ECONNREFUSED|connect|удал/i.test(raw)
        ? "MCP-сервер не отвечает. Проверьте, что он запущен и доступен по MCP_URL."
        : raw;
    return Response.json(
      { error: message },
      { status: 503 },
    );
  }

  try {
    const tools = await mcp.tools();
    const result = streamText({
      model: chatModel(),
      system: SYSTEM_PROMPT,
      messages: await convertToModelMessages(messages),
      tools,
      // Опасные операции выполняются только после согласия человека.
      toolApproval: TOOL_APPROVAL,
      // Ограничение шагов: зациклившаяся модель не должна вызывать инструменты бесконечно.
      stopWhen: stepCountIs(6),
      prepareStep: ({ messages: stepMessages }) => ({
        messages: withDenialText(stepMessages),
      }),
      onFinish: async () => {
        await mcp.close();
      },
      onError: async () => {
        await mcp.close();
      },
    });

    // Рассуждение модели в браузер не отправляем: sendReasoning: false.
    return result.toUIMessageStreamResponse({ sendReasoning: false });
  } catch (error) {
    await mcp.close();
    const message =
      error instanceof Error ? error.message : "Ошибка при обращении к модели.";
    return Response.json({ error: message }, { status: 500 });
  }
}
