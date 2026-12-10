
import { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import "./MonthlyAnalytics.css";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

function MonthlyAnalytics() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromMonth, setFromMonth] = useState("");
  const [toMonth, setToMonth] = useState("");

  const fetchExpenses = async () => {
    try {
      setLoading(true);

      const response = await api.get("/expenses");
      setExpenses(response.data.expenses || []);

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load monthly expenses."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const monthlyData = useMemo(() => {
    const totals = {};

    expenses.forEach((expense) => {
      if (!expense.date) return;

      // Parse date without shifting date-only values across time zones.
      const dateText = String(expense.date).slice(0, 10);
      const parts = dateText.split("-");

      if (parts.length !== 3) return;

      const year = Number(parts[0]);
      const month = Number(parts[1]);

      if (!year || month < 1 || month > 12) return;

      const key = `${year}-${String(month).padStart(2, "0")}`;

      totals[key] = (totals[key] || 0) + Number(expense.amount || 0);
    });

    return Object.entries(totals)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => {
        const [year, month] = key.split("-").map(Number);

        const label = new Date(year, month - 1, 1)
          .toLocaleString("en-IN", {
            month: "short",
            year: "numeric"
          });

        return {
          key,
          month: label,
          amount: Number(amount.toFixed(2))
        };
      });
  }, [expenses]);

  const filteredData = useMemo(() => {
    return monthlyData.filter((item) => {
      const afterStart = !fromMonth || item.key >= fromMonth;
      const beforeEnd = !toMonth || item.key <= toMonth;

      return afterStart && beforeEnd;
    });
  }, [monthlyData, fromMonth, toMonth]);

  const totalSpending = filteredData.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const averageSpending = filteredData.length
    ? totalSpending / filteredData.length
    : 0;

  const highestMonth = filteredData.length
    ? [...filteredData].sort((a, b) => b.amount - a.amount)[0]
    : null;

  const lowestMonth = filteredData.length
    ? [...filteredData].sort((a, b) => a.amount - b.amount)[0]
    : null;

  const latestAmount = filteredData.length
    ? filteredData[filteredData.length - 1].amount
    : 0;

  const previousAmount = filteredData.length > 1
    ? filteredData[filteredData.length - 2].amount
    : null;

  const growthPercentage =
    previousAmount !== null && previousAmount > 0
      ? ((latestAmount - previousAmount) / previousAmount) * 100
      : null;

  const formatCurrency = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  const resetFilters = () => {
    setFromMonth("");
    setToMonth("");
  };

  if (loading) {
    return (
      <div className="monthly-page">
        Loading monthly analytics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="monthly-page">
        <h1>Monthly Expense Analytics</h1>
        <p>{error}</p>
        <button onClick={fetchExpenses}>Try Again</button>
      </div>
    );
  }

  return (
    <div className="monthly-page">

      {/* HEADER */}
      <div className="monthly-header">
        <div>
          <h1>Monthly Expense Analytics</h1>
          <p>Track and compare your monthly spending patterns.</p>
        </div>

        <button onClick={fetchExpenses}>
          Refresh Analytics
        </button>
      </div>

      {/* DATE FILTERS */}
      <div className="monthly-filter-card">
        <div>
          <label htmlFor="fromMonth">From Month</label>
          <input
            id="fromMonth"
            type="month"
            value={fromMonth}
            onChange={(e) => setFromMonth(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="toMonth">To Month</label>
          <input
            id="toMonth"
            type="month"
            value={toMonth}
            onChange={(e) => setToMonth(e.target.value)}
            min={fromMonth || undefined}
          />
        </div>

        <button onClick={resetFilters}>
          Clear Filters
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="monthly-kpi-grid">

        <div className="monthly-kpi-card">
          <span>Total Spending</span>
          <h2>{formatCurrency(totalSpending)}</h2>
          <p>For the selected period</p>
        </div>

        <div className="monthly-kpi-card">
          <span>Average Monthly Spending</span>
          <h2>{formatCurrency(averageSpending)}</h2>
          <p>Average of recorded months</p>
        </div>

        <div className="monthly-kpi-card">
          <span>Highest Spending Month</span>
          <h2>{highestMonth?.month || "N/A"}</h2>
          <p>
            {highestMonth
              ? formatCurrency(highestMonth.amount)
              : "No data available"}
          </p>
        </div>

        <div className="monthly-kpi-card">
          <span>Lowest Spending Month</span>
          <h2>{lowestMonth?.month || "N/A"}</h2>
          <p>
            {lowestMonth
              ? formatCurrency(lowestMonth.amount)
              : "No data available"}
          </p>
        </div>

      </div>

      {filteredData.length === 0 ? (
        <div className="monthly-chart-card">
          <h2>No Monthly Data Available</h2>
          <p>
            Add expenses with valid dates or change your selected
            date range to view monthly analytics.
          </p>
        </div>
      ) : (
        <>
          {/* MONTHLY TREND */}
          <div className="monthly-chart-card">
            <h2>Monthly Spending Trend</h2>
            <p className="monthly-description">
              Observe how your expenses change over time.
            </p>

            <div className="monthly-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis
                    tickFormatter={(value) =>
                      `₹${(value / 1000).toFixed(0)}k`
                    }
                  />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      "Monthly Spending"
                    ]}
                  />
                  <Legend />

                  <Line
                    type="monotone"
                    dataKey="amount"
                    name="Monthly Spending"
                    stroke="#4f46e5"
                    strokeWidth={3}
                    dot={{ r: 5 }}
                    activeDot={{ r: 7 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* MONTHLY COMPARISON */}
          <div className="monthly-chart-card">
            <h2>Month-Wise Expense Comparison</h2>
            <p className="monthly-description">
              Compare the total expenses recorded in each month.
            </p>

            <div className="monthly-chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => [
                      formatCurrency(value),
                      "Expense"
                    ]}
                  />
                  <Bar
                    dataKey="amount"
                    name="Monthly Expense"
                    fill="#10b981"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* MONTHLY TABLE */}
          <div className="monthly-chart-card">
            <h2>Monthly Expense Details</h2>

            <div className="monthly-table-wrapper">
              <table className="monthly-table">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Total Spending</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredData.map((item) => (
                    <tr key={item.key}>
                      <td>{item.month}</td>
                      <td>{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* INSIGHTS */}
          <div className="monthly-insight-card">
            <h2>Monthly Spending Insights</h2>

            <p>
              Your average monthly spending for the selected period is{" "}
              <strong>{formatCurrency(averageSpending)}</strong>.
            </p>

            {highestMonth && (
              <p>
                Your highest spending month is{" "}
                <strong>{highestMonth.month}</strong>, with{" "}
                <strong>{formatCurrency(highestMonth.amount)}</strong>.
              </p>
            )}

            {lowestMonth && (
              <p>
                Your lowest spending month is{" "}
                <strong>{lowestMonth.month}</strong>, with{" "}
                <strong>{formatCurrency(lowestMonth.amount)}</strong>.
              </p>
            )}

            {growthPercentage !== null && (
              <p>
                Compared with the previous recorded month, your latest
                month's spending has{" "}
                <strong>
                  {growthPercentage > 0
                    ? `increased by ${growthPercentage.toFixed(1)}%`
                    : growthPercentage < 0
                    ? `decreased by ${Math.abs(growthPercentage).toFixed(1)}%`
                    : "remained unchanged"}
                </strong>.
              </p>
            )}

            {growthPercentage === null && (
              <p>
                Add expenses in at least two different months to
                calculate monthly spending growth.
              </p>
            )}
          </div>
        </>
      )}

    </div>
  );
}

export default MonthlyAnalytics;
