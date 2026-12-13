import { CATEGORIES } from "./categories.js";
import { addDays, isRealDate, todayIso } from "./dates.js";

const FIELDS = ["merchant", "amount", "category", "spentOn", "note"];
const MIN_DATE = "2000-01-01";

function fail(errors, field, message) {
  errors.push({ field, message });
}

function readAmount(raw, errors) {
  if (raw === undefined || raw === null || raw === "") {
    fail(errors, "amount", "Amount is required.");
    return undefined;
  }

  let value;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) {
      fail(errors, "amount", "Amount must be a number.");
      return undefined;
    }
    const cents = raw * 100;
    if (Math.abs(cents - Math.round(cents)) > 1e-6) {
      fail(errors, "amount", "Amount can have at most 2 decimal places.");
      return undefined;
    }
    value = Math.round(cents) / 100;
  } else if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (/^\d+\.\d{3,}$/.test(trimmed)) {
      fail(errors, "amount", "Amount can have at most 2 decimal places.");
      return undefined;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) {
      fail(errors, "amount", "Amount must be a number.");
      return undefined;
    }
    value = Number(trimmed);
  } else {
    fail(errors, "amount", "Amount must be a number.");
    return undefined;
  }

  if (value < 0.01) fail(errors, "amount", "Amount must be at least 0.01.");
  if (value > 1_000_000) fail(errors, "amount", "Amount must be 1000000 or less.");
  return value;
}

function readDate(raw, errors) {
  if (raw === undefined || raw === null || raw === "") {
    fail(errors, "spentOn", "Date is required.");
    return undefined;
  }
  if (typeof raw !== "string" || !isRealDate(raw)) {
    fail(errors, "spentOn", "Use a real calendar date in YYYY-MM-DD form.");
    return undefined;
  }
  if (raw < MIN_DATE) {
    fail(errors, "spentOn", "Date cannot be before 2000-01-01.");
    return undefined;
  }
  const latest = addDays(todayIso(), 1);
  if (raw > latest) {
    fail(errors, "spentOn", "Date cannot be more than one day in the future.");
    return undefined;
  }
  return raw;
}

export function validateExpense(body, { partial = false } = {}) {
  const errors = [];
  const value = {};

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return {
      errors: [{ field: "body", message: "Request body must be an object." }],
      value,
    };
  }

  for (const key of Object.keys(body)) {
    if (!FIELDS.includes(key)) {
      fail(errors, key, `${key} is not a field you can set.`);
    }
  }

  const requireField = (key) => !partial || Object.prototype.hasOwnProperty.call(body, key);

  if (requireField("merchant")) {
    if (typeof body.merchant !== "string" || body.merchant.trim() === "") {
      fail(errors, "merchant", "Merchant is required.");
    } else if (body.merchant.trim().length > 80) {
      fail(errors, "merchant", "Merchant must be 80 characters or fewer.");
    } else {
      value.merchant = body.merchant.trim();
    }
  }

  if (requireField("amount")) {
    const amount = readAmount(body.amount, errors);
    if (amount !== undefined && !errors.some((error) => error.field === "amount")) {
      value.amount = amount;
    }
  }

  if (requireField("category")) {
    if (typeof body.category !== "string" || body.category.trim() === "") {
      fail(errors, "category", "Category is required.");
    } else if (!CATEGORIES.includes(body.category)) {
      fail(errors, "category", `Category must be one of: ${CATEGORIES.join(", ")}.`);
    } else {
      value.category = body.category;
    }
  }

  if (requireField("spentOn")) {
    const spentOn = readDate(body.spentOn, errors);
    if (spentOn !== undefined) value.spentOn = spentOn;
  }

  if (requireField("note") && Object.prototype.hasOwnProperty.call(body, "note")) {
    if (body.note === null || body.note === undefined) {
      value.note = "";
    } else if (typeof body.note !== "string") {
      fail(errors, "note", "Note must be text.");
    } else if (body.note.trim().length > 280) {
      fail(errors, "note", "Note must be 280 characters or fewer.");
    } else {
      value.note = body.note.trim();
    }
  } else if (!partial) {
    value.note = "";
  }

  if (partial && Object.keys(value).length === 0 && errors.length === 0) {
    fail(errors, "body", "Provide at least one field to update.");
  }

  return { errors, value };
}

export function validateListQuery(query) {
  const errors = [];
  const value = { category: "", q: "", from: "", to: "", sort: "newest" };

  if (query.category) {
    if (!CATEGORIES.includes(query.category)) {
      fail(errors, "category", `Category must be one of: ${CATEGORIES.join(", ")}.`);
    } else {
      value.category = query.category;
    }
  }

  if (query.q !== undefined) {
    if (typeof query.q !== "string" || query.q.length > 80) {
      fail(errors, "q", "Search text must be 80 characters or fewer.");
    } else {
      value.q = query.q.trim();
    }
  }

  for (const key of ["from", "to"]) {
    if (!query[key]) continue;
    if (typeof query[key] !== "string" || !isRealDate(query[key])) {
      fail(errors, key, `${key} must be a real date in YYYY-MM-DD form.`);
    } else {
      value[key] = query[key];
    }
  }

  if (value.from && value.to && value.from > value.to) {
    fail(errors, "from", "The start date must be on or before the end date.");
  }

  const sorts = ["newest", "oldest", "amount-desc", "amount-asc"];
  if (query.sort) {
    if (!sorts.includes(query.sort)) {
      fail(errors, "sort", `Sort must be one of: ${sorts.join(", ")}.`);
    } else {
      value.sort = query.sort;
    }
  }

  return { errors, value };
}
