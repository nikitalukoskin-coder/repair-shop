import "server-only";

import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createOllama } from "ai-sdk-ollama";

/**
 * Выбор модели задаётся переменными окружения: код чата от этого не меняется.
 * Основной вариант — локальная Ollama, запасной — любой OpenAI-совместимый API
 * (например, Yandex AI Studio).
 */

export const DEFAULT_OLLAMA_HOST = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434";
export const DEFAULT_MODEL = "qwen3:4b-instruct";

export function llmProvider(): "ollama" | "openai-compatible" {
  return process.env.LLM_PROVIDER === "openai-compatible" ? "openai-compatible" : "ollama";
}

export function llmModelId(): string {
  return process.env.LLM_MODEL?.trim() || DEFAULT_MODEL;
}

export function chatModel() {
  if (llmProvider() === "openai-compatible") {
    const baseURL = process.env.LLM_BASE_URL?.trim();
    if (!baseURL) {
      throw new Error("Не задана переменная LLM_BASE_URL для OpenAI-совместимого провайдера.");
    }
    const provider = createOpenAICompatible({
      name: "llm",
      baseURL,
      apiKey: process.env.LLM_API_KEY ?? "none",
    });
    return provider.chatModel(llmModelId());
  }
  const provider = createOllama({ baseURL: DEFAULT_OLLAMA_HOST });
  return provider(llmModelId());
}

/** Состояние модели для главной страницы: доступна ли Ollama и есть ли модель. */
export async function modelStatus(): Promise<{
  provider: string;
  model: string;
  online: boolean;
  hint: string;
}> {
  const provider = llmProvider();
  const model = llmModelId();
  if (provider === "openai-compatible") {
    const configured = Boolean(process.env.LLM_BASE_URL && process.env.LLM_API_KEY);
    return {
      provider: "OpenAI-совместимый API",
      model,
      online: configured,
      hint: configured
        ? "Ключ и адрес заданы; доступность провайдера проверяется при первом запросе."
        : "Задайте LLM_BASE_URL и LLM_API_KEY в .env.local.",
    };
  }

  try {
    const response = await fetch(`${DEFAULT_OLLAMA_HOST}/api/tags`, {
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`код ${response.status}`);
    const payload = (await response.json()) as { models?: { name: string }[] };
    const models = new Set((payload.models ?? []).map((item) => item.name));
    const installed = [...models].some((name) => name === model || name === `${model}:latest`);
    return {
      provider: "Ollama",
      model,
      online: true,
      hint: installed
        ? "Модель установлена."
        : `Модель не скачана: выполните ollama pull ${model}.`,
    };
  } catch {
    return {
      provider: "Ollama",
      model,
      online: false,
      hint: "Ollama не запущена: ollama serve. Панель работает и без неё.",
    };
  }
}
