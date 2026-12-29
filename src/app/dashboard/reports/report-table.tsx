import type { ReactNode } from "react";

/** First column is the label. Scrolls sideways on a phone instead of squashing. */
export function ReportTable({ title, head, rows, action }: {
  title: string; head: string[]; rows: ReactNode[][]; action?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-lg border">
      <div className="flex items-center justify-between gap-2 border-b p-3">
        <h2 className="font-medium">{title}</h2>
        {action}
      </div>
      {rows.length === 0 ? (
        <p className="p-4 text-sm text-muted-foreground">Nothing in this period.</p>
      ) : (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground">
                {head.map((h, i) => (
                  <th key={h} scope="col" className={`whitespace-nowrap p-2 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r, n) => (
                <tr key={n}>
                  {r.map((c, i) => (
                    <td key={i} className={`p-2 ${i ? "whitespace-nowrap text-right tabular-nums" : "text-left"}`}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function Stats({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="bg-background p-3">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="break-words text-lg font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
