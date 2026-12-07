import test from "node:test";
import assert from "node:assert/strict";
import { routeBenModules } from "./ben-modules.js";

test("BEN modules reject requests without dashboard token", async () => {
  const req = new Request("https://worker.example/ben/v1/health");
  const res = await routeBenModules(req, { BEN_DASH_TOKEN: "secret" }, {});
  assert.equal(res.status, 401);
});

test("BEN modules never start without a configured D1 database", async () => {
  const req = new Request("https://worker.example/ben/v1/health", {
    headers: { Authorization: "Bearer secret" }
  });
  const res = await routeBenModules(req, { BEN_DASH_TOKEN: "secret" }, {});
  assert.equal(res.status, 503);
  const body = await res.json();
  assert.match(body.error, /D1/);
});

test("non-module routes are left to the existing trading worker", async () => {
  const req = new Request("https://worker.example/health");
  assert.equal(await routeBenModules(req, {}, {}), null);
});
