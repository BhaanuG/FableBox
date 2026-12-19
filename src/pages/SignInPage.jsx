import Eye from "lucide-react/icons/eye";
import EyeOff from "lucide-react/icons/eye-off";
import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Footer from "../components/navigation/Footer";
import { useAuth } from "../context/AuthContext";
import RouteLoader from "../components/common/RouteLoader";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SignInPage() {
  const { session, authLoading, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useDocumentTitle("Sign In | Fable Box");

  if (authLoading) return <RouteLoader />;
  if (session) return <Navigate to={session.role === "admin" ? "/Admin/Content" : "/Home"} replace />;

  const submit = async (event) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    const result = await signIn(email, password);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    navigate(location.state?.from || (result.user.role === "admin" ? "/Admin/Content" : "/Home"), { replace: true });
  };

  return (
    <div className="signin-layout">
      <main className="signin-page">
        <section className="signin-panel">
          <img className="signin-wordmark" src="/fable-box-wordmark.svg" alt="Fable Box" width="600" height="150" />
          <div className="signin-copy">
            <h1>Sign In</h1>
            <p>Welcome back. Sign in to continue watching.</p>
          </div>
          <form onSubmit={submit} className="signin-form">
            <label>
              Email
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <span className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
            {error && <p className="signin-error">{error}</p>}
            <button className="signin-submit" type="submit" disabled={pending}>
              {pending ? "Signing In..." : "Sign In"}
            </button>
          </form>
        </section>
      </main>
      <Footer />
    </div>
  );
}
