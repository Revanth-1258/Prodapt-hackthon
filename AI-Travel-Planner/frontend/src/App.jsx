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

  useEffect(() => {
    const verifyBackend = async () => {
      const res = await checkHealth();
      setServerOnline(res && res.status === 'running');
    };
    verifyBackend();
    const interval = setInterval(verifyBackend, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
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

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div className="status-badge">
                <span className={`status-dot ${serverOnline ? 'online' : ''}`}></span>
                <span>{serverOnline ? 'Backend Ready' : 'Connecting...'}</span>
              </div>

              {user ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.875rem' }}>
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
              element={user ? <Navigate to="/" replace /> : <Signup onLogin={(u) => setUser(u)} />}
            />
            <Route
              path="/"
              element={user ? <Home user={user} /> : <Navigate to="/signup" replace />}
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
            <Route path="*" element={<Navigate to={user ? '/' : '/signup'} replace />} />
          </Routes>
        </main>

        <footer className="footer">
          <p>© 2026 AI Travel Planner. Simple & Smart Itinerary Generator.</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
