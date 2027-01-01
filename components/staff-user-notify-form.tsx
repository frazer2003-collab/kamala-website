"use client";

import { updateStaffUserEmailNotifications } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";
import { useStaffLocale } from "@/components/staff-locale";

type StaffUserNotifyFormProps = {
  disabled?: boolean;
  email: string;
  emailId: string;
  emailNotifications: boolean;
};

export function StaffUserNotifyForm({
  disabled = false,
  email,
  emailId,
  emailNotifications,
}: StaffUserNotifyFormProps) {
  const { t } = useStaffLocale();
  return (
    <form action={updateStaffUserEmailNotifications} className="staff-user-notify-form">
      <StaffFormBusyBridge />
      <input name="email-id" type="hidden" value={emailId} />
      <label className="staff-user-notify">
        <input
          defaultChecked={emailNotifications}
          disabled={disabled}
          name="email-notifications"
          onChange={(event) => {
            event.currentTarget.form?.requestSubmit();
          }}
          type="checkbox"
          value="1"
        />
        <span>{t("users.notify")}</span>
        <span className="sr-only"> {email}</span>
      </label>
    </form>
  );
}
