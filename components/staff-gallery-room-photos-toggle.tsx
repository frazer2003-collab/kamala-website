"use client";

import { useActionState, useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  updateGalleryRoomPhotosVisibility,
  type StaffGalleryState,
} from "@/app/staff/auth-actions";
import { StaffBusyEffect, StaffFormBusyBridge } from "@/components/staff-busy";
import { useStaffLocale } from "@/components/staff-locale";

type StaffGalleryRoomPhotosToggleProps = {
  disabled: boolean;
  showRoomPhotosOnGallery: boolean;
};

const initialState: StaffGalleryState = {};

export function StaffGalleryRoomPhotosToggle({
  disabled,
  showRoomPhotosOnGallery,
}: StaffGalleryRoomPhotosToggleProps) {
  const { t } = useStaffLocale();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [checked, setChecked] = useState(showRoomPhotosOnGallery);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [state, formAction, pending] = useActionState(
    updateGalleryRoomPhotosVisibility,
    initialState,
  );

  const syncFromServer = useEffectEvent((next: boolean) => {
    setChecked(next);
  });

  useEffect(() => {
    syncFromServer(showRoomPhotosOnGallery);
  }, [showRoomPhotosOnGallery]);

  useEffect(() => {
    if (pending) {
      setStatus("saving");
      return;
    }

    if (state.error) {
      setChecked(showRoomPhotosOnGallery);
      setStatus("error");
      return;
    }

    if (state.success) {
      setStatus("saved");
      router.refresh();
    }
  }, [pending, router, showRoomPhotosOnGallery, state.error, state.success]);

  useEffect(() => {
    if (status !== "saved") {
      return;
    }

    const timer = window.setTimeout(() => {
      setStatus("idle");
    }, 2400);

    return () => window.clearTimeout(timer);
  }, [status]);

  const busy = disabled || pending;

  return (
    <form action={formAction} className="staff-gallery-room-toggle" ref={formRef}>
      <StaffBusyEffect active={pending} message={t("gallery.updating")} />
      <StaffFormBusyBridge />
      {/* Unchecked submits as empty; action treats missing value as off. */}
      <label className="checkbox-field staff-gallery-room-toggle__label">
        <input
          checked={checked}
          disabled={busy}
          name="show-room-photos"
          onChange={(event) => {
            if (busy) {
              return;
            }
            const next = event.target.checked;
            setChecked(next);
            setStatus("saving");
            queueMicrotask(() => {
              formRef.current?.requestSubmit();
            });
          }}
          type="checkbox"
          value="1"
        />
        <span>
          <strong>{t("gallery.showRooms")}</strong>
          <span>{t("gallery.showRoomsHint")}</span>
        </span>
      </label>
      <p
        className={[
          "staff-gallery-room-toggle__status",
          status === "error" ? "staff-gallery-room-toggle__status--error" : "",
          status === "saved" ? "staff-gallery-room-toggle__status--saved" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        role={status === "error" ? "alert" : "status"}
        aria-live="polite"
      >
        {status === "saving"
          ? t("common.saving")
          : status === "saved"
            ? checked
              ? t("gallery.savedOn")
              : t("gallery.savedOff")
            : status === "error"
              ? state.error ?? t("gallery.saveFailed")
              : checked
                ? t("gallery.on")
                : t("gallery.off")}
      </p>
    </form>
  );
}
