
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileSpreadsheet, FileText, ArrowLeft } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import api from "../services/api";
import "./Reports.css";

function getLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Reports() {
  const navigate = useNavigate();

  const today = getLocalDate(new Date());
  const firstDay = `${today.slice(0, 7)}-01`;

  const [expenses, setExpenses] = useState([]);
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(today);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const money = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2
    });

  useEffect(() => {
    const fetchExpenses = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/expenses");
        setExpenses(response.data.expenses || []);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          navigate("/login");
        } else {
          setError(
            err.response?.data?.message || "Unable to load expense records."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    fetchExpenses();
  }, [navigate]);

  // Filter expenses using the selected date range.
  const filteredExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const date = String(expense.date || "").slice(0, 10);

      if (!date) return false;
      if (startDate && date < startDate) return false;
      if (endDate && date > endDate) return false;

      return true;
    });
  }, [expenses, startDate, endDate]);

  const totalSpending = filteredExpenses.reduce(
    (total, expense) => total + Number(expense.amount || 0),
    0
  );

  const categoryReport = useMemo(() => {
    const totals = {};

    filteredExpenses.forEach((expense) => {
      const category = expense.category || "Other";
      totals[category] =
        (totals[category] || 0) + Number(expense.amount || 0);
    });

    return Object.entries(totals)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses]);

  const monthlyReport = useMemo(() => {
    const totals = {};

    filteredExpenses.forEach((expense) => {
      const date = String(expense.date || "");
      const month = date.slice(0, 7);

      if (!month) return;

      totals[month] =
        (totals[month] || 0) + Number(expense.amount || 0);
    });

    return Object.entries(totals)
      .sort(([monthA], [monthB]) => monthA.localeCompare(monthB))
      .map(([month, amount]) => ({
        month,
        amount
      }));
  }, [filteredExpenses]);

  const exportCSV = () => {
    if (filteredExpenses.length === 0) {
      alert("There are no expenses to export for this date range.");
      return;
    }

    const headers = [
      "Date",
      "Title",
      "Category",
      "Amount (INR)",
      "Payment Method",
      "Description"
    ];

    const rows = filteredExpenses.map((expense) => [
      expense.date || "",
      expense.title || expense.description || expense.category || "",
      expense.category || "Other",
      Number(expense.amount || 0),
      expense.payment_method || "",
      expense.description || ""
    ]);

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSV).join(","),
      ...rows.map((row) => row.map(escapeCSV).join(","))
    ].join("\r\n");

    // UTF-8 BOM helps Excel display the CSV correctly.
    const blob = new Blob(["\uFEFF", csvContent], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `expense-report-${startDate || "all"}-to-${endDate || "all"}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    if (filteredExpenses.length === 0) {
      alert("There are no expenses to export for this date range.");
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("AI Expense Tracker", 14, 18);

    doc.setFontSize(14);
    doc.text("Expense Report", 14, 28);

    doc.setFontSize(10);
    doc.text(`Period: ${startDate || "All dates"} to ${endDate || "All dates"}`, 14, 37);
    doc.text(`Generated: ${today}`, 14, 43);

    doc.setFontSize(12);
    doc.text(`Total Spending: ${money(totalSpending)}`, 14, 55);
    doc.text(`Total Transactions: ${filteredExpenses.length}`, 14, 62);

    autoTable(doc, {
      startY: 70,
      head: [["Date", "Title", "Category", "Amount (INR)"]],
      body: filteredExpenses.map((expense) => [
        expense.date || "-",
        expense.title || expense.description || "-",
        expense.category || "Other",
        Number(expense.amount || 0).toFixed(2)
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [79, 70, 229] }
    });

    let nextY = doc.lastAutoTable.finalY + 12;

    if (nextY > 250) {
      doc.addPage();
      nextY = 20;
    }

    doc.setFontSize(13);
    doc.text("Category-Wise Summary", 14, nextY);

    autoTable(doc, {
      startY: nextY + 5,
      head: [["Category", "Total Spending (INR)"]],
      body: categoryReport.map((item) => [
        item.category,
        item.amount.toFixed(2)
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [16, 145, 110] }
    });

    nextY = doc.lastAutoTable.finalY + 12;

    if (nextY > 250) {
      doc.addPage();
      nextY = 20;
    }

    doc.setFontSize(13);
    doc.text("Monthly Spending Summary", 14, nextY);

    autoTable(doc, {
      startY: nextY + 5,
      head: [["Month", "Total Spending (INR)"]],
      body: monthlyReport.map((item) => [
        item.month,
        item.amount.toFixed(2)
      ]),
      styles: { fontSize: 9 },
      headStyles: { fillColor: [14, 116, 190] }
    });

    doc.save(`expense-report-${startDate || "all"}-to-${endDate || "all"}.pdf`);
  };

  if (loading) {
    return <div className="reports-loading">Loading expense report...</div>;
  }

  return (
    <div className="reports-page">
      <header className="reports-header">
        <div>
          <h1>Expense Reports</h1>
          <p>Analyze, download and manage your expense reports.</p>
        </div>

        <button className="back-btn" onClick={() => navigate("/dashboard")}>
          <ArrowLeft size={17} />
          Dashboard
        </button>
      </header>

      {error && <div className="reports-error">{error}</div>}

      <section className="report-filter-card">
        <h2>Filter Expense Records</h2>

        <div className="report-filter-fields">
          <div>
            <label>Start Date</label>
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div>
            <label>End Date</label>
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        <p className="filter-note">
          Showing {filteredExpenses.length} transaction(s) in the selected period.
        </p>
      </section>

      <section className="report-summary-grid">
        <div className="report-summary-card">
          <span>Total Spending</span>
          <h2>{money(totalSpending)}</h2>
        </div>

        <div className="report-summary-card">
          <span>Total Transactions</span>
          <h2>{filteredExpenses.length}</h2>
        </div>

        <div className="report-summary-card">
          <span>Categories</span>
          <h2>{categoryReport.length}</h2>
        </div>
      </section>

      <section className="export-section">
        <div>
          <h2>Download Your Reports</h2>
          <p>Export the filtered records into your preferred format.</p>
        </div>

        <div className="export-buttons">
          <button className="csv-btn" onClick={exportCSV}>
            <FileSpreadsheet size={18} />
            Export CSV
            <Download size={16} />
          </button>

          <button className="pdf-btn" onClick={exportPDF}>
            <FileText size={18} />
            Export PDF
            <Download size={16} />
          </button>
        </div>
      </section>

      <section className="report-table-card">
        <h2>Category-Wise Report</h2>

        {categoryReport.length > 0 ? (
          <div className="report-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Total Spending</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {categoryReport.map((item) => (
                  <tr key={item.category}>
                    <td>{item.category}</td>
                    <td>{money(item.amount)}</td>
                    <td>
                      {totalSpending > 0
                        ? ((item.amount / totalSpending) * 100).toFixed(1)
                        : "0.0"}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="report-empty">No category records for this period.</p>
        )}
      </section>

      <section className="report-table-card">
        <h2>Monthly Spending Report</h2>

        {monthlyReport.length > 0 ? (
          <div className="report-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Total Spending</th>
                </tr>
              </thead>
              <tbody>
                {monthlyReport.map((item) => (
                  <tr key={item.month}>
                    <td>{item.month}</td>
                    <td>{money(item.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="report-empty">No monthly records for this period.</p>
        )}
      </section>

      <section className="report-table-card">
        <h2>Expense Transactions</h2>

        {filteredExpenses.length > 0 ? (
          <div className="report-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((expense) => (
                  <tr key={expense._id}>
                    <td>{expense.date || "-"}</td>
                    <td>
                      {expense.title || expense.description || "-"}
                    </td>
                    <td>{expense.category || "Other"}</td>
                    <td>{money(expense.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="report-empty">
            No expenses found in the selected date range.
          </p>
        )}
      </section>
    </div>
  );
}

export default Reports;
