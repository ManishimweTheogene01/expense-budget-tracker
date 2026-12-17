import { useEffect, useState } from "react";
import { Plus, Search, Trash2, Edit2, RefreshCw } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function money(value) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

const emptyForm = {
  category_id: "",
  amount: "",
  spent_on: new Date().toISOString().slice(0, 10),
  note: "",
};

export default function Expenses() {
  const { token } = useAuth();

  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [expensesResponse, categoriesResponse] = await Promise.all([
        apiRequest("/expenses", {}, token),
        apiRequest("/categories", {}, token),
      ]);

      const expenseData = expensesResponse.data;

      setExpenses(
        Array.isArray(expenseData)
          ? expenseData
          : expenseData?.expenses || []
      );

      setCategories(categoriesResponse.data || []);
    } catch (err) {
      setError(err.message || "Unable to load expenses.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  function startEdit(expense) {
    setEditingId(expense.id);

    setForm({
      category_id: expense.category_id || "",
      amount: expense.amount || "",
      spent_on: expense.spent_on || "",
      note: expense.note || "",
    });

    setShowForm(true);
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const payload = {
      category_id: form.category_id,
      amount: Number(form.amount),
      spent_on: form.spent_on,
      note: form.note.trim(),
    };

    try {
      const endpoint = editingId
        ? `/expenses/${editingId}`
        : "/expenses";

      const method = editingId ? "PUT" : "POST";

      const response = await apiRequest(
        endpoint,
        {
          method,
          body: JSON.stringify(payload),
        },
        token
      );

      if (response.warning) {
        alert(response.message || "Budget warning.");
      } else if (response.budget?.warning) {
        alert(response.budget.message || "Budget warning.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save expense.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(expense) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/expenses/${expense.id}`,
        { method: "DELETE" },
        token
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete expense.");
    }
  }

  const filteredExpenses = expenses.filter((expense) => {
    const categoryName =
      expense.categories?.name ||
      expense.category_name ||
      "";

    const searchValue = search.toLowerCase();

    return (
      categoryName.toLowerCase().includes(searchValue) ||
      (expense.note || "").toLowerCase().includes(searchValue) ||
      String(expense.amount).includes(searchValue)
    );
  });

  const total = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  if (loading) {
    return <div className="page-loading">Loading expenses...</div>;
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h2>Expenses</h2>
          <p>Record and manage your spending.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => {
            setEditingId(null);
            setForm(emptyForm);
            setShowForm((previous) => !previous);
          }}
        >
          <Plus size={17} />
          Add Expense
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <section className="card expense-form-card">
          <div className="card-heading">
            <h3>{editingId ? "Edit Expense" : "New Expense"}</h3>
          </div>

          <form className="expense-form" onSubmit={handleSubmit}>
            <div>
              <label>Category</label>
              <select
                required
                value={form.category_id}
                onChange={(event) =>
                  setForm({ ...form, category_id: event.target.value })
                }
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label>Amount (RWF)</label>
              <input
                type="number"
                min="1"
                required
                value={form.amount}
                onChange={(event) =>
                  setForm({ ...form, amount: event.target.value })
                }
                placeholder="Amount"
              />
            </div>

            <div>
              <label>Date</label>
              <input
                type="date"
                required
                value={form.spent_on}
                onChange={(event) =>
                  setForm({ ...form, spent_on: event.target.value })
                }
              />
            </div>

            <div className="full-field">
              <label>Note (optional)</label>
              <input
                type="text"
                value={form.note}
                onChange={(event) =>
                  setForm({ ...form, note: event.target.value })
                }
                placeholder="What was this expense for?"
              />
            </div>

            <div className="form-actions full-field">
              <button
                type="button"
                className="secondary-button"
                onClick={resetForm}
              >
                Cancel
              </button>

              <button className="primary-button" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Expense"
                    : "Save Expense"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="expense-summary">
        <div className="expense-total-card">
          <span>Total expenses shown</span>
          <strong>{money(total)}</strong>
          <small>{filteredExpenses.length} records</small>
        </div>
      </div>

      <section className="card">
        <div className="expense-toolbar">
          <div className="search-input">
            <Search size={18} />
            <input
              placeholder="Search expenses..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <button className="secondary-button" onClick={loadData}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="empty-state">
            No expenses found.
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Note</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>
                      <strong>
                        {expense.categories?.name ||
                          expense.category_name ||
                          categories.find(
                            (c) => c.id === expense.category_id
                          )?.name ||
                          "Category"}
                      </strong>
                    </td>

                    <td>{expense.note || "—"}</td>
                    <td>{expense.spent_on}</td>
                    <td className="amount-expense">
                      {money(expense.amount)}
                    </td>

                    <td>
                      <div className="table-actions">
                        <button
                          className="icon-button"
                          title="Edit expense"
                          onClick={() => startEdit(expense)}
                        >
                          <Edit2 size={16} />
                        </button>

                        <button
                          className="icon-button delete-button"
                          title="Delete expense"
                          onClick={() => handleDelete(expense)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}