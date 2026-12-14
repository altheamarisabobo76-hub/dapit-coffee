import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Coffee, Eye, EyeOff, Lock, Mail, MapPin, Phone, User } from "lucide-react";
import Brand from "../components/Brand.jsx";
import Spinner, { LoadingScreen } from "../components/Spinner.jsx";
import { roleHome, useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../api/client.js";

export default function Register() {
  const { user, loading, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "";
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    confirm: "",
  });
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <LoadingScreen label="Checking your session..." />;
  if (user) {
    const target = user.role === "CUSTOMER" && redirect ? redirect : roleHome(user.role);
    return <Navigate to={target} replace />;
  }

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (form.fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const auth = await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        address: form.address.trim() || undefined,
      });
      toast.success(`Welcome to Dapit Coffee, ${auth.user.fullName.split(" ")[0]}!`);
      navigate(redirect || "/menu", { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, "Unable to create your account.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-art">
        <Brand to="/" />
        <div>
          <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
            Join the corner
          </span>
          <h2>
            Your next
            <br />
            favourite cup is
            <br />
            <em style={{ color: "var(--caramel-soft)" }}>one click away.</em>
          </h2>
          <p>
            Create a free account to order ahead, pay with GCash, and keep every receipt in one place. Guests
            can browse and build a cart — signing in only takes a moment.
          </p>
          <div style={{ display: "flex", gap: 22, marginTop: 28, flexWrap: "wrap" }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
              <Coffee size={16} /> Order ahead
            </span>
            <span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
              <Lock size={16} /> Secure checkout
            </span>
          </div>
        </div>
        <p className="auth-art__quote">
          “Create the account, build the cart, pay with GCash — then just walk in and say your name. That is the
          whole ritual.”
          <br />
          <span style={{ display: "block", marginTop: 8, color: "var(--caramel)" }}>— The Dapit Coffee team</span>
        </p>
      </aside>

      <div className="auth-form-wrap">
        <div className="auth-card">
          <span className="eyebrow">Create account</span>
          <h1>Join Dapit Coffee</h1>
          <p>It only takes a minute. Your cart stays with you through sign-up.</p>

          <form className="stack" onSubmit={handleSubmit}>
            <div className="field">
              <label className="label" htmlFor="register-name">
                Full name
              </label>
              <div className="input-group">
                <User size={16} />
                <input
                  id="register-name"
                  className="input"
                  value={form.fullName}
                  onChange={(event) => update("fullName", event.target.value)}
                  placeholder="Juan Dela Cruz"
                  autoComplete="name"
                  maxLength={120}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="register-email">
                Email address
              </label>
              <div className="input-group">
                <Mail size={16} />
                <input
                  id="register-email"
                  type="email"
                  className="input"
                  value={form.email}
                  onChange={(event) => update("email", event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  maxLength={150}
                  required
                />
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="register-phone">
                  Mobile number
                </label>
                <div className="input-group">
                  <Phone size={16} />
                  <input
                    id="register-phone"
                    className="input"
                    value={form.phone}
                    onChange={(event) => update("phone", event.target.value)}
                    placeholder="09xx xxx xxxx"
                    autoComplete="tel"
                    maxLength={30}
                  />
                </div>
              </div>
              <div className="field">
                <label className="label" htmlFor="register-address">
                  Address
                </label>
                <div className="input-group">
                  <MapPin size={16} />
                  <input
                    id="register-address"
                    className="input"
                    value={form.address}
                    onChange={(event) => update("address", event.target.value)}
                    placeholder="Barangay, city"
                    autoComplete="street-address"
                    maxLength={255}
                  />
                </div>
              </div>
            </div>

            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="register-password">
                  Password
                </label>
                <div className="input-group">
                  <Lock size={16} />
                  <input
                    id="register-password"
                    type={show ? "text" : "password"}
                    className="input"
                    value={form.password}
                    onChange={(event) => update("password", event.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                    minLength={6}
                    maxLength={72}
                    required
                  />
                </div>
              </div>
              <div className="field">
                <label className="label" htmlFor="register-confirm">
                  Confirm password
                </label>
                <div className="input-group">
                  <Lock size={16} />
                  <input
                    id="register-confirm"
                    type={show ? "text" : "password"}
                    className="input"
                    value={form.confirm}
                    onChange={(event) => update("confirm", event.target.value)}
                    placeholder="Repeat your password"
                    autoComplete="new-password"
                    required
                  />
                </div>
              </div>
            </div>

            <label className="help" style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={show} onChange={(event) => setShow(event.target.checked)} />
              Show passwords
            </label>

            {error && <p className="error-text">{error}</p>}

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
              {submitting ? <Spinner /> : <ArrowRight size={17} />}
              {submitting ? "Creating account..." : "Create my account"}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{" "}
            <Link to={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}>Sign in</Link>
          </p>
          <p className="auth-switch" style={{ marginTop: 8 }}>
            <Link to="/menu">Continue browsing as a guest</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
