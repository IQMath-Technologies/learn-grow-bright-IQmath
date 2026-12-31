import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function AdminField({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0 text-sm", className)}>
      <span className="font-medium text-navy">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}
