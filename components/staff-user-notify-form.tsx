"use client";

import { updateStaffUserEmailNotifications } from "@/app/staff/auth-actions";
import { StaffFormBusyBridge } from "@/components/staff-busy";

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
        <span>Email notifications</span>
        <span className="sr-only"> for {email}</span>
      </label>
    </form>
  );
}
