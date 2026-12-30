"use client";

import Image from "next/image";
import { useRef, useState, type DragEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ConfirmAlert } from "@/components/ui/Dialog";
import { shrinkPhoto } from "@/lib/shrink-photo";
import type { GalleryPhoto } from "@/lib/gallery";
import { Icon } from "@/components/ui/Icon";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

type AdminGalleryProps = {
  initialPhotos: GalleryPhoto[];
  storageAvailable: boolean;
  onUnauthorized: () => void;
};

function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new window.Image();
    image.onload = () => {
      const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
      URL.revokeObjectURL(objectUrl);
      if (!dimensions.width || !dimensions.height) {
        reject(new Error("Image dimensions could not be read."));
        return;
      }
      resolve(dimensions);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Image could not be read."));
    };
    image.src = objectUrl;
  });
}

export default function AdminGallery({
  initialPhotos,
  storageAvailable,
  onUnauthorized,
}: AdminGalleryProps) {
  const [photos, setPhotos] = useState(initialPhotos);
  const [editing, setEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<GalleryPhoto | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dragStartOrderRef = useRef<GalleryPhoto[] | null>(null);
  const reduceMotion = useReducedMotion();

  function showNotice(text: string, error = false) {
    setNotice(text);
    setNoticeError(error);
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    if (!storageAvailable) {
      showNotice("Gallery storage is not ready. Apply migration 009 in Supabase.", true);
      return;
    }

    setUploading(true);
    showNotice("");

    try {
      const added: GalleryPhoto[] = [];
      const skipped: string[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = await shrinkPhoto(files[i]);

        if (!ALLOWED_TYPES.includes(file.type)) {
          skipped.push(`${file.name} (unsupported type)`);
          continue;
        }
        if (file.size > MAX_FILE_SIZE) {
          skipped.push(`${file.name} (over 5MB)`);
          continue;
        }

        try {
          const dimensions = await readImageDimensions(file);

          const formData = new FormData();
          formData.append("file", file);
          formData.append("product_id", "gallery");
          const uploadResponse = await fetch("/api/upload", {
            method: "POST",
            credentials: "same-origin",
            body: formData,
          });

          if (uploadResponse.status === 401) {
            onUnauthorized();
            return;
          }
          if (!uploadResponse.ok) {
            const error = (await uploadResponse.json().catch(() => ({}))) as {
              error?: string;
            };
            skipped.push(`${file.name} (${error.error || "upload failed"})`);
            continue;
          }

          const uploaded = (await uploadResponse.json()) as { url?: string };
          if (!uploaded.url) {
            skipped.push(`${file.name} (upload failed)`);
            continue;
          }

          const addResponse = await fetch("/api/gallery", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify({
              url: uploaded.url,
              width: dimensions.width,
              height: dimensions.height,
            }),
          });

          if (addResponse.status === 401) {
            onUnauthorized();
            return;
          }
          if (!addResponse.ok) {
            const error = (await addResponse.json().catch(() => ({}))) as {
              error?: string;
            };
            skipped.push(`${file.name} (${error.error || "could not be added"})`);
            continue;
          }

          const result = (await addResponse.json()) as { photo?: GalleryPhoto };
          if (result.photo) {
            added.push(result.photo);
          } else {
            skipped.push(`${file.name} (could not be added)`);
          }
        } catch {
          skipped.push(`${file.name} (could not be processed)`);
        }
      }

      if (added.length > 0) {
        setPhotos((current) =>
          [...current, ...added].sort((left, right) => left.position - right.position)
        );
      }

      if (added.length > 0 && skipped.length === 0) {
        showNotice(`${added.length} photo${added.length === 1 ? "" : "s"} added.`);
      } else if (added.length > 0) {
        showNotice(
          `${added.length} photo${added.length === 1 ? "" : "s"} added. Skipped: ${skipped.join(", ")}`,
          true
        );
      } else if (skipped.length > 0) {
        showNotice(`Could not add photos. ${skipped.join(", ")}`, true);
      }
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function removePhoto(photo: GalleryPhoto) {
    if (removingId) return;
    setRemovingId(photo.id);
    showNotice("");

    try {
      const response = await fetch(`/api/gallery/${encodeURIComponent(photo.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string };
        showNotice(error.error || "Could not remove the photo.", true);
        return;
      }

      setPhotos((current) => current.filter((item) => item.id !== photo.id));
      showNotice("Photo removed from the public gallery.");
    } catch {
      showNotice("Could not remove the photo.", true);
    } finally {
      setRemovingId(null);
    }
  }

  async function saveOrder(next: GalleryPhoto[], previous: GalleryPhoto[]) {
    const orderedIds = next.map((photo) => photo.id);
    if (orderedIds.every((id, index) => id === previous[index]?.id)) return;

    setSavingOrder(true);
    showNotice("");

    try {
      const response = await fetch("/api/gallery", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ids: orderedIds }),
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }
      if (!response.ok) {
        const error = (await response.json().catch(() => ({}))) as { error?: string };
        setPhotos(previous);
        showNotice(error.error || "Could not save the gallery order.", true);
        return;
      }

      const result = (await response.json()) as { photos?: GalleryPhoto[] };
      if (result.photos) setPhotos(result.photos);
      showNotice("Gallery order saved.");
    } catch {
      setPhotos(previous);
      showNotice("Could not save the gallery order.", true);
    } finally {
      setSavingOrder(false);
    }
  }

  function endDrag() {
    setDraggingId(null);
    setOverId(null);
    dragStartOrderRef.current = null;
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, photo: GalleryPhoto) {
    if (!editing || savingOrder) {
      event.preventDefault();
      return;
    }
    dragStartOrderRef.current = photos;
    setDraggingId(photo.id);
    setOverId(null);
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", photo.id);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>, photo: GalleryPhoto) {
    if (!editing || !draggingId) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (overId !== photo.id) setOverId(photo.id);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>, targetId: string) {
    event.preventDefault();
    event.stopPropagation();

    const draggedId =
      draggingId || event.dataTransfer.getData("text/plain");
    const previous = dragStartOrderRef.current ?? photos;
    if (!draggedId || draggedId === targetId) {
      endDrag();
      return;
    }

    const from = photos.findIndex((photo) => photo.id === draggedId);
    const to = photos.findIndex((photo) => photo.id === targetId);
    if (from === -1 || to === -1) {
      endDrag();
      return;
    }

    const next = [...photos];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setPhotos(next);
    endDrag();
    void saveOrder(next, previous);
  }

  return (
    <section aria-labelledby="admin-gallery-title">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="admin-gallery-title" className="text-[26px] font-bold tracking-tight">
            Gallery
          </h2>
          <p className="mt-1 text-[15px] text-muted">
            {editing
              ? "Drag photos by holding them to reorder. Use the × button to remove, or the tile after the last photo to add."
              : "Photos shown in the public “In Use” gallery. Select Edit to add, remove, or reorder photos."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {savingOrder && (
            <span className="text-[13px] font-semibold text-muted">Saving order…</span>
          )}
          <button
            type="button"
            onClick={() => setEditing((current) => !current)}
            disabled={!storageAvailable || uploading || savingOrder}
            aria-pressed={editing}
            className={`btn btn-sm ${editing ? "btn-primary" : "btn-tinted"}`}
          >
            <Icon name={editing ? "check" : "pencil"} className="size-4" strokeWidth={2.4} />
            {editing ? "Done" : "Edit"}
          </button>
        </div>
      </div>

      {!storageAvailable && (
        <p
          role="alert"
          className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-[15px] font-medium text-amber-900"
        >
          Gallery storage is not ready. Apply{" "}
          <code className="font-mono">supabase/migrations/009_cabinet_gallery.sql</code>{" "}
          in the Supabase SQL editor, then reload this page.
        </p>
      )}

      <p
        role={noticeError ? "alert" : "status"}
        aria-live="polite"
        className={`mt-3 min-h-5 text-[15px] font-semibold ${
          noticeError ? "text-danger" : "text-emerald-800"
        }`}
      >
        {notice}
      </p>

      {photos.length === 0 && !editing ? (
        <p className="glass mt-2 px-6 py-10 text-center text-[15px] text-muted">
          No gallery photos yet. Select Edit to add the first one.
        </p>
      ) : (
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {photos.map((photo, index) => (
            <motion.div
              key={photo.id}
              layout="position"
              transition={
                reduceMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 380, damping: 32, mass: 0.7 }
              }
              className={`relative overflow-hidden rounded-[20px] transition-opacity ${
                draggingId === photo.id
                  ? "opacity-40"
                  : overId === photo.id && draggingId
                    ? "ring-3 ring-navy-light"
                    : ""
              }`}
            >
              <div
                draggable={editing && !savingOrder && !uploading}
                onDragStart={(event) => handleDragStart(event, photo)}
                onDragOver={(event) => handleDragOver(event, photo)}
                onDrop={(event) => handleDrop(event, photo.id)}
                onDragEnd={endDrag}
                className={`relative h-full w-full ${
                  editing && !savingOrder
                    ? "cursor-grab active:cursor-grabbing"
                    : ""
                }`}
              >
                <div className="relative aspect-[3/4] w-full bg-navy/[0.06]">
                  <Image
                    src={photo.url}
                    alt={`Gallery photo ${index + 1}`}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover"
                    draggable={false}
                  />
                </div>

                <span className="pointer-events-none absolute left-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-navy/85 px-2 text-[13px] font-bold text-white">
                  #{index + 1}
                </span>

                {editing && (
                  <span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-navy/85 px-2.5 py-1 text-[11px] font-semibold text-white">
                    <svg
                      className="h-3 w-3"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <circle cx="9" cy="6" r="1.6" />
                      <circle cx="15" cy="6" r="1.6" />
                      <circle cx="9" cy="12" r="1.6" />
                      <circle cx="15" cy="12" r="1.6" />
                      <circle cx="9" cy="18" r="1.6" />
                      <circle cx="15" cy="18" r="1.6" />
                    </svg>
                    Drag to reorder
                  </span>
                )}

                {editing && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemove(photo)}
                    disabled={removingId === photo.id || savingOrder}
                    draggable={false}
                    aria-label={`Remove gallery photo ${index + 1}`}
                    title="Remove photo"
                    className="press absolute right-1.5 top-1.5 flex size-10 items-center justify-center rounded-full bg-white text-danger shadow-md disabled:cursor-wait disabled:opacity-60"
                  >
                    {removingId === photo.id ? (
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-navy/30 border-t-navy" />
                    ) : (
                      <Icon name="close" className="size-4" strokeWidth={2.6} />
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ))}

          {editing && (
            <label
              className={`press relative flex aspect-[3/4] w-full flex-col items-center justify-center rounded-[20px] bg-navy/[0.08] px-4 text-center text-navy ${
                uploading || !storageAvailable || savingOrder
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer"
              }`}
            >
              <Icon name="plus" className="size-9" />
              <span className="mt-2 text-[15px] font-semibold">
                {uploading ? "Uploading..." : "Add photos"}
              </span>
              <span className="mt-1 text-[13px] text-muted">JPG, PNG, WebP · 5MB max</span>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                disabled={uploading || !storageAvailable || savingOrder}
                onChange={(event) => handleFiles(event.target.files)}
                className="sr-only"
              />
            </label>
          )}
        </div>
      )}

      {confirmRemove && (
        <ConfirmAlert
          title="Remove photo?"
          confirmLabel="Remove"
          onClose={() => setConfirmRemove(null)}
          onConfirm={() => {
            setConfirmRemove(null);
            void removePhoto(confirmRemove);
          }}
        >
          Remove this photo from the public gallery?
        </ConfirmAlert>
      )}
    </section>
  );
}
