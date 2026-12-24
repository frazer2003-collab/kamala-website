"use client";

import { cancelDeskEditRequest } from "@/app/desk-actions";
import {
  DeskQuietForm,
  deskPendingLabel,
} from "@/components/desk-quiet-form";
import { StaffDeskEditDiff } from "@/components/staff-desk-edit-diff";
import { useStaffLocale } from "@/components/staff-locale";
import {
  deskCanCancelEditRequest,
  type DeskRecordEditRequest,
} from "@/lib/desk-edit-requests";

export function StaffDeskEditPending({
  request,
  requestedBy,
  currentSubject = "",
  canCancelOwn = false,
  returnTo = "/staff/home",
}: {
  request?: DeskRecordEditRequest | null;
  requestedBy?: string | null;
  currentSubject?: string;
  canCancelOwn?: boolean;
  returnTo?: string;
}) {
  const { t } = useStaffLocale();
  const owner = request?.requestedBy ?? requestedBy;
  const canCancel = Boolean(
    request &&
      canCancelOwn &&
      deskCanCancelEditRequest(request, {
        subject: currentSubject,
        isAdmin: false,
      }),
  );

  return (
    <div className="staff-desk__edit-pending">
      <p className="form-message" role="status">
        {t("deskEdit.awaiting")}
        {owner ? ` · ${owner}` : ""}
      </p>
      {request ? <StaffDeskEditDiff request={request} /> : null}
      {canCancel && request ? (
        <DeskQuietForm action={cancelDeskEditRequest}>
          {(pending) => (
            <>
              <input name="id" type="hidden" value={request.id} />
              <input name="return-to" type="hidden" value={returnTo} />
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
      ) : null}
    </div>
  );
}
