"use client";

import { useChat } from "@ai-sdk/react";
import {
  lastAssistantMessageIsCompleteWithApprovalResponses,
  type DynamicToolUIPart,
  type UIMessage,
} from "ai";
import { useEffect, useMemo, useRef, useState } from "react";

import { loadPromptText } from "@/app/chat/actions";
import { needsApproval } from "@/lib/approvals";
import type { PromptInfo } from "@/types";

const TOOL_LABELS: Record<string, string> = {
  search_orders: "Поиск заказов",
  create_order: "Приём заказа",
  assign_master: "Назначение мастера",
  change_status: "Смена статуса",
  issue_order: "Выдача заказа",
  cancel_order: "Отмена заказа",
  estimate_repair_cost: "Расчёт стоимости",
  master_workload: "Загрузка мастеров",
  daily_report: "Отчёт за день",
};

const STATE_LABELS: Record<string, string> = {
  "input-streaming": "готовит аргументы",
  "input-available": "выполняется",
  "approval-requested": "ждёт подтверждения",
  "approval-responded": "подтверждение получено",
  "output-available": "готово",
  "output-error": "ошибка",
  "output-denied": "отклонено",
};

/** MCP возвращает CallToolResult: текст лежит в content, отказ — в isError. */
function toolOutput(output: unknown): { text: string; isError: boolean } {
  if (output === null || output === undefined) return { text: "", isError: false };
  if (typeof output === "string") return { text: output, isError: false };
  if (typeof output === "object") {
    const value = output as { content?: unknown; isError?: boolean };
    const isError = value.isError === true;
    if (Array.isArray(value.content)) {
      const text = value.content
        .map((part) =>
          part && typeof part === "object" && "text" in part
            ? String((part as { text?: unknown }).text ?? "")
            : "",
        )
        .filter(Boolean)
        .join("\n");
      if (text) return { text, isError };
    }
    return { text: JSON.stringify(output, null, 2), isError };
  }
  return { text: String(output), isError: false };
}

function ToolCallCard({
  part,
  onApprove,
}: {
  part: DynamicToolUIPart;
  onApprove: (id: string, approved: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const title = TOOL_LABELS[part.toolName] ?? part.toolName;
  const args = part.input === undefined ? null : JSON.stringify(part.input, null, 2);
  const output = part.state === "output-available" ? toolOutput(part.output) : null;
  const denied = part.state === "output-denied";
  const errorText = part.state === "output-error" ? part.errorText : "";

  return (
    <div
      className={`rounded-md border p-3 text-sm ${
        output?.isError || denied || errorText
          ? "border-rose-300 bg-rose-50"
          : "border-stone-300 bg-stone-50"
      }`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-stone-900">{title}</span>
        <code className="rounded bg-white px-1 text-xs text-stone-500">{part.toolName}</code>
        <span className="text-xs text-stone-500">{STATE_LABELS[part.state] ?? part.state}</span>
        {needsApproval(part.toolName) ? (
          <span className="rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs text-amber-800">
            требует подтверждения
          </span>
        ) : null}
      </div>

      {args && args !== "{}" ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="text-xs text-stone-600 underline"
          >
            {open ? "Скрыть аргументы" : "Показать аргументы"}
          </button>
          {open ? (
            <pre className="mt-1 max-h-40 overflow-auto rounded bg-white p-2 text-xs text-stone-700">
              {args}
            </pre>
          ) : null}
        </div>
      ) : null}

      {part.state === "approval-requested" ? (
        <div className="mt-2 space-y-2">
          <p className="text-xs text-amber-900">
            Модель просит выполнить необратимую операцию. До подтверждения вызов не уходит на
            сервер.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApprove(part.approval.id, true)}
              className="rounded bg-stone-900 px-3 py-1 text-xs font-medium text-white hover:bg-stone-700"
            >
              Выполнить
            </button>
            <button
              type="button"
              onClick={() => onApprove(part.approval.id, false)}
              className="rounded border border-stone-400 bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:bg-stone-100"
            >
              Отменить
            </button>
          </div>
        </div>
      ) : null}

      {output ? (
        <p
          className={`mt-2 whitespace-pre-line ${
            output.isError ? "text-rose-900" : "text-stone-800"
          }`}
        >
          {output.isError ? `Отказ сервера: ${output.text}` : output.text}
        </p>
      ) : null}

      {denied ? (
        <p className="mt-2 text-rose-900">
          Человек отклонил операцию. Заказ не изменён.
        </p>
      ) : null}

      {errorText ? <p className="mt-2 text-rose-900">Ошибка: {errorText}</p> : null}
    </div>
  );
}

function MessageBubble({
  message,
  onApprove,
}: {
  message: UIMessage;
  onApprove: (id: string, approved: boolean) => void;
}) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`prose-chat w-full max-w-[42rem] space-y-2 rounded-lg border px-3 py-2 text-sm ${
          isUser ? "border-stone-300 bg-white" : "border-stone-200 bg-stone-100"
        }`}
      >
        {message.parts.map((part, index) => {
          if (part.type === "text") {
            return (
              <p key={index} className="whitespace-pre-line text-stone-900">
                {part.text}
              </p>
            );
          }
          if (part.type === "dynamic-tool") {
            return <ToolCallCard key={index} part={part} onApprove={onApprove} />;
          }
          // Рассуждение модели на страницу не выводим.
          return null;
        })}
      </div>
    </div>
  );
}

