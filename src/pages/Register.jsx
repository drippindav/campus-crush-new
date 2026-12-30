import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useNavigate, Link } from 'react-router-dom';
import AuthLayout from '../components/AuthLayout';

export default function Register() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Standard Supabase Signup
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    // If email confirmation is off, this will log you in instantly
    if (data.session) {
        navigate('/profile-setup');
    } else {
      // If email confirmation is on, try to sign in anyway
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError("Account created! Please check your email to confirm, or log in manually.");
      } else {
         navigate('/profile-setup');
      }
    }
    setLoading(false);
  };

  return (
    <AuthLayout>
      <div className="auth-card">
        <div className="eyebrow auth-eyebrow">CAMPUS CRUSH</div>
        <h1>Create your account</h1>
        <p>Join Campus Crush.</p>
        <p className="onboarding-note">For LASU students aged 18 and over. Campus review is required before discovery.</p>
        
        {error && <div className="error-message" role="alert">{error}</div>}

        <form onSubmit={handleRegister} className="auth-form">
          <div className="input-group">
            <label htmlFor="email">Email</label>
            <input 
              id="email" autoComplete="email" type="email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              required 
              placeholder="you@example.com"
            />
          </div>
          <div className="input-group">
            <label htmlFor="password">Password</label>
            <input 
              id="password" autoComplete="new-password" type="password" 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              required 
              placeholder="Min. 6 characters"
              minLength="6"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </div>
    </AuthLayout>
  );
}

