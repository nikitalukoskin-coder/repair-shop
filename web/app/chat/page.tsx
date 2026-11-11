import { ChatPanel } from "@/components/ChatPanel";
import { getPrompts } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const prompts = await getPrompts();

  return (
    <div className="space-y-5">
      <header>
        <p className="eyebrow">Ассистент</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-ink">Чат с ассистентом</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Модель получает инструменты MCP-сервера и вызывает их сама. Каждый вызов виден в ленте:
          имя, аргументы, результат или отказ. Опасные операции выполняются только после подтверждения.
        </p>
      </header>

      <ChatPanel prompts={prompts.ok ? prompts.data : []} />

      {!prompts.ok ? <p className="hint">Промпты не загрузились: {prompts.error}</p> : null}
    </div>
  );
}
