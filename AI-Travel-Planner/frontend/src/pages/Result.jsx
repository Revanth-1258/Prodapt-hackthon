import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { saveTrip, sendTripEmail } from '../services/tripService';

const Result = ({ user }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const trip = location.state?.tripData;

  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Email modal state
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSuccessMsg, setEmailSuccessMsg] = useState('');
  const [emailErrorMsg, setEmailErrorMsg] = useState('');

  useEffect(() => {
    if (user && user.email) {
      setEmailInput(user.email);
    }
  }, [user]);

  if (!trip) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <h2 style={{ fontSize: '1.5rem', marginBottom: '12px' }}>No Trip Generated Yet</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>Please plan your trip to view your itinerary.</p>
        <button className="btn btn-primary" onClick={() => navigate('/planner')}>
          Plan a Trip
        </button>
      </div>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      await saveTrip(trip);
      setSaving(false);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err) {
      console.error(err);
      setSaving(false);
      alert('Could not save trip. Please check backend connection.');
    }
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    if (!emailInput.trim()) return;

    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.com$/i;
    if (!emailRegex.test(emailInput.trim())) {
      setEmailErrorMsg('Please enter a valid email address ending with .com (e.g. user@gmail.com).');
      return;
    }

    setSendingEmail(true);
    setEmailErrorMsg('');
    try {
      const res = await sendTripEmail(emailInput.trim(), trip);
      setSendingEmail(false);
      setShowEmailModal(false);
      setEmailSuccessMsg(res.message || `Itinerary successfully sent to ${emailInput}`);
      setTimeout(() => setEmailSuccessMsg(''), 5000);
    } catch (err) {
      console.error(err);
      setSendingEmail(false);
      setEmailErrorMsg('Failed to send email. Please verify backend service.');
    }
  };

  const passengersCount = trip.passengers || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '850px', margin: '0 auto' }}>
      {/* Header Summary */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: '4px' }}>
              Itinerary for {trip.destination} {trip.startLocation ? `(from ${trip.startLocation})` : ''}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
              {trip.days} Days • 👥 <strong>{passengersCount} Member{passengersCount > 1 ? 's' : ''}</strong> • Total Budget: <strong>₹{trip.budget?.toLocaleString('en-IN')}</strong> • Style: {trip.travelStyle} {trip.travelDates ? `• Dates: ${trip.travelDates}` : ''}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button className="btn btn-secondary" onClick={() => setShowEmailModal(!showEmailModal)}>
              📧 Email
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving || savedSuccess}>
              {savedSuccess ? 'Saved ✓' : saving ? 'Saving...' : 'Save Trip'}
            </button>
          </div>
        </div>

        {/* Email Popover Input Form */}
        {showEmailModal && (
          <div style={{ padding: '16px', borderRadius: 'var(--radius-md)', backgroundColor: '#f8fafc', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
              ✉️ Email Copy of Itinerary to Registered Address
            </div>
            {emailErrorMsg && <div style={{ color: '#dc2626', fontSize: '0.85rem' }}>{emailErrorMsg}</div>}
            <form onSubmit={handleSendEmail} style={{ display: 'flex', gap: '10px' }}>
              <input
                type="email"
                className="form-input"
                placeholder="Enter recipient email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
                style={{ flex: 1 }}
              />
              <button type="submit" className="btn btn-primary" disabled={sendingEmail}>
                {sendingEmail ? 'Sending...' : 'Send to Registered Email'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowEmailModal(false)}>
                Cancel
              </button>
            </form>
          </div>
        )}

        {savedSuccess && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', backgroundColor: 'var(--success-light)', border: '1px solid #bbf7d0', color: 'var(--success)', fontSize: '0.9rem' }}>
            Trip saved successfully! View it anytime in Saved Trips.
          </div>
        )}

        {emailSuccessMsg && (
          <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-md)', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', color: '#1d4ed8', fontSize: '0.9rem' }}>
            📧 {emailSuccessMsg}
          </div>
        )}

        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
          {trip.itinerarySummary}
        </p>
      </div>

      {/* Day by Day Schedule */}
      <div>
        <h2 style={{ fontSize: '1.4rem', marginBottom: '16px' }}>Day-by-Day Detailed Schedule ({trip.days} Days)</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {trip.dailyPlans?.map((day) => (
            <div key={day.dayNumber} className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '10px' }}>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--primary)' }}>Day {day.dayNumber}: {day.title}</h3>
                <span className="badge badge-gray">Est. Cost: ₹{day.estimatedCost?.toLocaleString('en-IN')}</span>
              </div>

              {/* Time Slots */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '10px', fontSize: '0.925rem' }}>
                <div>
                  <strong>🌅 Morning:</strong> <span style={{ color: 'var(--text-muted)' }}>{day.morningActivity}</span>
                </div>
                <div>
                  <strong>☀️ Afternoon:</strong> <span style={{ color: 'var(--text-muted)' }}>{day.afternoonActivity}</span>
                </div>
                <div>
                  <strong>🌙 Evening:</strong> <span style={{ color: 'var(--text-muted)' }}>{day.eveningActivity}</span>
                </div>
              </div>

              {/* Rich Details Cards Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px', marginTop: '4px' }}>
                {day.mustVisitPlaces && (
                  <div style={{ fontSize: '0.85rem', background: '#f0fdf4', border: '1px solid #dcfce7', color: '#166534', padding: '10px 12px', borderRadius: 'var(--radius-sm)' }}>
                    📍 <strong>Key Attractions:</strong> {day.mustVisitPlaces}
                  </div>
                )}

                {day.culinaryHighlights && (
                  <div style={{ fontSize: '0.85rem', background: '#fff7ed', border: '1px solid #ffedd5', color: '#c2410c', padding: '10px 12px', borderRadius: 'var(--radius-sm)' }}>
                    🍴 <strong>Local Dining:</strong> {day.culinaryHighlights}
                  </div>
                )}
              </div>

              {day.dailyInsiderTip && (
                <div style={{ fontSize: '0.85rem', background: '#eff6ff', border: '1px solid #dbeafe', color: '#1e40af', padding: '10px 12px', borderRadius: 'var(--radius-sm)' }}>
                  💡 <strong>Insider Tip:</strong> {day.dailyInsiderTip}
                </div>
              )}

              {day.accommodation && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', background: '#f8fafc', border: '1px solid #f1f5f9', padding: '8px 12px', borderRadius: 'var(--radius-sm)' }}>
                  🏨 <strong>Stay:</strong> {day.accommodation}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Budget Breakdown & Packing List Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px' }}>
        {/* Budget Breakdown */}
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>Budget Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {trip.budgetBreakdown &&
              Object.entries(trip.budgetBreakdown).map(([category, amount], idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '6px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{category}</span>
                  <span style={{ fontWeight: 600 }}>₹{amount?.toLocaleString('en-IN')}</span>
                </div>
              ))}
          </div>
        </div>

        {/* Packing List */}
        <div className="card">
          <h3 style={{ fontSize: '1.15rem', marginBottom: '14px' }}>Packing Checklist</h3>
          <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            {trip.packingList?.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Travel Tips */}
      <div className="card">
        <h3 style={{ fontSize: '1.15rem', marginBottom: '12px' }}>Weather & Travel Tips</h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
          🌤️ <strong>Weather:</strong> {trip.weatherAdvice}
        </p>
        <ul style={{ paddingLeft: '20px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          {trip.travelTips?.map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Result;
