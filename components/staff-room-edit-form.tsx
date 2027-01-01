"use client";
import { StaffFormBusyBridge } from "@/components/staff-busy";

import { useActionState } from "react";
import Link from "next/link";
import { removeRoom, updateRoomDetails, type StaffRoomState } from "@/app/staff/auth-actions";
import { useStaffLocale } from "@/components/staff-locale";
import { StaffRoomPhotoFields } from "@/components/staff-room-photo-fields";
import type { Room } from "@/lib/content";
import { formatMoney, type PropertyCurrency } from "@/lib/currency";

const initialState: StaffRoomState = {};

export function StaffRoomEditForm({
  room,
  currency,
  disabled,
}: {
  room: Room;
  currency: PropertyCurrency;
  disabled: boolean;
}) {
  const { t } = useStaffLocale();
  const [state, formAction, pending] = useActionState(updateRoomDetails, initialState);
  const coverPreview = room.imageUrl;

  return (
    <article className="staff-room-row">
      <div className="staff-room-row__media">
        {coverPreview ? (
          <img alt="" className="staff-room-row__photo" src={coverPreview} />
        ) : (
          <div className={`room-figure room-figure--${room.tone} staff-room-row__photo`}>
            <span>{room.shortName}</span>
          </div>
        )}
      </div>

      <form action={formAction} className="staff-room-form staff-room-form--compact">
      <StaffFormBusyBridge />
        <input name="room-id" type="hidden" value={room.id} />
        <div className="staff-room-form__header">
          <h2>{room.shortName}</h2>
          <span>
            {formatMoney(room.rate, currency)}
            {t("rooms.perNight")}
          </span>
        </div>
        <div className="staff-room-form__grid">
          <div className="field-pair">
            <label htmlFor={`${room.id}-name`}>{t("rooms.name")}</label>
            <input
              defaultValue={room.name}
              disabled={disabled}
              id={`${room.id}-name`}
              name="name"
              required
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor={`${room.id}-short-name`}>{t("rooms.shortLabel")}</label>
            <input
              defaultValue={room.shortName}
              disabled={disabled}
              id={`${room.id}-short-name`}
              name="short-name"
              required
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor={`${room.id}-rate`}>
              {t("rooms.rate").replace("{currency}", currency.toUpperCase())}
            </label>
            <input
              defaultValue={room.rate}
              disabled={disabled}
              id={`${room.id}-rate`}
              min={0}
              name="rate"
              required
              type="number"
            />
          </div>
          <div className="field-pair">
            <label htmlFor={`${room.id}-sleeps`}>{t("rooms.sleeps")}</label>
            <input
              defaultValue={room.sleeps}
              disabled={disabled}
              id={`${room.id}-sleeps`}
              name="sleeps"
              required
              type="text"
            />
          </div>
          <div className="field-pair">
            <label htmlFor={`${room.id}-available-count`}>{t("rooms.available")}</label>
            <input
              defaultValue={room.availableCount}
              disabled={disabled}
              id={`${room.id}-available-count`}
              min={0}
              name="available-count"
              required
              type="number"
            />
            <span className="field-help">{t("rooms.availableHelp")}</span>
          </div>
          <div className="field-pair field-pair--wide">
            <label htmlFor={`${room.id}-outlook`}>{t("rooms.outlook")}</label>
            <input
              defaultValue={room.outlook}
              disabled={disabled}
              id={`${room.id}-outlook`}
              name="outlook"
              required
              type="text"
            />
          </div>
          <div className="field-pair field-pair--wide">
            <label htmlFor={`${room.id}-summary`}>{t("rooms.summary")}</label>
            <textarea
              defaultValue={room.summary}
              disabled={disabled}
              id={`${room.id}-summary`}
              name="summary"
              required
              rows={2}
            />
          </div>
          <div className="field-pair field-pair--wide">
            <label htmlFor={`${room.id}-amenities`}>{t("rooms.amenities")}</label>
            <input
              defaultValue={room.amenities.join(", ")}
              disabled={disabled}
              id={`${room.id}-amenities`}
              name="amenities"
              type="text"
            />
          </div>
          <StaffRoomPhotoFields disabled={disabled} room={room} />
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
        <div className="staff-room-form__actions">
          <button className="button button--primary" disabled={disabled || pending} type="submit">
            {pending ? t("rooms.saving") : t("common.save")}
          </button>
          <button
            className="button button--quiet"
            disabled={disabled}
            formAction={removeRoom}
            type="submit"
          >
            {t("common.remove")}
          </button>
        </div>
      </form>

      <p className="detail-help">
        {t("rooms.help")}
      </p>
    </article>
  );
}
