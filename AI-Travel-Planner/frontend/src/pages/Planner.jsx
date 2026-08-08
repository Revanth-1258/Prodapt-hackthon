import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { generateTrip } from '../services/tripService';

const EXPERIENCE_OPTIONS = [
  { id: 'Adventure', icon: '🧗', label: 'Adventure' },
  { id: 'Historical Landmarks', icon: '🏛️', label: 'Historical Landmarks' },
  { id: 'Village Life', icon: '🏡', label: 'Village Life' },
  { id: 'Culture', icon: '🎭', label: 'Culture' },
  { id: 'NightLife & Clubs', icon: '🍸', label: 'NightLife & Clubs' },
  { id: 'Hidden Gems', icon: '💎', label: 'Hidden Gems' },
  { id: 'Stargazing', icon: '🔭', label: 'Stargazing' },
  { id: 'Food & Craft', icon: '🍜', label: 'Food & Craft' }
];

const getDestinationDistanceCategory = (startLoc, dest) => {
  if (!dest) return { type: 'medium', multiplier: 1.0, label: 'Intercity Route' };
  const d = dest.toLowerCase().trim();
  const s = startLoc ? startLoc.toLowerCase().trim() : '';

  const overseasKeywords = ['paris', 'tokyo', 'japan', 'france', 'bali', 'indonesia', 'london', 'uk', 'usa', 'york', 'rome', 'italy', 'switzerland', 'alps', 'kyoto', 'sydney', 'australia', 'cairo', 'dubai', 'singapore', 'thailand', 'bangkok', 'maldives'];
  if (overseasKeywords.some(kw => d.includes(kw) && !s.includes(kw))) {
    return { type: 'overseas', multiplier: 1.6, label: 'International Overseas' };
  }

  const shortKeywords = ['pondicherry', 'pondy', 'agra', 'pune', 'lonavala', 'mysore', 'tirupati', 'mahabalipuram', 'shimla', 'manali', 'chandigarh', 'mathura', 'alibaug', 'coorg', 'ooty', 'vellore', 'kanchipuram'];
  if (shortKeywords.some(kw => d.includes(kw))) {
    return { type: 'short', multiplier: 0.65, label: 'Short Distance Route' };
  }

  const longKeywords = ['delhi', 'kashmir', 'srinagar', 'leh', 'ladakh', 'kolkata', 'guwahati', 'assam', 'sikkim', 'gangtok', 'port blair', 'andaman', 'kerala', 'kochi', 'jaipur', 'ahmedabad'];
  if (longKeywords.some(kw => d.includes(kw) && !s.includes(kw))) {
    return { type: 'long', multiplier: 1.35, label: 'Long Distance Interstate' };
  }

  return { type: 'medium', multiplier: 1.0, label: 'Medium Distance Intercity' };
};

