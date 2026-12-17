import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  Receipt,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";
import { apiRequest } from "../services/api";

const COLORS = [
  "#6366f1",
  "#14b8a6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
  "#f97316",
];

function money(value) {
  return new Intl.NumberFormat("en-RW", {
    style: "currency",
    currency: "RWF",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));
}

// Use the computer's local calendar month rather than UTC.
function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function Dashboard() {
  const { token } = useAuth();

  const [analytics, setAnalytics] = useState(null);
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
      const month = currentMonth();
      const [analyticsResponse, expensesResponse, categoriesResponse] =
        await Promise.all([
          apiRequest(`/analytics/monthly?month=${month}`, {}, token),
          apiRequest("/expenses", {}, token),
          apiRequest("/categories", {}, token),
        ]);

      setAnalytics(analyticsResponse.data || null);

      const expenseData = expensesResponse.data;
      setExpenses(
        Array.isArray(expenseData)
          ? expenseData
          : expenseData?.expenses || []
      );

      setCategories(
        Array.isArray(categoriesResponse.data)
          ? categoriesResponse.data
          : []
      );
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (token) loadDashboard();
  }, [token]);

  if (loading) {
    return (
      <div className="page-loading">
        <RefreshCw className="spin" size={24} />
        <p>Loading your financial dashboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-panel">
        <h3>Unable to load dashboard</h3>
        <p>{error}</p>
        <button className="primary-button" onClick={loadDashboard}>
          Retry
        </button>
      </div>
    );
  }

  // Merge every saved category with this month's spending. This keeps
  // categories with a budget but no expenses visible on the dashboard.
  const monthlyByCategory = new Map(
    (analytics?.categories || []).map((item) => [item.category_id, item])
  );

  const budgetCategories = categories.map((category, index) => {
    const monthly = monthlyByCategory.get(category.id) || {};
    const budget = Number(category.monthly_budget || 0);
    const spent = Number(monthly.total_spent || 0);

    return {
      category_id: category.id,
      category_name: category.name,
      monthly_budget: budget,
      total_spent: spent,
      expense_count: Number(monthly.expense_count || 0),
      remaining_budget: budget - spent,
      usage_percentage: budget > 0 ? (spent / budget) * 100 : 0,
      color: COLORS[index % COLORS.length],
    };
  });

  const totalBudget = budgetCategories.reduce(
    (sum, item) => sum + item.monthly_budget,
    0
  );
  const totalSpent = Number(analytics?.total_spent || 0);
  const totalRemaining = totalBudget - totalSpent;
  const totalTransactions = budgetCategories.reduce(
    (sum, item) => sum + item.expense_count,
    0
  );

  const pieData = budgetCategories
    .filter((item) => item.total_spent > 0)
    .map((item) => ({
      name: item.category_name,
      value: item.total_spent,
      color: item.color,
    }));

  const recentExpenses = [...expenses]
    .sort((a, b) => new Date(b.spent_on) - new Date(a.spent_on))
    .slice(0, 5);

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h2>Dashboard</h2>
          <p>Here is an overview of your monthly finances.</p>
        </div>

        <button className="secondary-button" onClick={loadDashboard}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>
          
      <div className="summary-grid">
        <SummaryCard
          title="Monthly Budget"
          value={money(totalBudget)}
          icon={Wallet}
          color="purple"
          description="Total planned budget across all categories"
        />
        <SummaryCard
          title="Total Spent"
          value={money(totalSpent)}
          icon={TrendingDown}
          color="orange"
          description="Money spent this month"
        />
        <SummaryCard
          title="Remaining Budget"
          value={money(totalRemaining)}
          icon={TrendingUp}
          color="green"
          description="Planned budget minus this month's spending"
        />
        <SummaryCard
          title="Expenses"
          value={totalTransactions}
          icon={Receipt}
          color="blue"
          description="Expense entries recorded this month"
        />
      </div>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-heading">
            <div>
              <h3>Spending by Category</h3>
              <p>Monthly expenses breakdown</p>
            </div>
          </div>

          {pieData.length === 0 ? (
            <div className="empty-state">
              No spending data available for this month.
            </div>
          ) : (
            <>
              <div className="pie-container">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={70}
                      outerRadius={105}
                      paddingAngle={3}
                    >
                      {pieData.map((item, index) => (
                        <Cell key={`${item.name}-${index}`} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="category-legend">
                {pieData.map((item) => (
                  <div className="legend-row" key={item.name}>
                    <span>
                      <i style={{ background: item.color }} />
                      {item.name}
                    </span>
                    <strong>{money(item.value)}</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="card">
          <div className="card-heading">
            <div>
              <h3>Budget Progress</h3>
              <p>Track spending against every category's monthly limit</p>
            </div>
          </div>

          {budgetCategories.length === 0 ? (
            <div className="empty-state">
              No categories yet. Add a category and set a monthly budget to
              start tracking your spending.
            </div>
          ) : (
            <div className="budget-list">
              {budgetCategories.map((category) => {
                const percent = category.usage_percentage;
                const progressClass =
                  percent >= 100 ? "danger" : percent >= 80 ? "warning" : "normal";

                return (
                  <div className="budget-item" key={category.category_id}>
                    <div className="budget-item-heading">
                      <strong>{category.category_name}</strong>
                      <span>{percent.toFixed(0)}%</span>
                    </div>

                    <div className="progress-track">
                      <div
                        className={`progress-fill ${progressClass}`}
                        style={{ width: `${Math.min(Math.max(percent, 0), 100)}%` }}
                      />
                    </div>

                    <div className="budget-item-footer">
                      <span>{money(category.total_spent)} spent</span>
                      <span>of {money(category.monthly_budget)}</span>
                    </div>

                    {percent >= 80 && (
                      <p className={`budget-alert ${progressClass}`}>
                        {percent >= 100
                          ? "Budget limit reached or exceeded"
                          : "Warning: 80% or more of budget used"}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="card recent-expenses">
        <div className="card-heading">
          <div>
            <h3>Recent Expenses</h3>
            <p>Your latest recorded expenses</p>
          </div>
        </div>

        {recentExpenses.length === 0 ? (
          <div className="empty-state">
            No expenses have been recorded yet.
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
                </tr>
              </thead>
              <tbody>
                {recentExpenses.map((expense) => (
                  <tr key={expense.id}>
                    <td>
                      <strong>
                        {expense.categories?.name ||
                          expense.category_name ||
                          categories.find((item) => item.id === expense.category_id)
                            ?.name ||
                          "Category"}
                      </strong>
                    </td>
                    <td>{expense.note || "—"}</td>
                    <td>{expense.spent_on}</td>
                    <td className="amount-expense">{money(expense.amount)}</td>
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

function SummaryCard({ title, value, icon: Icon, color, description }) {
  return (
    <div className="summary-card">
      <div className={`summary-icon ${color}`}>
        <Icon size={21} />
      </div>
      <p className="summary-title">{title}</p>
      <h3>{value}</h3>
      <small>{description}</small>
    </div>
  );
}
