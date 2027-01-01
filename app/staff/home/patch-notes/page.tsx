import Image from "next/image";
import Link from "next/link";
import { StaffShell } from "@/components/staff-shell";
import { requireStaffSessionDetails } from "@/lib/staff-auth";
import { staffT } from "@/lib/staff-i18n";
import { getStaffLocale } from "@/lib/staff-locale-server";
import {
  formatStaffPatchDate,
  STAFF_PATCH_NOTES,
} from "@/lib/staff-patch-notes";

export const dynamic = "force-dynamic";

export default async function StaffPatchNotesPage() {
  await requireStaffSessionDetails();
  const locale = await getStaffLocale();

  return (
    <StaffShell current="home">
      <section className="staff-main" aria-labelledby="patch-notes-title">
        <div className="staff-header staff-header--compact">
          <div>
            <p className="staff-home__back">
              <Link href="/staff/home">{staffT(locale, "patch.backHome")}</Link>
            </p>
            <h1 id="patch-notes-title">{staffT(locale, "patch.title")}</h1>
            <p className="staff-home__lede">{staffT(locale, "patch.lede")}</p>
          </div>
        </div>

        <ol className="staff-patch-list">
          {STAFF_PATCH_NOTES.map((note) => (
            <li className="staff-patch-entry" key={note.id}>
              <header className="staff-patch-entry__header">
                <time dateTime={note.date}>{formatStaffPatchDate(note.date, locale)}</time>
                <h2 data-staff-no-translate="">{note.title}</h2>
                <p data-staff-no-translate="">{note.summary}</p>
              </header>
              <figure className="staff-patch-entry__figure">
                <Image
                  alt={note.image.alt}
                  className="staff-patch-entry__image"
                  height={360}
                  src={note.image.src}
                  unoptimized
                  width={560}
                />
              </figure>
              <ul>
                {note.changes.map((change) => (
                  <li data-staff-no-translate="" key={change}>
                    {change}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>
    </StaffShell>
  );
}
