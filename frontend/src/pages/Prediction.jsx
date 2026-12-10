
import { useEffect, useState } from "react";
import api from "../services/api";
import "./Prediction.css";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell
} from "recharts";

function Prediction() {
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchPrediction = async () => {
    try {
      setLoading(true);
      const response = await api.get("/expenses/predict");
      setPrediction(response.data);
      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load prediction."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrediction();
  }, []);

  if (loading) {
    return <div className="analytics-page">Loading AI analytics...</div>;
  }

  if (error) {
    return (
      <div className="analytics-page">
        <h2>AI Expense Analytics</h2>
        <p>{error}</p>
        <button onClick={fetchPrediction}>Try Again</button>
      </div>
    );
  }

  const history = prediction.history_months || [];
  const predictedAmount = Number(prediction.predicted_expense);
  const latestAmount = Number(
    history[history.length - 1]?.amount || 0
  );

  const change = predictedAmount - latestAmount;

  const changePercentage = latestAmount > 0
    ? ((change / latestAmount) * 100).toFixed(1)
    : null;

  const chartData = [
    ...history.map((item) => ({
      month: item.label,
      amount: Number(item.amount),
      type: "Actual"
    })),
    {
      month: prediction.predicted_month_label,
      amount: predictedAmount,
      type: "Predicted"
    }
  ];

  const formatCurrency = (value) =>
    `₹${Number(value).toLocaleString("en-IN", {
      maximumFractionDigits: 2
    })}`;

  return (
    <div className="analytics-page">

      <div className="analytics-header">
        <div>
          <h1>AI Expense Analytics</h1>
          <p>Understand your spending and forecast future expenses.</p>
        </div>

        <button onClick={fetchPrediction}>
          Refresh Analysis
        </button>
      </div>

      {/* KPI CARDS */}
      <div className="analytics-grid">

        <div className="analytics-card prediction-highlight">
          <span>Predicted Expense</span>
          <h2>{formatCurrency(predictedAmount)}</h2>
          <p>{prediction.predicted_month_label}</p>
        </div>

        <div className="analytics-card">
          <span>Latest Monthly Spending</span>
          <h2>{formatCurrency(latestAmount)}</h2>
          <p>{history[history.length - 1]?.label || "Latest month"}</p>
        </div>

        <div className="analytics-card">
          <span>Predicted Change</span>
          <h2 className={change > 0 ? "increase" : "decrease"}>
            {change > 0 ? "+" : ""}
            {formatCurrency(change)}
          </h2>
          <p>
            {changePercentage === null
              ? "No previous spending baseline"
              : `${changePercentage}% compared with latest month`}
          </p>
        </div>

      </div>

      {/* BAR CHART */}
      <div className="chart-card">
        <h2>Actual vs Predicted Expenses</h2>

        <p className="chart-description">
          Compare your previous monthly expenses with the AI forecast.
        </p>

        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `₹${value / 1000}k`} />

              <Tooltip
                formatter={(value) => [
                  formatCurrency(value),
                  "Expense"
                ]}
              />

              <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={
                      entry.type === "Predicted"
                        ? "#8b5cf6"
                        : "#16a34a"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-legend">
          <span><i className="actual-dot"></i> Actual spending</span>
          <span><i className="predicted-dot"></i> AI prediction</span>
        </div>
      </div>

      {/* MONTHLY HISTORY */}
      <div className="chart-card">
        <h2>Monthly Spending History</h2>

        <div className="history-list">
          {history.map((item, index) => (
            <div className="history-row" key={index}>
              <span>{item.label}</span>
              <strong>{formatCurrency(item.amount)}</strong>
            </div>
          ))}
        </div>
      </div>

      {/* AI INSIGHTS */}
      <div className="insight-card">
        <h2>AI Spending Insight</h2>

        {change > 0 ? (
          <p>
            Your predicted spending is higher than your latest
            monthly spending. Consider reviewing your expenses
            and planning your budget.
          </p>
        ) : (
          <p>
            Your predicted spending is not higher than your latest
            monthly spending. Continue monitoring your expenses
            and maintaining your budget.
          </p>
        )}

        <h3>Suggested Monthly Budget</h3>

        <h2>{formatCurrency(predictedAmount * 1.1)}</h2>

        <p>
          Suggested as a planning target with a 10% buffer above
          the predicted amount. This is a recommendation, not a
          guaranteed spending limit.
        </p>
      </div>

      <p className="model-disclaimer">
        Model: Random Forest Regressor. This estimate uses a model
        trained on demonstration data and is not yet personalized
        to your spending behavior.
      </p>

    </div>
  );
}

export default Prediction;
