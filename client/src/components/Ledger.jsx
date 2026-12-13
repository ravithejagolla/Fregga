import { dayLabel, money } from "../format.js";

export default function Ledger({ expenses, totalCount, onEdit }) {
  if (expenses.length === 0) {
    return null;
  }

  return (
    <div className="ledger-wrap">
      {totalCount > expenses.length ? (
        <p className="muted">
          Showing the first {expenses.length} of {totalCount} lines. Narrow the month or the search to see the rest.
        </p>
      ) : null}
      <ul className="ledger">
        {expenses.map((expense) => (
          <li key={expense.id}>
            <button type="button" className="ledger-row" onClick={() => onEdit(expense)}>
              <time dateTime={expense.spentOn}>{dayLabel(expense.spentOn)}</time>
              <span className="who">
                <strong>{expense.merchant}</strong>
                <span>
                  {expense.category}
                  {expense.note ? ` · ${expense.note}` : ""}
                </span>
              </span>
              <span className="amount">{money(expense.amount)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
