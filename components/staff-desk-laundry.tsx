"use client";

import { useMemo, useState } from "react";
import {
  createLaundryRecord,
  deleteLaundryRecord,
  markLaundryPaid,
  receiveLaundryRecord,
  updateLaundryRecord,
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
import {
  DESK_LAUNDRY_CATEGORIES,
  DESK_LAUNDRY_STATUSES,
  DESK_SHEET_ITEMS,
  formatLaundryMeasure,
  isUnpaidReceivedLaundry,
  sheetItemLabel,
  type DeskLaundryCategory,
  type DeskLaundryStatus,
} from "@/lib/desk-laundry";
import { formatSatang, satangToBaht } from "@/lib/desk-money";
import type { DeskLaundryRecord } from "@/lib/desk-ops-data";

function dateTime(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(iso));
}

function laundryCategoryLabel(
  category: DeskLaundryCategory,
  t: (key: string) => string,
) {
  return category === "sheets" ? t("laundry.catSheets") : t("laundry.catLaundry");
}

function laundryStatusLabel(
  status: DeskLaundryStatus,
  t: (key: string) => string,
) {
  return status === "paid" ? t("laundry.paid") : t("laundry.unpaid");
}

function IconDeleteX() {
  return (
    <svg aria-hidden="true" fill="none" viewBox="0 0 20 20">
      <path
        d="M5 5l10 10M15 5 5 15"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function laundryMeasureDefaults(record?: DeskLaundryRecord | null): {
  category: DeskLaundryCategory;
  measureType: "kg" | "count";
} {
  if (!record) return { category: "laundry", measureType: "kg" };
  return {
    category: record.category,
    measureType: record.count != null && record.grams == null ? "count" : "kg",
  };
}

function LaundrySlipFields({
  idPrefix,
  sheetsOnly,
  categories,
  category,
  setCategory,
  measureType,
  setMeasureType,
  pending,
  locale,
  t,
  record,
  submitLabel,
  requestMode,
}: {
  idPrefix: string;
  sheetsOnly: boolean;
  categories: readonly DeskLaundryCategory[];
  category: DeskLaundryCategory;
  setCategory: (value: DeskLaundryCategory) => void;
  measureType: "kg" | "count";
  setMeasureType: (value: "kg" | "count") => void;
  pending: boolean;
  locale: "th" | "en";
  t: (key: string) => string;
  record?: DeskLaundryRecord | null;
  submitLabel: string;
  requestMode?: boolean;
}) {
  const sheetsMode = sheetsOnly || category === "sheets";
  const lineQty = new Map(
    (record?.lines ?? []).map((line) => [line.key, line.quantity]),
  );
  const measureDefault =
    measureType === "count"
      ? (record?.count ?? "")
      : record?.grams != null
        ? record.grams / 1000
        : "";

  return (
    <>
      <div className="field-pair">
        <label htmlFor={`${idPrefix}-name`}>{t("common.name")}</label>
        <input
          defaultValue={record?.name ?? ""}
          id={`${idPrefix}-name`}
          name="name"
          placeholder={t("laundry.placeholder")}
          required
        />
      </div>
      <div className="staff-desk__field-grid">
        <div className="field-pair">
          {sheetsOnly ? (
            <>
              <label htmlFor={`${idPrefix}-category`}>{t("laundry.category")}</label>
              <input name="category" type="hidden" value="sheets" />
              <input
                id={`${idPrefix}-category`}
                readOnly
                value={t("laundry.catSheets")}
              />
            </>
          ) : (
            <>
              <label htmlFor={`${idPrefix}-category`}>{t("laundry.category")}</label>
              <select
                id={`${idPrefix}-category`}
                name="category"
                onChange={(event) => {
                  const next = event.target.value as DeskLaundryCategory;
                  setCategory(next);
                  if (next === "sheets") setMeasureType("count");
                }}
                required
                value={category}
              >
                {categories.map((entry) => (
                  <option key={entry} value={entry}>
                    {laundryCategoryLabel(entry, t)}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        {!sheetsMode ? (
          <div className="field-pair">
            <label htmlFor={`${idPrefix}-measure-type`}>{t("laundry.measure")}</label>
            <select
              id={`${idPrefix}-measure-type`}
              name="measure-type"
              onChange={(event) =>
                setMeasureType(event.target.value === "count" ? "count" : "kg")
              }
              value={measureType}
            >
              <option value="kg">{t("laundry.kilograms")}</option>
              <option value="count">{t("laundry.pieces")}</option>
            </select>
          </div>
        ) : null}
      </div>

      {sheetsMode ? (
        <fieldset className="staff-desk__sheet-fieldset">
          <legend>{t("laundry.sheetItems")}</legend>
          <p className="staff-desk__hint">{t("laundry.sheetItemsHint")}</p>
          <div className="staff-desk__sheet-lines">
            {DESK_SHEET_ITEMS.map((item) => (
              <div className="staff-desk__sheet-line" key={item.key}>
                <label htmlFor={`${idPrefix}-sheet-${item.key}`}>
                  {sheetItemLabel(item.key, locale)}
                </label>
                <input
                  defaultValue={lineQty.get(item.key) ?? ""}
                  id={`${idPrefix}-sheet-${item.key}`}
                  inputMode="numeric"
                  min={0}
                  name={`sheet-${item.key}`}
                  step={1}
                  type="number"
                />
              </div>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-measure`}>
            {measureType === "kg" ? t("laundry.kilograms") : t("laundry.pieces")}
          </label>
          <input
            defaultValue={measureDefault}
            id={`${idPrefix}-measure`}
            inputMode="decimal"
            min={measureType === "kg" ? 0.1 : 1}
            name="measure"
            required
            step={measureType === "kg" ? 0.1 : 1}
            type="number"
          />
          <input name="type" type="hidden" value={measureType} />
        </div>
      )}

      <div className="staff-desk__field-grid">
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-price`}>{t("laundry.price")}</label>
          <input
            defaultValue={
              record ? satangToBaht(record.priceSatang) : undefined
            }
            id={`${idPrefix}-price`}
            inputMode="decimal"
            min={0}
            name="price-baht"
            placeholder="0"
            required
            step="0.01"
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-status`}>{t("common.status")}</label>
          <select
            defaultValue={record?.status ?? "unpaid"}
            id={`${idPrefix}-status`}
            name="status"
          >
            {DESK_LAUNDRY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {laundryStatusLabel(status, t)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-pair">
        <label htmlFor={`${idPrefix}-note`}>{t("common.note")}</label>
        <textarea
          defaultValue={record?.staffNote ?? ""}
          id={`${idPrefix}-note`}
          name="staff-note"
          rows={3}
        />
      </div>
      <button
        className={record ? "button button--secondary" : "button button--primary"}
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

export function StaffDeskLaundry({
  records,
  sheetsOnly = false,
  returnTo = "/staff/laundry",
  initialOpenId = null,
  canApplyEdits = true,
  canCancelOwn = false,
  currentSubject = "",
  pendingRequests = [],
}: {
  records: DeskLaundryRecord[];
  sheetsOnly?: boolean;
  returnTo?: string;
  initialOpenId?: string | null;
  canApplyEdits?: boolean;
  canCancelOwn?: boolean;
  currentSubject?: string;
  pendingRequests?: DeskRecordEditRequest[];
}) {
  const { t, locale } = useStaffLocale();
  const initialSelected =
    records.find((record) => record.id === initialOpenId) ?? null;
  const initialMeasure = laundryMeasureDefaults(initialSelected);
  const [category, setCategory] = useState<DeskLaundryCategory>(
    sheetsOnly ? "sheets" : initialSelected ? initialMeasure.category : "laundry",
  );
  const [measureType, setMeasureType] = useState<"kg" | "count">(
    sheetsOnly ? "count" : initialSelected ? initialMeasure.measureType : "kg",
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialOpenId);
  const [creating, setCreating] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null,
  );
  const [requestNotice, setRequestNotice] = useState(false);
  const selected = useMemo(
    () => records.find((record) => record.id === selectedId) ?? null,
    [records, selectedId],
  );

  const categories = sheetsOnly
    ? (["sheets"] as const satisfies readonly DeskLaundryCategory[])
    : DESK_LAUNDRY_CATEGORIES;
  const visibleRecords = sheetsOnly
    ? records.filter((record) => record.category === "sheets")
    : records;

  function openRecord(record: DeskLaundryRecord) {
    const next = laundryMeasureDefaults(record);
    setCreating(false);
    setSelectedId(record.id);
    setCategory(sheetsOnly ? "sheets" : next.category);
    setMeasureType(sheetsOnly ? "count" : next.measureType);
  }

  function openCreate() {
    setSelectedId(null);
    setCreating(true);
    setCategory(sheetsOnly ? "sheets" : "laundry");
    setMeasureType(sheetsOnly ? "count" : "kg");
  }

  function closeDialog() {
    setSelectedId(null);
    setCreating(false);
  }

  const selectedPending = selected
    ? pendingDeskEditForRecord(pendingRequests, "laundry", selected.id)
    : null;

  const addButton = (
    <button className="button button--primary" onClick={openCreate} type="button">
      {t("laundry.addSlip")}
    </button>
  );

  return (
    <div className="staff-desk__list-shell">
      <div className="staff-desk__list-toolbar staff-desk__list-toolbar--slim">
        <span className="staff-desk__toolbar-meta">
          {visibleRecords.length
            ? `${visibleRecords.length}`
            : t("laundry.empty")}
        </span>
        <StaffDeskActionsMenu label={t("common.actions")}>
          <button
            className="staff-desk__actions-item"
            onClick={openCreate}
            role="menuitem"
            type="button"
          >
            {t("laundry.addSlip")}
          </button>
        </StaffDeskActionsMenu>
      </div>

      {requestNotice ? (
        <StaffDeskEditPending />
      ) : null}

      <div className="staff-desk__panel staff-desk__panel--fill">
        {visibleRecords.length ? (
          <div className="staff-desk__table-wrap staff-desk__table-wrap--fill">
            <table className="staff-desk__table">
              <thead>
                <tr>
                  <th>{t("common.name")}</th>
                  <th>{t("common.type")}</th>
                  <th>{t("laundry.measure")}</th>
                  <th>{t("laundry.price")}</th>
                  <th>{t("common.status")}</th>
                  <th>{t("laundry.sent")}</th>
                  <th>{t("laundry.received")}</th>
                  <th>
                    <span className="sr-only">{t("common.actions")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleRecords.map((record) => (
                  <tr
                    className="staff-desk__click-row"
                    key={record.id}
                    onClick={() => openRecord(record)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openRecord(record);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <td>
                      <button
                        className="staff-desk__row-open"
                        onClick={() => openRecord(record)}
                        type="button"
                      >
                        <strong>{record.name}</strong>
                        {pendingDeskEditForRecord(
                          pendingRequests,
                          "laundry",
                          record.id,
                        ) ? (
                          <small className="staff-desk__muted">
                            {" "}
                            · {t("deskEdit.awaitingShort")}
                          </small>
                        ) : null}
                      </button>
                    </td>
                    <td>{laundryCategoryLabel(record.category, t)}</td>
                    <td>{formatLaundryMeasure(record, locale)}</td>
                    <td>{formatSatang(record.priceSatang)}</td>
                    <td>
                      <span className={`desk-status desk-status--${record.status}`}>
                        {laundryStatusLabel(record.status, t)}
                      </span>
                    </td>
                    <td>{dateTime(record.recordedAt, locale)}</td>
                    <td>
                      {record.receivedAt
                        ? dateTime(record.receivedAt, locale)
                        : t("laundry.out")}
                    </td>
                    <td>
                      {!record.receivedAt ? (
                        <DeskQuietForm action={receiveLaundryRecord}>
                          {(pending) => (
                            <>
                              <input name="id" type="hidden" value={record.id} />
                              <input name="return-to" type="hidden" value={returnTo} />
                              <button
                                className="button button--secondary button--compact"
                                disabled={pending}
                                onClick={(event) => event.stopPropagation()}
                                type="submit"
                              >
                                {deskPendingLabel(
                                  pending,
                                  t("laundry.markReceived"),
                                  "…",
                                )}
                              </button>
                            </>
                          )}
                        </DeskQuietForm>
                      ) : isUnpaidReceivedLaundry(record) ? (
                        confirmingDeleteId === record.id ? (
                          <div
                            className="staff-desk__laundry-confirm"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <p className="staff-desk__laundry-confirm-copy">
                              {t("laundry.confirmDelete")}
                            </p>
                            <div className="staff-desk__laundry-confirm-actions">
                              <DeskQuietForm
                                action={deleteLaundryRecord}
                                onSuccess={() => setConfirmingDeleteId(null)}
                              >
                                {(pending) => (
                                  <>
                                    <input
                                      name="id"
                                      type="hidden"
                                      value={record.id}
                                    />
                                    <input
                                      name="return-to"
                                      type="hidden"
                                      value={returnTo}
                                    />
                                    <button
                                      className="button button--danger button--compact"
                                      disabled={pending}
                                      type="submit"
                                    >
                                      {deskPendingLabel(
                                        pending,
                                        t("common.delete"),
                                        "…",
                                      )}
                                    </button>
                                  </>
                                )}
                              </DeskQuietForm>
                              <button
                                className="button button--quiet button--compact"
                                onClick={() => setConfirmingDeleteId(null)}
                                type="button"
                              >
                                {t("common.cancel")}
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="staff-desk__laundry-actions">
                            <DeskQuietForm action={markLaundryPaid}>
                              {(pending) => (
                                <>
                                  <input
                                    name="id"
                                    type="hidden"
                                    value={record.id}
                                  />
                                  <input
                                    name="return-to"
                                    type="hidden"
                                    value={returnTo}
                                  />
                                  <button
                                    className="button button--secondary button--compact"
                                    disabled={pending}
                                    onClick={(event) => event.stopPropagation()}
                                    type="submit"
                                  >
                                    {deskPendingLabel(
                                      pending,
                                      t("laundry.markPaid"),
                                      "…",
                                    )}
                                  </button>
                                </>
                              )}
                            </DeskQuietForm>
                            <button
                              aria-label={t("laundry.deleteSlip")}
                              className="staff-desk__laundry-delete"
                              onClick={(event) => {
                                event.stopPropagation();
                                setConfirmingDeleteId(record.id);
                              }}
                              type="button"
                            >
                              <IconDeleteX />
                            </button>
                          </div>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="staff-desk__empty-state">
            <h2>{t("laundry.empty")}</h2>
            <p>{t("laundry.emptyHint")}</p>
            {addButton}
          </div>
        )}
      </div>

      <StaffDialog
        onClose={closeDialog}
        open={creating || Boolean(selected)}
        title={
          creating
            ? t("laundry.add")
            : selected
              ? selected.name
              : t("laundry.slip")
        }
        footer={
          selected && !creating ? (
            <DeskQuietForm
              action={deleteLaundryRecord}
              onSuccess={closeDialog}
            >
              {(pending) => (
                <>
                  <input name="id" type="hidden" value={selected.id} />
                  <input name="return-to" type="hidden" value={returnTo} />
                  <button
                    className="button button--quiet"
                    disabled={pending}
                    type="submit"
                  >
                    {deskPendingLabel(pending, t("common.delete"), "…")}
                  </button>
                </>
              )}
            </DeskQuietForm>
          ) : null
        }
      >
        {creating ? (
          <DeskQuietForm
            action={createLaundryRecord}
            className="staff-desk__form staff-desk__form--dialog"
            resetOnSuccess
            onSuccess={() => {
              setCategory(sheetsOnly ? "sheets" : "laundry");
              setMeasureType(sheetsOnly ? "count" : "kg");
              closeDialog();
            }}
          >
            {(pending) => (
              <>
                <input name="return-to" type="hidden" value={returnTo} />
                <LaundrySlipFields
                  categories={categories}
                  category={category}
                  idPrefix="laundry"
                  locale={locale}
                  measureType={measureType}
                  pending={pending}
                  setCategory={setCategory}
                  setMeasureType={setMeasureType}
                  sheetsOnly={sheetsOnly}
                  submitLabel={t("laundry.addSlip")}
                  t={t}
                />
              </>
            )}
          </DeskQuietForm>
        ) : selected ? (
          <DeskQuietForm
            action={updateLaundryRecord}
            className="staff-desk__form staff-desk__form--dialog"
            key={selected.id}
            onSuccess={(result) => {
              if (result && "requested" in result && result.requested) {
                setRequestNotice(true);
              }
              closeDialog();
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
                ) : requestNotice ? (
                  <StaffDeskEditPending />
                ) : null}
                {!canApplyEdits ? (
                  <p className="staff-desk__hint">{t("deskEdit.deskHint")}</p>
                ) : null}
                <dl className="staff-desk__details">
                  <div>
                    <dt>{t("laundry.sent")}</dt>
                    <dd>{dateTime(selected.recordedAt, locale)}</dd>
                  </div>
                  <div>
                    <dt>{t("laundry.received")}</dt>
                    <dd>
                      {selected.receivedAt
                        ? dateTime(selected.receivedAt, locale)
                        : t("laundry.out")}
                    </dd>
                  </div>
                </dl>
                <LaundrySlipFields
                  categories={categories}
                  category={category}
                  idPrefix="slip"
                  locale={locale}
                  measureType={measureType}
                  pending={pending}
                  record={selected}
                  setCategory={setCategory}
                  setMeasureType={setMeasureType}
                  sheetsOnly={sheetsOnly}
                  requestMode={!canApplyEdits}
                  submitLabel={
                    canApplyEdits ? t("common.save") : t("deskEdit.requestChange")
                  }
                  t={t}
                />
              </>
            )}
          </DeskQuietForm>
        ) : null}
      </StaffDialog>
    </div>
  );
}
