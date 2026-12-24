"use client";

import { useState } from "react";
import {
  createExpense,
  deleteExpense,
  updateExpense,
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
import type { DeskExpense } from "@/lib/desk-ops-data";

function formatDay(iso: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "th" ? "th" : "en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T12:00:00`));
}

function ExpenseFields({
  idPrefix,
  todayIso,
  pending,
  t,
  expense,
  submitLabel,
  primary,
  requestMode,
}: {
  idPrefix: string;
  todayIso: string;
  pending: boolean;
  t: (key: string) => string;
  expense?: DeskExpense | null;
  submitLabel: string;
  primary?: boolean;
  requestMode?: boolean;
}) {
  return (
    <>
      <div className="staff-desk__field-grid">
        <div className="field-pair staff-desk__grow">
          <label htmlFor={`${idPrefix}-name`}>{t("expenses.chargeName")}</label>
          <input
            autoFocus={!expense}
            defaultValue={expense?.name ?? ""}
            id={`${idPrefix}-name`}
            name="name"
            placeholder={t("expenses.chargePlaceholder")}
            required
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-amount`}>{t("expenses.cost")}</label>
          <input
            defaultValue={
              expense ? satangToBaht(expense.amountSatang) : undefined
            }
            id={`${idPrefix}-amount`}
            inputMode="decimal"
            min="0"
            name="amount-baht"
            placeholder="0"
            required
            step="0.01"
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor={`${idPrefix}-date`}>{t("common.date")}</label>
          <input
            defaultValue={expense?.expenseDate ?? todayIso}
            id={`${idPrefix}-date`}
            max={todayIso}
            name="expense-date"
            required
            type="date"
          />
        </div>
      </div>
      <div className="field-pair">
        <label htmlFor={`${idPrefix}-note`}>{t("expenses.note")}</label>
        <input
          defaultValue={expense?.staffNote ?? ""}
          id={`${idPrefix}-note`}
          name="staff-note"
          placeholder={t("expenses.notePlaceholder")}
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

export function StaffDeskExpenses({
  expenses,
  totalSatang,
  truncated,
  fromIso,
  toIso,
  todayIso,
  returnTo,
  canApplyEdits = true,
  canCancelOwn = false,
  currentSubject = "",
  pendingRequests = [],
}: {
  expenses: DeskExpense[];
  totalSatang: number;
  truncated: boolean;
  fromIso: string;
  toIso: string;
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
  const selected = expenses.find((expense) => expense.id === selectedId) ?? null;
  const selectedPending = selected
    ? pendingDeskEditForRecord(pendingRequests, "expense", selected.id)
    : null;

  return (
    <div className="staff-desk__list-shell staff-desk__expenses">
      <div className="staff-desk__list-toolbar staff-desk__list-toolbar--slim">
        <span className="staff-desk__toolbar-meta">
          {expenses.length
            ? `${expenses.length} ${t("expenses.countLabel")}`
            : t("expenses.empty")}
        </span>
        <StaffDeskActionsMenu label={t("common.actions")}>
          <button
            className="staff-desk__actions-item"
            onClick={() => setAdding(true)}
            role="menuitem"
            type="button"
          >
            {t("expenses.add")}
          </button>
        </StaffDeskActionsMenu>
      </div>

      {truncated ? (
        <p className="form-message" role="status">
          {t("expenses.truncated")}
        </p>
      ) : null}

      {requestNotice ? <StaffDeskEditPending /> : null}

      <div className="staff-desk__panel staff-desk__panel--fill">
        {expenses.length ? (
          <div className="staff-desk__table-wrap staff-desk__table-wrap--fill">
            <table className="staff-desk__table">
              <thead>
                <tr>
                  <th>{t("expenses.chargeName")}</th>
                  <th>{t("common.date")}</th>
                  <th>{t("expenses.cost")}</th>
                  <th>{t("expenses.note")}</th>
                  <th>
                    <span className="sr-only">{t("common.remove")}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((expense) => (
                  <tr
                    className="staff-desk__click-row"
                    key={expense.id}
                    onClick={() => setSelectedId(expense.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedId(expense.id);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <td>
                      <strong>{expense.name}</strong>
                      {pendingDeskEditForRecord(
                        pendingRequests,
                        "expense",
                        expense.id,
                      ) ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {t("deskEdit.awaitingShort")}
                        </small>
                      ) : null}
                      {expense.actedBy ? (
                        <small className="staff-desk__muted">
                          {" "}
                          · {expense.actedBy}
                        </small>
                      ) : null}
                    </td>
                    <td>{formatDay(expense.expenseDate, locale)}</td>
                    <td>{formatSatang(expense.amountSatang)}</td>
                    <td>{expense.staffNote || "—"}</td>
                    <td>
                      <DeskQuietForm action={deleteExpense}>
                        {(pending) => (
                          <>
                            <input name="id" type="hidden" value={expense.id} />
                            <input
                              name="return-to"
                              type="hidden"
                              value={returnTo}
                            />
                            <button
                              className="button button--quiet"
                              disabled={pending}
                              onClick={(event) => event.stopPropagation()}
                              type="submit"
                            >
                              {deskPendingLabel(
                                pending,
                                t("common.remove"),
                                "…",
                              )}
                            </button>
                          </>
                        )}
                      </DeskQuietForm>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="staff-desk__empty-state">
            <h2>{t("expenses.empty")}</h2>
            <p>{t("expenses.emptyHint")}</p>
            <button
              className="button button--primary"
              onClick={() => setAdding(true)}
              type="button"
            >
              {t("expenses.add")}
            </button>
          </div>
        )}

        <footer className="staff-desk__sum-bar" aria-live="polite">
          <span>
            {`${expenses.length} ${t("expenses.countLabel")}`}
            {" · "}
            {t("desk.rangeTotal")}
            {fromIso !== toIso
              ? ` · ${formatDay(fromIso, locale)} → ${formatDay(toIso, locale)}`
              : ` · ${formatDay(fromIso, locale)}`}
          </span>
          <strong>{formatSatang(totalSatang)}</strong>
        </footer>
      </div>

      <StaffDialog
        onClose={() => setAdding(false)}
        open={adding}
        title={t("expenses.add")}
      >
        <DeskQuietForm
          action={createExpense}
          className="staff-desk__form staff-desk__form--dialog"
          onSuccess={() => setAdding(false)}
          resetOnSuccess
        >
          {(pending) => (
            <>
              <input name="return-to" type="hidden" value={returnTo} />
              <ExpenseFields
                idPrefix="expense"
                pending={pending}
                primary
                submitLabel={t("expenses.save")}
                t={t}
                todayIso={todayIso}
              />
            </>
          )}
        </DeskQuietForm>
      </StaffDialog>

      <StaffDialog
        footer={
          selected ? (
            <DeskQuietForm
              action={deleteExpense}
              onSuccess={() => setSelectedId(null)}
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
                    {deskPendingLabel(pending, t("common.remove"), "…")}
                  </button>
                </>
              )}
            </DeskQuietForm>
          ) : null
        }
        onClose={() => setSelectedId(null)}
        open={Boolean(selected)}
        title={selected?.name ?? t("expenses.title")}
      >
        {selected ? (
          <DeskQuietForm
            action={updateExpense}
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
                <ExpenseFields
                  expense={selected}
                  idPrefix="expense-edit"
                  pending={pending}
                  requestMode={!canApplyEdits}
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
