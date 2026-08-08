import axios from 'axios';

const API_URL = 'http://localhost:8081/api/trips';
const HEALTH_URL = 'http://localhost:8081/api/health';

export const checkHealth = async () => {
    try {
        const response = await axios.get(HEALTH_URL, { timeout: 3000 });
        return response.data;
    } catch (error) {
        return { status: 'offline' };
    }
};

export const generateTrip = async (tripData) => {
    const savedApiKey = localStorage.getItem('gemini_api_key');
    const payload = {
        ...tripData,
        ...(savedApiKey && savedApiKey.trim() ? { apiKey: savedApiKey.trim() } : {})
    };
    const response = await axios.post(`${API_URL}/generate`, payload);
    return response.data;
};

export const saveTrip = async (tripResponse) => {
    const response = await axios.post(`${API_URL}/save`, tripResponse);
    return response.data;
};

export const sendTripEmail = async (email, tripData) => {
    const response = await axios.post(`${API_URL}/email`, {
        email,
        tripData
    });
    return response.data;
};

export const getTrips = async () => {
    const response = await axios.get(API_URL);
    return response.data;
};

export const getTripById = async (id) => {
    const response = await axios.get(`${API_URL}/${id}`);
    return response.data;
};

export const deleteTrip = async (id) => {
    const response = await axios.delete(`${API_URL}/${id}`);
    return response.data;
};
