import { CATEGORIES, money } from "../format.js";

export default function MonthSummary({ summary, activeCategory, onCategory }) {
  const totals = new Map((summary?.byCategory || []).map((row) => [row.category, row]));

  return (
    <aside className="summary">
      <p className="eyebrow">This month</p>
      <p className="total">{money(summary?.total || 0)}</p>
      <p className="muted">
        {summary?.count
          ? `${summary.count} ${summary.count === 1 ? "line" : "lines"} in the log`
          : "Nothing written down yet"}
      </p>
      <ul className="categories">
        <li>
          <button
            type="button"
            className={activeCategory === "" ? "chip active" : "chip"}
            onClick={() => onCategory("")}
          >
            <span>All</span>
            <span>{summary?.count || 0}</span>
          </button>
        </li>
        {CATEGORIES.map((category) => {
          const row = totals.get(category);
          return (
            <li key={category}>
              <button
                type="button"
                className={activeCategory === category ? "chip active" : "chip"}
                onClick={() => onCategory(activeCategory === category ? "" : category)}
              >
                <span>{category}</span>
                <span>{row ? money(row.total) : "—"}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
