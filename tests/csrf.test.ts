import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isSameOrigin } from "../lib/csrf.ts";

// Behind a tunnel the server sees its own address in the URL and the public one
// in the Host header.
function request(headers: Record<string, string>) {
  return new Request("http://localhost:3200/api/admin/login", { method: "POST", headers });
}

describe("isSameOrigin", () => {
  it("accepts the public address when hosted behind a tunnel", () => {
    assert.equal(
      isSameOrigin(request({ host: "shop.example.ts.net", origin: "https://shop.example.ts.net" })),
      true
    );
  });

  it("rejects another site", () => {
    assert.equal(
      isSameOrigin(request({ host: "shop.example.ts.net", origin: "https://evil.example" })),
      false
    );
  });

  it("rejects another port, an opaque origin and a missing origin", () => {
    assert.equal(isSameOrigin(request({ host: "a.test", origin: "https://a.test:8443" })), false);
    assert.equal(isSameOrigin(request({ host: "a.test", origin: "null" })), false);
    assert.equal(isSameOrigin(request({ host: "a.test" })), false);
  });

  it("falls back to Sec-Fetch-Site and Referer", () => {
    assert.equal(isSameOrigin(request({ host: "a.test", "sec-fetch-site": "same-origin" })), true);
    assert.equal(isSameOrigin(request({ host: "a.test", "sec-fetch-site": "cross-site" })), false);
    assert.equal(isSameOrigin(request({ host: "a.test", referer: "https://a.test/admin" })), true);
    assert.equal(isSameOrigin(request({ host: "a.test", referer: "https://b.test/" })), false);
  });
});
