import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { findMovie } from '../data/movies';

export default function SignInPage() {
  const [showPassword, setShowPassword] = useState(false);
  const { isSignedIn, signIn } = useAuth();
  const navigate = useNavigate();
  const feature = findMovie('dune-part-two');
  if (isSignedIn) return <Navigate to="/Home" replace/>;
  const submit = event => {
    event.preventDefault();
    signIn();
    navigate('/Home', { replace: true });
  };

  return <main className="signin-page" style={{'--signin-image':`url(${feature.backdrop})`}}>
    <section className="signin-art" aria-label={`${feature.title} featured film`}>
      <div className="signin-art-copy">
        <div className="eyebrow"><span className="eyebrow-line"/>Featured Film</div>
        <h2>{feature.title}</h2>
        <p>{feature.description}</p>
        <div className="hero-meta"><span>{feature.releaseYear}</span><span>{feature.duration}</span><span>{feature.genres.join(' · ')}</span></div>
      </div>
    </section>
    <section className="signin-panel">
      <div className="brand signin-brand"><span className="brand-mark">B</span><span>Bingeo</span></div>
      <div className="eyebrow">Your Collection</div>
      <h1>Sign In</h1>
      <p className="signin-description">Continue To Your Collection</p>
      <form className="signin-form" onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="email" placeholder="you@example.com" required/></label>
        <label>Password<span className="password-input"><input type={showPassword?'text':'password'} autoComplete="current-password" placeholder="Enter your password" required/><button type="button" aria-label={showPassword?'Hide password':'Show password'} onClick={()=>setShowPassword(value=>!value)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></span></label>
        <button className="button button-light signin-submit" type="submit">Sign in</button>
      </form>
    </section>
  </main>;
}
