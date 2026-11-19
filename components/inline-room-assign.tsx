"use client";
import { CalendarRangeFields } from "@/components/calendar-range-fields";
import { StaffFormBusyBridge } from "@/components/staff-busy";

import { useFormStatus } from "react-dom";
import { assignStayRoomUnit } from "@/app/actions";
import type { RoomUnit, UnitOccupancy } from "@/lib/room-units";
import { getFreeDoorOptionsForAssign } from "@/lib/room-units";

type InlineRoomAssignProps = {
  kind: "booking" | "channel";
  stayId: string;
  roomId: string;
  arrivalDate: string;
  departureDate: string;
  monthKey: string;
  fromIso?: string;
  toIso?: string;
  roomUnits: RoomUnit[];
  occupancies: UnitOccupancy[];
  guestLabel: string;
  roomShortNameById?: ReadonlyMap<string, string>;
};

function AssignSelect({
  stayId,
  guestLabel,
  available,
}: {
  stayId: string;
  guestLabel: string;
  available: { unit: RoomUnit; label: string }[];
}) {
  const { pending } = useFormStatus();

  return (
    <>
      <label className="sr-only" htmlFor={`inline-assign-${stayId}`}>
        Assign room number for {guestLabel}
      </label>
      <select
        aria-busy={pending}
        defaultValue=""
        disabled={pending}
        id={`inline-assign-${stayId}`}
        name="room-unit-id"
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onChange={(event) => {
          if (!event.currentTarget.value || pending) {
            return;
          }
          event.currentTarget.form?.requestSubmit();
        }}
        required
      >
        <option disabled value="">
          {pending ? "…" : "Room #"}
        </option>
        {available.map(({ unit, label }) => (
          <option key={unit.id} value={unit.id}>
            {label}
          </option>
        ))}
      </select>
    </>
  );
}

export function InlineRoomAssign({
  kind,
  stayId,
  arrivalDate,
  departureDate,
  monthKey,
  fromIso,
  toIso,
  roomUnits,
  occupancies,
  guestLabel,
  roomShortNameById,
}: InlineRoomAssignProps) {
  // Every free door, not only this stay's type — park-and-swap needs the other
  // stay's door (Superior ↔ Family GF). Assign updates room type with the door.
  const available = getFreeDoorOptionsForAssign({
    units: roomUnits,
    arrivalDate,
    departureDate,
    excludeId: stayId,
    occupancies,
    roomShortNameById,
  });

  if (available.length === 0) {
    return (
      <span className="extranet-bar__assign-empty" title="No free door numbers for these dates">
        No doors free
      </span>
    );
  }

  return (
    <form action={assignStayRoomUnit} className="extranet-bar__assign">
      <StaffFormBusyBridge />
      <input name="kind" type="hidden" value={kind} />
      <input name="stay-id" type="hidden" value={stayId} />
      <CalendarRangeFields fromIso={fromIso} monthKey={monthKey} toIso={toIso} />
      <input name="guest-label" type="hidden" value={guestLabel} />
      <AssignSelect available={available} guestLabel={guestLabel} stayId={stayId} />
    </form>
  );
}
