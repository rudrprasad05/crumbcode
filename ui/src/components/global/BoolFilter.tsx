"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

/** Three-way select for an optional boolean filter: all, true, false. */
export function BoolFilter({
  value,
  onChange,
  allLabel,
  trueLabel,
  falseLabel,
}: {
  value: boolean | undefined;
  onChange: (v: boolean | undefined) => void;
  allLabel: string;
  trueLabel: string;
  falseLabel: string;
}) {
  const current = value === undefined ? "all" : value ? "true" : "false";
  return (
    <Select
      value={current}
      onValueChange={(v) => onChange(v === "all" ? undefined : v === "true")}
    >
      <SelectTrigger className="w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{allLabel}</SelectItem>
        <SelectItem value="true">{trueLabel}</SelectItem>
        <SelectItem value="false">{falseLabel}</SelectItem>
      </SelectContent>
    </Select>
  );
}
