import Link from "next/link";
import { CalendarDateStrip } from "@/components/calendar-date-strip";
import { FinanceBySource } from "@/components/finance-by-source";
import { FinanceModuleSummary } from "@/components/finance-module-summary";
import { FinancePaymentRails } from "@/components/finance-payment-rails";
import { FinanceSoldPie } from "@/components/finance-revenue-pie";
import { StaffCalendarMonthPicker } from "@/components/staff-calendar-month-picker";
import { StaffShell } from "@/components/staff-shell";
import { getPropertyTodayIso, parseStaffTimelineRange } from "@/lib/calendar";
import { formatMoneySuffix, type PropertyCurrency } from "@/lib/currency";
import { deskListRangeHref } from "@/lib/desk-range";
import {
  listDeskExpensesInRange,
  listDeskLaundry,
  listDeskTourSalesInRange,
} from "@/lib/desk-ops-data";
import { buildStaffInsightsReport } from "@/lib/staff-insights";
import { loadStaffFinancePageData } from "@/lib/staff-finance-data";
import {
  bahtFromStoredSatang,
  laundryRecordsInRange,
  summarizeExpensesFinance,
  summarizeLaundryFinance,
  summarizeTripsFinance,
} from "@/lib/staff-finance-modules";
import { requireStaffSensitiveAccess } from "@/lib/staff-auth";
import { hasStaffSupabaseConfig } from "@/lib/supabase";
import "@/app/staff-sold.css";

export const dynamic = "force-dynamic";

function stayLabel(count: number) {
  return count === 1 ? "1 stay" : `${count} stays`;
}

function nightLabel(count: number) {
  return count === 1 ? "1 night" : `${count} nights`;
}

function sourceLine(sources: { label: string; stays: number }[]) {
  return sources
    .map(
      (source) =>
        `${source.label} · ${source.stays === 1 ? "1 stay" : `${source.stays} stays`}`,
    )
    .join(" · ");
}

/**
 * Says where a row's money came from. Only stays with a total above 0 feed
 * Finance; a total of 0 is an owner stay or giveaway and stays out of the money.
 */
function moneyCaption(row: {
  recordedStayCount: number;
  bankCharge: number;
  unpricedNights: number;
  unearnedRevenue: number;
}) {
  const parts: string[] = [];
  if (row.recordedStayCount > 0) {
    parts.push(row.bankCharge > 0 ? "Stay total plus card bank charge" : "Saved stay total");
  }
  if (row.unpricedNights > 0) {
    parts.push(
      row.unpricedNights === 1
        ? "1 channel night has no saved price"
        : `${row.unpricedNights} channel nights have no saved price`,
    );
  }
  if (row.unearnedRevenue > 0) {
    parts.push("Some nights in this range are still ahead");
  }
  return parts.length > 0 ? parts.join(". ") : null;
}

function calendarRoomHref(fromIso: string, toIso: string, roomId: string) {
  const params = new URLSearchParams({
    month: fromIso.slice(0, 7),
    from: fromIso,
    to: toIso,
    room: roomId,
  });
  return `/staff/calendar?${params.toString()}`;
}

function FinancePageHeader({
  fromIso,
  monthKey,
  toIso,
}: {
  fromIso: string;
  monthKey: string;
  toIso: string;
}) {
  return (
    <header className="staff-header staff-header--compact staff-sold__header">
      <div className="staff-sold__intro">
        <h1 id="staff-sold-title">Finance</h1>
        <p>
          Separate summaries for Laundry, Rooms, Expenses, and Trips &amp; Tours.
          Each total uses the amounts those pages already store.
        </p>
      </div>
      <div className="staff-sold__dates-band">
        <StaffCalendarMonthPicker
          fromIso={fromIso}
          monthKey={monthKey}
          pathname="/staff/sold"
          toIso={toIso}
        />
        <CalendarDateStrip
          fromIso={fromIso}
          pathname="/staff/sold"
          toIso={toIso}
        />
      </div>
    </header>
  );
}

type FinanceRangeOverviewProps = {
  currency: PropertyCurrency;
  report: ReturnType<typeof buildStaffInsightsReport>;
};

