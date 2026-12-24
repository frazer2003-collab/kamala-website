type CalendarRangeFieldsProps = {
  monthKey: string;
  fromIso?: string;
  toIso?: string;
  /** When set, save/cancel returns to Reservations instead of the calendar. */
  returnTo?: string;
};

/** Hidden fields so server actions can preserve the staff calendar date range. */
export function CalendarRangeFields({
  monthKey,
  fromIso,
  toIso,
  returnTo,
}: CalendarRangeFieldsProps) {
  return (
    <>
      <input name="month" type="hidden" value={monthKey} />
      {fromIso ? <input name="from" type="hidden" value={fromIso} /> : null}
      {toIso ? <input name="to" type="hidden" value={toIso} /> : null}
      {returnTo ? <input name="return-to" type="hidden" value={returnTo} /> : null}
    </>
  );
}
