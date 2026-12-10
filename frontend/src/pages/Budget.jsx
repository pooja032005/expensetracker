
import { useEffect, useState } from "react";
import api from "../services/api";
import "./Budget.css";

const categories = [
  "Overall",
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Entertainment",
  "Health",
  "Bills",
  "Travel",
  "Other"
];

function Budget() {
  const now = new Date();

  const currentMonth =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const [month, setMonth] = useState(currentMonth);
  const [category, setCategory] = useState("Overall");
  const [amount, setAmount] = useState("");
  const [budgets, setBudgets] = useState([]);
  const [overallSpending, setOverallSpending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const formatCurrency = (value) =>
    `₹${Number(value || 0).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  const fetchBudgets = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/budgets", {
        params: { month }
      });

      setBudgets(response.data.budgets || []);
      setOverallSpending(
        Number(response.data.overall_spending || 0)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load budgets."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBudgets();
  }, [month]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();

    if (!amount || Number(amount) <= 0) {
      setError("Please enter a budget amount greater than zero.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      await api.post("/budgets", {
        month,
        category,
        amount: Number(amount)
      });

      setMessage(`${category} budget saved successfully.`);
      setAmount("");

      await fetchBudgets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save budget."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this budget?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      await api.delete(`/budgets/${id}`);

      setMessage("Budget deleted successfully.");
      await fetchBudgets();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to delete budget."
      );
    }
  };

  const getStatusText = (status) => {
    if (status === "exceeded") return "Budget exceeded";
    if (status === "warning") return "Approaching limit";
    return "Within budget";
  };

  if (loading) {
    return (
      <div className="budget-page">
        Loading budget information...
      </div>
    );
  }

  return (
    <div className="budget-page">

      {/* HEADER */}
      <div className="budget-header">
        <div>
          <h1>Budget Management</h1>
          <p>Set spending limits and monitor your expenses.</p>
        </div>

        <button onClick={fetchBudgets}>
          Refresh
        </button>
      </div>

      {/* MONTH SELECTOR */}
      <div className="budget-month-card">
        <label htmlFor="budgetMonth">Select Budget Month</label>
        <input
          id="budgetMonth"
          type="month"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </div>

      {/* OVERALL SPENDING */}
      <div className="budget-summary-card">
        <span>Total Spending in Selected Month</span>
        <h2>{formatCurrency(overallSpending)}</h2>
        <p>Calculated from your recorded expenses.</p>
      </div>

      {/* ADD BUDGET FORM */}
      <div className="budget-form-card">
        <h2>Create or Update Budget</h2>

        <form onSubmit={handleSaveBudget}>
          <div className="budget-form-grid">

            <div>
              <label htmlFor="budgetCategory">Category</label>
              <select
                id="budgetCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item === "Overall"
                      ? "Overall Monthly Budget"
                      : item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="budgetAmount">Budget Amount (₹)</label>
              <input
                id="budgetAmount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter budget amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Budget"}
          </button>
        </form>

        {error && <p className="budget-error">{error}</p>}
        {message && <p className="budget-success">{message}</p>}
      </div>

      {/* BUDGET LIST */}
      <div className="budget-list-card">
        <h2>Budget Overview</h2>

        {budgets.length === 0 ? (
          <p className="budget-empty">
            No budgets created for this month. Create your first budget above.
          </p>
        ) : (
          <div className="budget-list">

            {budgets.map((item) => {
              const progress = Math.min(
                Math.max(Number(item.percentage_used || 0), 0),
                100
              );

              return (
                <div className="budget-item" key={item.id}>

                  <div className="budget-item-header">
                    <div>
                      <h3>
                        {item.category === "Overall"
                          ? "Overall Monthly Budget"
                          : item.category}
                      </h3>

                      <span className={`budget-status ${item.status}`}>
                        {getStatusText(item.status)}
                      </span>
                    </div>

                    <button
                      className="budget-delete"
                      onClick={() => handleDelete(item.id)}
                    >
                      Delete
                    </button>
                  </div>

                  <div className="budget-numbers">
                    <span>
                      Spent: <strong>{formatCurrency(item.spent)}</strong>
                    </span>

                    <span>
                      Budget: <strong>{formatCurrency(item.budget_amount)}</strong>
                    </span>
                  </div>

                  <div className="budget-progress-track">
                    <div
                      className={`budget-progress-fill ${item.status}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="budget-footer">
                    <span>
                      {Number(item.percentage_used).toFixed(1)}% used
                    </span>

                    <strong className={item.remaining < 0 ? "over-budget" : ""}>
                      {item.remaining < 0
                        ? `${formatCurrency(Math.abs(item.remaining))} over budget`
                        : `${formatCurrency(item.remaining)} remaining`}
                    </strong>
                  </div>

                </div>
              );
            })}

          </div>
        )}
      </div>

      {/* BUDGET ALERTS */}
      <div className="budget-alert-card">
        <h2>Smart Budget Alerts</h2>

        <p>
          <strong>Normal:</strong> Spending is below 80% of the budget.
        </p>

        <p>
          <strong>Warning:</strong> Spending has reached 80% of the budget.
        </p>

        <p>
          <strong>Exceeded:</strong> Spending has reached or crossed 100% of the budget.
        </p>
      </div>

    </div>
  );
}

export default Budget;
