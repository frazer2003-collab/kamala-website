"use server";

import { redirect } from "next/navigation";
import {
  clearDeskPortalCookie,
  setDeskPortalCookie,
  type DeskPortalKind,
  verifyDeskPortalPasscode,
} from "@/lib/desk-portal";
import { hasStaffAuthConfig } from "@/lib/staff-auth";
import { staffRateLimitOrNull } from "@/lib/enforce-request-rate-limit";

export async function loginDeskPortal(formData: FormData) {
  if (!hasStaffAuthConfig()) {
    throw new Error("Staff auth is not configured.");
  }
  const kindRaw = String(formData.get("portal") ?? "").trim();
  if (kindRaw !== "laundry") {
    redirect("/staff/portal/login?portal=laundry");
  }
  const kind: DeskPortalKind = "laundry";
  const limited = await staffRateLimitOrNull("portal");
  if (limited) {
    redirect("/staff/portal/login?portal=laundry&error=rate-limit");
  }
  const passcode = String(formData.get("passcode") ?? "");
  if (!verifyDeskPortalPasscode(kind, passcode)) {
    redirect("/staff/portal/login?portal=laundry&error=passcode");
  }
  await setDeskPortalCookie(kind);
  const next = String(formData.get("next") ?? "").trim();
  if (next.startsWith("/staff/portal/laundry")) {
    redirect(next);
  }
  redirect("/staff/portal/laundry");
}

export async function logoutDeskPortal() {
  await clearDeskPortalCookie();
  redirect("/staff/portal/login");
}
