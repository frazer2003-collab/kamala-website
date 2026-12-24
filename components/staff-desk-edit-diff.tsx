"use client";

import { useStaffLocale } from "@/components/staff-locale";
import {
  deskEditChangeRows,
  type DeskRecordEditRequest,
} from "@/lib/desk-edit-requests";

export function StaffDeskEditDiff({
  request,
}: {
  request: Pick<DeskRecordEditRequest, "recordKind" | "previous" | "proposed">;
}) {
  const { t, locale } = useStaffLocale();
  const rows = deskEditChangeRows(request, locale === "th" ? "th" : "en");

  return (
    <table className="staff-desk__edit-diff">
      <thead>
        <tr>
          <th scope="col">{t("deskEdit.field")}</th>
          <th scope="col">{t("deskEdit.oldValue")}</th>
          <th scope="col">{t("deskEdit.newValue")}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            className={
              row.oldValue === row.newValue
                ? undefined
                : "staff-desk__edit-diff-row--changed"
            }
            key={row.label}
          >
            <th scope="row">{row.label}</th>
            <td>{row.oldValue}</td>
            <td>{row.newValue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
