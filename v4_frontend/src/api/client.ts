import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
});

// Helper for standardized error fallback
const fallback = (data: any) => {
  console.warn("API request failed. Returning fallback data.");
  return data;
};

export const fetchKpis = async () => {
  try {
    const response = await api.get('/kpis');
    return response.data;
  } catch (error) {
    return fallback({
      total_hotspots: "N/A", critical_hotspots: "N/A", emerging_hotspots: "N/A",
      repeat_offenders: "N/A", patrol_routes: "N/A", total_violations: "N/A",
      top_station: "Data Unavailable", top_hotspot_name: "Data Unavailable",
      top_priority_score: 0
    });
  }
};

export const fetchHotspots = async (station?: string, band?: string) => {
  try {
    const response = await api.get('/hotspots', { params: { station, band } });
    return response.data;
  } catch (error) {
    return fallback([]);
  }
};

export const fetchEmerging = async (status: string = 'Emerging') => {
  try {
    const response = await api.get('/emerging', { params: { status } });
    return response.data;
  } catch (error) {
    return fallback([]);
  }
};

export const fetchOffenders = async (top_n: number = 20) => {
  try {
    const response = await api.get('/offenders', { params: { top_n } });
    return response.data;
  } catch (error) {
    return fallback([]);
  }
};

export const fetchRecommendations = async (station?: string) => {
  try {
    const response = await api.get('/recommendations', { params: { station } });
    return response.data;
  } catch (error) {
    return fallback({ top_actions: [], patrol_deployments: [] });
  }
};

export const fetchRoutes = async (station?: string) => {
  try {
    const response = await api.get('/routes', { params: { station } });
    return response.data;
  } catch (error) {
    return fallback([]);
  }
};

export const fetchRoiPredict = async (officers: number, intensity: number) => {
  try {
    const response = await api.get('/roi-predict', { params: { officers, intensity } });
    return response.data;
  } catch (error) {
    return fallback([]);
  }
};

export default api;
