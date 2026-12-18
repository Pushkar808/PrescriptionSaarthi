import React from "react";

export type BadgeVariant =
  | "success"
  | "warning"
  | "error"
  | "status"
  | "neutral"
  | "secondary";

interface StatusBadgeProps {
  variant: BadgeVariant;
  icon?: string;
  label: string;
  tabular?: boolean;
  className?: string;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  success: "bg-success-container text-on-success-container",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-light-error-container text-light-on-error-container",
  status: "bg-light-surface-variant text-light-primary border border-light-outline-variant",
  neutral: "bg-light-surface-variant text-light-on-surface-variant",
  secondary: "bg-light-secondary-container text-light-on-secondary-container",
};

export function StatusBadge({
  variant,
  icon,
  label,
  tabular = false,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full shrink-0 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {icon ? (
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span
        className={`font-label text-label-sm whitespace-nowrap ${
          tabular ? "tabular-nums" : ""
        }`}
      >
        {label}
      </span>
    </span>
  );
}
