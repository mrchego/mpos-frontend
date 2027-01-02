import { Input } from "@/components/ui/input";
import { formatQuantity, quantityInputValue } from "@/lib/quantity";
import { useCompanyMoney } from "@/lib/use-company-money";
import type { StockTakeLine } from "../type";

export function CountLine({ line, draft, editable, reveal, onChange }: {
  line: StockTakeLine;
  draft: string | undefined;
  editable: boolean;
  reveal: boolean;
  onChange: (value: string) => void;
}) {
  const { formatMoney } = useCompanyMoney();
  const variance = line.variance === null ? null : Number(line.variance);
  // A saved variance is out of date the moment the count is edited.
  const showVariance = reveal && draft === undefined && variance !== null;

  return (
    <li className="grid grid-cols-[1fr_8rem] items-center gap-x-3 gap-y-1 p-3 text-sm sm:grid-cols-[1fr_8rem_16rem]">
      <div className="min-w-0">
        <p className="truncate font-medium">{line.name}</p>
        <p className="text-muted-foreground">{line.code}</p>
      </div>
      {editable ? (
        <Input type="number" inputMode="decimal" min="0" step="0.001"
          aria-label={`Counted ${line.name} in ${line.unit}`} placeholder={line.unit}
          value={draft ?? quantityInputValue(line.countedQuantity)}
          onChange={(e) => onChange(e.target.value)} />
      ) : (
        <p className="text-right tabular-nums">{formatQuantity(line.countedQuantity, line.unit)}</p>
      )}
      {showVariance && (
        <p className={`col-span-2 tabular-nums sm:col-span-1 sm:text-right ${variance < 0 ? "text-destructive" : "text-muted-foreground"}`}>
          Expected {formatQuantity(line.expectedQuantity, line.unit)}.{" "}
          {variance === 0
            ? "Matches"
            : `${variance < 0 ? "Short" : "Over"} ${formatQuantity(Math.abs(variance), line.unit)} (${formatMoney(Math.abs(Number(line.varianceValue)))})`}
        </p>
      )}
    </li>
  );
}
