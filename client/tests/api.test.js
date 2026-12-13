import test from "node:test";
import assert from "node:assert/strict";
import { ApiError, createApiClient } from "../src/api.js";

function response(body, { status = 200, ok = status >= 200 && status < 300 } = {}) {
  return { ok, status, text: async () => body };
}

test("joins the base URL and path and parses a successful JSON response", async () => {
  let request;
  const api = createApiClient({
    baseUrl: "https://api.example.test/",
    fetchImpl: async (...args) => {
      request = args;
      return response('{"items":[1]}');
    },
  });

  assert.deepEqual(await api("/items"), { items: [1] });
  assert.equal(request[0], "https://api.example.test/items");
  assert.deepEqual(request[1], { method: "GET", headers: {}, body: undefined });
});

test("serializes JSON bodies and sets the content type", async () => {
  let options;
  const api = createApiClient({ fetchImpl: async (_url, init) => {
    options = init;
    return response("");
  } });

  assert.equal(await api("/items", { method: "POST", body: { name: "Tea" } }), null);
  assert.deepEqual(options, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"name":"Tea"}',
  });
});

test("reports network failures as ApiError", async () => {
  const api = createApiClient({ fetchImpl: async () => { throw new Error("offline"); } });
  await assert.rejects(api("/items"), (error) => error instanceof ApiError && error.status === 0);
});

test("reports invalid JSON with the response status", async () => {
  const api = createApiClient({ fetchImpl: async () => response("not json", { status: 502 }) });
  await assert.rejects(api("/items"), (error) => error instanceof ApiError && error.status === 502);
});

test("preserves HTTP error details and status", async () => {
  const api = createApiClient({
    fetchImpl: async () => response('{"error":{"message":"Invalid item","details":["name"]}}', { status: 400 }),
  });
  await assert.rejects(api("/items"), (error) => {
    assert.ok(error instanceof ApiError);
    assert.equal(error.message, "Invalid item");
    assert.equal(error.status, 400);
    assert.deepEqual(error.details, ["name"]);
    return true;
  });
});
