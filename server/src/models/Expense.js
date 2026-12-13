import mongoose from "mongoose";
import { CATEGORIES } from "../lib/categories.js";
import { isRealDate } from "../lib/dates.js";

const expenseSchema = new mongoose.Schema(
  {
    merchant: {
      type: String,
      required: [true, "Merchant is required."],
      trim: true,
      minLength: [1, "Merchant is required."],
      maxLength: [80, "Merchant must be 80 characters or fewer."],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required."],
      min: [0.01, "Amount must be at least 0.01."],
      max: [1_000_000, "Amount must be 1000000 or less."],
    },
    category: {
      type: String,
      required: [true, "Category is required."],
      enum: {
        values: CATEGORIES,
        message: "{VALUE} is not a supported category.",
      },
    },
    spentOn: {
      type: String,
      required: [true, "Date is required."],
      validate: {
        validator: isRealDate,
        message: "Use a real calendar date in YYYY-MM-DD form.",
      },
    },
    note: {
      type: String,
      trim: true,
      maxLength: [280, "Note must be 280 characters or fewer."],
      default: "",
    },
  },
  { timestamps: true },
);

expenseSchema.index({ spentOn: -1, createdAt: -1 });
expenseSchema.index({ category: 1, spentOn: -1 });

export const Expense = mongoose.models.Expense || mongoose.model("Expense", expenseSchema);
