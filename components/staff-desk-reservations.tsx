"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { loadStaffReservationManage } from "@/app/reservation-manage-actions";
import { StaffDialog } from "@/components/staff-dialog";
import { StaffReservationManage } from "@/components/staff-reservation-manage";
import { StaffReservationSlipLink } from "@/components/staff-reservation-slip-link";
import { useStaffLocale } from "@/components/staff-locale";
import type { StaffReservationManageDetail } from "@/lib/staff-reservation-manage-types";
import {
  BOOKING_SOURCE_LABELS,
  BOOKING_SOURCES,
  type BookingSource,
} from "@/lib/booking-source";
import {
  defaultReservationsSortDir,
  ledgerFilterLabel,
  ledgerStatusLabel,
  nextReservationsSortDir,
  reservationsListHref,
  type LedgerStatusCounts,
  type ReservationRow,
  type ReservationsArriveFilter,
  type ReservationsDateMode,
  type ReservationsFindScope,
  type ReservationsLedgerFilter,
  type ReservationsPayFilter,
  type ReservationsSortDir,
  type ReservationsSortKey,
} from "@/lib/staff-reservations";
import { STAY_STATUS_LABELS } from "@/lib/stay-status";

const LEDGER_FILTERS = [
  "all",
  "upcoming",
  "confirmed",
  "pending",
  "completed",
  "cancelled",
  "no-show",
] as const satisfies readonly ReservationsLedgerFilter[];

const PAY_FILTERS = [
  "all",
  "Paid",
  "Unpaid",
  "No charge",
  "No price",
  "Transfer to verify",
] as const satisfies readonly ReservationsPayFilter[];

const ARRIVE_FILTERS = [
  "all",
  "expected",
  "checked-in",
  "checked-out",
] as const satisfies readonly ReservationsArriveFilter[];

const SORT_COLUMNS: { key: ReservationsSortKey; labelKey: string }[] = [
  { key: "bed", labelKey: "reservations.bed" },
  { key: "guest", labelKey: "reservations.guest" },
  { key: "stay", labelKey: "reservations.stay" },
  { key: "booked", labelKey: "reservations.booked" },
  { key: "room", labelKey: "common.room" },
  { key: "source", labelKey: "reservations.source" },
  { key: "payment", labelKey: "reservations.payment" },
  { key: "status", labelKey: "common.status" },
];

type FilterBase = {
  from: string;
  to: string;
  dateMode: ReservationsDateMode;
  ledger: ReservationsLedgerFilter;
  source: BookingSource | "website" | "all";
  query: string;
  room: string;
  pay: ReservationsPayFilter;
  arrive: ReservationsArriveFilter;
  needsRoom: boolean;
  scope: ReservationsFindScope;
  sort: ReservationsSortKey;
  dir: ReservationsSortDir;
};

function deskStatusTone(status: ReservationRow["ledgerStatus"]) {
  switch (status) {
    case "pending":
      return "warning";
    case "cancelled":
    case "no-show":
      return "cleared";
    case "completed":
      return "complete";
    default:
      return "open";
  }
}

function arriveFilterLabel(
  filter: ReservationsArriveFilter,
  t: (key: string) => string,
) {
  if (filter === "all") {
    return t("reservations.allArrivals");
  }
  if (filter === "checked-in") {
    return t("reservations.inHouse");
  }
  return STAY_STATUS_LABELS[filter];
}

