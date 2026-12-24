"use client";

import Link from "next/link";
import { useState } from "react";
import {
  createTourSale,
  deleteTourSale,
  updateTourSale,
} from "@/app/desk-actions";
import { StaffDeskActionsMenu } from "@/components/staff-desk-actions-menu";
import {
  DeskQuietForm,
  deskPendingLabel,
} from "@/components/desk-quiet-form";
import { StaffDeskEditPending } from "@/components/staff-desk-edit-pending";
import { StaffDialog } from "@/components/staff-dialog";
import { useStaffLocale } from "@/components/staff-locale";
import {
  pendingDeskEditForRecord,
  type DeskRecordEditRequest,
} from "@/lib/desk-edit-requests";
import { formatSatang, satangToBaht } from "@/lib/desk-money";
import {
  DESK_TOUR_PAID_STATUSES,
  DESK_TOUR_PAYMENT_STATUSES,
  type DeskTourPaidStatus,
  type DeskTourPaymentStatus,
  type DeskTourSale,
} from "@/lib/desk-ops-data";

function formatDay(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function paymentLabel(status: DeskTourPaymentStatus, t: (key: string) => string) {
  switch (status) {
    case "stripe":
      return t("trips.payStripe");
    case "qr":
      return t("trips.payQr");
    case "cash":
      return t("trips.payCash");
    default:
      return t("trips.payUnpaid");
  }
}

function paidLabel(status: DeskTourPaidStatus, t: (key: string) => string) {
  return status === "paid" ? t("laundry.paid") : t("laundry.unpaid");
}

function TripSaleFields({
  idPrefix,
  todayIso,
  pending,
  t,
  sale,
  submitLabel,
  primary,
  requestMode,
}: {
  idPrefix: string;
  todayIso: string;
  pending: boolean;
  t: (key: string) => string;
  sale?: DeskTourSale | null;
  submitLabel: string;
  primary?: boolean;
  requestMode?: boolean;
}) {
  return (
    <>
      <div className="field-pair">
        <label htmlFor={`${idPrefix}-name`}>{t("trips.name")}</label>
        <input
          defaultValue={sale?.name ?? ""}
          id={`${idPrefix}-name`}
          name="name"
          required
        />
      </div>
      <div className="field-pair">
        <label htmlFor={`${idPrefix}-guest`}>{t("trips.guest")}</label>
        <input
          defaultValue={sale?.guestName ?? ""}
          id={`${idPrefix}-guest`}
          name="guest-name"
        />
      </div>
      <div className="staff-desk__field-grid">
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-phone`}>{t("trips.phone")}</label>
          <input
            defaultValue={sale?.guestPhone ?? ""}
            id={`${idPrefix}-phone`}
            name="guest-phone"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-email`}>{t("trips.email")}</label>
          <input
            defaultValue={sale?.guestEmail ?? ""}
            id={`${idPrefix}-email`}
            name="guest-email"
            type="email"
          />
        </div>
      </div>
      <div className="staff-desk__field-grid">
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-run-date`}>{t("trips.tripDate")}</label>
          <input
            defaultValue={sale?.tripDate || sale?.saleDate || todayIso}
            id={`${idPrefix}-run-date`}
            name="trip-date"
            required
            type="date"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-pickup`}>{t("trips.pickupTime")}</label>
          <input
            defaultValue={sale?.pickupTime?.trim() ?? ""}
            id={`${idPrefix}-pickup`}
            name="pickup-time"
            type="time"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-sale-date`}>{t("trips.soldDate")}</label>
          <input
            defaultValue={sale?.saleDate ?? todayIso}
            id={`${idPrefix}-sale-date`}
            name="sale-date"
            required
            type="date"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-paid`}>{t("common.status")}</label>
          <select
            defaultValue={sale?.paidStatus ?? "unpaid"}
            id={`${idPrefix}-paid`}
            name="paid-status"
          >
            {DESK_TOUR_PAID_STATUSES.map((status) => (
              <option key={status} value={status}>
                {paidLabel(status, t)}
              </option>
            ))}
          </select>
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-pay`}>{t("trips.payment")}</label>
          <select
            defaultValue={sale?.paymentStatus ?? "unpaid"}
            id={`${idPrefix}-pay`}
            name="payment-status"
          >
            {DESK_TOUR_PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {paymentLabel(status, t)}
              </option>
            ))}
          </select>
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-guests`}>{t("trips.guests")}</label>
          <input
            defaultValue={sale?.guests ?? 1}
            id={`${idPrefix}-guests`}
            inputMode="numeric"
            min={1}
            name="guests"
            required
            step={1}
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-amount`}>{t("trips.amount")}</label>
          <input
            defaultValue={sale ? satangToBaht(sale.amountSatang) : undefined}
            id={`${idPrefix}-amount`}
            inputMode="decimal"
            min={0}
            name="amount-baht"
            required
            step="0.01"
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-cost`}>{t("trips.tourCost")}</label>
          <input
            defaultValue={sale ? satangToBaht(sale.tourCostSatang) : "0"}
            id={`${idPrefix}-cost`}
            inputMode="decimal"
            min={0}
            name="tour-cost-baht"
            required
            step="0.01"
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-commission`}>{t("trips.commission")}</label>
          <input
            defaultValue={sale ? satangToBaht(sale.commissionSatang) : "0"}
            id={`${idPrefix}-commission`}
            inputMode="decimal"
            min={0}
            name="commission-baht"
            required
            step="0.01"
            type="number"
          />
        </div>
      </div>
      <div className="field-pair">
        <label htmlFor={`${idPrefix}-note`}>{t("common.note")}</label>
        <textarea
          defaultValue={sale?.staffNote ?? ""}
          id={`${idPrefix}-note`}
          name="staff-note"
          rows={2}
        />
      </div>
      <button
        className={primary ? "button button--primary" : "button button--secondary"}
        disabled={pending}
        type="submit"
      >
        {deskPendingLabel(
          pending,
          submitLabel,
          requestMode ? t("deskEdit.requesting") : t("common.saving"),
        )}
      </button>
    </>
  );
}

export function StaffDeskTrips({
  sales,
  totalSatang,
  todayIso,
  returnTo,
  canApplyEdits = true,
  canCancelOwn = false,
  currentSubject = "",
  pendingRequests = [],
}: {
  sales: DeskTourSale[];
  totalSatang: number;
  todayIso: string;
  returnTo: string;
  canApplyEdits?: boolean;
  canCancelOwn?: boolean;
  currentSubject?: string;
  pendingRequests?: DeskRecordEditRequest[];
}) {
  const { t, locale } = useStaffLocale();
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [requestNotice, setRequestNotice] = useState(false);
  const selected = sales.find((sale) => sale.id === selectedId) ?? null;
  const selectedPending = selected
    ? pendingDeskEditForRecord(pendingRequests, "trip", selected.id)
    : null;

  return (
    <div className="staff-desk__list-shell staff-desk__expenses">
      <div className="staff-desk__list-toolbar staff-desk__list-toolbar--slim">
        <span className="staff-desk__toolbar-meta">
          {sales.length
            ? `${sales.length} ${t("trips.countLabel")}`
            : t("trips.empty")}
        </span>
        <StaffDeskActionsMenu label={t("common.actions")}>
          <button
            className="staff-desk__actions-item"
            onClick={() => setAdding(true)}
            role="menuitem"
            type="button"
          >
            {t("trips.add")}
          </button>
        </StaffDeskActionsMenu>
      </div>

      {requestNotice ? <StaffDeskEditPending /> : null}

      <div className="staff-desk__panel staff-desk__panel--fill">
        {sales.length ? (
          <div className="staff-desk__table-wrap staff-desk__table-wrap--fill">
            <table className="staff-desk__table">
              <thead>
                <tr>
                  <th>{t("trips.name")}</th>
                  <th>{t("trips.tripDate")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("trips.guests")}</th>
                  <th>{t("trips.amount")}</th>
                  <th>{t("trips.tourCost")}</th>
                  <th>{t("trips.commission")}</th>
                  <th>
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr
                    className="staff-desk__click-row"
                    key={sale.id}
                    onClick={() => setSelectedId(sale.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedId(sale.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <td>
                      <strong>{sale.name}</strong>
                      {pendingDeskEditForRecord(
                        pendingRequests,
                        "trip",
                        sale.id,
                      ) ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {t("deskEdit.awaitingShort")}
                        </small>
                      ) : null}
                      {sale.guestName ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {sale.guestName}
                        </small>
                      ) : null}
                    </td>
                    <td>
                      {formatDay(sale.tripDate || sale.saleDate, locale)}
                      {sale.tripDate && sale.tripDate !== sale.saleDate ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · sold {formatDay(sale.saleDate, locale)}
                        </small>
                      ) : null}
                    </td>
                    <td>
                      <span
                        className={`desk-status desk-status--${
                          sale.paidStatus === "unpaid" ? "warning" : "paid"
                        }`}
                      >
                        {paidLabel(sale.paidStatus, t)}
                      </span>
                      {sale.paidStatus === "paid" ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {paymentLabel(sale.paymentStatus, t)}
                        </small>
                      ) : null}
                    </td>
                    <td>{sale.guests}</td>
                    <td>{formatSatang(sale.amountSatang)}</td>
                    <td>{formatSatang(sale.tourCostSatang)}</td>
                    <td>{formatSatang(sale.commissionSatang)}</td>
                    <td>
                      <Link
                        className="button button--quiet button--compact"
                        href={`/staff/trips/slip/${sale.id}`}
                        onClick={(event) => event.stopPropagation()}
                        prefetch={false}
                        target="_blank"
                      >
                        {t("trips.slip")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="staff-desk__empty-state">
            <h2>{t("trips.empty")}</h2>
            <p>{t("trips.emptyHint")}</p>
            <button
              className="button button--primary"
              onClick={() => setAdding(true)}
              type="button"
            >
              {t("trips.add")}
            </button>
          </div>
        )}
      </div>

      <footer className="staff-desk__list-footer">
        <span>
          {sales.length} {t("trips.countLabel")}
        </span>
        <strong>
          {t("desk.rangeTotal")}: {formatSatang(totalSatang)}
        </strong>
      </footer>

      <StaffDialog
        onClose={() => setAdding(false)}
        open={adding}
        title={t("trips.add")}
      >
        <DeskQuietForm
          action={createTourSale}
          className="staff-desk__form staff-desk__form--dialog"
          resetOnSuccess
          onSuccess={() => setAdding(false)}
        >
          {(pending) => (
            <>
              <input name="return-to" type="hidden" value={returnTo} />
              <TripSaleFields
                idPrefix="trip"
                pending={pending}
                primary
                submitLabel={t("trips.add")}
                t={t}
                todayIso={todayIso}
              />
            </>
          )}
        </DeskQuietForm>
      </StaffDialog>

      <StaffDialog
        onClose={() => setSelectedId(null)}
        open={Boolean(selected)}
        title={selected?.name ?? t("trips.title")}
        footer={
          selected ? (
            <div className="staff-desk__dialog-actions">
              <Link
                className="button button--primary"
                href={`/staff/trips/slip/${selected.id}`}
                prefetch={false}
                target="_blank"
              >
                {t("trips.printSlip")}
              </Link>
              <DeskQuietForm
                action={deleteTourSale}
                onSuccess={() => setSelectedId(null)}
              >
                {(pending) => (
                  <>
                    <input name="id" type="hidden" value={selected.id} />
                    <input name="return-to" type="hidden" value={returnTo} />
                    <button
                      className="button button--secondary"
                      disabled={pending}
                      type="submit"
                    >
                      {deskPendingLabel(
                        pending,
                        t("common.remove"),
                        t("common.saving"),
                      )}
                    </button>
                  </>
                )}
              </DeskQuietForm>
            </div>
          ) : null
        }
      >
        {selected ? (
          <DeskQuietForm
            action={updateTourSale}
            className="staff-desk__form staff-desk__form--dialog"
            key={selected.id}
            onSuccess={(result) => {
              if (result && "requested" in result && result.requested) {
                setRequestNotice(true);
              }
              setSelectedId(null);
            }}
          >
            {(pending) => (
              <>
                <input name="id" type="hidden" value={selected.id} />
                <input name="return-to" type="hidden" value={returnTo} />
                {selectedPending ? (
                  <StaffDeskEditPending
                    canCancelOwn={canCancelOwn}
                    currentSubject={currentSubject}
                    request={selectedPending}
                    returnTo={returnTo}
                  />
                ) : null}
                {!canApplyEdits ? (
                  <p className="staff-desk__hint">{t("deskEdit.deskHint")}</p>
                ) : null}
                <TripSaleFields
                  idPrefix="trip-edit"
                  pending={pending}
                  requestMode={!canApplyEdits}
                  sale={selected}
                  submitLabel={
                    canApplyEdits ? t("common.save") : t("deskEdit.requestChange")
                  }
                  t={t}
                  todayIso={todayIso}
                />
              </>
            )}
          </DeskQuietForm>
        ) : null}
      </StaffDialog>
    </div>
  );
}
