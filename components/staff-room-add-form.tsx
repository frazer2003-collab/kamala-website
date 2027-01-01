"use client";
import { StaffFormBusyBridge } from "@/components/staff-busy";

import { useActionState } from "react";
import { addRoom, type StaffRoomState } from "@/app/staff/auth-actions";
import { useStaffLocale } from "@/components/staff-locale";
import { MAX_ROOM_TYPES, ROOM_TONES } from "@/lib/room-catalog";

const initialState: StaffRoomState = {};

export function StaffRoomAddForm({
  disabled,
  roomCount,
}: {
  disabled: boolean;
  roomCount: number;
}) {
  const { t } = useStaffLocale();
  const [state, formAction, pending] = useActionState(addRoom, initialState);
  const atLimit = roomCount >= MAX_ROOM_TYPES;

  if (atLimit) {
    return (
      <p className="staff-room-add__limit">
        {t("rooms.atLimit").replace("{max}", String(MAX_ROOM_TYPES))}
      </p>
    );
  }

  return (
    <form action={formAction} className="staff-room-add">
      <StaffFormBusyBridge />
      <h2>{t("rooms.add")}</h2>
      <p className="staff-room-add__hint">
        {t("rooms.addHint")
          .replace("{count}", String(roomCount))
          .replace("{max}", String(MAX_ROOM_TYPES))}
      </p>
      <div className="staff-room-add__fields">
        <div className="field-pair">
          <label htmlFor="add-room-short-name">{t("rooms.shortLabel")}</label>
          <input
            disabled={disabled || pending}
            id="add-room-short-name"
            name="short-name"
            placeholder="Deluxe"
            required
            type="text"
          />
        </div>
        <div className="field-pair">
          <label htmlFor="add-room-name">{t("rooms.name")}</label>
          <input
            disabled={disabled || pending}
            id="add-room-name"
            name="name"
            placeholder="Deluxe double room"
            required
            type="text"
          />
        </div>
        <div className="field-pair">
          <label htmlFor="add-room-rate">{t("rooms.nightlyRate")}</label>
          <input
            disabled={disabled || pending}
            id="add-room-rate"
            min={0}
            name="rate"
            required
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor="add-room-available-count">{t("rooms.available")}</label>
          <input
            defaultValue={1}
            disabled={disabled || pending}
            id="add-room-available-count"
            min={0}
            name="available-count"
            required
            type="number"
          />
        </div>
        <div className="field-pair">
          <label htmlFor="add-room-tone">{t("rooms.cardColor")}</label>
          <select disabled={disabled || pending} id="add-room-tone" name="tone">
            {ROOM_TONES.map((tone) => (
              <option key={tone} value={tone}>
                {tone}
              </option>
            ))}
          </select>
        </div>
      </div>
      {state.error ? (
        <p className="form-message form-message--error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="form-message form-message--success" role="status">
          {state.success}
        </p>
      ) : null}
      <button className="button button--secondary" disabled={disabled || pending} type="submit">
        {pending ? t("rooms.adding") : t("rooms.add")}
      </button>
    </form>
  );
}
