import axios from "axios";

// Works in 3 environments:
//   - Emergent preview: REACT_APP_BACKEND_URL is set to the preview URL
//   - Vercel:           REACT_APP_BACKEND_URL is empty → relative "/api"
//   - Local dev:        set REACT_APP_BACKEND_URL=http://localhost:8001
const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/$/, "");
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, timeout: 60000 });

export async function suggestDestinations(q = "") {
  const { data } = await api.get(`/destinations/suggest`, { params: { q } });
  return data.destinations || [];
}

export async function generatePlan(payload) {
  const { data } = await api.post(`/plan`, payload);
  return data;
}

export async function searchFlights(payload) {
  const { data } = await api.post(`/flights/search`, payload);
  return data.flights || [];
}

export async function placeImage(query) {
  const { data } = await api.post(`/place-image`, { query });
  return data.url;
}

export async function savePlan(plan) {
  const { data } = await api.post(`/plans`, plan);
  return data;
}

export async function getPlan(id) {
  const { data } = await api.get(`/plans/${id}`);
  return data;
}
