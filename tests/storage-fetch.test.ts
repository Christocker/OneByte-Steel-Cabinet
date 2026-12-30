import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { storageFetch } from "../lib/storage-fetch.ts";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

/** Replaces fetch with a queue of outcomes and returns the calls made. */
function queue(...outcomes: Array<number | Error>) {
  const calls: RequestInit[] = [];
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    calls.push(init);
    const next = outcomes.shift();
    if (next instanceof Error) throw next;
    return new Response(null, { status: next });
  }) as typeof fetch;
  return calls;
}

describe("storageFetch", () => {
  it("retries a read once after a network error or a server error", async () => {
    let calls = queue(new TypeError("offline"), 200);
    assert.equal((await storageFetch("https://db.test/a")).status, 200);
    assert.equal(calls.length, 2);

    calls = queue(503, 200);
    assert.equal((await storageFetch("https://db.test/a")).status, 200);
    assert.equal(calls.length, 2);
  });

  it("gives up after the second failure", async () => {
    queue(new TypeError("offline"), new TypeError("offline"));
    await assert.rejects(storageFetch("https://db.test/a"), /offline/);
  });

  it("does not retry a client error", async () => {
    const calls = queue(404);
    assert.equal((await storageFetch("https://db.test/a")).status, 404);
    assert.equal(calls.length, 1);
  });

  it("never repeats a write", async () => {
    const calls = queue(new TypeError("offline"), 201);
    await assert.rejects(storageFetch("https://db.test/a", { method: "POST" }), /offline/);
    assert.equal(calls.length, 1);
  });

  it("always sets a time limit", async () => {
    const calls = queue(200);
    await storageFetch("https://db.test/a");
    assert.ok(calls[0].signal instanceof AbortSignal);
  });
});
