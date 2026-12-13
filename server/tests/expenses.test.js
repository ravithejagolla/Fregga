import assert from "node:assert/strict";
import { after, afterEach, before, describe, it } from "node:test";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../src/app.js";

const app = createApp();
let mongo;

const line = {
  merchant: "Corner bakery",
  amount: 6.4,
  category: "Food",
  spentOn: "2026-12-02",
  note: "Morning bun",
};

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

after(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
});

describe("health", () => {
  it("reports the API is up", async () => {
    const response = await request(app).get("/api/health");
    assert.equal(response.status, 200);
    assert.equal(response.body.ok, true);
    assert.equal(response.body.service, "till");
  });
});

describe("expenses", () => {
  it("creates an expense and reads it back", async () => {
    const created = await request(app).post("/api/expenses").send(line);
    assert.equal(created.status, 201);
    assert.equal(created.body.expense.merchant, "Corner bakery");
    assert.equal(created.body.expense.amount, 6.4);
    assert.ok(created.body.expense.id);

    const fetched = await request(app).get(`/api/expenses/${created.body.expense.id}`);
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.expense.note, "Morning bun");
  });

  it("rejects an empty merchant, a bad category, too many decimals, and an impossible date", async () => {
    const response = await request(app).post("/api/expenses").send({
      merchant: "   ",
      amount: "12.345",
      category: "Snacks",
      spentOn: "2026-02-31",
    });

    assert.equal(response.status, 400);
    const fields = response.body.error.details.map((detail) => detail.field);
    assert.ok(fields.includes("merchant"));
    assert.ok(fields.includes("amount"));
    assert.ok(fields.includes("category"));
    assert.ok(fields.includes("spentOn"));
  });

  it("rejects a date more than one day ahead and a zero amount", async () => {
    const response = await request(app).post("/api/expenses").send({
      ...line,
      amount: 0,
      spentOn: "2099-01-01",
    });
    assert.equal(response.status, 400);
    const fields = response.body.error.details.map((detail) => detail.field);
    assert.ok(fields.includes("amount"));
    assert.ok(fields.includes("spentOn"));
  });

  it("filters by category, search text, and date, and ignores regex characters", async () => {
    await request(app).post("/api/expenses").send(line);
    await request(app).post("/api/expenses").send({
      ...line,
      merchant: "Metro (card)",
      category: "Transport",
      amount: 33,
      spentOn: "2026-12-08",
    });

    const food = await request(app).get("/api/expenses").query({ category: "Food" });
    assert.equal(food.status, 200);
    assert.equal(food.body.totalCount, 1);
    assert.equal(food.body.expenses[0].merchant, "Corner bakery");

    const search = await request(app).get("/api/expenses").query({ q: "(card)" });
    assert.equal(search.status, 200);
    assert.equal(search.body.totalCount, 1);
    assert.equal(search.body.expenses[0].category, "Transport");

    const range = await request(app)
      .get("/api/expenses")
      .query({ from: "2026-12-01", to: "2026-12-03" });
    assert.equal(range.body.totalCount, 1);

    const badCategory = await request(app).get("/api/expenses").query({ category: "Nope" });
    assert.equal(badCategory.status, 400);
  });

  it("summarises the matching lines by category", async () => {
    await request(app).post("/api/expenses").send(line);
    await request(app).post("/api/expenses").send({
      ...line,
      merchant: "Green grocer",
      amount: 10,
      spentOn: "2026-12-03",
    });
    await request(app).post("/api/expenses").send({
      ...line,
      merchant: "Metro card",
      category: "Transport",
      amount: 5,
      spentOn: "2026-12-03",
    });

    const summary = await request(app)
      .get("/api/expenses/summary")
      .query({ from: "2026-12-01", to: "2026-12-31" });

    assert.equal(summary.status, 200);
    assert.equal(summary.body.count, 3);
    assert.equal(summary.body.total, 21.4);
    assert.equal(summary.body.byCategory[0].category, "Food");
    assert.equal(summary.body.byCategory[0].total, 16.4);
  });

  it("updates an expense and deletes it", async () => {
    const created = await request(app).post("/api/expenses").send(line);
    const id = created.body.expense.id;

    const updated = await request(app).patch(`/api/expenses/${id}`).send({ amount: 7.25, note: "" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.expense.amount, 7.25);
    assert.equal(updated.body.expense.note, "");
    assert.equal(updated.body.expense.merchant, "Corner bakery");

    const removed = await request(app).delete(`/api/expenses/${id}`);
    assert.equal(removed.status, 200);
    assert.equal(removed.body.deleted.id, id);

    const missing = await request(app).get(`/api/expenses/${id}`);
    assert.equal(missing.status, 404);
  });

  it("returns a clear error for an unknown id and an empty update", async () => {
    const missing = await request(app).delete("/api/expenses/507f1f77bcf86cd799439011");
    assert.equal(missing.status, 404);

    const invalid = await request(app).get("/api/expenses/not-an-id");
    assert.equal(invalid.status, 400);

    const created = await request(app).post("/api/expenses").send(line);
    const empty = await request(app).patch(`/api/expenses/${created.body.expense.id}`).send({});
    assert.equal(empty.status, 400);
  });

  it("rejects JSON that is not an object", async () => {
    const response = await request(app)
      .post("/api/expenses")
      .set("Content-Type", "application/json")
      .send('"hello"');
    assert.equal(response.status, 400);
  });
});
