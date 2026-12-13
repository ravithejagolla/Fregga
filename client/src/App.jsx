import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api.js";
import ExpenseForm from "./components/ExpenseForm.jsx";
import Ledger from "./components/Ledger.jsx";
import MonthSummary from "./components/MonthSummary.jsx";
import { localIso, monthBounds, monthLabel, sampleLines, shiftMonth } from "./format.js";

const today = new Date();

export default function App() {
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [category, setCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [expenses, setExpenses] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState(null);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const handle = setTimeout(() => setQuery(searchInput.trim()), 250);
    return () => clearTimeout(handle);
  }, [searchInput]);

  const load = useCallback(async () => {
    const { from, to } = monthBounds(cursor.year, cursor.month);
    const listParams = new URLSearchParams({ from, to, sort });
    const summaryParams = new URLSearchParams({ from, to });
    if (category) listParams.set("category", category);
    if (query) listParams.set("q", query);

    setLoading(true);
    setError("");
    try {
      const [list, monthSummary] = await Promise.all([
        api(`/api/expenses?${listParams}`),
        api(`/api/expenses/summary?${summaryParams}`),
      ]);
      setExpenses(list.expenses);
      setTotalCount(list.totalCount);
      setSummary(monthSummary);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not load the log.");
    } finally {
      setLoading(false);
    }
  }, [cursor, category, query, sort]);

  useEffect(() => {
    const handle = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(handle);
  }, [load]);

  useEffect(() => {
    if (!notice) return undefined;
    const handle = setTimeout(() => setNotice(""), 2800);
    return () => clearTimeout(handle);
  }, [notice]);

  const closeEditor = useCallback(() => setEditor(null), []);

  function showMonthOf(iso) {
    const [year, month] = iso.split("-").map(Number);
    const next = { year, month: month - 1 };
    const sameMonth = next.year === cursor.year && next.month === cursor.month;
    setCursor(next);
    if (sameMonth) load();
  }

  function onSaved(expense, action) {
    setEditor(null);
    setNotice(action === "created" ? `Added ${expense.merchant}.` : `Updated ${expense.merchant}.`);
    showMonthOf(expense.spentOn);
  }

  function onDeleted() {
    setEditor(null);
    setNotice("Removed that line.");
    load();
  }

  async function fillExamples() {
    setSeeding(true);
    setError("");
    try {
      const lines = sampleLines(cursor.year, cursor.month);
      for (const line of lines) {
        await api("/api/expenses", { method: "POST", body: line });
      }
      setNotice("Added six example lines.");
      showMonthOf(lines[0].spentOn);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not add the examples.");
    } finally {
      setSeeding(false);
    }
  }

  const { from } = monthBounds(cursor.year, cursor.month);
  const defaultDate = from > localIso() ? localIso() : from.slice(0, 8) + String(Math.min(today.getDate(), 28)).padStart(2, "0");
  const safeDefault = defaultDate > localIso() ? localIso() : defaultDate;
  const empty = !loading && expenses.length === 0 && !error;

  return (
    <div className="page">
      <header className="top">
        <div>
          <p className="mark">Till</p>
          <p className="tagline">Write down what left your pocket.</p>
        </div>
        <div className="month-nav">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setCursor((current) => shiftMonth(current.year, current.month, -1))}
          >
            ‹
          </button>
          <h1>{monthLabel(cursor.year, cursor.month)}</h1>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setCursor((current) => shiftMonth(current.year, current.month, 1))}
          >
            ›
          </button>
        </div>
      </header>

      {error ? (
        <p className="banner" role="alert">
          {error}{" "}
          <button type="button" className="text-button" onClick={load}>
            Retry
          </button>
        </p>
      ) : null}
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}

      <div className="layout">
        <MonthSummary summary={summary} activeCategory={category} onCategory={setCategory} />
        <main>
          <div className="toolbar">
            <label className="search">
              <span className="sr">Search merchants</span>
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search merchants"
              />
            </label>
            <label className="sort">
              <span className="sr">Sort</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="amount-desc">Highest amount</option>
                <option value="amount-asc">Lowest amount</option>
              </select>
            </label>
            <button type="button" className="primary" onClick={() => setEditor({ expense: null })}>
              Add a line
            </button>
          </div>

          {loading && expenses.length === 0 ? <p className="muted pad">Opening the log…</p> : null}

          <Ledger expenses={expenses} totalCount={totalCount} onEdit={(expense) => setEditor({ expense })} />

          {empty ? (
            <div className="empty">
              <h2>This month is blank.</h2>
              <p>Add a line when you spend something, or drop in a few examples to see how the month adds up.</p>
              <div className="empty-actions">
                <button type="button" className="primary" onClick={() => setEditor({ expense: null })}>
                  Add a line
                </button>
                <button type="button" className="secondary" onClick={fillExamples} disabled={seeding}>
                  {seeding ? "Adding examples…" : "Use example lines"}
                </button>
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {editor ? (
        <ExpenseForm
          expense={editor.expense}
          defaultDate={safeDefault}
          onClose={closeEditor}
          onSaved={onSaved}
          onDeleted={onDeleted}
        />
      ) : null}
    </div>
  );
}
