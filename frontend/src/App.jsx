
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Expenses from "./pages/Expenses";
import Prediction from "./pages/Prediction";
import CategoryAnalytics from "./pages/CategoryAnalytics";
import MonthlyAnalytics from "./pages/MonthlyAnalytics";
import Budget from "./pages/Budget";
import Reports from "./pages/Reports";
import Insights from "./pages/Insights";

function ProtectedRoute({ children }) {
  const token = localStorage.getItem("token");

  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/register" replace />} />

        <Route path="/register" element={<Register />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/expenses"
          element={
            <ProtectedRoute>
              <Expenses />
            </ProtectedRoute>
          }
        />

        <Route
          path="/prediction"
          element={
            <ProtectedRoute>
              <Prediction />
            </ProtectedRoute>
          }
        />
        <Route
            path="/category-analytics"
            element={
              <ProtectedRoute>
                <CategoryAnalytics />
              </ProtectedRoute>
             }
        />  
        <Route
          path="/monthly-analytics"
          element={
            <ProtectedRoute>
              <MonthlyAnalytics />
            </ProtectedRoute>
          }
        />

        <Route
          path="/budget"
          element={
            <ProtectedRoute>
              <Budget />
           </ProtectedRoute>
                }
           />

           <Route
              path="/reports"
              element={
                <ProtectedRoute>
                  <Reports />
                </ProtectedRoute>
              }
            />

            <Route
                path="/insights"
                element={
                  <ProtectedRoute>
                    <Insights />
                  </ProtectedRoute>
                }
              />

      </Routes>
    </BrowserRouter>
   
  );
}

export default App;
