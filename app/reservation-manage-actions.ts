"use server";

import { loadStaffReservationManageDetail } from "@/lib/staff-reservation-manage";
import type { StaffReservationManageDetail } from "@/lib/staff-reservation-manage-types";
import type { ReservationRowKind } from "@/lib/staff-reservations";
import {
  requireStaffSessionDetails,
  staffCanWriteCalendar,
} from "@/lib/staff-auth";

export async function loadStaffReservationManage(input: {
  kind: ReservationRowKind;
  id: string;
}): Promise<StaffReservationManageDetail> {
  const session = await requireStaffSessionDetails();
  const kind = input.kind === "channel" ? "channel" : "website";
  return loadStaffReservationManageDetail({
    kind,
    id: input.id,
    canWrite: staffCanWriteCalendar(session),
  });
}
