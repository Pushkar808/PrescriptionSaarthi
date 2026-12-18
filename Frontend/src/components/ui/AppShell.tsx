import React from "react";

interface AppShellProps {
  children: React.ReactNode;
  className?: string;
}

export function AppShell({ children, className = "" }: AppShellProps) {
  return (
    <div
      className={`min-h-screen max-w-[390px] mx-auto flex flex-col p-page-margin ${className}`}
    >
      {children}
    </div>
  );
}
