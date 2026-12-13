import dotenv from "dotenv";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import { Expense } from "./models/Expense.js";

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(root, "..", ".env") });

const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/till";

const samples = [
  {
    merchant: "Corner bakery",
    amount: 640,
    category: "Food",
    spentOn: "2026-12-02",
    note: "Morning bun and coffee",
  },
  {
    merchant: "Metro card",
    amount: 330,
    category: "Transport",
    spentOn: "2026-12-01",
    note: "December pass",
  },
  {
    merchant: "Green grocer",
    amount: 281.15,
    category: "Food",
    spentOn: "2026-12-04",
    note: "Fruit and oats",
  },
  {
    merchant: "City power",
    amount: 642,
    category: "Utilities",
    spentOn: "2026-12-05",
    note: "Electric bill",
  },
  {
    merchant: "Night market",
    amount: 185,
    category: "Entertainment",
    spentOn: "2026-12-07",
    note: "Two tickets",
  },
  {
    merchant: "Pharmacy",
    amount: 127.75,
    category: "Health",
    spentOn: "2026-12-09",
    note: "Cold medicine",
  },
];

await mongoose.connect(uri);
const existing = await Expense.countDocuments();
if (existing > 0) {
  console.log(`Till already has ${existing} expenses. Nothing was added.`);
} else {
  await Expense.insertMany(samples);
  console.log(`Added ${samples.length} sample expenses.`);
}
await mongoose.disconnect();
