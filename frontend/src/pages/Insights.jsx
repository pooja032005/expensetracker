
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Brain,
  TrendingUp,
  TrendingDown,
  Wallet,
  AlertTriangle,
  Lightbulb,
  ArrowLeft,
  RefreshCw
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import api from "../services/api";
import "./Insights.css";

const COLORS = [
  "#6258d8",
  "#159b6b",
  "#f59e0b",
  "#e34b55",
  "#1686d9",
  "#a855f7",
  "#ec4899"
];

function Insights() {
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const money = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });

  const fetchInsights = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/insights/");
      setData(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      } else {
        setError(
          err.response?.data?.message ||
          "Unable to generate expense insights."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  if (loading) {
    return (
      <div className="insights-loading">
        <Brain size={35} />
        <h2>Analyzing your expenses...</h2>
        <p>Generating your financial insights.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="insights-page">
        <div className="insights-error">
          <p>{error}</p>
          <button onClick={fetchInsights}>Try Again</button>
        </div>
      </div>
    );
  }

  const comparison = data?.monthly_comparison || {};
  const categoryData = Object.entries(data?.category_totals || {}).map(
    ([name, amount]) => ({
      name,
      value: Number(amount)
    })
  );

  const comparisonText = {
    increased: "Spending increased",
    decreased: "Spending decreased",
    unchanged: "Spending unchanged",
    new_spending: "New monthly spending",
    no_spending: "No spending recorded"
  };

  return (
    <div className="insights-page">
      <header className="insights-header">
        <div>
          <h1>Advanced AI Expense Insights</h1>
          <p>Understand your spending and discover ways to save.</p>
        </div>

        <div className="insights-header-actions">
          <button onClick={() => navigate("/dashboard")}>
            <ArrowLeft size={17} />
            Dashboard
          </button>

          <button onClick={fetchInsights}>
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>
      </header>

      <section className="insights-welcome">
        <div className="insights-welcome-icon">
          <Brain size={38} />
        </div>
        <div>
          <h2>Your Financial Health at a Glance</h2>
          <p>
            Insights generated from your recorded expense history.
          </p>
        </div>
      </section>

      <section className="insights-stat-grid">
        <div className="insights-stat-card">
          <Wallet className="insight-purple" />
          <span>Total Recorded Spending</span>
          <h2>{money(data?.total_spending)}</h2>
        </div>

        <div className="insights-stat-card">
          <TrendingUp className="insight-blue" />
          <span>Highest Spending Category</span>
          <h2>{data?.highest_category || "No data"}</h2>
          <small>{money(data?.highest_category_amount)}</small>
        </div>

        <div className="insights-stat-card">
          <AlertTriangle className="insight-orange" />
          <span>Unusual Transactions</span>
          <h2>{data?.unusual_expenses?.length || 0}</h2>
          <small>Flagged for review</small>
        </div>

        <div className="insights-stat-card">
          <Wallet className="insight-green" />
          <span>Total Transactions</span>
          <h2>{data?.transaction_count || 0}</h2>
          <small>Recorded expenses</small>
        </div>
      </section>

      <section className="insights-content-grid">
        <div className="insights-panel">
          <h3>Category Spending Analysis</h3>
          <p className="insights-subtitle">
            Distribution of your recorded expenses.
          </p>

          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={270}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    label
                  >
                    {categoryData.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => money(value)} />
                </PieChart>
              </ResponsiveContainer>

              <div className="insights-category-list">
                {categoryData
                  .sort((a, b) => b.value - a.value)
                  .map((item, index) => (
                    <div className="insights-category-item" key={item.name}>
                      <span
                        className="insights-color-dot"
                        style={{
                          background: COLORS[index % COLORS.length]
                        }}
                      />
                      <span>{item.name}</span>
                      <strong>{money(item.value)}</strong>
                    </div>
                  ))}
              </div>
            </>
          ) : (
            <p className="insights-empty">No category data available.</p>
          )}
        </div>

        <div className="insights-panel">
          <h3>Monthly Spending Comparison</h3>
          <p className="insights-subtitle">
            Current month compared with the previous calendar month.
          </p>

          <div className="month-comparison">
            <div>
              <span>{comparison.previous_month || "Previous month"}</span>
              <h2>{money(comparison.previous_total)}</h2>
            </div>

            <div className="comparison-arrow">
              {comparison.status === "decreased" ? (
                <TrendingDown size={28} />
              ) : (
                <TrendingUp size={28} />
              )}
            </div>

            <div>
              <span>{comparison.current_month || "Current month"}</span>
              <h2>{money(comparison.current_total)}</h2>
            </div>
          </div>

          <div className="comparison-result">
            <strong>
              {comparisonText[comparison.status] || "Comparison"}
            </strong>

            {comparison.change_percentage !== null &&
            comparison.change_percentage !== undefined ? (
              <span>
                {Math.abs(comparison.change_percentage).toFixed(1)}%
                {" "}
                {comparison.status === "increased"
                  ? "increase"
                  : comparison.status === "decreased"
                  ? "decrease"
                  : "change"}
              </span>
            ) : (
              <span>Percentage comparison unavailable.</span>
            )}
          </div>
        </div>
      </section>

      <section className="insights-panel unusual-panel">
        <div className="insights-section-heading">
          <div>
            <h3>Unusual Expense Detection</h3>
            <p className="insights-subtitle">
              Transactions that are unusually high compared with your
              recorded spending distribution.
            </p>
          </div>
          <AlertTriangle size={25} />
        </div>

        {data?.unusual_expenses?.length > 0 ? (
          <div className="unusual-list">
            {data.unusual_expenses.map((expense, index) => (
              <div className="unusual-item" key={`${expense.date}-${index}`}>
                <div>
                  <strong>{expense.title}</strong>
                  <span>
                    {expense.category} • {expense.date}
                  </span>
                </div>
                <strong>{money(expense.amount)}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="insights-empty">
            No unusually large transactions were detected in the available
            records.
          </p>
        )}
      </section>

      <section className="insights-panel suggestions-panel">
        <div className="insights-section-heading">
          <div>
            <h3>Personalized Saving Suggestions</h3>
            <p className="insights-subtitle">
              Practical suggestions based on your expense patterns.
            </p>
          </div>
          <Lightbulb size={27} />
        </div>

        {data?.suggestions?.length > 0 ? (
          <div className="suggestions-list">
            {data.suggestions.map((suggestion, index) => (
              <div className="suggestion-item" key={index}>
                <span>{index + 1}</span>
                <p>{suggestion}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="insights-empty">
            Add expenses to receive saving suggestions.
          </p>
        )}
      </section>

      <footer className="insights-footer">
        These insights are generated using statistical and rule-based
        analysis of your recorded expenses. Unusual transactions are
        indicators for review, not proof of fraud or errors.
      </footer>
    </div>
  );
}

export default Insights;
