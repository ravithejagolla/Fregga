export const LIST_LIMIT = 200;

export function presentExpense(doc) {
  return {
    id: String(doc._id),
    merchant: doc.merchant,
    amount: doc.amount,
    category: doc.category,
    spentOn: doc.spentOn,
    note: doc.note || "",
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export function money(amount) {
  return Math.round(amount * 100) / 100;
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const SORTS = {
  newest: { spentOn: -1, createdAt: -1 },
  oldest: { spentOn: 1, createdAt: 1 },
  "amount-desc": { amount: -1, spentOn: -1 },
  "amount-asc": { amount: 1, spentOn: -1 },
};

export function sortFor(name) {
  return SORTS[name] || SORTS.newest;
}

export function buildFilter({ category, q, from, to }) {
  const filter = {};
  if (category) filter.category = category;
  if (q) filter.merchant = { $regex: escapeRegex(q), $options: "i" };
  if (from || to) {
    filter.spentOn = {};
    if (from) filter.spentOn.$gte = from;
    if (to) filter.spentOn.$lte = to;
  }
  return filter;
}
