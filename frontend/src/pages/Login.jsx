
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Eye, EyeOff } from "lucide-react";

function Login() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));

    setMessage("");
  };

  const validateForm = () => {
    const newErrors = {};

    if (!form.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!emailPattern.test(form.email.trim())) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Please enter your password.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const loginData = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      const response = await api.post("/auth/login", loginData);

      localStorage.setItem("token", response.data.access_token);
      localStorage.setItem("user", JSON.stringify(response.data.user));

      navigate("/dashboard");
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Invalid email or password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-decoration">
        <div className="auth-brand">
          <div className="brand-icon">₹</div>
          <span>SmartSpend</span>
        </div>

        <div className="auth-welcome">
          <span className="welcome-tag">WELCOME BACK</span>
          <h2>Your finances, all in one place.</h2>
          <p>
            Stay on top of your spending with smart expense tracking,
            monthly analytics and intelligent insights.
          </p>

          <div className="welcome-features">
            <div>✓ Monitor your expenses</div>
            <div>✓ Review your monthly budget</div>
            <div>✓ Make smarter financial decisions</div>
          </div>
        </div>

        <div className="decoration-circle circle-one"></div>
        <div className="decoration-circle circle-two"></div>
      </div>

      <div className="auth-form-section">
        <form className="auth-card login-card" onSubmit={handleSubmit} noValidate>
          <div className="mobile-brand">
            <div className="brand-icon">₹</div>
            <span>SmartSpend</span>
          </div>

          <div className="form-heading">
            <span className="form-eyebrow">YOUR FINANCES AWAIT</span>
            <h1>Welcome back!</h1>
            <p>Sign in to continue to your expense dashboard.</p>
          </div>

          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              aria-invalid={!!errors.email}
            />
            {errors.email && (
              <small className="field-error">{errors.email}</small>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="password-wrapper">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                autoComplete="current-password"
                aria-invalid={!!errors.password}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
            {errors.password && (
              <small className="field-error">{errors.password}</small>
            )}
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Signing In..." : "Sign In"}
            {!loading && <span>→</span>}
          </button>

          {message && <p className="message">{message}</p>}

          <p className="switch-link">
            Don't have an account? <Link to="/register">Create an account</Link>
          </p>

          <p className="auth-footer">Securely access your personal expense tracker.</p>
        </form>
      </div>
    </div>
  );
}

export default Login;
