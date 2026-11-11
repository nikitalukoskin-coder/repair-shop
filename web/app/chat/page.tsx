import { ChatPanel } from "@/components/ChatPanel";
import { getPrompts } from "@/lib/panel";

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const prompts = await getPrompts();

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Чат-ассистент</h1>
        <p className="mt-1 text-sm text-stone-600">
          Модель получает инструменты MCP-сервера и вызывает их сама. Каждый вызов виден в ленте:
          имя, аргументы, результат или отказ.
        </p>
      </div>
      <ChatPanel prompts={prompts.ok ? prompts.data : []} />
      {!prompts.ok ? (
        <p className="text-xs text-stone-500">
          Промпты не загрузились: {prompts.error}
        </p>
      ) : null}
    </div>
  );
}
