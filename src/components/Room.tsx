import Image, { type StaticImageData } from "next/image";
import door from "@/rooms/door.jpg";
import meter from "@/rooms/meter.jpg";
import windowPicture from "@/rooms/window.jpg";

const PICTURES: Record<RoomKind, StaticImageData> = { door, window: windowPicture, meter };

/** Booking happens at the front door, live checks at the window, and reports beside the meter. */
export type RoomKind = "door" | "window" | "meter";

/** A page inside one painted room. The page's colours follow the room (see globals.css). */
export function Room({ kind, children }: { kind: RoomKind; children: React.ReactNode }) {
  return (
    <div className={`place place--${kind}`}>
      <div className="place__picture">
        <Image key={kind} src={PICTURES[kind]} alt="" fill loading="eager" sizes="(min-width: 60rem) 42vw, 100vw" />
      </div>
      <div className="place__body">{children}</div>
    </div>
  );
}
