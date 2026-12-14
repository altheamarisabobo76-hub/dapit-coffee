import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Coffee, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import Brand from "../components/Brand.jsx";
import Spinner, { LoadingScreen } from "../components/Spinner.jsx";
import { roleHome, useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getErrorMessage } from "../api/client.js";

const DEMO = [
  { label: "Customer", email: "customer@example.com", password: "Customer@123" },
  { label: "Staff", email: "staff@dapitcoffee.com", password: "Staff@123" },
  { label: "Admin", email: "admin@dapitcoffee.com", password: "Admin@123" },
  { label: "System admin", email: "sysadmin@dapitcoffee.com", password: "SysAdmin@123" },
];

export default function Login() {
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get("redirect") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <LoadingScreen label="Checking your session..." />;
  if (user) {
    const target = user.role === "CUSTOMER" && redirect ? redirect : roleHome(user.role);
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const auth = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${auth.user.fullName.split(" ")[0]}!`);
      const target = auth.user.role === "CUSTOMER" && redirect ? redirect : roleHome(auth.user.role);
      navigate(target, { replace: true });
    } catch (err) {
      const message = getErrorMessage(err, "Unable to sign in. Please check your email and password.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setEmail(account.email);
    setPassword(account.password);
    setError("");
  };

  return (
    <div className="auth-page">
      <aside className="auth-art">
        <Brand to="/" />
        <div>
          <span className="eyebrow" style={{ color: "var(--caramel-soft)" }}>
            Welcome back
          </span>
          <h2>
            Good coffee is
            <br />
            better when it is
            <br />
            <em style={{ color: "var(--caramel-soft)" }}>waiting for you.</em>
          </h2>
          <p>
            Sign in to track your orders, submit GCash payments, and skip the queue at the counter. Your cart
            is kept exactly as you left it.
          </p>
          <div style={{ display: "flex", gap: 22, marginTop: 28, flexWrap: "wrap" }}>
            <span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
              <Coffee size={16} /> Freshly made
            </span>
            <span style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13 }}>
              <ShieldCheck size={16} /> Verified payments
            </span>
          </div>
        </div>
        <p className="auth-art__quote">
          “The Spanish latte is the reason I stopped going anywhere else. Ordering ahead makes it even
          better.”
          <br />
          <span style={{ display: "block", marginTop: 8, color: "var(--caramel)" }}>— A regular from Poblacion</span>
        </p>
      </aside>

      <div className="auth-form-wrap">
        <div className="auth-card">
          <span className="eyebrow">Sign in</span>
          <h1>Welcome back</h1>
          <p>Use your Dapit Coffee account to continue.</p>

          <form className="stack" onSubmit={handleSubmit}>
            <div className="field">
              <label className="label" htmlFor="login-email">
                Email address
              </label>
              <div className="input-group">
                <Mail size={16} />
                <input
                  id="login-email"
                  type="email"
                  className="input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </div>

            <div className="field">
              <label className="label" htmlFor="login-password">
                Password
              </label>
              <div className="input-group">
                <Lock size={16} />
                <input
                  id="login-password"
                  type={show ? "text" : "password"}
                  className="input"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Your password"
                  autoComplete="current-password"
                  required
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ position: "absolute", right: 2, top: "50%", transform: "translateY(-50%)" }}
                  onClick={() => setShow((current) => !current)}
                  aria-label={show ? "Hide password" : "Show password"}
                >
                  {show ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && <p className="error-text">{error}</p>}

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
              {submitting ? <Spinner /> : <ArrowRight size={17} />}
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">
            New to Dapit Coffee? <Link to={redirect ? `/register?redirect=${encodeURIComponent(redirect)}` : "/register"}>Create an account</Link>
          </p>

          <div className="demo-box">
            <strong>Demo accounts — click to fill</strong>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              {DEMO.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="btn btn--outline btn--sm"
                  onClick={() => fillDemo(account)}
                >
                  {account.label}
                </button>
              ))}
            </div>
            <div style={{ marginTop: 8 }}>
              <code>customer@example.com</code> / <code>Customer@123</code> · staff and admin accounts use{" "}
              <code>Staff@123</code>, <code>Admin@123</code>, <code>SysAdmin@123</code>.
            </div>
          </div>

          <p className="auth-switch" style={{ marginTop: 14 }}>
            <Link to="/menu">Continue browsing as a guest</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
