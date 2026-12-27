import { SLOTS, type Slot, type Status } from "./rules";

export const STATUS_LABEL: Record<Status, string> = {
  posted: "Not paid yet",
  paid: "Waiting for a viewer",
  accepted: "Viewer booked",
  at_flat: "Viewer at the flat",
  report_ready: "Report ready",
  closed: "Done",
  cancelled: "Cancelled",
  disputed: "Being looked at",
};

export function formatDay(date: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00Z`));
}

export const when = (date: string, slot: Slot) => `${formatDay(date)}, ${SLOTS[slot].label.toLowerCase()}`;

export const pi = (amount: number) => `${amount} test Pi`;
