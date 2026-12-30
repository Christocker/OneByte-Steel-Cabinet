"use client";

import Image from "next/image";
import { FormEvent, useRef, useState } from "react";
import { MAX_IMAGES } from "@/lib/image-urls";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { buildDimensions, type DimensionUnit } from "@/lib/dimensions";
import { formatPriceDisplay } from "@/lib/format";
import { toTitleCase, capitalizeWordStarts } from "@/lib/product-name";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import PriceInput from "./PriceInput";

type ProductFormProps = {
  onSubmit: (data: ProductFormData) => Promise<void>;
  onCancel: () => void;
};

export type ProductFormData = {
  name: string;
  brand: string;
  price: string;
  dimensions: string;
  images: string[];
  stock: number;
  preorder: boolean;
  assembly_recommended?: boolean;
};

export default function ProductForm({ onSubmit, onCancel }: ProductFormProps) {
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [price, setPrice] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [stock, setStock] = useState(0);
  const [preorder, setPreorder] = useState(false);
  const [assemblyRecommended, setAssemblyRecommended] = useState(false);

  const [dimH, setDimH] = useState("");
  const [dimW, setDimW] = useState("");
  const [dimD, setDimD] = useState("");
  const [dimUnit, setDimUnit] = useState<DimensionUnit>("cm");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function validate(): boolean {
    const e: Record<string, string> = {};
    const cleanName = toTitleCase(name.trim());
    if (!cleanName) e.name = "Product name is required.";
    else if (cleanName.length > 200) e.name = "Must be 200 characters or fewer.";
    if (!brand.trim()) e.brand = "Brand is required.";
    else if (brand.length > 100) e.brand = "Must be 100 characters or fewer.";
    if (!price.trim()) e.price = "Price is required.";
    else if (price.length > 100) e.price = "Must be 100 characters or fewer.";
    const dims = buildDimensions(dimH, dimW, dimD, dimUnit);
    if (!dims) e.dimensions = "All dimension fields are required.";
    else if (dims.length > 100) e.dimensions = "Dimensions must be 100 characters or fewer.";
    if (images.length === 0) e.images = "Add at least one product image.";
    if (!Number.isInteger(stock) || stock < 0) e.stock = "Stock must be a non-negative integer.";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    const newUrls: string[] = [];
    const skipped: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = await shrinkPhoto(files[i]);
      if (images.length + newUrls.length >= MAX_IMAGES) {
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
      fd.append("product_id", "new-product");
      try {
        const res = await fetch("/api/upload", { method: "POST", body: fd });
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
    setUploadError(skipped.length > 0 ? `Skipped: ${skipped.join(", ")}` : "");
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  function removeImage(idx: number) {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  const [submitError, setSubmitError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit({
        name: toTitleCase(name.trim()),
        brand: brand.trim(),
        price: price.trim(),
        dimensions: buildDimensions(dimH, dimW, dimD, dimUnit),
        images,
        stock,
        preorder,
        // Only send the new column when set, so adding products keeps working
        // even before migration 008 has been applied.
        ...(assemblyRecommended ? { assembly_recommended: true } : {}),
      });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="pf-name" className="text-[15px] font-semibold">Product Name</label>
        <input
          id="pf-name"
          value={name}
          onChange={(e) => setName(capitalizeWordStarts(e.target.value))}
          onBlur={() => setName(toTitleCase(name.trim()))}
          required
          maxLength={200}
          className="field mt-1.5"
        />
        {errors.name && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="pf-brand" className="text-[15px] font-semibold">Brand</label>
        <input
          id="pf-brand"
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          required
          maxLength={100}
          className="field mt-1.5"
        />
        {errors.brand && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.brand}</p>}
      </div>

      <div>
        <label htmlFor="pf-price" className="text-[15px] font-semibold">Price</label>
        <PriceInput
          id="pf-price"
          value={price}
          onChange={setPrice}
          invalid={!!errors.price}
        />
        <p className="mt-1.5 text-[13px] text-muted">Stored as: {price || "—"}. Displayed as: {formatPriceDisplay(price || "0")}</p>
        {errors.price && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.price}</p>}
      </div>

      <div>
        <span className="text-[15px] font-semibold">Dimensions</span>
        <div className="mt-2 grid grid-cols-4 gap-2">
          <div>
            <span className="text-[13px] text-muted">Height</span>
            <input
              type="number"
              value={dimH}
              aria-label="Height"
              onChange={(e) => setDimH(e.target.value)}
              placeholder="0"
              min="0"
              className="field mt-1.5 !px-1 text-center"
            />
          </div>
          <div>
            <span className="text-[13px] text-muted">Width</span>
            <input
              type="number"
              value={dimW}
              aria-label="Width"
              onChange={(e) => setDimW(e.target.value)}
              placeholder="0"
              min="0"
              className="field mt-1.5 !px-1 text-center"
            />
          </div>
          <div>
            <span className="text-[13px] text-muted">Length</span>
            <input
              type="number"
              value={dimD}
              aria-label="Length"
              onChange={(e) => setDimD(e.target.value)}
              placeholder="0"
              min="0"
              className="field mt-1.5 !px-1 text-center"
            />
          </div>
          <div>
            <span className="text-[13px] text-muted">Unit</span>
            <select
              value={dimUnit}
              aria-label="Unit"
              onChange={(e) => setDimUnit(e.target.value as DimensionUnit)}
              className="field mt-1.5 !px-1 text-center"
            >
              <option value="cm">cm</option>
              <option value="in">in</option>
            </select>
          </div>
        </div>
        {dimH && dimW && dimD && (
          <p className="mt-1.5 text-[13px] text-muted">Preview: {buildDimensions(dimH, dimW, dimD, dimUnit)}</p>
        )}
        {errors.dimensions && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.dimensions}</p>}
      </div>

      <div>
        <label htmlFor="pf-stock" className="text-[15px] font-semibold">Stock</label>
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setStock((s: number) => Math.max(0, s - 1))}
            aria-label="Decrease stock"
            className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-navy/10 text-navy"
          >
            <Icon name="minus" className="size-5" strokeWidth={2.4} />
          </button>
          <input
            id="pf-stock"
            type="number"
            value={stock}
            onChange={(e) => setStock(Math.max(0, parseInt(e.target.value) || 0))}
            min={0}
            className="field !w-24 text-center font-semibold"
          />
          <button
            type="button"
            onClick={() => setStock((s: number) => s + 1)}
            aria-label="Increase stock"
            className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-navy/10 text-navy"
          >
            <Icon name="plus" className="size-5" strokeWidth={2.4} />
          </button>
        </div>
        {errors.stock && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.stock}</p>}
      </div>

      <div className="glass rows px-4">
        <Switch label="Pre-Order" checked={preorder} onChange={setPreorder} />
        <Switch
          label="Onsite Assembly Recommended"
          checked={assemblyRecommended}
          onChange={setAssemblyRecommended}
        />
      </div>

      <div>
        <span className="text-[15px] font-semibold">Product Images</span>
        {errors.images && <p className="mt-1.5 text-[13px] font-medium text-danger">{errors.images}</p>}
        <div className="mt-2 flex flex-wrap gap-3">
          {images.map((url, i) => (
            <div key={url} className="relative size-20 overflow-hidden rounded-2xl bg-navy/[0.06]">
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
        {uploadError && <p className="mt-1.5 text-[13px] font-medium text-danger">{uploadError}</p>}
      </div>

      {submitError && (
        <p className="rounded-2xl bg-danger/10 px-4 py-3 text-[15px] font-medium text-danger">{submitError}</p>
      )}

      <div className="grid gap-3 pt-2 sm:grid-cols-2">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="btn btn-primary"
        >
          {submitting ? "Saving..." : "Add Product"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="btn btn-tinted"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
