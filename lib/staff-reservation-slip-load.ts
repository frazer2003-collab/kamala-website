import { getStaffBookingById } from "@/lib/booking-requests";
import { getPropertySettings } from "@/lib/property-settings";
import { getRoomBlockById } from "@/lib/room-blocks";
import { getStaffRooms } from "@/lib/rooms";
import { attachRoomNumbers, getStaffRoomUnits } from "@/lib/room-units";
import {
  buildChannelReservationSlip,
  buildWebsiteReservationSlip,
  parseReservationSlipKind,
  type StaffReservationSlip,
} from "@/lib/staff-reservation-slip";

export async function loadStaffReservationSlip(
  kindValue: string,
  idValue: string,
): Promise<StaffReservationSlip | null> {
  const kind = parseReservationSlipKind(kindValue);
  const id = idValue.trim();
  if (!kind || !id) {
    return null;
  }

  const [settings, roomUnitsResult] = await Promise.all([
    getPropertySettings(),
    getStaffRoomUnits(),
  ]);

  if (kind === "website") {
    const booking = await getStaffBookingById(id);
    if (!booking) {
      return null;
    }
    const [numbered] = attachRoomNumbers([booking], roomUnitsResult.units);
    return buildWebsiteReservationSlip({ booking: numbered, settings });
  }

  const block = await getRoomBlockById(id);
  if (!block) {
    return null;
  }
  const [numbered] = attachRoomNumbers([block], roomUnitsResult.units);
  const rooms = await getStaffRooms();
  const roomName = rooms.find((room) => room.id === numbered.roomId)?.name;
  return buildChannelReservationSlip({
    block: numbered,
    roomName,
    settings,
  });
}
