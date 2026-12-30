"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { InventoryProduct } from "@/lib/products";
import type { GalleryPhoto } from "@/lib/gallery";
import { assignDisplayNumbers } from "@/lib/item-number";
import { getAvailability } from "@/lib/availability";
import { ConfirmAlert, Sheet, type SheetHandle } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import AdminGallery from "./AdminGallery";
import AdminProductCard from "./AdminProductCard";
import ProductForm, { type ProductFormData } from "./ProductForm";

export default function AdminDashboard({
  initialProducts,
  initialGallery,
  galleryAvailable,
  username,
}: {
  initialProducts: InventoryProduct[];
  initialGallery: GalleryPhoto[];
  galleryAvailable: boolean;
  username: string;
}) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  function showNotice(text: string, error = false) {
    setNotice(text);
    setNoticeError(error);
  }
  // Messages float above the page, so they are seen from any scroll position.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), noticeError ? 8000 : 4000);
    return () => window.clearTimeout(timer);
  }, [notice, noticeError]);

  const [showAddForm, setShowAddForm] = useState(false);
  const addSheet = useRef<SheetHandle>(null);
  const addFormTouched = useRef(false);
  const [exporting, setExporting] = useState(false);
  const [exportFilter, setExportFilter] = useState({
    inStock: true,
    outOfStock: true,
    preorder: true,
  });
  // Only one card can be in edit mode at a time.
  const [editingId, setEditingId] = useState<string | null>(null);
  const dirtyRef = useRef<Record<string, boolean>>({});
  const handleDirtyChange = useCallback((id: string, dirty: boolean) => {
    dirtyRef.current[id] = dirty;
  }, []);

  const hasUnsavedChanges = useCallback(
    () => Object.values(dirtyRef.current).some(Boolean),
    []
  );

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (hasUnsavedChanges()) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedChanges]);

  const [question, setQuestion] = useState<{
    title: string;
    text: string;
    confirmLabel: string;
    run: () => void;
  } | null>(null);

  function requestEdit(id: string) {
    const current = editingId;
    if (current && current !== id && dirtyRef.current[current]) {
      setQuestion({
        title: "Discard changes?",
        text: "Discard unsaved changes to the product you are editing?",
        confirmLabel: "Discard",
        run: () => setEditingId(id),
      });
      return;
    }
    setEditingId(id);
  }

  // Same ordering + numbering as the storefront, so item numbers always match.
  const orderedProducts = useMemo(
    () => assignDisplayNumbers([...products].sort((a, b) => a.itemNumber - b.itemNumber)),
    [products]
  );

  const totalStock = products.reduce((total, product) => total + product.stock, 0);
  const inStockCount = products.filter((product) => product.stock > 0).length;

  function goToLogin() {
    router.push("/admin/login");
  }

  function requestLogout() {
    if (!hasUnsavedChanges()) return void logout();
    setQuestion({
      title: "Sign out?",
      text: "You have unsaved changes. Sign out anyway?",
      confirmLabel: "Sign Out",
      run: logout,
    });
  }

  async function logout() {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      goToLogin();
    }
  }

  async function handleAddProduct(data: ProductFormData) {
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(data),
    });
    if (res.status === 401) {
      goToLogin();
      return;
    }
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || "Unable to create product.");
    }
    const result = (await res.json()) as {
      product?: {
        id: string;
        item_number: number;
        brand: string;
        name: string;
        price: string;
        dimensions: string;
        images: string[];
        preorder: boolean;
        assembly_recommended?: boolean;
      };
    };
    if (result.product) {
      const newProduct: InventoryProduct = {
        id: result.product.id,
        itemNumber: result.product.item_number,
        brand: result.product.brand,
        name: result.product.name,
        price: result.product.price,
        dimensions: result.product.dimensions,
        images: result.product.images,
        preorder: result.product.preorder || undefined,
        assembly_recommended: result.product.assembly_recommended || undefined,
        stock: data.stock,
      };
      setProducts((prev) => [...prev, newProduct]);
    }
    addSheet.current?.close();
    showNotice("Product created. The public listing is now up to date.");
  }

  function handleSaved(updated: InventoryProduct) {
    setProducts((prev) => prev.map((product) => (product.id === updated.id ? updated : product)));
    showNotice("Changes saved. The public listing is now up to date.");
  }

  function handleDeleted(id: string) {
    setProducts((prev) => prev.filter((product) => product.id !== id));
    setEditingId((current) => (current === id ? null : current));
    delete dirtyRef.current[id];
    showNotice("Product permanently deleted.");
  }

  async function handleExport() {
    if (orderedProducts.length === 0) {
      showNotice("Add at least one product before exporting.", true);
      return;
    }
    // Keep each product's website item number (displayItemNumber) even when
    // categories are filtered out, so the export matches the client site.
    const selected = orderedProducts.filter((product) => {
      switch (getAvailability(product.preorder ?? false, product.stock)) {
        case "preorder":
          return exportFilter.preorder;
        case "in-stock":
          return exportFilter.inStock;
        default:
          return exportFilter.outOfStock;
      }
    });
    if (selected.length === 0) {
      showNotice("Select at least one category to include in the export.", true);
      return;
    }
    setExporting(true);
    showNotice("");
    try {
      const { renderCatalogJpeg } = await import("@/lib/catalog-image");
      const blob = await renderCatalogJpeg(
        selected,
        "Dasmariñas, Cavite · +63 918 381 1094 · Facebook: OneByte Steel Cabinets"
      );
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      const getPart = (type: string) =>
        parts.find((part) => part.type === type)?.value ?? "";
      const stamp = `${getPart("year")}${getPart("month")}${getPart("day")}-${getPart("hour")}${getPart("minute")}`;
      link.href = url;
      link.download = `onebyte-catalog-${stamp}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showNotice("Catalog image downloaded.");
    } catch {
      showNotice("Could not generate the catalog image.", true);
    } finally {
      setExporting(false);
    }
  }

  const stats = [
    { label: "Cabinet types", value: products.length.toLocaleString() },
    { label: "Total units", value: totalStock.toLocaleString() },
    { label: "In stock", value: `${inStockCount} of ${products.length}` },
  ];
  const filters = [
    { key: "inStock", label: "In Stock" },
    { key: "outOfStock", label: "Out of Stock" },
    { key: "preorder", label: "Pre-Order" },
  ] as const;

  function guardLeave(event: { preventDefault: () => void }) {
    if (!hasUnsavedChanges()) return;
    event.preventDefault();
    setQuestion({
      title: "Leave this page?",
      text: "You have unsaved changes. Leave anyway?",
      confirmLabel: "Leave",
      run: () => router.push("/"),
    });
  }

  return (
    <main className="container-page pb-[max(48px,env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-30 -mx-1.5 pt-[max(10px,env(safe-area-inset-top))]">
        <div className="chrome flex h-[60px] items-center justify-between gap-3 rounded-full pl-2.5 pr-2">
          <Link href="/" onClick={guardLeave} className="press flex min-w-0 items-center gap-2.5">
            <Image
              src="/images/logo/onebyte-logo.jpg"
              alt="OneByte Steel Cabinets logo"
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-full"
            />
            <span className="truncate text-[17px] font-bold tracking-tight">
              OneByte <span className="text-navy-light">Inventory</span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/"
              onClick={guardLeave}
              className="btn btn-sm hidden text-navy sm:inline-flex"
            >
              View website
            </Link>
            <button type="button" onClick={requestLogout} className="btn btn-sm btn-tinted">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="stagger mt-8">
        <h1 className="text-[34px] font-bold leading-tight tracking-[-0.025em] sm:text-5xl">
          Cabinet inventory
        </h1>
        <p className="mt-2 text-[15px] text-muted">
          Signed in as {username}. Everything you save shows on the public website.
        </p>
        <dl className="mt-6 grid grid-cols-3 gap-2.5 sm:gap-4" aria-label="Inventory summary">
          {stats.map((stat) => (
            <div key={stat.label} className="glass flex flex-col p-3.5 sm:p-5">
              <dt className="text-[13px] font-medium leading-tight text-muted sm:text-[15px]">
                {stat.label}
              </dt>
              <dd className="mt-auto pt-1.5 text-[20px] font-bold tabular-nums tracking-tight sm:text-3xl">
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <section className="mt-10" aria-labelledby="products-title">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="products-title" className="text-[26px] font-bold tracking-tight">
              Products
            </h2>
            <p className="mt-1 text-[15px] text-muted">
              Edit a card and save, or delete a product permanently.
            </p>
          </div>
          <div className="grid gap-2.5 sm:flex">
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="btn btn-sm btn-tinted"
            >
              <Icon name="download" className="size-[18px]" strokeWidth={2.2} />
              {exporting ? "Generating..." : "Download catalog (JPEG)"}
            </button>
            <button
              type="button"
              onClick={() => {
                addFormTouched.current = false;
                setShowAddForm(true);
              }}
              className="btn btn-sm btn-primary order-first sm:order-none"
            >
              <Icon name="plus" className="size-[18px]" strokeWidth={2.6} />
              Add Product
            </button>
          </div>
        </div>

        <div
          className="mt-4 flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Include in exported catalog image"
        >
          <span className="w-full text-[13px] font-medium text-muted sm:w-auto">
            Include in download:
          </span>
          {filters.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              aria-pressed={exportFilter[key]}
              onClick={() => setExportFilter((current) => ({ ...current, [key]: !current[key] }))}
              className="press inline-flex min-h-11 items-center gap-1.5 rounded-full bg-navy/[0.07] px-3.5 text-[14px] font-semibold text-muted aria-pressed:bg-navy aria-pressed:text-white"
            >
              {exportFilter[key] && <Icon name="check" className="size-4" strokeWidth={2.8} />}
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
          {orderedProducts.length === 0 && (
            <p className="glass col-span-full px-6 py-10 text-center text-[15px] text-muted">
              No products yet. Use Add Product to create one.
            </p>
          )}

          {orderedProducts.map((product) => (
            <AdminProductCard
              key={product.id}
              product={product}
              editing={editingId === product.id}
              onEdit={() => requestEdit(product.id)}
              onCloseEdit={() =>
                setEditingId((current) => (current === product.id ? null : current))
              }
              onDirtyChange={(dirty) => handleDirtyChange(product.id, dirty)}
              onSaved={handleSaved}
              onDeleted={handleDeleted}
              onUnauthorized={goToLogin}
            />
          ))}
        </div>
      </section>

      <div className="mt-14">
        <AdminGallery
          initialPhotos={initialGallery}
          storageAvailable={galleryAvailable}
          onUnauthorized={goToLogin}
        />
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[max(20px,env(safe-area-inset-bottom))] z-40 flex justify-center px-4"
      >
        {notice && (
          <p
            key={notice}
            role={noticeError ? "alert" : undefined}
            className={`rise rounded-full px-5 py-3 text-center text-[15px] font-semibold text-white shadow-lg ${
              noticeError ? "bg-danger" : "bg-navy"
            }`}
          >
            {notice}
          </p>
        )}
      </div>

      {showAddForm && (
        <Sheet
          ref={addSheet}
          title="Add New Product"
          onClose={() => setShowAddForm(false)}
          canClose={() => {
            if (!addFormTouched.current) return true;
            setQuestion({
              title: "Discard product?",
              text: "Discard the product you are adding?",
              confirmLabel: "Discard",
              run: () => addSheet.current?.close(),
            });
            return false;
          }}
        >
          <div
            onChange={() => {
              addFormTouched.current = true;
            }}
          >
            <ProductForm onSubmit={handleAddProduct} onCancel={() => addSheet.current?.close()} />
          </div>
        </Sheet>
      )}

      {question && (
        <ConfirmAlert
          title={question.title}
          confirmLabel={question.confirmLabel}
          onClose={() => setQuestion(null)}
          onConfirm={() => {
            setQuestion(null);
            question.run();
          }}
        >
          {question.text}
        </ConfirmAlert>
      )}
    </main>
  );
}
