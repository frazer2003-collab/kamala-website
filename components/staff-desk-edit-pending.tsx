"use client";

import { useStaffLocale } from "@/components/staff-locale";

export function StaffDeskEditPending({
  requestedBy,
}: {
  requestedBy?: string | null;
}) {
  const { t } = useStaffLocale();
  return (
    <p className="form-message" role="status">
      {t("deskEdit.awaiting")}
      {requestedBy ? ` · ${requestedBy}` : ""}
    </p>
  );
}
