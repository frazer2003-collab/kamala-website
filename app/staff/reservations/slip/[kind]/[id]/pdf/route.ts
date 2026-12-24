import { NextResponse } from "next/server";
import { loadStaffReservationSlip } from "@/lib/staff-reservation-slip-load";
import { reservationSlipPdfFilename } from "@/lib/staff-reservation-slip";
import { buildReservationSlipPdf } from "@/lib/staff-reservation-slip-pdf";
import { getStaffSession } from "@/lib/staff-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ kind: string; id: string }> },
) {
  const session = await getStaffSession();
  if (!session) {
    return NextResponse.redirect(new URL("/staff/login", _request.url));
  }

  const { kind, id } = await context.params;
  const slip = await loadStaffReservationSlip(kind, id);
  if (!slip) {
    return new NextResponse("That reservation could not be found.", {
      status: 404,
    });
  }

  const bytes = await buildReservationSlipPdf(slip);
  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${reservationSlipPdfFilename(slip.confirmationCode)}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
