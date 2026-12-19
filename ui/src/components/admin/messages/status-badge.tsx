import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ContactMessageStatus } from "@/types";

export const STATUS_LABELS: Record<ContactMessageStatus, string> = {
  [ContactMessageStatus.NEW]: "New",
  [ContactMessageStatus.IN_PROGRESS]: "In progress",
  [ContactMessageStatus.DONE]: "Done",
};

const STATUS_CLASSES: Record<ContactMessageStatus, string> = {
  [ContactMessageStatus.NEW]: "bg-rose-100 text-rose-800",
  [ContactMessageStatus.IN_PROGRESS]: "bg-amber-100 text-amber-800",
  [ContactMessageStatus.DONE]: "bg-gray-100 text-gray-700",
};

export function StatusBadge({ status }: { status: ContactMessageStatus }) {
  const s = status ?? ContactMessageStatus.NEW;
  return (
    <Badge variant="secondary" className={cn("text-xs", STATUS_CLASSES[s])}>
      {STATUS_LABELS[s]}
    </Badge>
  );
}
