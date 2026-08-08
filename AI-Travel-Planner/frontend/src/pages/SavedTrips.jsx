import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getTrips, deleteTrip } from '../services/tripService';

const SavedTrips = () => {
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchSavedTrips = async () => {
    setLoading(true);
    try {
      const data = await getTrips();
      setTrips(data || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError('Could not fetch saved trips. Please check backend connection.');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSavedTrips();
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm('Delete this trip?')) return;
    try {
      await deleteTrip(id);
      setTrips(trips.filter((t) => t.id !== id));
    } catch (err) {
      console.error(err);
      alert('Failed to delete trip.');
    }
  };

  const handleOpenTrip = (trip) => {
    navigate('/result', { state: { tripData: trip } });
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '6px' }}>Saved Trips</h1>
        <p style={{ color: 'var(--text-muted)' }}>Manage your saved itineraries</p>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
          Loading saved trips...
        </div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: '30px' }}>
          <p style={{ color: '#dc2626', marginBottom: '12px' }}>{error}</p>
          <button className="btn btn-secondary" onClick={fetchSavedTrips}>
            Retry
          </button>
        </div>
      ) : trips.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>No saved trips found.</p>
          <button className="btn btn-primary" onClick={() => navigate('/planner')}>
            Plan a Trip
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {trips.map((trip) => (
            <div
              key={trip.id}
              className="card"
              onClick={() => handleOpenTrip(trip)}
              style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
              <div>
                <h3 style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{trip.destination}</h3>
                <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  {trip.days} Days • ₹{trip.budget?.toLocaleString('en-IN')} • {trip.travelStyle} • Saved: {trip.createdAt || 'Recently'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                  View Itinerary
                </button>
                <button
                  className="btn btn-danger"
                  style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                  onClick={(e) => handleDelete(e, trip.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SavedTrips;
