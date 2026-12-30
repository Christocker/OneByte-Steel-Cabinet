"use client";

import Image from "next/image";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { InventoryProduct } from "@/lib/products";
import { parseStockValue, MAX_STOCK } from "@/lib/inventory-validation";
import { MAX_IMAGES } from "@/lib/image-urls";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { buildDimensions, parseDimensions, type DimensionUnit } from "@/lib/dimensions";
import { toTitleCase, capitalizeWordStarts } from "@/lib/product-name";
import CatalogCardShell from "@/components/CatalogCardShell";
import PhotoLightbox from "@/components/PhotoLightbox";
import { ConfirmAlert } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import PriceInput from "./PriceInput";

type AdminProductCardProps = {
  product: InventoryProduct;
  editing: boolean;
  onEdit: () => void;
  onCloseEdit: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onSaved: (product: InventoryProduct) => void;
  onDeleted: (id: string) => void;
  onUnauthorized: () => void;
};

export default function AdminProductCard({
  product,
  editing,
  onEdit,
  onCloseEdit,
  onDirtyChange,
  onSaved,
  onDeleted,
  onUnauthorized,
}: AdminProductCardProps) {
  const initialDims = parseDimensions(product.dimensions);
  const [name, setName] = useState(product.name);
  const [brand, setBrand] = useState(product.brand);
  const [price, setPrice] = useState(product.price);
  const [dimH, setDimH] = useState(initialDims.h);
  const [dimW, setDimW] = useState(initialDims.w);
  const [dimD, setDimD] = useState(initialDims.d);
  const [dimUnit, setDimUnit] = useState<DimensionUnit>(initialDims.unit);
  const [stock, setStock] = useState(String(product.stock));
  const [preorder, setPreorder] = useState(product.preorder ?? false);
  const [assemblyRecommended, setAssemblyRecommended] = useState(
    product.assembly_recommended ?? false
  );
  const [images, setImages] = useState<string[]>(product.images);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [quickSaving, setQuickSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  function showNotice(text: string, error = false) {
    setNotice(text);
    setNoticeError(error);
  }
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const dimensions = buildDimensions(dimH, dimW, dimD, dimUnit);
  // Normalize the stored dimensions the same way so a canonical-but-different
  // stored string does not read as an unsaved change.
  const normalizedStoredDimensions = buildDimensions(
    initialDims.h,
    initialDims.w,
    initialDims.d,
    initialDims.unit
  );
  const stockNumber = parseStockValue(stock);

  const preview: InventoryProduct = {
    ...product,
    name: name || "Untitled product",
    brand,
    price,
    dimensions: dimensions || product.dimensions,
    images,
    preorder,
    assembly_recommended: assemblyRecommended,
    stock: stockNumber ?? 0,
  };

  const dirty =
    name !== product.name ||
    brand !== product.brand ||
    price !== product.price ||
    dimensions !== normalizedStoredDimensions ||
    stock !== String(product.stock) ||
    preorder !== (product.preorder ?? false) ||
    assemblyRecommended !== (product.assembly_recommended ?? false) ||
    images.join("|") !== product.images.join("|");

  // Let the dashboard know about unsaved changes so it can warn before
  // switching edit mode to another card.
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  // Clear this card's dirty flag when it unmounts (for example after deletion).
  useEffect(() => () => onDirtyChange(false), [onDirtyChange]);

  function resetForm() {
    const parsed = parseDimensions(product.dimensions);
    setName(product.name);
    setBrand(product.brand);
    setPrice(product.price);
    setDimH(parsed.h);
    setDimW(parsed.w);
    setDimD(parsed.d);
    setDimUnit(parsed.unit);
    setStock(String(product.stock));
    setPreorder(product.preorder ?? false);
    setAssemblyRecommended(product.assembly_recommended ?? false);
    setImages(product.images);
    setErrors({});
    showNotice("");
  }

  // Start from the saved product whenever edit mode opens or closes, so
  // discarded changes don't keep counting as unsaved.
  const [prevEditing, setPrevEditing] = useState(editing);
  if (editing !== prevEditing) {
    setPrevEditing(editing);
    resetForm();
  }

  function cancelEdit() {
    if (dirty) {
      setConfirmDiscard(true);
      return;
    }
    onCloseEdit();
  }

  function discardAndClose() {
    setConfirmDiscard(false);
    resetForm();
    onCloseEdit();
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    const newUrls: string[] = [];
    const skipped: string[] = [];
    const remaining = MAX_IMAGES - images.length;
    for (let i = 0; i < files.length; i++) {
      const file = await shrinkPhoto(files[i]);
      if (newUrls.length >= remaining) {
        skipped.push(`${file.name} (limit ${MAX_IMAGES} images)`);
        continue;
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        skipped.push(`${file.name} (unsupported type)`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        skipped.push(`${file.name} (over 5MB)`);
        continue;
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("product_id", product.id);
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (res.status === 401) {
          onUnauthorized();
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { url?: string };
          if (data.url) newUrls.push(data.url);
          else skipped.push(`${file.name} (upload failed)`);
        } else {
          skipped.push(`${file.name} (upload failed)`);
        }
      } catch {
        skipped.push(`${file.name} (upload failed)`);
      }
    }
    if (newUrls.length > 0) setImages((prev) => [...prev, ...newUrls]);
    showNotice(skipped.length > 0 ? `Skipped: ${skipped.join(", ")}` : "", skipped.length > 0);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  // One-tap stock changes straight from the collapsed card (no edit mode).
  async function quickSetStock(next: number) {
    if (quickSaving) return;
    const value = Math.max(0, Math.min(MAX_STOCK, Math.floor(next)));
    setQuickSaving(true);
    showNotice("");
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ stock: value }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error || "Could not update stock.", true);
        return;
      }
      onSaved({ ...product, stock: value });
      showNotice("Stock updated.");
    } catch {
      showNotice("Could not update stock.", true);
    } finally {
      setQuickSaving(false);
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: Record<string, string> = {};
    const cleanName = toTitleCase(name.trim());
    if (!cleanName) next.name = "Product name is required.";
    else if (cleanName.length > 200) next.name = "Must be 200 characters or fewer.";
    if (!brand.trim()) next.brand = "Brand is required.";
    else if (brand.length > 100) next.brand = "Must be 100 characters or fewer.";
    if (!price.trim()) next.price = "Price is required.";
    else if (price.length > 100) next.price = "Must be 100 characters or fewer.";
    if (!dimensions) next.dimensions = "All dimension fields are required.";
    else if (dimensions.length > 100) next.dimensions = "Dimensions must be 100 characters or fewer.";
    if (stockNumber === null) next.stock = "Use a whole number from 0 upward.";
    if (images.length === 0) next.images = "Add at least one product image.";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    showNotice("");
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          name: cleanName,
          brand: brand.trim(),
          price: price.trim(),
          dimensions,
          images,
          preorder,
          stock: stockNumber,
          // Only send the new column when it actually changed, so normal edits
          // keep working even before migration 008 has been applied.
          ...(assemblyRecommended !== (product.assembly_recommended ?? false)
            ? { assembly_recommended: assemblyRecommended }
            : {}),
        }),
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error || "Could not save changes.", true);
        return;
      }
      onSaved({
        ...product,
        name: cleanName,
        brand: brand.trim(),
        price: price.trim(),
        dimensions,
        images,
        preorder,
        assembly_recommended: assemblyRecommended,
        stock: stockNumber as number,
      });
      onCloseEdit();
    } catch {
      showNotice("Could not save changes.", true);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    showNotice("");
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      if (res.status === 401) {
        onUnauthorized();
        return;
      }
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        showNotice(err.error || "Could not delete product.", true);
        setConfirmDelete(false);
        return;
      }
      onDeleted(product.id);
    } catch {
      showNotice("Could not delete product.", true);
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <CatalogCardShell
        product={editing ? preview : product}
        showStock
        onThumbnailClick={setLightboxIndex}
      >
        {editing ? (
          <form id={`edit-panel-${product.id}`} onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`name-${product.id}`} className="text-[15px] font-semibold">
                  Product name
                </label>
                <input
                  id={`name-${product.id}`}
                  value={name}
                  onChange={(e) => setName(capitalizeWordStarts(e.target.value))}
                  onBlur={() => setName(toTitleCase(name.trim()))}
                  maxLength={200}
                  className="field mt-1.5"
                  aria-invalid={Boolean(errors.name)}
                />
                {errors.name && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor={`brand-${product.id}`} className="text-[15px] font-semibold">
                  Brand
                </label>
                <input
                  id={`brand-${product.id}`}
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  maxLength={100}
                  className="field mt-1.5"
                  aria-invalid={Boolean(errors.brand)}
                />
                {errors.brand && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.brand}</p>}
              </div>
            </div>

            <div>
              <label htmlFor={`price-${product.id}`} className="text-[15px] font-semibold">
                Price
              </label>
              <PriceInput
                id={`price-${product.id}`}
                value={price}
                onChange={setPrice}
                invalid={Boolean(errors.price)}
              />
              {errors.price && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.price}</p>}
            </div>

            <div>
              <span className="text-[15px] font-semibold">Dimensions (H × W × L)</span>
              <div className="mt-1 grid grid-cols-4 gap-2">
                <input
                  type="number"
                  min="0"
                  value={dimH}
                  onChange={(e) => setDimH(e.target.value)}
                  placeholder="H"
                  aria-label="Height"
                  className="field mt-1.5 !px-1 text-center"
                />
                <input
                  type="number"
                  min="0"
                  value={dimW}
                  onChange={(e) => setDimW(e.target.value)}
                  placeholder="W"
                  aria-label="Width"
                  className="field mt-1.5 !px-1 text-center"
                />
                <input
                  type="number"
                  min="0"
                  value={dimD}
                  onChange={(e) => setDimD(e.target.value)}
                  placeholder="L"
                  aria-label="Length"
                  className="field mt-1.5 !px-1 text-center"
                />
                <select
                  value={dimUnit}
                  onChange={(e) => setDimUnit(e.target.value as DimensionUnit)}
                  aria-label="Dimension unit"
                  className="field mt-1.5 !px-1 text-center"
                >
                  <option value="cm">cm</option>
                  <option value="in">in</option>
                </select>
              </div>
              {dimensions && <p className="mt-1.5 text-[13px] text-muted">Preview: {dimensions}</p>}
              {errors.dimensions && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.dimensions}</p>}
            </div>

            <div>
              <label htmlFor={`stock-${product.id}`} className="text-[15px] font-semibold">
                Stock quantity
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStock(String(Math.max(0, (stockNumber ?? 0) - 1)))}
                  aria-label={`Decrease ${product.name} stock`}
                  className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-navy/10 text-navy"
                >
                  <Icon name="minus" className="size-5" strokeWidth={2.4} />
                </button>
                <input
                  id={`stock-${product.id}`}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  aria-invalid={Boolean(errors.stock)}
                  className="field flex-1 text-center font-bold"
                />
                <button
                  type="button"
                  onClick={() => setStock(String((stockNumber ?? 0) + 1))}
                  aria-label={`Increase ${product.name} stock`}
                  className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-navy/10 text-navy"
                >
                  <Icon name="plus" className="size-5" strokeWidth={2.4} />
                </button>
              </div>
              {errors.stock && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.stock}</p>}
            </div>

            <div className="rows rounded-2xl bg-navy/[0.05] px-4">
              <Switch label="Pre-Order" checked={preorder} onChange={setPreorder} />
              <Switch
                label="Onsite Assembly Recommended"
                checked={assemblyRecommended}
                onChange={setAssemblyRecommended}
              />
            </div>

            <div>
              <span className="text-[15px] font-semibold">Images</span>
              {errors.images && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.images}</p>}
              <div className="mt-1 flex flex-wrap gap-2">
                {images.map((url, i) => (
                  <div key={`${url}-${i}`} className="relative size-20 overflow-hidden rounded-2xl bg-navy/[0.06]">
                    <Image src={url} alt={`Image ${i + 1}`} fill className="object-cover" sizes="80px" />
                    <button
                      type="button"
                      onClick={() => removeImage(i)}
                      aria-label={`Remove image ${i + 1}`}
                      className="absolute right-0 top-0 flex size-9 items-start justify-end p-1"
                    >
                      <span className="flex size-6 items-center justify-center rounded-full bg-danger text-white">
                        <Icon name="close" className="size-3.5" strokeWidth={3} />
                      </span>
                    </button>
                  </div>
                ))}
                <label className="press relative flex size-20 cursor-pointer items-center justify-center rounded-2xl bg-navy/10 text-navy focus-within:outline-3 focus-within:outline-navy-light">
                  <Icon name="plus" className="size-7" />
                  <span className="sr-only">Add photos</span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => handleUpload(e.target.files)}
                  />
                </label>
              </div>
              {uploading && <p className="mt-1.5 text-[13px] text-muted">Uploading...</p>}
            </div>

            {notice && (
              <p
                role={noticeError ? "alert" : "status"}
                className={`text-[13px] font-semibold ${
                  noticeError ? "text-danger" : "text-emerald-800"
                }`}
              >
                {notice}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="submit"
                disabled={saving || uploading}
                className="btn btn-sm btn-primary col-span-2"
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving || uploading}
                className="btn btn-sm btn-tinted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn btn-sm btn-danger-tinted"
              >
                Delete
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-auto text-[15px] font-medium text-muted">Quick stock</span>
              <button
                type="button"
                onClick={() => quickSetStock(product.stock - 1)}
                disabled={quickSaving}
                aria-label={`Decrease ${product.name} stock by 1`}
                className="press h-11 min-w-12 rounded-full bg-navy/10 px-3.5 text-[15px] font-semibold text-navy disabled:opacity-50"
              >
                −1
              </button>
              <button
                type="button"
                onClick={() => quickSetStock(product.stock + 1)}
                disabled={quickSaving}
                aria-label={`Increase ${product.name} stock by 1`}
                className="press h-11 min-w-12 rounded-full bg-navy/10 px-3.5 text-[15px] font-semibold text-navy disabled:opacity-50"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => quickSetStock(0)}
                disabled={quickSaving}
                aria-label={`Set ${product.name} stock to 0`}
                className="press h-11 min-w-12 rounded-full bg-navy/10 px-3.5 text-[15px] font-semibold text-navy disabled:opacity-50"
              >
                Set 0
              </button>
                          </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onEdit}
                className="btn btn-sm btn-tinted"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="btn btn-sm btn-danger-tinted"
              >
                Delete
              </button>
            </div>
            {notice && (
              <p
                role={noticeError ? "alert" : "status"}
                className={`text-[13px] font-semibold ${
                  noticeError ? "text-danger" : "text-emerald-800"
                }`}
              >
                {notice}
              </p>
            )}
          </div>
        )}
      </CatalogCardShell>

      {confirmDelete && (
        <ConfirmAlert
          title="Delete Product"
          confirmLabel={deleting ? "Deleting..." : "Delete"}
          busy={deleting}
          onConfirm={handleDelete}
          onClose={() => setConfirmDelete(false)}
        >
          Permanently delete <strong>{product.name}</strong>? This cannot be undone and the product
          cannot be restored.
        </ConfirmAlert>
      )}

      {confirmDiscard && (
        <ConfirmAlert
          title="Discard changes?"
          confirmLabel="Discard"
          cancelLabel="Keep editing"
          onConfirm={discardAndClose}
          onClose={() => setConfirmDiscard(false)}
        >
          Your unsaved changes to <strong>{product.name}</strong> will be lost.
        </ConfirmAlert>
      )}

      <PhotoLightbox
        images={editing ? images : product.images}
        openIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        label={`${product.name} photo viewer`}
        group={product.id}
        altPrefix={product.name}
      />
    </>
  );
}
