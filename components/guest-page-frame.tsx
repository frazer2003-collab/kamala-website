import { GuestLanguageGate } from "@/components/guest-language-gate";
import { GuestLocaleProvider } from "@/components/guest-locale-provider";
import type { Locale } from "@/lib/i18n";

type GuestPageFrameProps = {
  children: React.ReactNode;
  explicit: boolean;
  locale: Locale;
  path: string;
  propertyName: string;
  search?: string;
};

/** Language choice covers the page until the guest picks. After that, copy follows the choice. */
export function GuestPageFrame({
  children,
  explicit,
  locale,
  path,
  propertyName,
  search = "",
}: GuestPageFrameProps) {
  return (
    <GuestLocaleProvider locale={locale} persist={explicit}>
      {explicit ? null : (
        <GuestLanguageGate path={path} propertyName={propertyName} search={search} />
      )}
      <div inert={explicit ? undefined : true}>{children}</div>
    </GuestLocaleProvider>
  );
}
