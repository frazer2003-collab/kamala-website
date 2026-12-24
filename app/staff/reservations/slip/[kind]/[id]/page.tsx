import { notFound } from "next/navigation";
import { StaffReservationSlipEmailButton } from "@/components/staff-reservation-slip-email";
import { loadStaffReservationSlip } from "@/lib/staff-reservation-slip-load";
import {
  parseReservationSlipKind,
  reservationSlipPdfHref,
} from "@/lib/staff-reservation-slip";
import { requireStaffSession } from "@/lib/staff-auth";
import "@/app/staff-reservation-slip.css";

export const dynamic = "force-dynamic";

export default async function ReservationSlipPage({
  params,
}: {
  params: Promise<{ kind: string; id: string }>;
}) {
  await requireStaffSession();
  const { kind: kindValue, id } = await params;
  const kind = parseReservationSlipKind(kindValue);
  if (!kind) {
    notFound();
  }

  const slip = await loadStaffReservationSlip(kind, id);
  if (!slip) {
    notFound();
  }

  return (
    <main className="reservation-slip">
      <div className="reservation-slip__toolbar">
        <a
          className="button button--primary"
          download
          href={reservationSlipPdfHref(slip.kind, slip.databaseId)}
        >
          Download PDF
        </a>
        <StaffReservationSlipEmailButton
          id={slip.databaseId}
          kind={slip.kind}
        />
      </div>

      <article className="reservation-slip__card" aria-label="Stay receipt">
        <h1>{slip.propertyName}</h1>
        {slip.propertyTagline ? (
          <p className="reservation-slip__tagline">{slip.propertyTagline}</p>
        ) : null}
        <p className="reservation-slip__kind">Stay receipt</p>
        <p className="reservation-slip__issued">Issued {slip.issuedLabel}</p>

        <dl className="reservation-slip__grid">
          {slip.lines.map((line) => (
            <div key={line.label}>
              <dt>{line.label}</dt>
              <dd>{line.value}</dd>
            </div>
          ))}
        </dl>

        <div className="reservation-slip__pay">
          <p className="reservation-slip__issued">Payment</p>
          <p>
            <strong>{slip.paymentLabel}</strong>
          </p>
          {slip.stayTotalLabel ? <p>Stay total {slip.stayTotalLabel}</p> : null}
          {slip.amountPaidLabel ? (
            <p>Amount collected {slip.amountPaidLabel}</p>
          ) : null}
        </div>

        <p className="reservation-slip__footnote">{slip.footnote}</p>
        {[slip.addressLine, slip.contactPhone, slip.contactEmail].some(
          Boolean,
        ) ? (
          <p className="reservation-slip__contact">
            {[slip.addressLine, slip.contactPhone, slip.contactEmail]
              .filter(Boolean)
              .join(" · ")}
          </p>
        ) : null}
      </article>
    </main>
  );
}
