"use client";
import { StaffBusyEffect, StaffFormBusyBridge } from "@/components/staff-busy";

import {
  startTransition,
  useActionState,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type DragEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  movePropertyGalleryPhoto,
  removePropertyGalleryPhoto,
  reorderPropertyGalleryPhotos,
  type StaffGalleryState,
} from "@/app/staff/auth-actions";
import { OptimizedImage } from "@/components/optimized-image";
import { useStaffLocale } from "@/components/staff-locale";
import type { PropertyGalleryPhoto } from "@/lib/property-gallery";
import { prepareRoomPhotoFile } from "@/lib/prepare-room-photo";
import { MAX_PROPERTY_GALLERY_PHOTOS } from "@/lib/room-photo-shared";

const STAFF_GALLERY_THUMB_SIZES = "(max-width: 720px) 45vw, 10rem";

type StaffPropertyGalleryManagerProps = {
  initialPhotos: PropertyGalleryPhoto[];
  disabled: boolean;
  /** When true, guest gallery shows rooms before these photos. */
  roomsShowFirst?: boolean;
};

const initialState: StaffGalleryState = {};

function reorderLocally(
  photos: PropertyGalleryPhoto[],
  fromId: string,
  toId: string,
) {
  if (fromId === toId) {
    return photos;
  }

  const fromIndex = photos.findIndex((photo) => photo.id === fromId);
  const toIndex = photos.findIndex((photo) => photo.id === toId);
  if (fromIndex < 0 || toIndex < 0) {
    return photos;
  }

  const next = [...photos];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

async function uploadGalleryPhoto(file: File) {
  const formData = new FormData();
  formData.set("photo", file);

  const response = await fetch("/api/staff/property-gallery", {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json()) as PropertyGalleryPhoto & { error?: string };

  if (!response.ok || !payload.id) {
    throw new Error(payload.error ?? "Could not upload this photo.");
  }

  return payload;
}

export function StaffPropertyGalleryManager({
  initialPhotos,
  disabled,
  roomsShowFirst = false,
}: StaffPropertyGalleryManagerProps) {
  const { t } = useStaffLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const draggingIdRef = useRef<string | null>(null);
  const router = useRouter();
  const [photos, setPhotos] = useState(initialPhotos);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [removeState, removeAction, removing] = useActionState(
    removePropertyGalleryPhoto,
    initialState,
  );
  const [moveState, moveAction, moving] = useActionState(movePropertyGalleryPhoto, initialState);
  const [reorderState, reorderAction, reordering] = useActionState(
    reorderPropertyGalleryPhotos,
    initialState,
  );
  const busy = disabled || isUploading || removing || moving || reordering;

  useEffect(() => {
    setPhotos(initialPhotos);
  }, [initialPhotos]);

  useEffect(() => {
    if (removeState.success || moveState.success || reorderState.success) {
      setConfirmingId(null);
      router.refresh();
    }
  }, [moveState.success, removeState.success, reorderState.success, router]);

  const submitReorder = useEffectEvent((nextPhotos: PropertyGalleryPhoto[]) => {
    const formData = new FormData();
    formData.set(
      "ordered-ids",
      nextPhotos.map((photo) => photo.id).join(","),
    );
    startTransition(() => {
      reorderAction(formData);
    });
  });

  async function handleUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0 || disabled || isUploading) {
      return;
    }

    const remainingSlots = MAX_PROPERTY_GALLERY_PHOTOS - photos.length;
    if (remainingSlots <= 0) {
      setUploadError(t("gallery.limit").replace("{max}", String(MAX_PROPERTY_GALLERY_PHOTOS)));
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    setUploadError(null);
    setUploadSuccess(null);
    setIsUploading(true);

    try {
      const uploaded: PropertyGalleryPhoto[] = [];

      for (const file of files) {
        const prepared = await prepareRoomPhotoFile(file);
        uploaded.push(await uploadGalleryPhoto(prepared));
      }

      setPhotos((current) => [...current, ...uploaded]);
      setUploadSuccess(
        uploaded.length === 1
          ? t("gallery.uploadVisibleOne")
          : t("gallery.uploadVisibleMany").replace("{count}", String(uploaded.length)),
      );
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : t("gallery.uploadFailed"));
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  function handleDragStart(event: DragEvent<HTMLLIElement>, photoId: string) {
    if (busy) {
      event.preventDefault();
      return;
    }
    // Ref updates sync so dragOver can allow drops before React re-renders.
    draggingIdRef.current = photoId;
    setDraggingId(photoId);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", photoId);
  }

  function handleDragOver(event: DragEvent<HTMLLIElement>, photoId: string) {
    const fromId = draggingIdRef.current;
    if (!fromId || fromId === photoId || busy) {
      return;
    }
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setDropTargetId(photoId);
  }

  function handleDrop(event: DragEvent<HTMLLIElement>, photoId: string) {
    event.preventDefault();
    const fromId = event.dataTransfer.getData("text/plain") || draggingIdRef.current;
    draggingIdRef.current = null;
    setDraggingId(null);
    setDropTargetId(null);

    if (!fromId || fromId === photoId || busy) {
      return;
    }

    const next = reorderLocally(photos, fromId, photoId);
    if (next === photos) {
      return;
    }

    setPhotos(next);
    submitReorder(next);
  }

  function handleDragEnd() {
    draggingIdRef.current = null;
    setDraggingId(null);
    setDropTargetId(null);
  }

  return (
    <div className="staff-gallery-manager">
      <StaffBusyEffect
        active={isUploading || removing || moving || reordering}
        message={isUploading ? t("gallery.uploading") : t("gallery.updating")}
      />
      <div className="staff-gallery-manager__toolbar">
        <div>
          <p className="staff-gallery-manager__count">
            {t("gallery.count")
              .replace("{count}", String(photos.length))
              .replace("{max}", String(MAX_PROPERTY_GALLERY_PHOTOS))}
          </p>
          <p className="staff-gallery-manager__hint">
            {t("gallery.orderHint")}
            {roomsShowFirst ? t("gallery.orderHintAfter") : ""}
            {t("gallery.orderHintEnd")}
          </p>
        </div>
        <input
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="sr-only"
          disabled={busy || photos.length >= MAX_PROPERTY_GALLERY_PHOTOS}
          id="staff-gallery-upload"
          multiple
          onChange={(event) => void handleUpload(event.target.files)}
          ref={inputRef}
          type="file"
        />
        <label
          className={`button button--primary${busy || photos.length >= MAX_PROPERTY_GALLERY_PHOTOS ? " button--disabled" : ""}`}
          htmlFor="staff-gallery-upload"
        >
          {isUploading ? t("gallery.uploading") : t("gallery.addPhotos")}
        </label>
      </div>

      {isUploading ? (
        <p className="staff-gallery-manager__status" role="status">
          {t("gallery.uploading")}
        </p>
      ) : null}
      {uploadSuccess ? (
        <p className="form-message form-message--success" role="status">
          {uploadSuccess}
        </p>
      ) : null}
      {uploadError ? (
        <p className="form-message form-message--error" role="alert">
          {uploadError}
        </p>
      ) : null}
      {removeState.error || moveState.error || reorderState.error ? (
        <p className="form-message form-message--error" role="alert">
          {removeState.error ?? moveState.error ?? reorderState.error}
        </p>
      ) : null}
      {removeState.success || moveState.success || reorderState.success ? (
        <p className="form-message form-message--success" role="status">
          {removeState.success ?? moveState.success ?? reorderState.success}
        </p>
      ) : null}

      {photos.length > 0 ? (
        <ul className="staff-gallery-manager__grid" aria-label={t("gallery.orderAria")}>
          {photos.map((photo, index) => {
            const alt =
              photo.caption ??
              t("gallery.photoAlt")
                .replace("{current}", String(index + 1))
                .replace("{total}", String(photos.length));
            const confirming = confirmingId === photo.id;
            const isDragging = draggingId === photo.id;
            const isDropTarget = dropTargetId === photo.id && draggingId !== photo.id;

            return (
              <li
                className={[
                  "staff-gallery-manager__item",
                  isDragging ? "staff-gallery-manager__item--dragging" : "",
                  isDropTarget ? "staff-gallery-manager__item--drop-target" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                draggable={!busy}
                key={photo.id}
                onDragEnd={handleDragEnd}
                onDragOver={(event) => handleDragOver(event, photo.id)}
                onDragStart={(event) => handleDragStart(event, photo.id)}
                onDrop={(event) => handleDrop(event, photo.id)}
              >
                <div className="staff-gallery-manager__thumb">
                  <OptimizedImage
                    alt={alt}
                    className="staff-gallery-manager__thumb-image"
                    fill
                    loading={index < 2 ? "eager" : "lazy"}
                    quality={70}
                    sizes={STAFF_GALLERY_THUMB_SIZES}
                    src={photo.url}
                  />
                  <span className="staff-gallery-manager__order-badge" aria-hidden="true">
                    {index + 1}
                  </span>
                </div>
                <span className="staff-gallery-manager__caption sr-only">
                  {t("gallery.position")
                    .replace("{current}", String(index + 1))
                    .replace("{total}", String(photos.length))}
                </span>
                <div
                  className="staff-gallery-manager__item-actions"
                  onPointerDown={(event) => event.stopPropagation()}
                >
                  <form action={moveAction}>
                    <StaffFormBusyBridge />
                    <input name="photo-id" type="hidden" value={photo.id} />
                    <input name="direction" type="hidden" value="up" />
                    <button
                      aria-label={t("gallery.moveEarlier").replace("{alt}", alt)}
                      className="button button--quiet staff-gallery-manager__action"
                      disabled={busy || index === 0}
                      type="submit"
                    >
                      {t("gallery.up")}
                    </button>
                  </form>
                  <form action={moveAction}>
                    <StaffFormBusyBridge />
                    <input name="photo-id" type="hidden" value={photo.id} />
                    <input name="direction" type="hidden" value="down" />
                    <button
                      aria-label={t("gallery.moveLater").replace("{alt}", alt)}
                      className="button button--quiet staff-gallery-manager__action"
                      disabled={busy || index === photos.length - 1}
                      type="submit"
                    >
                      {t("gallery.down")}
                    </button>
                  </form>
                  {confirming ? (
                    <form
                      action={removeAction}
                      aria-label={t("gallery.confirmRemove").replace("{alt}", alt)}
                      className="staff-gallery-manager__confirm"
                    >
                      <StaffFormBusyBridge />
                      <input name="photo-id" type="hidden" value={photo.id} />
                      <p className="staff-gallery-manager__confirm-copy">
                        {t("gallery.removeConfirm")}
                      </p>
                      <div className="staff-gallery-manager__confirm-actions">
                        <button
                          className="button button--primary staff-gallery-manager__action"
                          disabled={busy}
                          type="submit"
                        >
                          {removing ? t("gallery.removing") : t("gallery.removePhoto")}
                        </button>
                        <button
                          className="button button--quiet staff-gallery-manager__action"
                          disabled={busy}
                          onClick={() => setConfirmingId(null)}
                          type="button"
                        >
                          {t("gallery.keep")}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      aria-label={`${t("gallery.remove")} ${alt}`}
                      className="button button--quiet staff-gallery-manager__action"
                      disabled={busy}
                      onClick={() => setConfirmingId(photo.id)}
                      type="button"
                    >
                      {t("gallery.remove")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="staff-empty-state staff-gallery-manager__empty">
          <h3>{t("gallery.emptyTitle")}</h3>
          <p>{t("gallery.emptyBody")}</p>
          <label
            className={`button button--primary${busy ? " button--disabled" : ""}`}
            htmlFor="staff-gallery-upload"
          >
            {t("gallery.addPhotos")}
          </label>
        </div>
      )}
    </div>
  );
}
