import { useEffect, useState } from "react";
import { Plus, RefreshCw, Wallet, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiRequest } from "../services/api";

function money(value) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

export default function Categories() {
  const { token } = useAuth();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [budget, setBudget] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    setLoading(true);
    setError("");

    try {
      const response = await apiRequest("/categories", {}, token);
      setCategories(response.data || []);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, [token]);

  async function handleCreate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await apiRequest(
        "/categories",
        {
          method: "POST",
          body: JSON.stringify({
            name: name.trim(),
            monthly_budget: Number(budget),
          }),
        },
        token
      );

      setName("");
      setBudget("");
      setShowForm(false);
      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to create category.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Delete category "${category.name}"? This may fail if it has associated expenses.`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/categories/${category.id}`,
        { method: "DELETE" },
        token
      );

      await loadCategories();
    } catch (err) {
      setError(err.message || "Unable to delete category.");
    }
  }

  if (loading) {
    return <div className="page-loading">Loading categories...</div>;
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h2>Categories & Budgets</h2>
          <p>Organize expenses and set monthly spending limits.</p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowForm((previous) => !previous)}
        >
          <Plus size={17} />
          Add Category
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {showForm && (
        <section className="card category-form-card">
          <h3>Create Category</h3>

          <form className="category-form" onSubmit={handleCreate}>
            <div>
              <label>Category name</label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Food"
                required
              />
            </div>

            <div>
              <label>Monthly budget (RWF)</label>
              <input
                type="number"
                min="1"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="e.g. 150000"
                required
              />
            </div>

            <button className="primary-button" disabled={saving}>
              {saving ? "Saving..." : "Save Category"}
            </button>
          </form>
        </section>
      )}

      {categories.length === 0 ? (
        <div className="card empty-state">
          No categories found. Create your first category.
        </div>
      ) : (
        <div className="categories-grid">
          {categories.map((category, index) => (
            <CategoryCard
              key={category.id}
              category={category}
              index={index}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <button className="secondary-button refresh-button" onClick={loadCategories}>
        <RefreshCw size={16} />
        Refresh
      </button>
    </div>
  );
}

function CategoryCard({ category, index, onDelete }) {
  const colors = ["purple", "green", "orange", "blue", "pink"];
  const color = colors[index % colors.length];

  return (
    <div className="category-card">
      <div className="category-card-top">
        <div className={`summary-icon ${color}`}>
          <Wallet size={20} />
        </div>

        <button
          className="icon-button delete-button"
          title="Delete category"
          onClick={() => onDelete(category)}
        >
          <Trash2 size={17} />
        </button>
      </div>

      <h3>{category.name}</h3>
      <p>Monthly budget</p>
      <strong className="category-budget">
        {money(category.monthly_budget)}
      </strong>

      <div className="category-card-footer">
        <span>Budget set</span>
        <span>100%</span>
      </div>

      <div className="progress-track">
        <div className="progress-fill normal" style={{ width: "100%" }} />
      </div>
    </div>
  );
}