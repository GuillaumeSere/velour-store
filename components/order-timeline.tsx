import Link from "next/link";
import { Badge } from "./ui";
import { ORDER_STATUS } from "@/lib/orders";
import { formatDateTime } from "@/lib/format";

type Event = { status: string; message: string; createdAt: string };

/**
 * The delivery timeline. Rendered from the stored OrderEvent rows, so what a
 * customer sees here is exactly what the warehouse recorded.
 */
export function OrderTimeline({ events }: { events: Event[] }) {
  if (events.length === 0) {
    return <p className="text-label text-muted">Aucun événement enregistré pour l&apos;instant.</p>;
  }

  return (
    <ol className="relative ml-2 border-l border-line">
      {events.map((event, index) => {
        const status = ORDER_STATUS[event.status as keyof typeof ORDER_STATUS];
        const latest = index === events.length - 1;
        return (
          <li key={`${event.status}-${event.createdAt}`} className="mb-6 ml-5 last:mb-0">
            <span
              className={`absolute -left-[7px] mt-1.5 h-3 w-3 rounded-full border-2 ${
                latest ? "border-brand bg-brand" : "border-line bg-surface"
              }`}
              aria-hidden="true"
            />
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-label font-medium">{status?.label ?? event.status}</p>
              {latest && <Badge tone="brand">Étape actuelle</Badge>}
            </div>
            <p className="mt-0.5 text-body text-muted">{event.message}</p>
            <p className="mt-0.5 text-[0.75rem] text-faint">{formatDateTime(event.createdAt)}</p>
          </li>
        );
      })}
    </ol>
  );
}
