export const CATEGORIES = [
  "Food",
  "Transport",
  "Housing",
  "Utilities",
  "Health",
  "Shopping",
  "Entertainment",
  "Other",
];

export function money(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount);
}

export function localIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function addDays(iso, days) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return localIso(date);
}

export function monthBounds(year, monthIndex) {
  const month = String(monthIndex + 1).padStart(2, "0");
  const last = new Date(year, monthIndex + 1, 0).getDate();
  return {
    from: `${year}-${month}-01`,
    to: `${year}-${month}-${String(last).padStart(2, "0")}`,
  };
}

export function shiftMonth(year, monthIndex, delta) {
  const date = new Date(year, monthIndex + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function monthLabel(year, monthIndex) {
  return new Date(year, monthIndex, 1).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

export function dayLabel(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function sampleLines(year, monthIndex) {
  const { from } = monthBounds(year, monthIndex);
  const month = from.slice(0, 8);
  const latest = localIso();
  const pick = (day) => {
    const iso = `${month}${String(day).padStart(2, "0")}`;
    return iso > latest ? latest : iso;
  };

  return [
    { merchant: "Corner bakery", amount: 640, category: "Food", spentOn: pick(2), note: "Morning bun and coffee" },
    { merchant: "Metro card", amount: 330, category: "Transport", spentOn: pick(1), note: "Month pass" },
    { merchant: "Green grocer", amount: 281.15, category: "Food", spentOn: pick(4), note: "Fruit and oats" },
    { merchant: "City power", amount: 642, category: "Utilities", spentOn: pick(5), note: "Electric bill" },
    { merchant: "Night market", amount: 185, category: "Entertainment", spentOn: pick(7), note: "Two tickets" },
    { merchant: "Pharmacy", amount: 127.75, category: "Health", spentOn: pick(9), note: "Cold medicine" },
  ];
}
