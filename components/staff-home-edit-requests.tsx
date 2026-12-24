"use client";

import { useState } from "react";
import {
  cancelDeskEditRequest,
  confirmDeskEditRequest,
  rejectDeskEditRequest,
} from "@/app/desk-actions";
import {
  DeskQuietForm,
  deskPendingLabel,
} from "@/components/desk-quiet-form";
import { StaffDeskEditDiff } from "@/components/staff-desk-edit-diff";
import { StaffDialog } from "@/components/staff-dialog";
import { useStaffLocale } from "@/components/staff-locale";
import {
  deskCanCancelEditRequest,
  deskEditKindLabel,
  type DeskRecordEditRequest,
} from "@/lib/desk-edit-requests";

export function StaffHomeEditRequests({
  requests,
  canDecide,
  currentSubject,
}: {
  requests: DeskRecordEditRequest[];
  canDecide: boolean;
  currentSubject: string;
}) {
  const { t } = useStaffLocale();
  const [open, setOpen] = useState(canDecide && requests.length > 0);
  const [selectedId, setSelectedId] = useState<string | null>(
    requests[0]?.id ?? null,
  );
  const selected =
    requests.find((request) => request.id === selectedId) ?? requests[0] ?? null;
  const canCancel = Boolean(
    selected &&
      deskCanCancelEditRequest(selected, {
        subject: currentSubject,
        isAdmin: canDecide,
      }),
  );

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
                    {canDecide
                      ? t("deskEdit.review")
                      : deskCanCancelEditRequest(request, {
                            subject: currentSubject,
                            isAdmin: false,
                          })
                        ? t("deskEdit.reviewOwn")
                        : t("deskEdit.awaitingShort")}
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
            <StaffDeskEditDiff request={selected} />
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
            ) : canCancel ? (
              <div className="staff-desk__dialog-actions">
                <DeskQuietForm
                  action={cancelDeskEditRequest}
                  onSuccess={() => setOpen(false)}
                >
                  {(pending) => (
                    <>
                      <input name="id" type="hidden" value={selected.id} />
                      <input name="return-to" type="hidden" value="/staff/home" />
                      <button
                        className="button button--secondary"
                        disabled={pending}
                        type="submit"
                      >
                        {deskPendingLabel(
                          pending,
                          t("deskEdit.cancelRequest"),
                          t("deskEdit.cancelling"),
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
