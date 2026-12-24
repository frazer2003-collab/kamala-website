import Link from "next/link";
import { formatMoneySuffix, type PropertyCurrency } from "@/lib/currency";
import { bahtFromStoredSatang } from "@/lib/staff-finance-modules";

export type FinanceModuleSummaryRow = {
  label: string;
  value: string;
};

export function FinanceModuleSummary({
  currency,
  empty,
  hasRecords,
  href,
  hrefLabel,
  lead,
  rows,
  title,
  titleId,
  totalSatang,
}: {
  currency: PropertyCurrency;
  empty: string;
  hasRecords: boolean;
  href: string;
  hrefLabel: string;
  lead: string;
  rows: FinanceModuleSummaryRow[];
  title: string;
  titleId: string;
  totalSatang: number;
}) {
  const totalBaht = bahtFromStoredSatang(totalSatang);

  return (
    <section
      className="staff-sold__ledger-panel staff-sold__stream-panel"
      aria-labelledby={titleId}
    >
      <header className="staff-sold__ledger-head">
        <h2 className="staff-sold__section-title" id={titleId}>
          {title}
        </h2>
        <p className="staff-sold__ledger-count">
          <Link href={href}>{hrefLabel}</Link>
        </p>
      </header>
      <p className="staff-sold__section-lead">{lead}</p>
      {!hasRecords ? (
        <p className="staff-sold__empty" role="status">
          {empty}
        </p>
      ) : (
        <>
          <p className="staff-sold__total">
            <span className="staff-sold__total-value">
              {formatMoneySuffix(totalBaht, currency)}
            </span>
          </p>
          <dl className="staff-sold__profit-grid">
            {rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
