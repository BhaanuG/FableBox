import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SignInPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const { isSignedIn, signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  if (isSignedIn) return <Navigate to="/" replace/>;
  const submit = event => {
    event.preventDefault();
    signIn();
    navigate(location.state?.from?.pathname || '/', { replace: true });
  };

  return <main className="signin-page">
    <section className="signin-panel">
      <div className="brand signin-brand"><span className="brand-mark">B</span><span>Bingeo</span></div>
      <div className="eyebrow">WELCOME BACK</div>
      <h1>Sign in</h1>
      <p className="signin-description">Continue to your collection.</p>
      <form className="signin-form" onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required/></label>
        <label>Password<span className="password-input"><input type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <button className="button button-light signin-submit" type="submit">Sign in</button>
      </form>
      {message&&<p className="signin-note" role="status">{message}</p>}
      <p className="signin-local-note">Demo sign-in: any valid email and password will open this local preview. No account service is connected.</p>
    </section>
  </main>;
}
