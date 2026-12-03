import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Compliant: "bg-emerald-100 text-emerald-900 border-emerald-200",
    "Compliant dengan catatan": "bg-amber-100 text-amber-900 border-amber-200",
    "Non-compliant": "bg-rose-100 text-rose-900 border-rose-200",
    "Exception / Investigasi": "bg-orange-100 text-orange-950 border-orange-200",
  };

  return (
    <span
      className={cn(
        "inline-flex rounded-md border px-2 py-0.5 text-xs font-medium",
        styles[status] ?? "bg-slate-100 text-slate-800 border-slate-200",
      )}
    >
      {status}
    </span>
  );
}
