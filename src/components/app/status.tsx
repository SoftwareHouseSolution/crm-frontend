import { cn } from "@/lib/utils";

// A status is a coloured dot with its word (UI_PLAN A-14: colour only for status).
export function StatusDot({
  tone,
  label,
}: {
  tone: "success" | "muted" | "warning" | "info" | "destructive";
  label: string;
}) {
  const colour = {
    success: "bg-success",
    muted: "bg-muted-foreground/50",
    warning: "bg-warning",
    info: "bg-info",
    destructive: "bg-destructive",
  }[tone];
  return (
    <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap">
      <span className={cn("size-1.5 rounded-full", colour)} aria-hidden />
      {label}
    </span>
  );
}
