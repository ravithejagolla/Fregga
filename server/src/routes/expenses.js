import { Router } from "express";
import mongoose from "mongoose";
import { Expense } from "../models/Expense.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { validateExpense, validateListQuery } from "../lib/validateExpense.js";
import { LIST_LIMIT, buildFilter, money, presentExpense, sortFor } from "../lib/present.js";

const router = Router();

function sendValidation(res, errors) {
  res.status(400).json({
    error: { message: "Check the highlighted fields.", details: errors },
  });
}

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const { errors, value } = validateListQuery(req.query);
    if (errors.length) {
      sendValidation(res, errors);
      return;
    }

    const filter = buildFilter(value);
    const grouped = await Expense.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1, _id: 1 } },
    ]);

    const byCategory = grouped.map((row) => ({
      category: row._id,
      total: money(row.total),
      count: row.count,
    }));

    res.json({
      total: money(byCategory.reduce((sum, row) => sum + row.total, 0)),
      count: byCategory.reduce((sum, row) => sum + row.count, 0),
      byCategory,
    });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { errors, value } = validateListQuery(req.query);
    if (errors.length) {
      sendValidation(res, errors);
      return;
    }

    const filter = buildFilter(value);
    const [docs, totalCount] = await Promise.all([
      Expense.find(filter).sort(sortFor(value.sort)).limit(LIST_LIMIT).lean(),
      Expense.countDocuments(filter),
    ]);

    res.json({
      expenses: docs.map(presentExpense),
      totalCount,
      limit: LIST_LIMIT,
    });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ error: { message: "That expense id is not valid." } });
      return;
    }
    const doc = await Expense.findById(req.params.id).lean();
    if (!doc) {
      res.status(404).json({ error: { message: "No expense with that id." } });
      return;
    }
    res.json({ expense: presentExpense(doc) });
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { errors, value } = validateExpense(req.body);
    if (errors.length) {
      sendValidation(res, errors);
      return;
    }
    const doc = await Expense.create(value);
    res.status(201).json({ expense: presentExpense(doc) });
  }),
);

router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ error: { message: "That expense id is not valid." } });
      return;
    }
    const { errors, value } = validateExpense(req.body, { partial: true });
    if (errors.length) {
      sendValidation(res, errors);
      return;
    }
    const doc = await Expense.findByIdAndUpdate(req.params.id, value, {
      new: true,
      runValidators: true,
    }).lean();
    if (!doc) {
      res.status(404).json({ error: { message: "No expense with that id." } });
      return;
    }
    res.json({ expense: presentExpense(doc) });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      res.status(400).json({ error: { message: "That expense id is not valid." } });
      return;
    }
    const doc = await Expense.findByIdAndDelete(req.params.id).lean();
    if (!doc) {
      res.status(404).json({ error: { message: "No expense with that id." } });
      return;
    }
    res.json({ deleted: presentExpense(doc) });
  }),
);

export default router;
