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
  "approval-responded": "подтверждено",
  "output-available": "готово",
  "output-error": "ошибка",
  "output-denied": "отклонено",
};

function stateTone(state: string): string {
  if (state === "output-available") return "border-emerald-200 bg-emerald-50 text-emerald-800";
  if (state === "output-error" || state === "output-denied") return "border-rose-200 bg-rose-50 text-rose-800";
  if (state === "approval-requested") return "border-amber-200 bg-amber-50 text-amber-800";
  return "border-stone-200 bg-stone-100 text-stone-600";
}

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
  const broken = Boolean(output?.isError) || denied || Boolean(errorText);

  return (
    <div className={`tool-card ${broken ? "tool-card-error" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-muted ring-1 ring-line">
          <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
            <path
              d="M4 6.5 10 3l6 3.5v7L10 17l-6-3.5v-7Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path d="M10 10v7M4 6.5 10 10l6-3.5" stroke="currentColor" strokeWidth="1.3" />
          </svg>
        </span>
        <span className="text-sm font-medium text-ink">{title}</span>
        <code className="tool-code">{part.toolName}</code>
        <span className={`badge border ${stateTone(part.state)}`}>
          {STATE_LABELS[part.state] ?? part.state}
        </span>
        {needsApproval(part.toolName) ? (
          <span className="badge border-amber-200 bg-white text-amber-800">подтверждение</span>
        ) : null}
      </div>

      {args && args !== "{}" ? (
        <div className="mt-2">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="text-xs text-muted underline-offset-2 hover:text-ink hover:underline"
          >
            {open ? "Скрыть аргументы" : "Показать аргументы"}
          </button>
          {open ? (
            <pre className="mt-1.5 max-h-40 overflow-auto rounded-lg border border-line bg-white p-2.5 text-[11px] leading-relaxed text-stone-700">
              {args}
            </pre>
          ) : null}
        </div>
      ) : null}

      {part.state === "approval-requested" ? (
        <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
          <p className="text-xs text-amber-900">
            Необратимая операция. До подтверждения вызов не уходит на сервер.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onApprove(part.approval.id, true)}
              className="btn btn-primary btn-sm"
            >
              Выполнить
            </button>
            <button
              type="button"
              onClick={() => onApprove(part.approval.id, false)}
              className="btn btn-ghost btn-sm"
            >
              Отменить
            </button>
          </div>
        </div>
      ) : null}

      {output ? (
        <p
          className={`mt-2 whitespace-pre-line text-sm ${
            output.isError ? "text-rose-900" : "text-stone-800"
          }`}
        >
          {output.isError ? `Отказ сервера: ${output.text}` : output.text}
        </p>
      ) : null}

      {denied ? (
        <p className="mt-2 text-sm text-rose-900">Человек отклонил операцию. Заказ не изменён.</p>
      ) : null}

      {errorText ? <p className="mt-2 text-sm text-rose-900">Ошибка: {errorText}</p> : null}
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
        className={`w-full max-w-[42rem] space-y-2 px-3.5 py-2.5 text-sm ${
          isUser ? "bubble-user" : "bubble-bot"
        }`}
      >
        {message.parts.map((part, index) => {
          if (part.type === "text") {
            return (
              <p key={index} className="whitespace-pre-line leading-relaxed">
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
    return <p className="hint">Промпты сервера недоступны: MCP-сервер не отвечает.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Промпты</span>
        {prompts.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => {
              setActive(item.name === active ? null : item.name);
              setValues({});
              setError("");
            }}
            className={`chip ${item.name === active ? "chip-active" : ""}`}
          >
            {item.title ?? item.name}
          </button>
        ))}
      </div>

      {prompt ? (
        <div className="rounded-xl border border-line bg-paper/60 p-2.5">
          <p className="text-xs text-muted">{prompt.description ?? prompt.name}</p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
            {prompt.arguments.map((argument) => (
              <input
                key={argument.name}
                value={values[argument.name] ?? ""}
                onChange={(event) =>
                  setValues((previous) => ({ ...previous, [argument.name]: event.target.value }))
                }
                placeholder={`${argument.name}${argument.required ? " (обязательно)" : ""}`}
                className="field sm:w-56"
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
              className="btn btn-primary btn-sm"
            >
              {busy ? "Готовим…" : "Вставить в чат"}
            </button>
          </div>
          {error ? <p className="mt-1.5 text-xs text-rose-800">{error}</p> : null}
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
    <div className="card flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
              <path
                d="M12 3v3m0 12v3M3 12h3m12 0h3M5.6 5.6l2.1 2.1m8.6 8.6 2.1 2.1m0-12.8-2.1 2.1M7.7 16.3l-2.1 2.1"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Ассистент мастерской</p>
            <p className="text-[11px] text-muted">инструменты MCP · ответ потоком</p>
          </div>
        </div>
        <span className={`badge ${busy ? "border-sky-200 bg-sky-50 text-sky-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
          <span className="badge-dot" aria-hidden="true" />
          {busy ? "печатает" : "готов"}
        </span>
      </div>

      <div className="chat-scroll h-[52vh] min-h-[320px] space-y-3 overflow-y-auto bg-paper/50 p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-muted ring-1 ring-line">
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
                <path
                  d="M4 6h16v10H9l-5 4V6Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <p className="text-sm font-medium text-ink">Спросите про заказы мастерской</p>
            <p className="max-w-sm text-sm text-muted">
              Например: «Покажи готовые к выдаче заказы» или «Сколько открытых заказов у мастеров?».
              Вызовы инструментов появятся в ленте.
            </p>
          </div>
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
          <p role="alert" className="alert alert-error">
            Модель недоступна: {error.message}. Панель продолжает работать без неё.
          </p>
        ) : null}

        {busy ? (
          <div className="flex items-center gap-2 text-xs text-muted">
            <span className="flex items-center gap-1">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-muted" />
            </span>
            Модель думает… первый ответ может идти до минуты
          </div>
        ) : null}

        <div ref={bottom} />
      </div>

      <div className="space-y-3 border-t border-line bg-surface p-3">
        <PromptPicker prompts={prompts} onUse={submit} />

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit(input);
          }}
          className="flex items-center gap-2"
        >
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={busy}
            placeholder={busy ? "Дождитесь ответа модели…" : "Вопрос ассистенту"}
            className="field"
          />
          <button
            type="submit"
            disabled={busy || input.trim().length === 0}
            className="btn btn-primary shrink-0"
          >
            Отправить
          </button>
        </form>
      </div>
    </div>
  );
}
