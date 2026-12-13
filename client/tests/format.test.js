import test from "node:test";
import assert from "node:assert/strict";
import { money } from "../src/format.js";

test("formats expense amounts as Indian rupees", () => {
  assert.match(money(1234.5), /₹/);
  assert.match(money(1234.5), /1,234/);
  assert.equal(money(1234.5), "₹1,234.50");
});
