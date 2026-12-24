"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { reservationSlipHref } from "@/lib/staff-reservation-slip";
import type { ReservationRowKind } from "@/lib/staff-reservations";

export function StaffReservationSlipLink({
  kind,
  id,
  className = "button button--quiet button--compact",
  children = "Preview",
  stopRowClick = false,
}: {
  kind: ReservationRowKind;
  id: string | null | undefined;
  className?: string;
  children?: ReactNode;
  stopRowClick?: boolean;
}) {
  if (!id) {
    return null;
  }

  function onClick(event: MouseEvent<HTMLAnchorElement>) {
    if (stopRowClick) {
      event.stopPropagation();
    }
  }

  return (
    <Link
      className={className}
      href={reservationSlipHref(kind, id)}
      onClick={onClick}
      prefetch={false}
      target="_blank"
    >
      {children}
    </Link>
  );
}
