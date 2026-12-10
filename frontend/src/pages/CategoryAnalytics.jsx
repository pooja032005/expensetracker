
import { useEffect, useState } from "react";
import api from "../services/api";
import "./CategoryAnalytics.css";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

const COLORS = [
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#84cc16",
  "#f97316"
];

function CategoryAnalytics() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      const response = await api.get("/expenses/summary");

      setSummary(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load category analytics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="category-page">
        Loading category analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="category-page">
        <h1>Category-Wise Analytics</h1>
        <p>{error}</p>
        <button onClick={fetchAnalytics}>Try Again</button>
      </div>
    );
  }

  // Supports category totals returned as either an array or an object.
  const rawCategories = summary.category_totals || {};

  const categories = Array.isArray(rawCategories)
    ? rawCategories.map((item) => ({
        category: item.category || item._id || item.name || "Other",
        amount: Number(
          item.total ?? item.amount ?? item.total_amount ?? 0
        )
      }))
    : Object.entries(rawCategories).map(([category, value]) => ({
        category,
        amount: Number(
          typeof value === "object"
            ? value.total ?? value.amount ?? 0
            : value
        )
      }));

  const validCategories = categories.filter(
    (item) => item.amount > 0
  );

  const calculatedTotal = validCategories.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const totalSpending = Number(
    summary.total_expenses ?? calculatedTotal
  );

  const expenseCount = Number(summary.expense_count || 0);

  const highestCategory = validCategories.length
    ? [...validCategories].sort((a, b) => b.amount - a.amount)[0]
    : null;

  const formatCurrency = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  const chartData = validCategories.map((item) => ({
    ...item,
    percentage: totalSpending > 0
      ? (item.amount / totalSpending) * 100
      : 0
  }));

  return (
    <div className="category-page">

      {/* HEADER */}
      <div className="category-header">
        <div>
          <h1>Category-Wise Expense Analytics</h1>
          <p>Understand where your money is being spent.</p>
        </div>

        <button onClick={fetchAnalytics}>
          Refresh Analytics
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="category-kpi-grid">

        <div className="category-kpi-card">
          <span>Total Spending</span>
          <h2>{formatCurrency(totalSpending)}</h2>
          <p>Your recorded expenses</p>
        </div>

        <div className="category-kpi-card">
          <span>Total Transactions</span>
          <h2>{expenseCount}</h2>
          <p>Recorded transactions</p>
        </div>

        <div className="category-kpi-card">
          <span>Categories Used</span>
          <h2>{validCategories.length}</h2>
          <p>Different spending categories</p>
        </div>

        <div className="category-kpi-card highlight-category">
          <span>Highest Spending</span>
          <h2>{highestCategory?.category || "N/A"}</h2>
          <p>
            {highestCategory
              ? formatCurrency(highestCategory.amount)
              : "No category data available"}
          </p>
        </div>

      </div>

      {validCategories.length === 0 ? (
        <div className="category-chart-card">
          <h2>No Category Data Yet</h2>
          <p>
            Add some expenses to see your category-wise analytics.
          </p>
        </div>
      ) : (
        <>
          {/* PIE CHART */}
          <div className="category-chart-card">
            <h2>Expense Distribution</h2>
            <p className="category-description">
              Percentage of spending across different categories.
            </p>

            <div className="category-pie-container">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    outerRadius={125}
                    label={({ percent }) =>
                      `${(percent * 100).toFixed(1)}%`
                    }
                  >
                    {chartData.map((item, index) => (
                      <Cell
                        key={item.category}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                  />

                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* BAR CHART */}
          <div className="category-chart-card">
            <h2>Category Spending Comparison</h2>
            <p className="category-description">
              Compare the amount spent in each category.
            </p>

            <div className="category-bar-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 15, right: 20, left: 15, bottom: 10 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="category" />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => formatCurrency(value)}
                  />
                  <Bar
                    dataKey="amount"
                    name="Amount Spent"
                    fill="#6366f1"
                    radius={[7, 7, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* CATEGORY DETAILS */}
          <div className="category-chart-card">
            <h2>Category Breakdown</h2>

            <div className="category-breakdown">
              {chartData
                .slice()
                .sort((a, b) => b.amount - a.amount)
                .map((item, index) => (
                  <div className="category-breakdown-row" key={item.category}>
                    <div className="category-name">
                      <span
                        className="category-color-dot"
                        style={{
                          backgroundColor:
                            COLORS[chartData.indexOf(item) % COLORS.length]
                        }}
                      />
                      <strong>{item.category}</strong>
                    </div>

                    <div className="category-amount">
                      <strong>{formatCurrency(item.amount)}</strong>
                      <span>{item.percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* INSIGHTS */}
          <div className="category-insight-card">
            <h2>Spending Insights</h2>

            {highestCategory && (
              <p>
                Your highest spending category is{" "}
                <strong>{highestCategory.category}</strong>, accounting
                for {(
                  (highestCategory.amount / totalSpending) * 100
                ).toFixed(1)}% of your recorded spending.
              </p>
            )}

            <p>
              You have recorded {expenseCount} transactions across{" "}
              {validCategories.length} categories, with total spending of{" "}
              <strong>{formatCurrency(totalSpending)}</strong>.
            </p>

            <p>
              Review your highest spending categories regularly to
              identify opportunities to manage your expenses.
            </p>
          </div>
        </>
      )}

    </div>
  );
}

export default CategoryAnalytics;