function PromptPicker({
  prompts,
  onUse,
}: {
  prompts: PromptInfo[];
  onUse: (text: string) => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const prompt = useMemo(() => prompts.find((item) => item.name === active) ?? null, [prompts, active]);

  if (prompts.length === 0) {
    return (
      <p className="text-xs text-stone-500">
        Промпты сервера недоступны: MCP-сервер не отвечает.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {prompts.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => {
              setActive(item.name === active ? null : item.name);
              setValues({});
              setError("");
            }}
            className={`rounded-full border px-3 py-1 text-xs ${
              item.name === active
                ? "border-stone-900 bg-stone-900 text-white"
                : "border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            {item.title ?? item.name}
          </button>
        ))}
      </div>

      {prompt ? (
        <div className="rounded-md border border-stone-300 bg-white p-2">
          <p className="text-xs text-stone-600">{prompt.description ?? prompt.name}</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            {prompt.arguments.map((argument) => (
              <input
                key={argument.name}
                value={values[argument.name] ?? ""}
                onChange={(event) =>
                  setValues((previous) => ({ ...previous, [argument.name]: event.target.value }))
                }
                placeholder={`${argument.name}${argument.required ? " (обязательно)" : ""}`}
                className="w-full rounded border border-stone-300 px-2 py-1 text-xs outline-none focus:border-stone-500 sm:w-56"
              />
            ))}
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                const result = await loadPromptText(prompt.name, values);
                setBusy(false);
                if (!result.ok) {
                  setError(result.text);
                  return;
                }
                onUse(result.text);
                setActive(null);
                setValues({});
              }}
              className="rounded bg-stone-900 px-3 py-1 text-xs font-medium text-white hover:bg-stone-700 disabled:opacity-60"
            >
              {busy ? "Готовим…" : "Вставить в чат"}
            </button>
          </div>
          {error ? <p className="mt-1 text-xs text-rose-800">{error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

export function ChatPanel({ prompts }: { prompts: PromptInfo[] }) {
  const { messages, sendMessage, status, error, addToolApprovalResponse } = useChat({
    // После ответа человека на подтверждение разговор продолжается сам.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });
  const [input, setInput] = useState("");
  const bottom = useRef<HTMLDivElement>(null);

  const busy = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, status]);

  function submit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    sendMessage({ text: trimmed });
    setInput("");
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-lg border border-stone-300 bg-white p-3 text-xs text-stone-600">
        Ассистент вызывает инструменты MCP-сервера: приём заказа, назначение мастера, смену
        статуса, выдачу, отмену, расчёт стоимости и отчёты. Отмена и выдача выполняются только
        после подтверждения кнопками в ленте.
      </div>

      <div className="min-h-[18rem] space-y-3 rounded-lg border border-stone-300 bg-white p-3">
        {messages.length === 0 ? (
          <p className="text-sm text-stone-500">
            Спросите, например: «Покажи готовые заказы» или «Сколько открытых заказов у мастеров?»
          </p>
        ) : (
          messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
              onApprove={(id, approved) => addToolApprovalResponse({ id, approved })}
            />
          ))
        )}
        {error ? (
          <p role="alert" className="rounded-md border border-rose-300 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            Модель недоступна: {error.message}. Панель продолжает работать без неё.
          </p>
        ) : null}
        <div ref={bottom} />
      </div>

      {busy ? (
        <p className="flex items-center gap-2 text-xs text-stone-600">
          <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-stone-500" />
          Модель думает… Первый ответ может идти до минуты.
        </p>
      ) : null}

      <PromptPicker prompts={prompts} onUse={submit} />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit(input);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={busy}
          placeholder={busy ? "Дождитесь ответа модели…" : "Вопрос ассистенту"}
          className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500 disabled:bg-stone-100"
        />
        <button
          type="submit"
          disabled={busy || input.trim().length === 0}
          className="rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60"
        >
          Отправить
        </button>
      </form>
    </div>
  );
}
