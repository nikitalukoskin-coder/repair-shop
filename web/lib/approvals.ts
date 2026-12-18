/**
 * Единственное место, где перечислены операции, требующие согласия человека.
 * Флаг toolApproval для чата строится из этого списка. В панели для каждой
 * операции из списка есть отдельная страница подтверждения, а Server Action
 * не вызывает MCP без явной отметки подтверждения.
 */

export const NEEDS_APPROVAL = ["cancel_order", "issue_order"] as const;

export type DangerousTool = (typeof NEEDS_APPROVAL)[number];

export function needsApproval(toolName: string): boolean {
  return (NEEDS_APPROVAL as readonly string[]).includes(toolName);
}

/**
 * AI SDK 7 принимает подтверждение на уровне streamText: значение
 * "user-approval" означает «спросить человека перед вызовом».
 * Старый флаг needsApproval у инструмента в этой версии объявлен устаревшим.
 */
export const TOOL_APPROVAL: Record<DangerousTool, "user-approval"> = {
  cancel_order: "user-approval",
  issue_order: "user-approval",
};

export const APPROVAL_DENIED_TEXT =
  "Человек отказался выполнять операцию. Операция не выполнена, данные мастерской не изменились.";
