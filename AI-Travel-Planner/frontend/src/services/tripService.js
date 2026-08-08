import axios from 'axios';

const API_URL = 'http://localhost:8080/api/trips';

export const generateTrip = async (tripData) => {
    // Placeholder implementation
    console.log("Generating trip with data: ", tripData);
    const response = await axios.post(`${API_URL}/generate`, tripData);
    return response.data;
};

export const saveTrip = async (tripData) => {
    // Placeholder implementation
    console.log("Saving trip: ", tripData);
    const response = await axios.post(`${API_URL}/save`, tripData);
    return response.data;
};

export const getTrips = async () => {
    // Placeholder implementation
    console.log("Fetching saved trips");
    const response = await axios.get(API_URL);
    return response.data;
};
