import type { InventoryProduct } from "./products";
import { getAvailability, type Availability } from "./availability.ts";

/** Cabinets in the chosen stock state that contain every word of the search. */
export function filterProducts(
  products: InventoryProduct[],
  availability: "all" | Availability,
  query: string
): InventoryProduct[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return products.filter((product) => {
    if (
      availability !== "all" &&
      getAvailability(product.preorder ?? false, product.stock) !== availability
    ) {
      return false;
    }
    const number = product.displayItemNumber ?? product.itemNumber;
    const text = `${product.name} ${product.brand} ${product.dimensions} #${number}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}
