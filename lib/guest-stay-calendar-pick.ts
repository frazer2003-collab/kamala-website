export type GuestStayPick = {
  arrival: string;
  departure: string;
  picking: "arrival" | "departure";
};

/**
 * One calendar click sets one stay date. Choosing check-in leaves check-out
 * empty until a later click. Check-out must be after check-in.
 */
export function applyGuestStayDayClick(
  current: GuestStayPick,
  iso: string,
): GuestStayPick {
  if (current.picking === "arrival" || !current.arrival || iso < current.arrival) {
    return { arrival: iso, departure: "", picking: "departure" };
  }

  if (iso === current.arrival) {
    return { ...current, picking: "departure" };
  }

  return {
    arrival: current.arrival,
    departure: iso,
    picking: "departure",
  };
}

export function guestStayPickIsComplete(arrival: string, departure: string) {
  return Boolean(arrival && departure && departure > arrival);
}
