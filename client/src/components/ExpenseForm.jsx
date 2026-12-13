import { useEffect, useId, useState } from "react";
import { api, ApiError } from "../api.js";
import { CATEGORIES, addDays, localIso } from "../format.js";

const EMPTY = {
  merchant: "",
  amount: "",
  category: "Food",
  spentOn: localIso(),
  note: "",
};

function detailsToMap(details) {
  const map = {};
  for (const detail of details) {
    map[detail.field] = map[detail.field]
      ? `${map[detail.field]} ${detail.message}`
      : detail.message;
  }
  return map;
}

export default function ExpenseForm({ expense, defaultDate, onClose, onSaved, onDeleted }) {
  const titleId = useId();
  const [form, setForm] = useState(() =>
    expense
      ? {
          merchant: expense.merchant,
          amount: String(expense.amount),
          category: expense.category,
          spentOn: expense.spentOn,
          note: expense.note,
        }
      : { ...EMPTY, spentOn: defaultDate || localIso() },
  );
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    function onKey(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setMessage("");
    const payload = {
      merchant: form.merchant,
      amount: form.amount.trim() === "" ? "" : Number(form.amount),
      category: form.category,
      spentOn: form.spentOn,
      note: form.note,
    };

    if (Number.isNaN(payload.amount)) {
      setFieldErrors({ amount: "Amount must be a number." });
      setMessage("Check the highlighted fields.");
      return;
    }

    setSaving(true);
    try {
      const path = expense ? `/api/expenses/${expense.id}` : "/api/expenses";
      const method = expense ? "PATCH" : "POST";
      const data = await api(path, { method, body: payload });
      onSaved(data.expense, expense ? "updated" : "created");
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(detailsToMap(error.details));
        setMessage(error.message);
      } else {
        setMessage("Could not save that line.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    setSaving(true);
    setMessage("");
    try {
      await api(`/api/expenses/${expense.id}`, { method: "DELETE" });
      onDeleted(expense.id);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Could not remove that line.");
      setSaving(false);
    }
  }

  const latest = addDays(localIso(), 1);

  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <form
        className="drawer"
        role="dialog"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
        onSubmit={onSubmit}
      >
        <header className="drawer-head">
          <h2 id={titleId}>{expense ? "Edit this line" : "Add a line"}</h2>
          <button type="button" className="text-button" onClick={onClose}>
            Close
          </button>
        </header>

        {message ? (
          <p className="banner" role="alert">
            {message}
          </p>
        ) : null}

        <label>
          Merchant
          <input
            autoFocus
            value={form.merchant}
            maxLength={80}
            onChange={(event) => setField("merchant", event.target.value)}
            placeholder="Corner bakery"
            aria-invalid={Boolean(fieldErrors.merchant)}
          />
          {fieldErrors.merchant ? <span className="field-error">{fieldErrors.merchant}</span> : null}
        </label>

        <div className="split">
          <label>
            Amount
            <input
              inputMode="decimal"
              value={form.amount}
              onChange={(event) => setField("amount", event.target.value)}
              placeholder="₹0.00"
              aria-invalid={Boolean(fieldErrors.amount)}
            />
            {fieldErrors.amount ? <span className="field-error">{fieldErrors.amount}</span> : null}
          </label>
          <label>
            Date
            <input
              type="date"
              value={form.spentOn}
              min="2000-01-01"
              max={latest}
              onChange={(event) => setField("spentOn", event.target.value)}
              aria-invalid={Boolean(fieldErrors.spentOn)}
            />
            {fieldErrors.spentOn ? <span className="field-error">{fieldErrors.spentOn}</span> : null}
          </label>
        </div>

        <label>
          Category
          <select
            value={form.category}
            onChange={(event) => setField("category", event.target.value)}
            aria-invalid={Boolean(fieldErrors.category)}
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          {fieldErrors.category ? <span className="field-error">{fieldErrors.category}</span> : null}
        </label>

        <label>
          Note
          <textarea
            value={form.note}
            maxLength={280}
            rows={3}
            onChange={(event) => setField("note", event.target.value)}
            placeholder="Optional, the way you would write it on a receipt"
          />
          {fieldErrors.note ? <span className="field-error">{fieldErrors.note}</span> : null}
        </label>

        <div className="drawer-actions">
          <button className="primary" type="submit" disabled={saving}>
            {saving ? "Saving…" : expense ? "Save changes" : "Add to the log"}
          </button>
          {expense && !confirmingDelete ? (
            <button
              type="button"
              className="danger-text"
              onClick={() => setConfirmingDelete(true)}
              disabled={saving}
            >
              Remove this line
            </button>
          ) : null}
        </div>

        {confirmingDelete ? (
          <div className="confirm">
            <p>Remove {expense.merchant} from the log? This cannot be undone.</p>
            <button type="button" className="danger" onClick={remove} disabled={saving}>
              Remove it
            </button>
            <button type="button" className="text-button" onClick={() => setConfirmingDelete(false)}>
              Keep it
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
