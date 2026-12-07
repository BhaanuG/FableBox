import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';

export default function SignInPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const submit = event => {
    event.preventDefault();
    setMessage('Sign in will be available when account services are connected.');
  };

  return <main className="signin-page">
    <Link to="/movies" className="signin-back"><ArrowLeft size={17}/> Browse titles</Link>
    <section className="signin-panel">
      <Link to="/movies" className="brand signin-brand"><span className="brand-mark">B</span><span>Bingeo</span></Link>
      <div className="eyebrow">WELCOME BACK</div>
      <h1>Sign in</h1>
      <p className="signin-description">Continue to your collection.</p>
      <form className="signin-form" onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required/></label>
        <label>Password<span className="password-input"><input type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <button className="button button-light signin-submit" type="submit">Sign in</button>
      </form>
      {message&&<p className="signin-note" role="status">{message}</p>}
      <p className="signin-local-note">Your account experience is a frontend preview.</p>
    </section>
  </main>;
}