const Planner = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [startLocation, setStartLocation] = useState('Chennai');
  const [destination, setDestination] = useState('');
  const [travelDates, setTravelDates] = useState('');
  const [transportationMode, setTransportationMode] = useState('Flight');
  const [passengers, setPassengers] = useState(1);
  const [budget, setBudget] = useState(25000);
  const [travelStyle, setTravelStyle] = useState('Balanced');
  const [selectedExperiences, setSelectedExperiences] = useState([
    'Historical Landmarks', 'Culture', 'Food & Craft'
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Date Modal State
  const [showDateModal, setShowDateModal] = useState(false);
  const [dateMode, setDateMode] = useState('Fixed');
  const [tempStartDate, setTempStartDate] = useState('2026-08-15');
  const [tempEndDate, setTempEndDate] = useState('2026-08-20');

  const routeCat = getDestinationDistanceCategory(startLocation, destination);
  const isOverseas = routeCat.type === 'overseas';

  useEffect(() => {
    if (isOverseas && transportationMode !== 'Flight') {
      setTransportationMode('Flight');
    }
  }, [isOverseas, transportationMode]);

  useEffect(() => {
    if (location.state) {
      if (location.state.initialDestination) setDestination(location.state.initialDestination);
      if (location.state.initialBudget) setBudget(location.state.initialBudget);
      if (location.state.initialStyle) setTravelStyle(location.state.initialStyle);
    }
  }, [location.state]);

  const toggleExperience = (expId) => {
    if (selectedExperiences.includes(expId)) {
      setSelectedExperiences(selectedExperiences.filter((i) => i !== expId));
    } else {
      setSelectedExperiences([...selectedExperiences, expId]);
    }
  };

  const handleApplyDates = () => {
    if (dateMode === 'Anytime') {
      setTravelDates('Anytime / Flexible');
    } else if (dateMode === 'Flexible') {
      setTravelDates('Flexible in Autumn 2026');
    } else {
      setTravelDates(`${tempStartDate} to ${tempEndDate}`);
    }
    setShowDateModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!destination.trim()) {
      setError('Please enter a destination.');
      return;
    }

    const bVal = parseFloat(budget);
    const pVal = parseInt(passengers, 10);
    const minRequiredBudget = Math.max(3000, pVal * 1000);

    if (isNaN(bVal) || bVal < minRequiredBudget) {
      setError(`Invalid budget amount! Minimum budget required is ₹${minRequiredBudget.toLocaleString('en-IN')} (at least ₹1,000 per member).`);
      return;
    }

    if (bVal > 10000000) {
      setError('Invalid budget amount! Maximum allowed budget is ₹1,00,00,000.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await generateTrip({
        startLocation: startLocation.trim(),
        destination: destination.trim(),
        travelDates: travelDates || 'Flexible dates',
        transportationMode,
        passengers: pVal,
        budget: bVal,
        travelStyle,
        interests: selectedExperiences
      });
      setLoading(false);
      navigate('/result', { state: { tripData: response } });
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError('Failed to generate trip. Please ensure backend server is running.');
    }
  };

  // Validate inputs before proposing transport amounts
  const hasValidInputs = destination.trim().length > 0 && parseFloat(budget) >= Math.max(3000, parseInt(passengers, 10) * 1000) && parseInt(passengers, 10) > 0;

  const b = parseFloat(budget) || 25000;
  const p = parseInt(passengers, 10) || 1;

  let flightPerson, trainPerson, busPerson, carPerson;
  if (isOverseas) {
    flightPerson = Math.round(Math.min(b * 0.42 / p, Math.max(16000.0, (b * 0.32 / p) * routeCat.multiplier)));
    trainPerson = Math.round(flightPerson * 0.40);
    busPerson = Math.round(trainPerson * 0.50);
    carPerson = Math.round(trainPerson * 0.65);
  } else {
    const baseShare = Math.min(b * 0.32 / p, (b * 0.22 / p) * routeCat.multiplier);
    flightPerson = Math.round(Math.max(2200.0, baseShare));
    trainPerson = Math.round(Math.max(800.0, flightPerson * 0.45));
    busPerson = Math.round(Math.max(500.0, trainPerson * 0.60));
    carPerson = Math.round(Math.max(650.0, trainPerson * 0.75));
  }

  const isHighBudget = b / p > 35000;
  const isMidBudget = b / p >= 15000;

  const flightDesc = isHighBudget
    ? `Business / Premium Economy class return flight for ${p} traveler(s)`
    : `Economy non-stop return flight for ${p} traveler(s)`;

  const trainDesc = isOverseas
    ? 'Not available across overseas routes'
    : (isHighBudget ? `1st AC (1AC) Executive Express Coupe for ${p} traveler(s)` : `2AC / 3AC Reserved Express Train for ${p} traveler(s)`);

  const busDesc = isOverseas
    ? 'Not available across overseas routes'
    : (isMidBudget ? `Multi-Axle Volvo AC Sleeper Coach for ${p} traveler(s)` : `AC Seater / Express Coach for ${p} traveler(s)`);

  const carDesc = isOverseas
    ? 'Not available across overseas routes'
    : (isHighBudget ? `Chauffeur SUV Highway Private Cab for ${p} traveler(s)` : `Self-Drive / Sedan Cab covering fuel & tolls for ${p} traveler(s)`);

  const transportOptions = [
    {
      mode: 'Flight',
      icon: '✈️',
      costPerPerson: flightPerson,
      roundTripCost: flightPerson * p,
      estimatedDuration: isOverseas ? '9h 15m (International)' : (routeCat.type === 'short' ? '1h 10m' : '2h 45m'),
      description: flightDesc,
      available: true
    },
    {
      mode: 'Train',
      icon: '🚆',
      costPerPerson: trainPerson,
      roundTripCost: trainPerson * p,
      estimatedDuration: routeCat.type === 'short' ? '2h 30m (Express)' : '6h 15m (Superfast)',
      description: trainDesc,
      available: !isOverseas
    },
    {
      mode: 'Bus',
      icon: '🚌',
      costPerPerson: busPerson,
      roundTripCost: busPerson * p,
      estimatedDuration: routeCat.type === 'short' ? '3h 15m (AC Bus)' : '8h 30m (AC Sleeper)',
      description: busDesc,
      available: !isOverseas
    },
    {
      mode: 'Car / Drive',
      icon: '🚗',
      costPerPerson: carPerson,
      roundTripCost: carPerson * p,
      estimatedDuration: routeCat.type === 'short' ? '2h 45m (Drive)' : '7h 10m (Road trip)',
      description: carDesc,
      available: !isOverseas
    }
  ];

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          Customize Route
        </span>
        <h1 style={{ fontSize: '2.2rem', marginTop: '6px' }}>Select Your Travel Destinations and Dates</h1>
      </div>

      <div style={{ background: '#ffffff', border: '1px solid var(--border)', borderRadius: '20px', padding: '36px', boxShadow: 'var(--shadow-md)' }}>
        {error && (
          <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#991b1b', marginBottom: '24px', fontSize: '0.9rem' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {/* Start Location */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
              Start Location
            </label>
            <div className="icon-input-group">
              <span className="icon-left">🎯</span>
              <input
                type="text"
                className="input-with-icon"
                placeholder="Enter starting city"
                value={startLocation}
                onChange={(e) => setStartLocation(e.target.value)}
              />
              {startLocation && (
                <button type="button" className="icon-right" onClick={() => setStartLocation('')}>
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Destination */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
              Destination
            </label>
            <div className="icon-input-group">
              <span className="icon-left">📍</span>
              <input
                type="text"
                className="input-with-icon"
                placeholder="Search any city, state, or country (e.g. Delhi, Paris, Goa, Pondicherry)"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                required
              />
            </div>
          </div>

          {/* When / Dates */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
              When
            </label>
            <div className="icon-input-group" onClick={() => setShowDateModal(true)} style={{ cursor: 'pointer' }}>
              <input
                type="text"
                className="input-with-icon"
                placeholder="Select dates"
                value={travelDates}
                readOnly
                style={{ cursor: 'pointer' }}
              />
              <span className="icon-right" style={{ pointerEvents: 'none' }}>📅</span>
            </div>
          </div>

          {/* Travelers / Members, Budget & Style */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
                Travelers / Members
              </label>
              <select
                className="input-with-icon"
                style={{ paddingLeft: '16px', paddingRight: '16px' }}
                value={passengers}
                onChange={(e) => setPassengers(e.target.value)}
              >
                <option value={1}>👤 1 Member (Solo)</option>
                <option value={2}>👥 2 Members (Couple)</option>
                <option value={3}>👨‍👩‍👦 3 Members</option>
                <option value={4}>👨‍👩‍👧‍👦 4 Members (Family)</option>
                <option value={5}>🚌 5+ Group</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
                Budget (₹)
              </label>
              <input
                type="number"
                min="3000"
                step="1000"
                className="input-with-icon"
                style={{ paddingLeft: '16px', paddingRight: '16px' }}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.95rem', marginBottom: '8px' }}>
                Style
              </label>
              <select
                className="input-with-icon"
                style={{ paddingLeft: '16px', paddingRight: '16px' }}
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
              >
                <option value="Balanced">Balanced</option>
                <option value="Foodie">Foodie</option>
                <option value="Luxury">Luxury</option>
                <option value="Backpacker">Backpacker</option>
                <option value="Adventure">Adventure</option>
              </select>
            </div>
          </div>

          {/* AVAILABLE TRANSPORTATION OPTIONS SECTION */}
          <div style={{ backgroundColor: '#fafbfd', border: '1px solid var(--border)', borderRadius: '16px', padding: '24px', marginTop: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ fontSize: '1.25rem' }}>
                  Available Transportation ({routeCat.label})
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {hasValidInputs
                    ? `Fares dynamically allocated from budget for ${p} member${p > 1 ? 's' : ''} (${startLocation || 'Origin'} ➔ ${destination})`
                    : 'Fill in destination & budget above to calculate estimated fares'}
                </p>
              </div>
              <span className="badge" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
                Selected: {transportationMode}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '14px' }}>
              {transportOptions.map((opt, idx) => {
                const isSelected = transportationMode === opt.mode || (opt.mode === 'Car / Drive' && transportationMode === 'Car');
                return (
                  <div
                    key={idx}
                    onClick={() => opt.available && setTransportationMode(opt.mode)}
                    style={{
                      padding: '16px',
                      borderRadius: 'var(--radius-md)',
                      border: `2px solid ${isSelected ? '#2563eb' : 'var(--border)'}`,
                      backgroundColor: isSelected ? '#ffffff' : opt.available ? '#ffffff' : '#f1f5f9',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      cursor: opt.available ? 'pointer' : 'not-allowed',
                      opacity: opt.available ? 1 : 0.6,
                      boxShadow: isSelected ? '0 4px 12px rgba(37, 99, 235, 0.12)' : 'none',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '1.5rem' }}>{opt.icon}</span>
                      {isSelected && (
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#2563eb', backgroundColor: '#eff6ff', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                          SELECTED
                        </span>
                      )}
                    </div>

                    <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-main)' }}>{opt.mode}</div>

                    {hasValidInputs ? (
                      <div>
                        <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                          ₹{opt.roundTripCost.toLocaleString('en-IN')}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          ₹{opt.costPerPerson.toLocaleString('en-IN')}/person return ({p} member{p > 1 ? 's' : ''})
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Enter destination & budget to view fare
                      </div>
                    )}

                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      ⏱️ {opt.estimatedDuration}
                    </div>

                    <div style={{ fontSize: '0.76rem', color: 'var(--text-light)', lineHeight: 1.3 }}>
                      {opt.description}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Choose your experience */}
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '1.05rem', marginBottom: '14px' }}>
              Choose your experience
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {EXPERIENCE_OPTIONS.map((exp) => {
                const selected = selectedExperiences.includes(exp.id);
                return (
                  <div
                    key={exp.id}
                    className={`experience-chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggleExperience(exp.id)}
                  >
                    <span>{exp.icon}</span>
                    <span>{exp.label}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button type="submit" className="btn btn-primary" style={{ padding: '16px', fontSize: '1.05rem', width: '100%', borderRadius: 'var(--radius-md)' }} disabled={loading}>
            {loading ? 'Generating Custom Plan...' : 'Create Travel Itinerary 🚀'}
          </button>
        </form>
      </div>

      {/* DATE PICKER MODAL */}
      {showDateModal && (
        <div className="modal-overlay" onClick={() => setShowDateModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <h2 style={{ fontSize: '1.4rem' }}>When do you want to travel?</h2>
              <button onClick={() => setShowDateModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer' }}>
                ✕
              </button>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Select dates</p>

            <div className="pill-toggle-group">
              <button
                type="button"
                className={`pill-toggle-btn ${dateMode === 'Fixed' ? 'active' : ''}`}
                onClick={() => setDateMode('Fixed')}
              >
                Fixed
              </button>
              <button
                type="button"
                className={`pill-toggle-btn ${dateMode === 'Flexible' ? 'active' : ''}`}
                onClick={() => setDateMode('Flexible')}
              >
                Flexible
              </button>
              <button
                type="button"
                className={`pill-toggle-btn ${dateMode === 'Anytime' ? 'active' : ''}`}
                onClick={() => setDateMode('Anytime')}
              >
                Anytime
              </button>
            </div>

            {dateMode === 'Fixed' && (
              <div style={{ display: 'flex', gap: '16px', margin: '20px 0' }}>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Start Date</label>
                  <input
                    type="date"
                    className="input-with-icon"
                    style={{ paddingLeft: '14px', paddingRight: '14px' }}
                    value={tempStartDate}
                    onChange={(e) => setTempStartDate(e.target.value)}
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>End Date</label>
                  <input
                    type="date"
                    className="input-with-icon"
                    style={{ paddingLeft: '14px', paddingRight: '14px' }}
                    value={tempEndDate}
                    onChange={(e) => setTempEndDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            {dateMode === 'Flexible' && (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                🗓️ Select a month or season for flexible travel options.
              </div>
            )}

            {dateMode === 'Anytime' && (
              <div style={{ padding: '20px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                ✨ We will craft an itinerary suitable anytime of the year.
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '24px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setTravelDates('');
                  setShowDateModal(false);
                }}
              >
                Clear
              </button>
              <button type="button" className="btn btn-primary" onClick={handleApplyDates}>
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Planner;