export function StaffDeskReservations({
  rows,
  matchedCount,
  counts,
  filterBase,
  roomOptions,
  returnTo,
  initialOpenId = null,
  searchAllDates = false,
  warnings = [],
  formError = null,
  notice = null,
  openReturnTo,
}: {
  rows: ReservationRow[];
  matchedCount: number;
  counts: LedgerStatusCounts;
  filterBase: FilterBase;
  roomOptions: string[];
  returnTo: string;
  openReturnTo?: string;
  initialOpenId?: string | null;
  searchAllDates?: boolean;
  warnings?: string[];
  formError?: string | null;
  notice?: string | null;
}) {
  const { t } = useStaffLocale();
  const [selectedId, setSelectedId] = useState<string | null>(initialOpenId);
  const selected = useMemo(
    () => rows.find((row) => row.id === selectedId) ?? null,
    [rows, selectedId],
  );
  const detailCache = useRef(new Map<string, StaffReservationManageDetail>());
  const [detail, setDetail] = useState<StaffReservationManageDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(initialOpenId));
  const manageReturnTo = selected
    ? reservationsListHref({ ...filterBase, open: selected.id })
    : (openReturnTo ?? returnTo);
  const filtersActive = Boolean(
    filterBase.query ||
      filterBase.room ||
      filterBase.pay !== "all" ||
      filterBase.arrive !== "all" ||
      filterBase.needsRoom ||
      filterBase.ledger !== "all" ||
      filterBase.source !== "all",
  );

  useEffect(() => {
    if (!selected) {
      return;
    }

    const cacheKey = `${selected.kind}:${selected.databaseId ?? selected.id}`;
    const cached = detailCache.current.get(cacheKey);
    let cancelled = false;
    const request = cached
      ? Promise.resolve(cached)
      : loadStaffReservationManage({
          kind: selected.kind,
          id: selected.databaseId ?? selected.id,
        });

    request
      .then((next) => {
        if (cancelled) {
          return;
        }
        detailCache.current.set(cacheKey, next);
        setDetail(next);
        setDetailError(null);
        setDetailLoading(false);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }
        setDetailError(t("reservations.manageLoadError"));
        setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selected, t]);

  function softUrl(next: string) {
    window.history.replaceState(null, "", next);
  }

  function closeRow() {
    setSelectedId(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
    softUrl(returnTo);
  }

  function openRow(id: string) {
    setSelectedId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    softUrl(reservationsListHref({ ...filterBase, open: id }));
  }

  return (
    <div className="staff-desk__list-shell">
      <form
        action="/staff/reservations"
        className="staff-desk__find"
        method="get"
      >
        <input name="month" type="hidden" value={filterBase.from.slice(0, 7)} />
        <input name="from" type="hidden" value={filterBase.from} />
        <input name="to" type="hidden" value={filterBase.to} />
        {filterBase.dateMode !== "stay" ? (
          <input name="by" type="hidden" value={filterBase.dateMode} />
        ) : null}
        {filterBase.ledger !== "all" ? (
          <input name="ledger" type="hidden" value={filterBase.ledger} />
        ) : null}
        {filterBase.source !== "all" ? (
          <input name="source" type="hidden" value={filterBase.source} />
        ) : null}
        {filterBase.needsRoom ? (
          <input name="need" type="hidden" value="1" />
        ) : null}
        {searchAllDates && filterBase.query ? (
          <input name="scope" type="hidden" value="all" />
        ) : null}
        {filterBase.sort !== "booked" ? (
          <input name="sort" type="hidden" value={filterBase.sort} />
        ) : null}
        {filterBase.dir !== defaultReservationsSortDir(filterBase.sort) ? (
          <input name="dir" type="hidden" value={filterBase.dir} />
        ) : null}

        <div className="field-pair staff-desk__find-query">
          <label htmlFor="reservations-q">{t("common.find")}</label>
          <input
            autoComplete="off"
            defaultValue={filterBase.query}
            id="reservations-q"
            name="q"
            placeholder={t("reservations.findPlaceholder")}
            type="search"
          />
        </div>
        <div className="field-pair">
          <label htmlFor="reservations-room">{t("common.room")}</label>
          <select
            defaultValue={filterBase.room}
            id="reservations-room"
            name="room"
          >
            <option value="">{t("reservations.allRooms")}</option>
            {roomOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>
        <div className="field-pair">
          <label htmlFor="reservations-pay">{t("reservations.payment")}</label>
          <select
            defaultValue={filterBase.pay === "all" ? "" : filterBase.pay}
            id="reservations-pay"
            name="pay"
          >
            {PAY_FILTERS.map((option) => (
              <option key={option} value={option === "all" ? "" : option}>
                {option === "all" ? t("reservations.allPayments") : option}
              </option>
            ))}
          </select>
        </div>
        <div className="field-pair">
          <label htmlFor="reservations-arrive">{t("reservations.arrival")}</label>
          <select
            defaultValue={filterBase.arrive === "all" ? "" : filterBase.arrive}
            id="reservations-arrive"
            name="arrive"
          >
            {ARRIVE_FILTERS.map((option) => (
              <option key={option} value={option === "all" ? "" : option}>
                {arriveFilterLabel(option, t)}
              </option>
            ))}
          </select>
        </div>
        <div className="staff-desk__find-actions">
          <button className="button button--primary" type="submit">
            {t("common.search")}
          </button>
          {filtersActive ? (
            <Link
              className="button button--quiet"
              href={reservationsListHref({
                from: filterBase.from,
                to: filterBase.to,
                dateMode: filterBase.dateMode,
              })}
              prefetch={false}
            >
              {t("reservations.clearFind")}
            </Link>
          ) : null}
        </div>
      </form>

      {searchAllDates ? (
        <p className="staff-desk__hint" role="status">
          {t("reservations.findAllDates")}
        </p>
      ) : null}

      <div className="staff-desk__list-toolbar staff-desk__list-toolbar--slim">
        <span className="staff-desk__toolbar-meta">
          {rows.length
            ? `${rows.length} ${t("reservations.countLabel")}${
                matchedCount !== rows.length
                  ? ` · ${matchedCount} ${t("reservations.matched")}`
                  : ""
              }`
            : filterBase.query
              ? t("reservations.emptyFind")
              : t("reservations.empty")}
        </span>
      </div>

      {notice ? (
        <p className="form-message form-message--success" role="status">
          {notice}
        </p>
      ) : null}

      {warnings.map((message) => (
        <p
          className="form-message form-message--warning"
          key={message}
          role="status"
        >
          {message} {t("reservations.partialWarn")}
        </p>
      ))}

      <div
        className="staff-desk__filter-row"
        aria-label={t("reservations.statusFilter")}
        role="group"
      >
        {LEDGER_FILTERS.map((key) => (
          <Link
            aria-current={filterBase.ledger === key ? "true" : undefined}
            className={[
              "staff-desk__chip",
              filterBase.ledger === key ? "staff-desk__chip--active" : "",
              key === "pending" && counts.pending > 0
                ? "staff-desk__chip--urgent"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
            href={reservationsListHref({ ...filterBase, ledger: key })}
            key={key}
            prefetch={false}
          >
            {ledgerFilterLabel(key)} · {counts[key]}
          </Link>
        ))}
      </div>

      <div
        className="staff-desk__filter-row"
        aria-label={t("reservations.sourceFilter")}
        role="group"
      >
        <Link
          aria-current={filterBase.source === "all" ? "true" : undefined}
          className={[
            "staff-desk__chip",
            filterBase.source === "all" ? "staff-desk__chip--active" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          href={reservationsListHref({ ...filterBase, source: "all" })}
          prefetch={false}
        >
          {t("reservations.allSources")}
        </Link>
        {BOOKING_SOURCES.map((value) => (
          <Link
            aria-current={filterBase.source === value ? "true" : undefined}
            className={[
              "staff-desk__chip",
              filterBase.source === value ? "staff-desk__chip--active" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            href={reservationsListHref({ ...filterBase, source: value })}
            key={value}
            prefetch={false}
          >
            {BOOKING_SOURCE_LABELS[value]}
          </Link>
        ))}
        <Link
          aria-current={filterBase.needsRoom ? "true" : undefined}
          className={[
            "staff-desk__chip",
            filterBase.needsRoom ? "staff-desk__chip--active" : "",
            rows.some((row) => row.needsRoom) && !filterBase.needsRoom
              ? "staff-desk__chip--urgent"
              : "",
          ]
            .filter(Boolean)
            .join(" ")}
          href={reservationsListHref({
            ...filterBase,
            needsRoom: !filterBase.needsRoom,
          })}
          prefetch={false}
        >
          {t("reservations.needsRoom")}
        </Link>
      </div>

      <div className="staff-desk__panel staff-desk__panel--fill">
        {rows.length ? (
          <div className="staff-desk__table-wrap staff-desk__table-wrap--fill">
            <table className="staff-desk__table">
              <thead>
                <tr>
                  {SORT_COLUMNS.map((column) => {
                    const active = filterBase.sort === column.key;
                    const nextDir = nextReservationsSortDir(
                      filterBase.sort,
                      filterBase.dir,
                      column.key,
                    );
                    return (
                      <th
                        aria-sort={
                          active
                            ? filterBase.dir === "asc"
                              ? "ascending"
                              : "descending"
                            : "none"
                        }
                        key={column.key}
                        scope="col"
                      >
                        <Link
                          className={[
                            "staff-desk__sort",
                            active ? "staff-desk__sort--active" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          href={reservationsListHref({
                            ...filterBase,
                            sort: column.key,
                            dir: nextDir,
                          })}
                          prefetch={false}
                        >
                          <span>{t(column.labelKey)}</span>
                          <span aria-hidden="true">
                            {active
                              ? filterBase.dir === "asc"
                                ? " ↑"
                                : " ↓"
                              : ""}
                          </span>
                        </Link>
                      </th>
                    );
                  })}
                  <th scope="col">
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    className={[
                      "staff-desk__click-row",
                      row.needsRoom ? "staff-desk__click-row--urgent" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    key={`${row.kind}-${row.id}`}
                    onClick={() => openRow(row.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openRow(row.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <td>
                      <strong className="staff-desk__bed-code">
                        {row.bedCode ?? "—"}
                      </strong>
                    </td>
                    <td>
                      <strong>{row.label}</strong>
                      <small className="staff-desk__muted">
                        {" "}
                        · {row.code}
                        {row.phone ? ` · ${row.phone}` : ""}
                      </small>
                    </td>
                    <td>
                      <span>
                        {row.checkInLabel} → {row.checkOutLabel}
                      </span>
                      <small className="staff-desk__muted">
                        {" "}
                        · {row.nights}{" "}
                        {row.nights === 1
                          ? t("reservations.night")
                          : t("reservations.nights")}
                      </small>
                    </td>
                    <td>{row.bookedLabel ?? "—"}</td>
                    <td>
                      {row.sublabel}
                      {row.doorLabel ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {row.doorLabel}
                        </small>
                      ) : row.needsRoom ? (
                        <small className="staff-desk__muted staff-desk__muted--warn">
                          {" "}
                          · {t("reservations.needsRoom")}
                        </small>
                      ) : null}
                    </td>
                    <td>{row.sourceLabel}</td>
                    <td>
                      {row.moneyLabel ? (
                        <>
                          <strong>{row.moneyLabel}</strong>
                          <small className="staff-desk__muted">
                            {" "}
                            · {row.payLabel}
                          </small>
                        </>
                      ) : (
                        row.payLabel
                      )}
                    </td>
                    <td>
                      <span
                        className={`desk-status desk-status--${deskStatusTone(row.ledgerStatus)}`}
                      >
                        {ledgerStatusLabel(row.ledgerStatus)}
                      </span>
                    </td>
                    <td>
                      <StaffReservationSlipLink
                        id={row.databaseId}
                        kind={row.kind}
                        stopRowClick
                      >
                        {t("reservations.preview")}
                      </StaffReservationSlipLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="staff-desk__empty-state">
            <h2>
              {filterBase.query
                ? t("reservations.emptyFind")
                : t("reservations.empty")}
            </h2>
            <p>
              {filterBase.query && !searchAllDates
                ? t("reservations.emptyFindHint")
                : filterBase.query
                  ? t("reservations.emptyFindAllHint")
                  : t("reservations.emptyHint")}
            </p>
            {filterBase.query && !searchAllDates ? (
              <Link
                className="button button--primary"
                href={reservationsListHref({
                  ...filterBase,
                  scope: "all",
                })}
                prefetch={false}
              >
                {t("reservations.searchAllDates")}
              </Link>
            ) : (
              <Link
                className="button button--secondary"
                href={reservationsListHref({
                  from: filterBase.from,
                  to: filterBase.to,
                })}
                prefetch={false}
              >
                {t("reservations.showAll")}
              </Link>
            )}
          </div>
        )}
      </div>

      <StaffDialog
        closeLabel={t("common.close")}
        onClose={closeRow}
        open={Boolean(selected)}
        title={selected?.label ?? t("reservations.title")}
        wide
        footer={
          selected ? (
            <div className="staff-desk__dialog-actions">
              <StaffReservationSlipLink
                className="button button--secondary"
                id={selected.databaseId}
                kind={selected.kind}
              >
                {t("reservations.preview")}
              </StaffReservationSlipLink>
              <Link
                className="button button--quiet"
                href={selected.href}
                prefetch={false}
              >
                {t("reservations.openCalendar")}
              </Link>
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <dl className="staff-desk__detail-list">
              <div>
                <dt>{t("reservations.code")}</dt>
                <dd>{selected.code}</dd>
              </div>
              <div>
                <dt>{t("common.status")}</dt>
                <dd>
                  {ledgerStatusLabel(selected.ledgerStatus)}
                  {selected.statusLabel !==
                  ledgerStatusLabel(selected.ledgerStatus)
                    ? ` · ${selected.statusLabel}`
                    : ""}
                </dd>
              </div>
            </dl>
            {detailLoading ? (
              <p className="staff-desk__hint" role="status">
                {t("reservations.manageLoading")}
              </p>
            ) : null}
            {detailError ? (
              <p className="form-message form-message--error" role="alert">
                {detailError}
              </p>
            ) : null}
            {detail ? (
              <StaffReservationManage
                detail={detail}
                formError={formError}
                returnTo={manageReturnTo}
              />
            ) : null}
          </>
        ) : null}
      </StaffDialog>
    </div>
  );
}
