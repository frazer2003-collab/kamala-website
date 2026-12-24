import type { StaffBooking } from "@/lib/booking-requests";
import type { Room } from "@/lib/content";
import type { PropertyCurrency } from "@/lib/currency";
import type { RoomPromotionRate } from "@/lib/pricing";
import type { StaffRoomBlock } from "@/lib/room-blocks";
import type { RoomUnit, UnitOccupancy } from "@/lib/room-units";

export type StaffReservationManageShared = {
  rooms: Room[];
  roomUnits: RoomUnit[];
  occupancies: UnitOccupancy[];
  promotions: RoomPromotionRate[];
  rateOverrides: Record<string, number>;
  currency: PropertyCurrency;
  monthKey: string;
  fromIso: string;
  toIso: string;
  canWrite: boolean;
};

export type StaffReservationManageDetail =
  | (StaffReservationManageShared & {
      kind: "website";
      booking: StaffBooking;
      canManage: boolean;
      canCancelStay: boolean;
      hasMessages: boolean;
    })
  | (StaffReservationManageShared & {
      kind: "channel";
      block: StaffRoomBlock;
      canManage: boolean;
      hasMessages: false;
    })
  | {
      kind: "missing";
      error: string;
    };
