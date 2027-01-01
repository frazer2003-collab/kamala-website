export type GuestStayPick = {
  arrival: string;
  departure: string;
  picking: "arrival" | "departure";
};

/**
 * One calendar click sets one stay date. Choosing check-in leaves check-out
 * empty until a later click. While check-out is empty, another date press
 * moves check-in. Tapping the selected check-in confirms it. Check-out must
 * be after check-in.
 */
export function applyGuestStayDayClick(
  current: GuestStayPick,
  iso: string,
): GuestStayPick {
  if (current.picking === "arrival") {
    if (current.arrival && iso === current.arrival) {
      return {
        arrival: current.arrival,
        departure:
          current.departure && current.departure > current.arrival
            ? current.departure
            : "",
        picking: "departure",
      };
    }

    return { arrival: iso, departure: "", picking: "arrival" };
  }

  if (iso === current.arrival || !current.arrival || iso < current.arrival) {
    return {
      arrival: iso === current.arrival ? current.arrival : iso,
      departure: "",
      picking: "arrival",
    };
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
