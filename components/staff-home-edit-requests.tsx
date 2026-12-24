"use client";

import { useState } from "react";
import {
  confirmDeskEditRequest,
  rejectDeskEditRequest,
} from "@/app/desk-actions";
import {
  DeskQuietForm,
  deskPendingLabel,
} from "@/components/desk-quiet-form";
import { StaffDialog } from "@/components/staff-dialog";
import { useStaffLocale } from "@/components/staff-locale";
import {
  deskEditKindLabel,
  type DeskExpenseEditProposal,
  type DeskLaundryEditProposal,
  type DeskRecordEditRequest,
  type DeskTripEditProposal,
} from "@/lib/desk-edit-requests";
import { formatLaundryMeasure } from "@/lib/desk-laundry";
import { formatSatang } from "@/lib/desk-money";

function proposalLines(request: DeskRecordEditRequest) {
  if (request.recordKind === "laundry") {
    const proposed = request.proposed as DeskLaundryEditProposal;
    return [
      `Name: ${proposed.name}`,
      `Category: ${proposed.category}`,
      `Measure: ${formatLaundryMeasure(proposed)}`,
      `Price: ${formatSatang(proposed.priceSatang)}`,
      `Status: ${proposed.status}`,
      `Note: ${proposed.staffNote || "—"}`,
    ];
  }
  if (request.recordKind === "trip") {
    const proposed = request.proposed as DeskTripEditProposal;
    return [
      `Trip: ${proposed.name}`,
      `Guest: ${proposed.guestName || "—"}`,
      `Phone: ${proposed.guestPhone || "—"}`,
      `Email: ${proposed.guestEmail || "—"}`,
      `Trip date: ${proposed.tripDate}`,
      `Pickup: ${proposed.pickupTime || "—"}`,
      `Sold: ${proposed.saleDate}`,
      `Guests: ${proposed.guests}`,
      `Amount: ${formatSatang(proposed.amountSatang)}`,
      `Status: ${proposed.paidStatus === "paid" ? "Paid" : "Unpaid"}`,
      `Tour cost: ${formatSatang(proposed.tourCostSatang)}`,
      `Tour commission: ${formatSatang(proposed.commissionSatang)}`,
      `Payment: ${proposed.paymentStatus}`,
      `Note: ${proposed.staffNote || "—"}`,
    ];
  }
  const proposed = request.proposed as DeskExpenseEditProposal;
  return [
    `Charge: ${proposed.name}`,
    `Cost: ${formatSatang(proposed.amountSatang)}`,
    `Date: ${proposed.expenseDate}`,
    `Note: ${proposed.staffNote || "—"}`,
  ];
}

export function StaffHomeEditRequests({
  requests,
  canDecide,
}: {
  requests: DeskRecordEditRequest[];
  canDecide: boolean;
}) {
  const { t } = useStaffLocale();
  const [open, setOpen] = useState(canDecide && requests.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(
    requests[0]?.id ?? null,
  );
  const selected =
    requests.find((request) => request.id === selectedId) ?? requests[0] ?? null;

  return (
    <>
      <section
        className="staff-home-board__section"
        aria-label={t("deskEdit.homeTitle")}
      >
        <header className="staff-home-board__section-head">
          <h2>{t("deskEdit.homeTitle")}</h2>
          <span className="staff-home-board__count">{requests.length}</span>
        </header>
        {!requests.length ? (
          <p className="staff-home-board__empty">{t("deskEdit.homeEmpty")}</p>
        ) : (
          <ul className="staff-home-board__list">
            {requests.map((request) => (
              <li key={request.id}>
                <button
                  className="staff-home-board__row staff-home-board__row--action"
                  onClick={() => {
                    setSelectedId(request.id);
                    setOpen(true);
                  }}
                  type="button"
                >
                  <strong>{request.recordLabel}</strong>
                  <span>
                    {deskEditKindLabel(request.recordKind)} · {request.requestedBy}
                  </span>
                  <span className="staff-home-board__cta">
                    {canDecide ? t("deskEdit.review") : t("deskEdit.awaitingShort")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <StaffDialog
        onClose={() => setOpen(false)}
        open={open && Boolean(selected)}
        title={selected?.recordLabel ?? t("deskEdit.homeTitle")}
      >
        {selected ? (
          <div className="staff-desk__form staff-desk__form--dialog">
            <p className="form-message" role="status">
              {canDecide
                ? t("deskEdit.adminReview")
                : t("deskEdit.awaiting")}
            </p>
            <p>
              {deskEditKindLabel(selected.recordKind)} · {selected.requestedBy}
            </p>
            <ul>
              {proposalLines(selected).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {canDecide ? (
              <div className="staff-desk__dialog-actions">
                <DeskQuietForm
                  action={confirmDeskEditRequest}
                  onSuccess={() => setOpen(false)}
                >
                  {(pending) => (
                    <>
                      <input name="id" type="hidden" value={selected.id} />
                      <button
                        className="button button--primary"
                        disabled={pending}
                        type="submit"
                      >
                        {deskPendingLabel(
                          pending,
                          t("deskEdit.confirm"),
                          t("common.saving"),
                        )}
                      </button>
                    </>
                  )}
                </DeskQuietForm>
                <DeskQuietForm
                  action={rejectDeskEditRequest}
                  onSuccess={() => setOpen(false)}
                >
                  {(pending) => (
                    <>
                      <input name="id" type="hidden" value={selected.id} />
                      <button
                        className="button button--secondary"
                        disabled={pending}
                        type="submit"
                      >
                        {deskPendingLabel(
                          pending,
                          t("deskEdit.reject"),
                          t("common.saving"),
                        )}
                      </button>
                    </>
                  )}
                </DeskQuietForm>
              </div>
            ) : null}
          </div>
        ) : null}
      </StaffDialog>
    </>
  );
}
