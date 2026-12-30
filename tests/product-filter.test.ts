import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterProducts } from "../lib/product-filter.ts";

const base = { brand: "Steeline", price: "5000", dimensions: "180 × 90 × 40 cm", images: [] };
const products = [
  { ...base, id: "a", itemNumber: 7, displayItemNumber: 1, name: "Full Glass — White", stock: 2 },
  { ...base, id: "b", itemNumber: 8, displayItemNumber: 2, name: "Wardrobe — White", stock: 0 },
  { ...base, id: "c", itemNumber: 9, displayItemNumber: 3, name: "Filing", stock: 1, preorder: true },
];
const ids = (...args: [Parameters<typeof filterProducts>[1], string]) =>
  filterProducts(products, ...args).map((product) => product.id);

describe("filterProducts", () => {
  it("returns everything by default, in the same order", () => {
    assert.deepEqual(ids("all", "  "), ["a", "b", "c"]);
  });
  it("filters by stock state, with pre-order taking priority", () => {
    assert.deepEqual(ids("in-stock", ""), ["a"]);
    assert.deepEqual(ids("preorder", ""), ["c"]);
  });
  it("needs every word, in any order and any case", () => {
    assert.deepEqual(ids("all", "WHITE glass"), ["a"]);
    assert.deepEqual(ids("all", "white blue"), []);
  });
  it("finds the item number shown on the site", () => {
    assert.deepEqual(ids("all", "#2"), ["b"]);
  });
});
