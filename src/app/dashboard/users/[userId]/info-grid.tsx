import type { ComponentType, ReactNode } from "react";

/** A titled block of label/value pairs (used by the Overview and Access tabs). */
export function InfoSection({
  icon: Icon,
  title,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-4 w-4 text-muted-foreground" />
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-x-6 gap-y-4 rounded-md border p-4 sm:grid-cols-2">
        {children}
      </div>
    </section>
  );
}

export function InfoField({
  label,
  children,
}: {
  label: string;
  children?: ReactNode;
}) {
  const empty = children === null || children === undefined || children === "";
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-0.5 break-words text-sm font-medium">
        {empty ? <span className="text-muted-foreground">—</span> : children}
      </div>
    </div>
  );
}