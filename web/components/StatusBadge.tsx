import { statusLabel } from "@/lib/status";

const TONES: Record<string, string> = {
  accepted: "border-stone-200 bg-stone-100 text-stone-700",
  diagnostics: "border-sky-200 bg-sky-50 text-sky-800",
  waiting_parts: "border-amber-200 bg-amber-50 text-amber-800",
  repair: "border-indigo-200 bg-indigo-50 text-indigo-800",
  ready: "border-emerald-200 bg-emerald-50 text-emerald-800",
  issued: "border-slate-200 bg-slate-100 text-slate-700",
  cancelled: "border-rose-200 bg-rose-50 text-rose-800",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${TONES[status] ?? "border-stone-200 bg-stone-100 text-stone-700"}`}>
      <span className="badge-dot" aria-hidden="true" />
      {statusLabel(status)}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  if (priority !== "urgent") return null;
  return (
    <span className="badge border-orange-200 bg-orange-50 text-orange-800">
      <span className="badge-dot" aria-hidden="true" />
      срочный
    </span>
  );
}
