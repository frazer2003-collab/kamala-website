import {
  findUnitAssignmentConflict,
  getPrimaryRoomIdForUnit,
  getRoomUnitById,
  isUnitEligibleForRoom,
  type RoomUnit,
  type UnitOccupancy,
} from "@/lib/room-units";

export type DoorDropStay = {
  id: string;
  roomId: string;
  roomUnitId: string | null;
  arrivalDate: string;
  departureDate: string;
};

export type DoorDropTarget =
  | { type: "unit"; unitId: string }
  | { type: "booking"; stay: DoorDropStay }
  | { type: "unassign" };

export type DoorDropPlan =
  | { action: "noop" }
  | {
      action: "assign";
      bookingId: string;
      unitId: string;
      /** When set, stay moves to this room type with the door. */
      roomId?: string;
    }
  | { action: "unassign"; bookingId: string }
  | {
      action: "swap";
      sourceId: string;
      sourceUnitId: string;
      targetId: string;
      targetUnitId: string;
      /** Room type source should become (defaults to keeping current). */
      sourceRoomId?: string;
      /** Room type target should become (defaults to keeping current). */
      targetRoomId?: string;
    }
  | {
      action: "replace";
      sourceId: string;
      unitId: string;
      displacedId: string;
      roomId?: string;
    }
  | { action: "reject"; reason: "ineligible" | "conflict" | "unavailable" };

function canOccupyUnit(
  stay: DoorDropStay,
  unitId: string,
  units: RoomUnit[],
  occupancies: UnitOccupancy[],
  excludeIds: string[],
) {
  const unit = getRoomUnitById(units, unitId);
  if (!unit || !isUnitEligibleForRoom(unit, stay.roomId)) {
    return false;
  }
  return (
    findUnitAssignmentConflict({
      units,
      unitId,
      arrivalDate: stay.arrivalDate,
      departureDate: stay.departureDate,
      excludeIds,
      occupancies,
    }) === null
  );
}

/**
 * Room type to use when placing a stay on a door.
 * Keeps the current type when the door allows it; otherwise follows the door
 * so staff can finish a park-and-swap across Superior / Deluxe / etc.
 */
export function roomIdForDoorAssign(
  stay: DoorDropStay,
  unitId: string,
  units: RoomUnit[],
): string | null {
  const unit = getRoomUnitById(units, unitId);
  if (!unit) {
    return null;
  }
  if (isUnitEligibleForRoom(unit, stay.roomId)) {
    return stay.roomId;
  }
  const primary = getPrimaryRoomIdForUnit(unit);
  if (primary && isUnitEligibleForRoom(unit, primary)) {
    return primary;
  }
  for (const roomId of unit.roomIds) {
    if (isUnitEligibleForRoom(unit, roomId)) {
      return roomId;
    }
  }
  return null;
}

/**
 * Pure planner for calendar door drag-drop.
 * Prefer swap when both doors are mutually free; otherwise replace (take door,
 * displace the other stay to No #) when the target is replaceable.
 * Dropping onto a door of another type moves the stay onto that type.
 */
export function resolveCalendarDoorDrop({
  source,
  target,
  units,
  occupancies,
}: {
  source: DoorDropStay;
  target: DoorDropTarget;
  units: RoomUnit[];
  occupancies: UnitOccupancy[];
}): DoorDropPlan {
  if (target.type === "unassign") {
    if (!source.roomUnitId) {
      return { action: "noop" };
    }
    return { action: "unassign", bookingId: source.id };
  }

  if (target.type === "unit") {
    if (source.roomUnitId === target.unitId) {
      return { action: "noop" };
    }
    if (!getRoomUnitById(units, target.unitId)) {
      return { action: "reject", reason: "unavailable" };
    }
    const nextRoomId = roomIdForDoorAssign(source, target.unitId, units);
    if (!nextRoomId) {
      return { action: "reject", reason: "ineligible" };
    }
    const moved: DoorDropStay = { ...source, roomId: nextRoomId };
    if (!canOccupyUnit(moved, target.unitId, units, occupancies, [source.id])) {
      return { action: "reject", reason: "conflict" };
    }
    return {
      action: "assign",
      bookingId: source.id,
      unitId: target.unitId,
      ...(nextRoomId !== source.roomId ? { roomId: nextRoomId } : {}),
    };
  }

  const other = target.stay;
  if (other.id === source.id) {
    return { action: "noop" };
  }
  if (!other.roomUnitId) {
    return { action: "reject", reason: "unavailable" };
  }
  if (source.roomUnitId === other.roomUnitId) {
    return { action: "noop" };
  }

  const bothIds = [source.id, other.id];

  // Same-type or cross-type mutual swap: each takes the other's door (and type
  // when the door belongs to the other stay's type).
  if (source.roomUnitId) {
    const sourceNextRoomId = roomIdForDoorAssign(
      source,
      other.roomUnitId,
      units,
    );
    const otherNextRoomId = roomIdForDoorAssign(
      other,
      source.roomUnitId,
      units,
    );
    if (
      sourceNextRoomId &&
      otherNextRoomId &&
      canOccupyUnit(
        { ...source, roomId: sourceNextRoomId },
        other.roomUnitId,
        units,
        occupancies,
        bothIds,
      ) &&
      canOccupyUnit(
        { ...other, roomId: otherNextRoomId },
        source.roomUnitId,
        units,
        occupancies,
        bothIds,
      )
    ) {
      return {
        action: "swap",
        sourceId: source.id,
        sourceUnitId: source.roomUnitId,
        targetId: other.id,
        targetUnitId: other.roomUnitId,
        ...(sourceNextRoomId !== source.roomId
          ? { sourceRoomId: sourceNextRoomId }
          : {}),
        ...(otherNextRoomId !== other.roomId
          ? { targetRoomId: otherNextRoomId }
          : {}),
      };
    }
  }

  const replaceRoomId = roomIdForDoorAssign(source, other.roomUnitId, units);
  const sourceCanTakeTarget =
    Boolean(replaceRoomId) &&
    canOccupyUnit(
      { ...source, roomId: replaceRoomId! },
      other.roomUnitId,
      units,
      occupancies,
      bothIds,
    );

  // Replaceable: source can take the other stay's door; other goes to No #.
  if (sourceCanTakeTarget && replaceRoomId) {
    return {
      action: "replace",
      sourceId: source.id,
      unitId: other.roomUnitId,
      displacedId: other.id,
      ...(replaceRoomId !== source.roomId ? { roomId: replaceRoomId } : {}),
    };
  }

  const unit = getRoomUnitById(units, other.roomUnitId);
  if (!unit || !roomIdForDoorAssign(source, other.roomUnitId, units)) {
    return { action: "reject", reason: "ineligible" };
  }
  return { action: "reject", reason: "conflict" };
}

/** True when dropping source onto this booking would swap or replace. */
export function isCalendarDoorDropReplaceable({
  source,
  target,
  units,
  occupancies,
}: {
  source: DoorDropStay;
  target: DoorDropStay;
  units: RoomUnit[];
  occupancies: UnitOccupancy[];
}) {
  const plan = resolveCalendarDoorDrop({
    source,
    target: { type: "booking", stay: target },
    units,
    occupancies,
  });
  return plan.action === "swap" || plan.action === "replace";
}
