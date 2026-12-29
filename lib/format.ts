export function formatPriceDisplay(value: string | number): string {
  const text = typeof value === "number" ? String(value) : value.trim();
  if (text.length === 0) return "";

  const cleaned = text.replace(/₱/g, "").trim();
  if (cleaned.length === 0) return "₱";

  // CASE 3 — does NOT start with a digit: preserve the string exactly
  if (!/^\d/.test(cleaned)) {
    return `₱${cleaned}`;
  }

  // CASE 1 & 2 — starts with a digit: format only the leading numeric run
  const runMatch = cleaned.match(/^[\d,.]*/);
  const leadingRun = runMatch?.[0] ?? "";
  const suffix = cleaned.slice(leadingRun.length);

  let integerPart = leadingRun.replace(/,/g, "");
  let decimalPart = "";

  const dotIndex = integerPart.indexOf(".");
  if (dotIndex !== -1) {
    decimalPart = integerPart.slice(dotIndex);
    integerPart = integerPart.slice(0, dotIndex);
  }

  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  const xMatch = suffix.match(/^([xX]+)(.*)$/);
  if (xMatch) {
    return `₱${grouped}${decimalPart},${xMatch[1]}${xMatch[2] ?? ""}`;
  }

  return `₱${grouped}${decimalPart}${suffix}`;
}

export function formatPriceInput(raw: string): string {
  const cleaned = raw.replace(/,/g, "");
  // Group only the leading run of digits so suffixes like "x2" or unit text are
  // never split (previously "500x" became "5,00x").
  const match = cleaned.match(/^\d+/);
  if (!match) return cleaned;
  const digits = match[0];
  const rest = cleaned.slice(digits.length);
  return `${digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${rest}`;
}

// Numeric price for structured data. Prices are free text, so anything that is
// not one plain amount ("Call for price", "5xxx", "5800-6200") returns null
// rather than publishing a wrong number to search engines.
export function parseNumericPrice(value: string): number | null {
  const cleaned = value.replace(/[₱,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const price = Number(cleaned);
  return Number.isFinite(price) && price > 0 ? price : null;
}
