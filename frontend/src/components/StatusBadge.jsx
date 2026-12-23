import React from "react";

const VARIANT_STYLES = {
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  error: "bg-rose-50 text-rose-700 border-rose-200",
  info: "bg-blue-50 text-blue-700 border-blue-200",
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
};

export default function StatusBadge({
  label,
  variant = "neutral",
  showDot = false,
}) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  const dotColor =
    variant === "success"
      ? "bg-emerald-500"
      : variant === "error"
      ? "bg-rose-500"
      : variant === "warning"
      ? "bg-amber-500"
      : "bg-blue-500";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {label}
    </span>
  );
}
