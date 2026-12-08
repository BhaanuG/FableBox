import Eye from "lucide-react/icons/eye";
import EyeOff from "lucide-react/icons/eye-off";
import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Brand from "../components/common/Brand";
import Footer from "../components/navigation/Footer";
import { useAuth } from "../context/AuthContext";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export default function SignInPage() {
  const { session, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useDocumentTitle("Sign In | Bingeo");

  if (session) return <Navigate to="/Home" replace />;

  const submit = (event) => {
    event.preventDefault();
    if (!signIn(email, password)) {
      setError("Enter your email and a password with at least 4 characters.");
      return;
    }
    navigate(location.state?.from || "/Home", { replace: true });
  };

  return (
    <div className="signin-layout">
      <main className="signin-page">
        <section className="signin-panel">
          <Brand />
          <div className="signin-copy">
            <h1>Sign In</h1>
          </div>
          <form onSubmit={submit} className="signin-form">
            <label>
              Email
              <input
                type="email"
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
            <button className="signin-submit" type="submit">
              Sign In
            </button>
          </form>
        </section>
      </main>
      <Footer />
    </div>
  );
}
