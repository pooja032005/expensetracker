
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Expenses.css";

const categories = [
  "Food",
  "Transport",
  "Shopping",
  "Education",
  "Entertainment",
  "Health",
  "Bills",
  "Travel",
  "Other",
];

const getToday = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const initialForm = {
  title: "",
  category: "Food",
  amount: "",
  description: "",
  date: getToday(),
};

function Expenses() {
  const navigate = useNavigate();

  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({
    total_expenses: 0,
    expense_count: 0,
    category_totals: {},
  });

  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  const loadExpenses = async () => {
    try {
      setError("");

      const [expenseResponse, summaryResponse] = await Promise.all([
        api.get("/expenses"),
        api.get("/expenses/summary"),
      ]);

      setExpenses(expenseResponse.data.expenses);
      setSummary(summaryResponse.data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/login");
      } else {
        setError("Unable to load expenses. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExpenses();
  }, []);

  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));

    setValidationErrors((previousErrors) => ({
      ...previousErrors,
      [name]: "",
    }));

    setMessage("");
    setError("");
  };

  // Validate expense form
  const validateForm = () => {
    const errors = {};

    // Title validation
    const title = form.title.trim();

    if (!title) {
      errors.title = "Expense title is required.";
    } else if (title.length < 3) {
      errors.title = "Title must contain at least 3 characters.";
    } else if (title.length > 100) {
      errors.title = "Title cannot exceed 100 characters.";
    }

    // Category validation
    if (!categories.includes(form.category)) {
      errors.category = "Please select a valid category.";
    }

    // Amount validation
    const amount = Number(form.amount);

    if (form.amount.trim() === "") {
      errors.amount = "Amount is required.";
    } else if (!Number.isFinite(amount) || amount <= 0) {
      errors.amount = "Amount must be greater than zero.";
    }

    // Date validation
    const today = getToday();

    if (!form.date) {
      errors.date = "Expense date is required.";
    } else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) {
      errors.date = "Please enter a valid date.";
    } else {
      const [year, month, day] = form.date.split("-").map(Number);
      const enteredDate = new Date(year, month - 1, day);

      if (
        enteredDate.getFullYear() !== year ||
        enteredDate.getMonth() !== month - 1 ||
        enteredDate.getDate() !== day
      ) {
        errors.date = "Please enter a valid calendar date.";
      } else if (form.date > today) {
        errors.date = "Future dates are not allowed.";
      }
    }

    // Description validation
    if (form.description.length > 200) {
      errors.description = "Description cannot exceed 200 characters.";
    }

    return errors;
  };

  // Submit expense
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    const errors = validateForm();
    setValidationErrors(errors);

    if (Object.keys(errors).length > 0) {
      setError("Please correct the errors before submitting.");
      return;
    }

    if (submitting) return;

    setSubmitting(true);

    const expenseData = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      amount: Number(form.amount),
    };

    try {
      if (editingId) {
        await api.put(`/expenses/${editingId}`, expenseData);
        setMessage("Expense updated successfully!");
      } else {
        await api.post("/expenses", expenseData);
        setMessage("Expense added successfully!");
      }

      setForm(initialForm);
      setEditingId(null);
      setValidationErrors({});

      await loadExpenses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to save expense."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Edit expense
  const handleEdit = (expense) => {
    setEditingId(expense._id);

    setForm({
      title: expense.title,
      category: expense.category,
      amount: String(expense.amount),
      description: expense.description || "",
      date: expense.date,
    });

    setValidationErrors({});
    setMessage("");
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete expense
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this expense?")) {
      return;
    }

    try {
      await api.delete(`/expenses/${id}`);
      setMessage("Expense deleted successfully!");
      setError("");
      await loadExpenses();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to delete expense."
      );
    }
  };

  // Cancel editing
  const handleCancel = () => {
    setEditingId(null);
    setForm(initialForm);
    setValidationErrors({});
    setMessage("");
    setError("");
  };

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Currency formatting
  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount || 0);

  return (
    <div className="expense-page">
      <header className="expense-header">
        <div>
          <h1>AI Expense Tracker</h1>
          <p>Manage and monitor your daily expenses.</p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="expense-main">
        <section className="expense-heading">
          <div>
            <h2>Expense Dashboard</h2>
            <p>Track where your money goes.</p>
          </div>
        </section>

        <section className="expense-stats">
          <div className="stat-card">
            <span>Total Spending</span>
            <h2>{formatCurrency(summary.total_expenses)}</h2>
          </div>

          <div className="stat-card">
            <span>Total Transactions</span>
            <h2>{summary.expense_count}</h2>
          </div>

          <div className="stat-card">
            <span>Categories Used</span>
            <h2>
              {Object.keys(summary.category_totals || {}).length}
            </h2>
          </div>
        </section>

        <section className="expense-form-section">
          <h2>{editingId ? "Edit Expense" : "Add New Expense"}</h2>

          <form onSubmit={handleSubmit} className="expense-form" noValidate>
            <div className="form-group">
              <label>Expense Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Example: Grocery Shopping"
                maxLength={100}
                required
              />
              {validationErrors.title && (
                <small className="error-message">
                  {validationErrors.title}
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Category</label>
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                required
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
              {validationErrors.category && (
                <small className="error-message">
                  {validationErrors.category}
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Amount (₹)</label>
              <input
                type="number"
                name="amount"
                value={form.amount}
                onChange={handleChange}
                placeholder="Enter amount"
                min="0.01"
                step="0.01"
                required
              />
              {validationErrors.amount && (
                <small className="error-message">
                  {validationErrors.amount}
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                name="date"
                value={form.date}
                onChange={handleChange}
                max={getToday()}
                required
              />
              {validationErrors.date && (
                <small className="error-message">
                  {validationErrors.date}
                </small>
              )}
            </div>

            <div className="form-group full-width">
              <label>Description</label>
              <input
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Optional description"
                maxLength={200}
              />
              <small>
                {form.description.length}/200 characters
              </small>
              {validationErrors.description && (
                <small className="error-message">
                  {validationErrors.description}
                </small>
              )}
            </div>

            <div className="form-actions full-width">
              <button
                type="submit"
                className="primary-button"
                disabled={submitting}
              >
                {submitting
                  ? "Saving..."
                  : editingId
                  ? "Update Expense"
                  : "Add Expense"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={handleCancel}
                  disabled={submitting}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}
        </section>

        <section className="category-section">
          <h2>Category-wise Spending</h2>

          <div className="category-grid">
            {Object.entries(summary.category_totals || {}).map(
              ([category, amount]) => (
                <div className="category-card" key={category}>
                  <span>{category}</span>
                  <strong>{formatCurrency(amount)}</strong>
                </div>
              )
            )}

            {Object.keys(summary.category_totals || {}).length === 0 && (
              <p>No category spending available yet.</p>
            )}
          </div>
        </section>

        <section className="history-section">
          <h2>Expense History</h2>

          {loading ? (
            <p>Loading expenses...</p>
          ) : expenses.length === 0 ? (
            <p className="empty-message">
              No expenses found. Add your first expense above!
            </p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense._id}>
                      <td>{expense.title}</td>
                      <td>{expense.category}</td>
                      <td>{formatCurrency(expense.amount)}</td>
                      <td>{expense.date}</td>
                      <td>{expense.description || "-"}</td>
                      <td>
                        <div className="action-buttons">
                          <button
                            className="edit-button"
                            onClick={() => handleEdit(expense)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            onClick={() => handleDelete(expense._id)}
                          >
                            Delete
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
      </main>
    </div>
  );
}

export default Expenses;
