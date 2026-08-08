import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Signup = ({ onLogin }) => {
  const navigate = useNavigate();
  const [isLoginMode, setIsLoginMode] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Password Validation Rules
  const hasMinLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isPasswordValid = hasMinLength && hasUpper && hasLower && hasNumber && hasSpecial;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter all required fields.');
      return;
    }
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/i;
    if (!emailRegex.test(email.trim())) {
      setError('Please enter a valid email address ending with .com (e.g. user@gmail.com).');
      return;
    }

    if (!isLoginMode && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    if (!isLoginMode && !isPasswordValid) {
      setError('Password does not meet the security criteria listed below.');
      return;
    }

    const userData = {
      name: isLoginMode ? (email.split('@')[0] || 'Traveler') : name.trim(),
      email: email.trim()
    };

    localStorage.setItem('user', JSON.stringify(userData));
    if (onLogin) onLogin(userData);
    navigate('/');
  };

  return (
    <div style={{ maxWidth: '480px', margin: '40px auto' }}>
      <div className="card" style={{ padding: '40px' }}>
        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>✈️</div>
          <h1 style={{ fontSize: '2rem', marginBottom: '8px' }}>
            {isLoginMode ? 'Welcome Back' : 'Create Your Account'}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
            {isLoginMode
              ? 'Log in to access your saved travel itineraries'
              : 'Sign up to start planning personalized AI travel itineraries'}
          </p>
        </div>

        {error && (
          <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '24px', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {!isLoginMode && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Alex Johnson"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required={!isLoginMode}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ paddingRight: '44px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1.1rem',
                  opacity: 0.7
                }}
              >
                {showPassword ? '👁️' : '🙈'}
              </button>
            </div>
          </div>

          {/* Password Validation Criteria Checklist (Show when signing up) */}
          {!isLoginMode && password.length > 0 && (
            <div style={{ backgroundColor: '#fafbfd', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: '14px', fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 600, marginBottom: '8px', color: 'var(--text-main)' }}>
                Password Security Criteria:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ color: hasMinLength ? '#166534' : '#991b1b' }}>
                  {hasMinLength ? '✓' : '✗'} At least 8 characters long
                </span>
                <span style={{ color: hasUpper ? '#166534' : '#991b1b' }}>
                  {hasUpper ? '✓' : '✗'} At least one uppercase letter (A-Z)
                </span>
                <span style={{ color: hasLower ? '#166534' : '#991b1b' }}>
                  {hasLower ? '✓' : '✗'} At least one lowercase letter (a-z)
                </span>
                <span style={{ color: hasNumber ? '#166534' : '#991b1b' }}>
                  {hasNumber ? '✓' : '✗'} At least one number (0-9)
                </span>
                <span style={{ color: hasSpecial ? '#166534' : '#991b1b' }}>
                  {hasSpecial ? '✓' : '✗'} At least one special character (!@#$%^&*)
                </span>
              </div>
            </div>
          )}

          <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: '1rem', marginTop: '8px' }}>
            {isLoginMode ? 'Log In' : 'Sign Up & Continue 🚀'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '28px', paddingTop: '20px', borderTop: '1px solid var(--border)', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {isLoginMode ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setIsLoginMode(!isLoginMode);
              setError('');
            }}
            style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}
          >
            {isLoginMode ? 'Sign Up' : 'Log In'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Signup;
