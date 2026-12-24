-- Staff user roles and email-notification checkbox.
-- Run once in the Supabase SQL editor on the live database.
-- Do not re-run schema.sql for this change; this file is the upgrade.

alter table public.staff_notification_emails
  add column if not exists role text;

alter table public.staff_notification_emails
  add column if not exists email_notifications boolean;

-- Keep current access: read & write becomes desk, read only becomes housekeeping.
update public.staff_notification_emails
set role = case
  when calendar_access = 'read' then 'housekeeping'
  else 'desk'
end
where role is null
   or role not in ('admin', 'desk', 'housekeeping');

-- Keep current alerts: people who used to get booking emails keep the checkbox on.
update public.staff_notification_emails
set email_notifications = (calendar_access = 'read_write')
where email_notifications is null;

alter table public.staff_notification_emails
  alter column role set default 'desk';

alter table public.staff_notification_emails
  alter column role set not null;

alter table public.staff_notification_emails
  alter column email_notifications set default false;

alter table public.staff_notification_emails
  alter column email_notifications set not null;

alter table public.staff_notification_emails
  drop constraint if exists staff_notification_emails_role_check;

alter table public.staff_notification_emails
  add constraint staff_notification_emails_role_check
  check (role in ('admin', 'desk', 'housekeeping'));

comment on column public.staff_notification_emails.role is
  'Staff role: admin, desk, or housekeeping.';

comment on column public.staff_notification_emails.email_notifications is
  'When true, this user receives staff booking and alert emails.';