function FinanceRangeOverview({ currency, report }: FinanceRangeOverviewProps) {
  // Money only comes from stay totals above 0 (owner stays / giveaways are 0).
  const hasMoney =
    report.totals.earnedRevenue > 0 ||
    report.totals.unearnedRevenue > 0 ||
    report.totals.recordedStayCount > 0;

  return (
    <aside className="staff-sold__aside" aria-label="Range overview">
      <div className="staff-sold__overview">
        <div className="staff-sold__summary">
          <p className="staff-sold__range-chip">{report.rangeLabel}</p>
          <h2 className="staff-sold__section-title">Rooms earned</h2>
          <p className="staff-sold__total">
            {hasMoney ? (
              <span className="staff-sold__total-value">
                {formatMoneySuffix(report.totals.earnedRevenue, currency)}
              </span>
            ) : (
              <span className="staff-sold__total-empty">No stay totals yet</span>
            )}
          </p>
          {hasMoney ? (
            <p className="staff-sold__summary-line">
              <span>
                Room {formatMoneySuffix(report.totals.earnedRoomRevenue, currency)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Bank charge {formatMoneySuffix(report.totals.earnedBankCharge, currency)}
              </span>
            </p>
          ) : null}
          {report.totals.unearnedRevenue > 0 ? (
            <p className="staff-sold__summary-avg">
              Still to provide{" "}
              <strong>
                {formatMoneySuffix(report.totals.unearnedRevenue, currency)}
              </strong>
            </p>
          ) : null}
          {report.totals.unpricedNights > 0 ? (
            <p className="staff-sold__summary-avg">
              {report.totals.unpricedNights === 1
                ? "1 channel night is not in the money"
                : `${report.totals.unpricedNights} channel nights are not in the money`}
            </p>
          ) : null}
          <p className="staff-sold__summary-line">
            <span>
              {nightLabel(report.totals.nightsSoldInCapacity)} of{" "}
              {nightLabel(report.totals.nightsAvailable)} available
            </span>
            <span aria-hidden="true">·</span>
            <span>{stayLabel(report.totals.stayCount)}</span>
            {report.totals.soldPercent !== null ? (
              <>
                <span aria-hidden="true">·</span>
                <span>{report.totals.soldPercent}%</span>
              </>
            ) : null}
          </p>
          {report.totals.averageNightlyRate !== null ? (
            <p className="staff-sold__summary-avg">
              Avg room rate{" "}
              <strong>
                {formatMoneySuffix(report.totals.averageNightlyRate, currency)}
              </strong>
            </p>
          ) : null}
          <p className="staff-sold__note">{report.revenueNote}</p>
        </div>

        <FinanceSoldPie
          nightsAvailable={report.totals.nightsAvailable}
          nightsOverCapacity={report.totals.nightsOverCapacity}
          nightsPassedUnsold={report.totals.nightsPassedUnsold}
          nightsSold={report.totals.nightsSoldInCapacity}
          nightsStillOpen={report.totals.nightsStillOpen}
        />
      </div>
    </aside>
  );
}

function rateGapLabel(
  publishedRate: number,
  agreedNightlyRate: number,
  currency: PropertyCurrency,
) {
  const gap = Math.round(publishedRate - agreedNightlyRate);
  if (gap === 0) {
    return "Same as the published rate";
  }
  if (gap > 0) {
    return `${formatMoneySuffix(gap, currency)} under the published rate`;
  }
  return `${formatMoneySuffix(Math.abs(gap), currency)} over the published rate`;
}

function FinancePriceGuide({
  currency,
  fromIso,
  report,
  toIso,
}: {
  currency: PropertyCurrency;
  fromIso: string;
  report: ReturnType<typeof buildStaffInsightsReport>;
  toIso: string;
}) {
  const priceRooms = report.rooms
    .filter((row) => !row.isUnconfigured)
    .slice()
    .sort(
      (a, b) =>
        b.nightsStillOpen - a.nightsStillOpen ||
        a.roomName.localeCompare(b.roomName),
    );

  return (
    <section className="staff-sold__ledger-panel" aria-label="Room prices">
      <header className="staff-sold__ledger-head">
        <h2 className="staff-sold__section-title">Room prices</h2>
        <p className="staff-sold__ledger-count">
          <Link href="/staff/settings/rooms">Change rates</Link>
        </p>
      </header>
      <p className="staff-sold__section-lead">
        Published rate against the saved room price for nights in this range.
        Still open counts nights that can still be booked.
      </p>
      {priceRooms.length === 0 ? (
        <p className="staff-sold__empty" role="status">
          No room types to compare.
        </p>
      ) : (
        <ol className="staff-sold__list" aria-label="Published rate against agreed rate">
          {priceRooms.map((row) => (
            <li className="staff-sold__row" key={row.roomId}>
              <div className="staff-sold__row-main">
                <h3>
                  <Link
                    className="staff-sold__room-link"
                    href={calendarRoomHref(fromIso, toIso, row.roomId)}
                  >
                    {row.roomName}
                    <span className="sr-only">
                      {` (open on calendar for ${report.rangeLabel})`}
                    </span>
                  </Link>
                </h3>
                <p className="staff-sold__row-stats">
                  <span>
                    Published{" "}
                    {row.publishedRate === null
                      ? "—"
                      : formatMoneySuffix(row.publishedRate, currency)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Agreed{" "}
                    {row.agreedNightlyRate === null
                      ? "—"
                      : formatMoneySuffix(row.agreedNightlyRate, currency)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Still open {nightLabel(row.nightsStillOpen)}</span>
                </p>
                {row.priceCue ? <p className="staff-sold__cue">{row.priceCue}</p> : null}
              </div>
              <div className="staff-sold__row-money">
                {row.publishedRate !== null && row.agreedNightlyRate !== null ? (
                  <p>
                    <strong>
                      {rateGapLabel(row.publishedRate, row.agreedNightlyRate, currency)}
                    </strong>
                  </p>
                ) : (
                  <p className="staff-sold__row-money--quiet">
                    <span>No agreed rate yet</span>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
      {report.totals.unpricedNights > 0 ? (
        <p className="staff-sold__note">
          Booking-channel nights are left out of the agreed rate. No selling
          price is saved for them.
        </p>
      ) : null}
    </section>
  );
}

function FinanceAccounts({
  currency,
  report,
}: {
  currency: PropertyCurrency;
  report: ReturnType<typeof buildStaffInsightsReport>;
}) {
  const { accounts } = report;
  const hasCheck =
    accounts.collected > 0 ||
    accounts.unpaid > 0 ||
    accounts.refundsToSend > 0 ||
    report.totals.recordedStayCount > 0;
  const unpaidDetail =
    accounts.unpaidEarned > 0
      ? `${formatMoneySuffix(accounts.unpaidEarned, currency)} is for nights that have already happened.`
      : accounts.unpaid > 0
        ? "The unpaid nights are still ahead."
        : "Nothing is unpaid for nights that have already happened.";
  const claimedDetail =
    accounts.bankClaimedUnpaid > 0
      ? ` ${formatMoneySuffix(accounts.bankClaimedUnpaid, currency)} is a bank transfer the guest said they sent. It is not marked paid.`
      : "";

  return (
    <section className="staff-sold__ledger-panel" aria-label="Rooms accounts">
      <header className="staff-sold__ledger-head">
        <h2 className="staff-sold__section-title">Rooms accounts</h2>
      </header>
      <p className="staff-sold__section-lead">
        Room stay payments only, split by Cash / Thai bank / Stripe.
      </p>
      {hasCheck ? (
        <dl className="staff-sold__accounts">
          <div>
            <dt>Collected</dt>
            <dd>{formatMoneySuffix(accounts.collected, currency)}</dd>
            <dd className="staff-sold__account-detail">
              {formatMoneySuffix(accounts.collectedEarned, currency)} already earned.{" "}
              {formatMoneySuffix(accounts.collectedAhead, currency)} is paid for nights
              still ahead.
              {accounts.collectedBankCharge > 0
                ? ` Includes ${formatMoneySuffix(accounts.collectedBankCharge, currency)} card bank charge.`
                : ""}
            </dd>
            <FinancePaymentRails
              currency={currency}
              totals={accounts.collectedByRail}
            />
          </div>
          <div>
            <dt>Still to collect</dt>
            <dd>{formatMoneySuffix(accounts.unpaid, currency)}</dd>
            <dd className="staff-sold__account-detail">
              {unpaidDetail}
              {claimedDetail}
            </dd>
          </div>
          {accounts.refundsToSend > 0 ? (
            <div>
              <dt>Refunds still to send</dt>
              <dd>{formatMoneySuffix(accounts.refundsToSend, currency)}</dd>
              <dd className="staff-sold__account-detail">
                Send these from the guesthouse bank. The site does not move this
                money.
              </dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="staff-sold__empty" role="status">
          No payments to check in this range.
        </p>
      )}
    </section>
  );
}

function SoldOccupancyMeter({ percent }: { percent: number }) {
  const width = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="staff-sold__meter"
      aria-hidden="true"
      style={{ ["--sold-meter" as string]: `${width}%` }}
    >
      <span className="staff-sold__meter-fill" />
    </div>
  );
}

export default async function StaffSoldPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; from?: string; to?: string }>;
}) {
  await requireStaffSensitiveAccess("/staff/sold");

  const { month: monthParam, from: fromParam, to: toParam } = await searchParams;
  const timelineRange = parseStaffTimelineRange({
    month: monthParam,
    from: fromParam,
    to: toParam,
  });
  const monthKey = timelineRange.monthKey;
  const fromIso = timelineRange.fromIso;
  const toIso = timelineRange.toIso;

  if (!hasStaffSupabaseConfig()) {
    return (
      <StaffShell current="sold">
        <section
          className="staff-main staff-main--sold"
          aria-labelledby="staff-sold-title"
        >
          <FinancePageHeader fromIso={fromIso} monthKey={monthKey} toIso={toIso} />
          <p className="form-message form-message--setup" role="status">
            Booking data isn’t connected yet. Finish Supabase setup, then reload
            this page.
          </p>
        </section>
      </StaffShell>
    );
  }

  const todayIso = getPropertyTodayIso();
  const [
    financeData,
    laundryRecords,
    expenseRange,
    tourRange,
  ] = await Promise.all([
    loadStaffFinancePageData(fromIso, toIso),
    listDeskLaundry(),
    listDeskExpensesInRange(fromIso, toIso),
    listDeskTourSalesInRange(fromIso, toIso),
  ]);
  const {
    rooms,
    bookingsResult,
    channelsResult,
    closuresResult,
    settings,
    promotions,
    dayRatesParts,
    rateOverrides,
  } = financeData;

  const warnings = [
    bookingsResult.error,
    channelsResult.error,
    closuresResult.error,
    dayRatesParts.find((part) => part.error)?.error ?? null,
  ].filter((message): message is string => Boolean(message));

  const report = buildStaffInsightsReport({
    year: timelineRange.start.year,
    month: timelineRange.start.month,
    fromIso,
    toIso,
    rooms,
    bookings: bookingsResult.bookings,
    channelBlocks: channelsResult.blocks,
    monthBlocks: closuresResult.blocks,
    promotions,
    rateOverrides,
    // Desk clock in Thailand — not the Vercel UTC day — so still-open nights
    // match what staff can still sell on the calendar.
    todayIso,
  });
  const currency = settings.currency;
  const soldRooms = report.rooms.filter((row) => row.nightsSold > 0);
  const quietRooms = report.rooms.filter((row) => row.nightsSold === 0);
  const noRoomsConfigured = rooms.length === 0;
  const laundryInRange = laundryRecordsInRange(laundryRecords, fromIso, toIso);
  const laundrySummary = summarizeLaundryFinance(laundryInRange);
  const expenseSummary = summarizeExpensesFinance(expenseRange);
  const tripsSummary = summarizeTripsFinance(tourRange.sales);
  const laundryHref = "/staff/laundry";
  const expensesHref = deskListRangeHref("/staff/expenses", fromIso, toIso);
  const tripsHref = deskListRangeHref("/staff/trips", fromIso, toIso);

  return (
    <StaffShell current="sold">
      <section
        className="staff-main staff-main--sold"
        aria-labelledby="staff-sold-title"
      >
        <FinancePageHeader
          fromIso={fromIso}
          monthKey={monthKey}
          toIso={toIso}
        />

        {warnings.map((message) => (
          <p
            className="form-message form-message--warning"
            key={message}
            role="status"
          >
            {message} Some numbers may be missing — try again in a moment.
          </p>
        ))}

        <div className="staff-sold__books">
          <nav
            aria-label="Finance books"
            className="staff-sold__book-jump"
          >
            <a href="#laundry-summary-title">Laundry</a>
            <a href="#rooms-business-title">Rooms</a>
            <a href="#expenses-summary-title">Expenses</a>
            <a href="#trips-summary-title">Trips &amp; Tours</a>
          </nav>
          <article
            className="staff-sold__business"
            aria-labelledby="laundry-summary-title"
          >
            <header className="staff-sold__business-head">
              <h2
                className="staff-sold__business-title"
                id="laundry-summary-title"
              >
                Laundry
              </h2>
              <p className="staff-sold__business-lead">
                Slip prices recorded on Laundry for this date range.
              </p>
            </header>
            <FinanceModuleSummary
              currency={currency}
              empty="No laundry slips in this range."
              hasRecords={laundrySummary.count > 0}
              href={laundryHref}
              hrefLabel="Open Laundry"
              lead="Totals come from the price and unpaid or paid status saved on each slip."
              rows={[
                {
                  label: "Slips",
                  value:
                    laundrySummary.count === 1
                      ? "1 slip"
                      : `${laundrySummary.count} slips`,
                },
                {
                  label: "Paid",
                  value: `${formatMoneySuffix(bahtFromStoredSatang(laundrySummary.paidSatang), currency)} · ${
                    laundrySummary.paidCount === 1
                      ? "1 slip"
                      : `${laundrySummary.paidCount} slips`
                  }`,
                },
                {
                  label: "Unpaid",
                  value: `${formatMoneySuffix(bahtFromStoredSatang(laundrySummary.unpaidSatang), currency)} · ${
                    laundrySummary.unpaidCount === 1
                      ? "1 slip"
                      : `${laundrySummary.unpaidCount} slips`
                  }`,
                },
              ]}
              title="Laundry total"
              titleId="laundry-total-title"
              totalSatang={laundrySummary.totalSatang}
            />
          </article>
          <article
            className="staff-sold__business staff-sold__business--rooms"
            aria-labelledby="rooms-business-title"
          >
            <header className="staff-sold__business-head">
              <h2
                className="staff-sold__business-title"
                id="rooms-business-title"
              >
                Rooms
              </h2>
              <p className="staff-sold__business-lead">
                Stays, each OTA, occupancy, and room payments.
              </p>
            </header>

            {noRoomsConfigured ? (
              <p className="staff-sold__empty" role="status">
                No room types yet.{" "}
                <Link href="/staff/settings/rooms">Add rooms in Settings</Link>{" "}
                before you can see what sold.
              </p>
            ) : (
              <div className="staff-sold__business-body">
                <FinanceRangeOverview currency={currency} report={report} />
                <div className="staff-sold__ledger">
                  <FinanceBySource
                    currency={currency}
                    rows={report.bySource}
                  />
              <section
                className="staff-sold__ledger-panel"
                aria-label="Sold by room"
              >
                <header className="staff-sold__ledger-head">
                  <h2 className="staff-sold__section-title">Sold by room</h2>
                  {soldRooms.length > 0 ? (
                    <p className="staff-sold__ledger-count">
                      {soldRooms.length === 1
                        ? "1 room type"
                        : `${soldRooms.length} room types`}
                    </p>
                  ) : null}
                </header>

                {soldRooms.length === 0 ? (
                  <p className="staff-sold__empty" role="status">
                    Nothing sold in {report.rangeLabel} yet. Confirmed stays that
                    land in this range will appear here.
                  </p>
                ) : (
                  <ol
                    className="staff-sold__list"
                    aria-label="Rooms ranked by nights sold"
                  >
                    {soldRooms.map((row) => {
                      const caption = moneyCaption(row);
                      return (
                        <li className="staff-sold__row" key={row.roomId}>
                          <div className="staff-sold__row-main">
                            <h3>
                              {row.isUnconfigured ? (
                                row.roomName
                              ) : (
                                <Link
                                  className="staff-sold__room-link"
                                  href={calendarRoomHref(
                                    fromIso,
                                    toIso,
                                    row.roomId,
                                  )}
                                >
                                  {row.roomName}
                                  <span className="sr-only">
                                    {` (open on calendar for ${report.rangeLabel})`}
                                  </span>
                                </Link>
                              )}
                            </h3>
                            {row.isUnconfigured ? (
                              <p className="staff-sold__row-retired">
                                Room type removed from Settings — kept here so its
                                money still counts.
                              </p>
                            ) : null}
                            <p className="staff-sold__row-stats">
                              <span>{nightLabel(row.nightsSold)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{stayLabel(row.stayCount)}</span>
                              {row.soldPercent !== null ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{row.soldPercent}% sold</span>
                                </>
                              ) : null}
                              {row.nightsOverCapacity > 0 ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="staff-sold__over">
                                    {row.nightsOverCapacity} over capacity
                                  </span>
                                </>
                              ) : null}
                            </p>
                            {row.soldPercent !== null ? (
                              <SoldOccupancyMeter percent={row.soldPercent} />
                            ) : null}
                            {row.sources.length > 0 ? (
                              <p className="staff-sold__sources">
                                {sourceLine(row.sources)}
                              </p>
                            ) : null}
                          </div>
                          <div className="staff-sold__row-money">
                            {caption ? (
                              <p>
                                <strong>
                                  {formatMoneySuffix(row.earnedRevenue, currency)}
                                </strong>
                                <span>{caption}</span>
                                {row.unearnedRevenue > 0 ? (
                                  <span>
                                    Still to provide{" "}
                                    {formatMoneySuffix(row.unearnedRevenue, currency)}
                                  </span>
                                ) : null}
                              </p>
                            ) : (
                              <p className="staff-sold__row-money--quiet">
                                <span>No stay total yet</span>
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}

                {soldRooms.length > 0 && quietRooms.length > 0 ? (
                  <div
                    className="staff-sold__quiet"
                    aria-labelledby="staff-sold-quiet-title"
                  >
                    <h2
                      className="staff-sold__section-title"
                      id="staff-sold-quiet-title"
                    >
                      Didn’t sell in this range
                    </h2>
                    <ul>
                      {quietRooms.map((row) => (
                        <li key={row.roomId}>
                          <Link
                            className="staff-sold__quiet-link"
                            href={calendarRoomHref(fromIso, toIso, row.roomId)}
                          >
                            {row.roomName}
                            <span className="sr-only">
                              {` (open on calendar for ${report.rangeLabel})`}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </section>

              <FinancePriceGuide
                currency={currency}
                fromIso={fromIso}
                report={report}
                toIso={toIso}
              />
              <FinanceAccounts currency={currency} report={report} />
                </div>
              </div>
            )}
          </article>

          <article
            className="staff-sold__business"
            aria-labelledby="expenses-summary-title"
          >
            <header className="staff-sold__business-head">
              <h2
                className="staff-sold__business-title"
                id="expenses-summary-title"
              >
                Expenses
              </h2>
              <p className="staff-sold__business-lead">
                Charges recorded on Expenses for this date range.
              </p>
            </header>
            <FinanceModuleSummary
              currency={currency}
              empty="No expenses in this range."
              hasRecords={expenseSummary.count > 0}
              href={expensesHref}
              hrefLabel="Open Expenses"
              lead={
                expenseSummary.truncated
                  ? "Range total from saved expense amounts. The Expenses list is showing the newest records only."
                  : "Range total from the amounts saved on each expense."
              }
              rows={[
                {
                  label: "Records",
                  value:
                    expenseSummary.count === 1
                      ? "1 expense"
                      : `${expenseSummary.count} expenses`,
                },
              ]}
              title="Expenses total"
              titleId="expenses-total-title"
              totalSatang={expenseSummary.totalSatang}
            />
          </article>

          <article
            className="staff-sold__business"
            aria-labelledby="trips-summary-title"
          >
            <header className="staff-sold__business-head">
              <h2
                className="staff-sold__business-title"
                id="trips-summary-title"
              >
                Trips &amp; Tours
              </h2>
              <p className="staff-sold__business-lead">
                Counter sales recorded on Trips &amp; Tours for this date range.
              </p>
            </header>
            <FinanceModuleSummary
              currency={currency}
              empty="No trips sold in this range."
              hasRecords={tripsSummary.count > 0}
              href={tripsHref}
              hrefLabel="Open Trips & Tours"
              lead="Totals come from the amount and payment status saved on each sale."
              rows={[
                {
                  label: "Sales",
                  value:
                    tripsSummary.count === 1
                      ? "1 sale"
                      : `${tripsSummary.count} sales`,
                },
                {
                  label: "Paid",
                  value: `${formatMoneySuffix(bahtFromStoredSatang(tripsSummary.paidSatang), currency)} · ${
                    tripsSummary.paidCount === 1
                      ? "1 sale"
                      : `${tripsSummary.paidCount} sales`
                  }`,
                },
                {
                  label: "Unpaid",
                  value: `${formatMoneySuffix(bahtFromStoredSatang(tripsSummary.unpaidSatang), currency)} · ${
                    tripsSummary.unpaidCount === 1
                      ? "1 sale"
                      : `${tripsSummary.unpaidCount} sales`
                  }`,
                },
              ]}
              title="Trips & Tours total"
              titleId="trips-total-title"
              totalSatang={tripsSummary.totalSatang}
            />
          </article>
        </div>
      </section>
    </StaffShell>
  );
}
