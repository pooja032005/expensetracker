
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { Eye, EyeOff } from "lucide-react";


function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;
  const namePattern = /^[A-Za-z]+(?: [A-Za-z]+)*$/;
  const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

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

    const cleanName = form.name.trim();
    const cleanEmail = form.email.trim();

    if (!cleanName) {
      newErrors.name = "Please enter your full name.";
    } else if (!namePattern.test(cleanName)) {
      newErrors.name = "Name must contain only letters and spaces. Numbers are not allowed.";
    }

    if (!cleanEmail) {
      newErrors.email = "Please enter your email address.";
    } else if (!emailPattern.test(cleanEmail)) {
      newErrors.email = "Please enter a valid email address.";
    }

    if (!form.password) {
      newErrors.password = "Please enter a password.";
    } else if (!passwordPattern.test(form.password)) {
      newErrors.password =
        "Use at least 8 characters, including uppercase, lowercase and a number.";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password.";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const registrationData = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
      };

      const response = await api.post("/auth/register", registrationData);

      setSuccess(true);
      setMessage(response.data.message || "Account created successfully!");

      setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (error) {
      setSuccess(false);
      setMessage(
        error.response?.data?.message || "Registration failed. Please try again."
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
          <span className="welcome-tag">SMART MONEY MANAGEMENT</span>
          <h2>Take control of your money.</h2>
          <p>
            Track your expenses, understand your spending habits and plan
            a smarter financial future.
          </p>

          <div className="welcome-features">
            <div>✓ Track daily expenses</div>
            <div>✓ Get intelligent spending insights</div>
            <div>✓ Plan your monthly budget</div>
          </div>
        </div>

        <div className="decoration-circle circle-one"></div>
        <div className="decoration-circle circle-two"></div>
      </div>

      <div className="auth-form-section">
        <form className="auth-card" onSubmit={handleSubmit} noValidate>
          <div className="mobile-brand">
            <div className="brand-icon">₹</div>
            <span>SmartSpend</span>
          </div>

          <div className="form-heading">
            <span className="form-eyebrow">GET STARTED</span>
            <h1>Create your account</h1>
            <p>Enter your details to start managing your expenses.</p>
          </div>

          <div className="form-group">
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              name="name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              autoComplete="name"
              maxLength="60"
              aria-invalid={!!errors.name}
            />
            {errors.name && <small className="field-error">{errors.name}</small>}
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email Address</label>
            <input
              id="register-email"
              type="email"
              name="email"
              placeholder="example@gmail.com"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              aria-invalid={!!errors.email}
            />
            {errors.email && <small className="field-error">{errors.email}</small>}
          </div>

          <div className="form-group">
            <label htmlFor="register-password">Password</label>
            <div className="password-wrapper">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Create a strong password"
                value={form.password}
                onChange={handleChange}
                autoComplete="new-password"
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
            <small className="field-hint">
              Minimum 8 characters, with uppercase, lowercase and a number.
            </small>
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password">Confirm Password</label>
            <div className="password-wrapper">
              <input
                id="confirm-password"
                type={showConfirmPassword ? "text" : "password"}
                name="confirmPassword"
                placeholder="Re-enter your password"
                value={form.confirmPassword}
                onChange={handleChange}
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>
            {errors.confirmPassword && (
              <small className="field-error">{errors.confirmPassword}</small>
            )}
          </div>

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading ? "Creating Account..." : "Create Account"}
            {!loading && <span>→</span>}
          </button>

          {message && (
            <p className={success ? "message success-message" : "message"}>
              {message}
            </p>
          )}

          <p className="switch-link">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>

          <p className="auth-footer">Your smarter financial journey starts here.</p>
        </form>
      </div>
    </div>
  );
}

export default Register;
