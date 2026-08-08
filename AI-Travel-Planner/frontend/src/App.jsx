import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Signup from './pages/Signup';
import Home from './pages/Home';
import Planner from './pages/Planner';
import Result from './pages/Result';
import SavedTrips from './pages/SavedTrips';
import { checkHealth } from './services/tripService';
import './App.css';

function App() {
  const [serverOnline, setServerOnline] = useState(false);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // API Key Modal State
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [savedKeyMsg, setSavedKeyMsg] = useState('');

  useEffect(() => {
    let isMounted = true;
    const verifyBackend = async () => {
      try {
        const res = await checkHealth();
        if (isMounted) {
          const isOnline = res && (res.status === 'running' || res.status === 'OK' || res === 'running');
          setServerOnline(Boolean(isOnline));
        }
      } catch (err) {
        if (isMounted) setServerOnline(false);
      }
    };

    verifyBackend();
    const interval = setInterval(verifyBackend, 5000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
  };

  const handleSaveApiKey = (e) => {
    e.preventDefault();
    if (apiKeyInput.trim()) {
      localStorage.setItem('gemini_api_key', apiKeyInput.trim());
      setSavedKeyMsg('Gemini API Key saved successfully! 🎉');
    } else {
      localStorage.removeItem('gemini_api_key');
      setSavedKeyMsg('API Key cleared.');
    }
    setTimeout(() => {
      setSavedKeyMsg('');
      setShowApiKeyModal(false);
    }, 1500);
  };

  return (
    <Router>
      <div className="app-container">
        <header className="navbar">
          <div className="nav-content">
            <div className="brand">
              ✈️ AI Travel Planner
            </div>

            {user ? (
              <nav>
                <ul className="nav-menu">
                  <li>
                    <NavLink to="/planner" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                      Plan Trip
                    </NavLink>
                  </li>
                  <li>
                    <NavLink to="/saved" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                      Saved Trips
                    </NavLink>
                  </li>
                </ul>
              </nav>
            ) : null}

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="status-badge">
                <span className={`status-dot ${serverOnline ? 'online' : ''}`}></span>
                <span>{serverOnline ? 'Backend Ready' : 'Connecting...'}</span>
              </div>

              {user ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem' }}>
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => setShowApiKeyModal(true)}
                  >
                    🔑 {apiKeyInput ? 'API Key Saved' : 'Add Gemini Key'}
                  </button>
                  <span style={{ fontWeight: 500, color: 'var(--text-main)' }}>
                    👤 {user.name}
                  </span>
                  <button className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.8rem' }} onClick={handleLogout}>
                    Log Out
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="main-content">
          <Routes>
            <Route
              path="/signup"
              element={user ? <Navigate to="/planner" replace /> : <Signup onLogin={(u) => setUser(u)} />}
            />
            <Route
              path="/"
              element={user ? <Navigate to="/planner" replace /> : <Navigate to="/signup" replace />}
            />
            <Route
              path="/planner"
              element={user ? <Planner user={user} /> : <Navigate to="/signup" replace />}
            />
            <Route
              path="/result"
              element={user ? <Result user={user} /> : <Navigate to="/signup" replace />}
            />
            <Route
              path="/saved"
              element={user ? <SavedTrips user={user} /> : <Navigate to="/signup" replace />}
            />
            <Route path="*" element={<Navigate to={user ? '/planner' : '/signup'} replace />} />
          </Routes>
        </main>

        {/* GEMINI API KEY MODAL */}
        {showApiKeyModal && (
          <div className="modal-overlay" onClick={() => setShowApiKeyModal(false)}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h2 style={{ fontSize: '1.3rem' }}>🔑 Configure Google Gemini API Key</h2>
                <button onClick={() => setShowApiKeyModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>
                  ✕
                </button>
              </div>

              <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                Enter your Google Gemini API key to enable live AI itinerary generation. Get a key at <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: '#2563eb', textDecoration: 'underline' }}>Google AI Studio</a>.
              </p>

              {savedKeyMsg && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', fontSize: '0.875rem', marginBottom: '14px' }}>
                  {savedKeyMsg}
                </div>
              )}

              <form onSubmit={handleSaveApiKey} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div className="form-group">
                  <label className="form-label">Gemini API Key</label>
                  <input
                    type="password"
                    className="form-input"
                    placeholder="AIzaSy..."
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowApiKeyModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    Save Key
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <footer className="footer">
          <p>© 2026 AI Travel Planner. Simple & Smart Itinerary Generator.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
