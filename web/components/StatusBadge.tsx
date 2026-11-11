import { statusLabel } from "@/lib/status";

const styles: Record<string, string> = {
  accepted: "bg-stone-100 text-stone-700 border-stone-300",
  diagnostics: "bg-sky-50 text-sky-800 border-sky-200",
  waiting_parts: "bg-amber-50 text-amber-800 border-amber-200",
  repair: "bg-indigo-50 text-indigo-800 border-indigo-200",
  ready: "bg-emerald-50 text-emerald-800 border-emerald-200",
  issued: "bg-stone-200 text-stone-700 border-stone-300",
  cancelled: "bg-rose-50 text-rose-800 border-rose-200",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${
        styles[status] ?? "bg-stone-100 text-stone-700 border-stone-300"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}
