type ScrollTarget = { style: { overflow: string } };

/**
 * Nested callers (opening shell, calendar, date search) share one lock.
 * A later unlock must not restore `hidden` left by an earlier caller.
 */
export function createPageScrollLock(target: ScrollTarget) {
  let locks = 0;
  let previousOverflow = "";

  return function lockPageScroll() {
    if (locks === 0) {
      previousOverflow = target.style.overflow;
      target.style.overflow = "hidden";
    }
    locks += 1;
    let released = false;

    return function unlockPageScroll() {
      if (released) {
        return;
      }
      released = true;
      locks -= 1;
      if (locks > 0) {
        return;
      }
      locks = 0;
      target.style.overflow = previousOverflow;
    };
  };
}

const pageScrollLock =
  typeof document === "undefined"
    ? () => () => {}
    : createPageScrollLock(document.body);

export function lockPageScroll() {
  return pageScrollLock();
}
