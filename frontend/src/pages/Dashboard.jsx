
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import { Lightbulb } from "lucide-react";
import {
  Wallet,
  TrendingUp,
  Receipt,
  Brain,
  LogOut,
  PlusCircle,
  BarChart3,
  CalendarDays,
  Target,
  FileText
} from "lucide-react";
import api from "../services/api";
import "./Dashboard.css";

const COLORS = [
  "#6366f1",
  "#06b6d4",
  "#f59e0b",
  "#10b981",
  "#ec4899",
  "#8b5cf6",
  "#f97316"
];

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    total_expenses: 0,
    expense_count: 0,
    category_totals: {}
  });
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const now = new Date();
  const currentMonth =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

  const money = (value) =>
    Number(value || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0
    });

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        // First verify the user's login session.
        const profileResponse = await api.get("/auth/me");
        setUser(profileResponse.data.user);

        // Fetch dashboard information.
        const results = await Promise.allSettled([
          api.get("/expenses"),
          api.get("/expenses/summary"),
          api.get("/expenses/predict")
        ]);

        if (results[0].status === "fulfilled") {
          setExpenses(results[0].value.data.expenses || []);
        }

        if (results[1].status === "fulfilled") {
          setSummary(results[1].value.data);
        }

        if (results[2].status === "fulfilled") {
          setPrediction(results[2].value.data);
        }
      } catch (err) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setError("Your session has expired. Please log in again.");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Calculate spending for the current calendar month.
  const monthlyExpenses = expenses.filter((expense) => {
    const expenseDate = String(expense.date || "");
    return expenseDate.startsWith(currentMonth);
  });

  const monthlyTotal = monthlyExpenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  // Convert category totals into chart data.
  const categoryData = Object.entries(
    summary.category_totals || {}
  ).map(([name, amount]) => ({
    name,
    value: Number(amount || 0)
  }));

  // Show the latest five transactions.
  const recentExpenses = [...expenses]
    .sort((a, b) => {
      const dateA = new Date(a.date || a.created_at || 0);
      const dateB = new Date(b.date || b.created_at || 0);
      return dateB - dateA;
    })
    .slice(0, 5);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <h2>Loading your dashboard...</h2>
      </div>
    );
  }

  if (error) {
    return <div className="dashboard-loading">{error}</div>;
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <h1>AI Expense Tracker</h1>
          <p>Manage your money. Understand your spending. Plan smarter.</p>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={17} />
          Logout
        </button>
      </header>

      <section className="welcome-section">
        <div>
          <h2>Welcome, {user?.name || "User"}!</h2>
          <p>{user?.email}</p>
          <span>Your financial overview at a glance.</span>
        </div>

        <div className="welcome-icon">
          <Wallet size={42} />
        </div>
      </section>

      <section className="dashboard-stats">
        <div className="stat-card">
          <div className="stat-icon purple">
            <Wallet />
          </div>
          <p>Total Expenses</p>
          <h2>{money(summary.total_expenses)}</h2>
          <span>All recorded transactions</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <CalendarDays />
          </div>
          <p>This Month's Spending</p>
          <h2>{money(monthlyTotal)}</h2>
          <span>{now.toLocaleString("en-IN", { month: "long" })} {now.getFullYear()}</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <Receipt />
          </div>
          <p>Total Transactions</p>
          <h2>{summary.expense_count ?? expenses.length}</h2>
          <span>Recorded expenses</span>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <Brain />
          </div>
          <p>Predicted Next Expense</p>
          <h2>
            {prediction?.predicted_expense != null
              ? money(prediction.predicted_expense)
              : "Not available"}
          </h2>
          <span>
            {prediction?.predicted_month_label || "AI prediction"}
          </span>
        </div>
      </section>

      <section className="dashboard-content-grid">
        <div className="dashboard-panel category-panel">
          <div className="panel-heading">
            <div>
              <h3>Category-Wise Spending</h3>
              <p>Breakdown of your recorded expenses</p>
            </div>
            <BarChart3 />
          </div>

          {categoryData.length > 0 ? (
            <>
              <div className="category-chart">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={90}
                      label
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => money(value)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="category-legend">
                {categoryData.map((item, index) => (
                  <div className="legend-item" key={item.name}>
                    <span
                      className="legend-dot"
                      style={{
                        backgroundColor: COLORS[index % COLORS.length]
                      }}
                    />
                    <span>{item.name}</span>
                    <strong>{money(item.value)}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="empty-message">
              No category spending data available yet. Add an expense to see
              your chart.
            </p>
          )}

          <button
            className="text-link-btn"
            onClick={() => navigate("/category-analytics")}
          >
            View Category Analytics →
          </button>
        </div>

        <div className="dashboard-panel recent-panel">
          <div className="panel-heading">
            <div>
              <h3>Recent Transactions</h3>
              <p>Your latest recorded expenses</p>
            </div>
            <Receipt />
          </div>

          {recentExpenses.length > 0 ? (
            <div className="recent-list">
              {recentExpenses.map((expense) => (
                <div className="recent-item" key={expense._id}>
                  <div className="recent-item-icon">
                    <Wallet size={19} />
                  </div>

                  <div className="recent-item-details">
                    <strong>
                      {expense.title || expense.description || expense.category}
                    </strong>
                    <span>
                      {expense.category} • {expense.date || ""}
                    </span>
                  </div>

                  <strong className="recent-amount">
                    {money(expense.amount)}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-message">
              No transactions yet. Add your first expense.
            </p>
          )}

          <button
            className="text-link-btn"
            onClick={() => navigate("/expenses")}
          >
            View All Expenses →
          </button>
        </div>
      </section>

      <section className="prediction-banner">
        <div className="prediction-banner-icon">
          <Brain size={30} />
        </div>

        <div>
          <h3>AI-Powered Expense Prediction</h3>
          <p>
            Estimate future spending and make better financial decisions.
          </p>
          {prediction?.message && (
            <small>{prediction.message}</small>
          )}
        </div>

        <button onClick={() => navigate("/prediction")}>
          View Prediction
        </button>
      </section>

      <section className="quick-actions-section">
        <h3>Quick Access</h3>

        <div className="quick-actions-grid">
          <button onClick={() => navigate("/expenses")}>
            <PlusCircle />
            <span>Manage Expenses</span>
          </button>

          <button onClick={() => navigate("/prediction")}>
            <Brain />
            <span>AI Prediction</span>
          </button>

          <button onClick={() => navigate("/category-analytics")}>
            <BarChart3 />
            <span>Category Analytics</span>
          </button>

          <button onClick={() => navigate("/monthly-analytics")}>
            <TrendingUp />
            <span>Monthly Analytics</span>
          </button>

           <button onClick={() => navigate("/reports")}>
              <FileText />
              <span>Expense Reports</span>
            </button>

          <button onClick={() => navigate("/budget")}>
            <Target />
            <span>Budget Management</span>
          </button>

          <button onClick={() => navigate("/insights")}>
            <Lightbulb />
            <span>Advanced AI Insights</span>
          </button>

          
        </div>
      </section>

      <footer className="dashboard-footer">
        AI Expense Tracker © {now.getFullYear()} | Smart Financial Management
      </footer>
    </div>
  );
}

export default Dashboard;
