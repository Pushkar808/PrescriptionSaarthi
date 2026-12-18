"use client";

interface ErrorAlertProps {
  message: string;
  onDismiss?: () => void;
}

export function ErrorAlert({ message, onDismiss }: ErrorAlertProps) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="bg-light-error-container text-light-on-error-container border border-light-error/30 rounded-lg p-gutter-md flex items-start justify-between gap-gutter-sm"
    >
      <div className="flex items-start gap-gutter-sm min-w-0">
        <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
          error
        </span>
        <p className="font-body text-body-md text-pretty">{message}</p>
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-light-on-error-container/10 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            close
          </span>
        </button>
      ) : null}
    </div>
  );
}
