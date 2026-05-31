/** Backend host — set EXPO_PUBLIC_API_BASE in .env (LAN IP for local dev). */
export const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE ?? "http://192.168.0.100:5000";
export const BASE_URL = `${API_BASE}/api`;

const fetchJson = async (endpoint) => {
  const response = await fetch(`${BASE_URL}${endpoint}`);
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }
  return response.json();
};

export const getNews = () => fetchJson("/news");
export const getFno = () => fetchJson("/fno");
export const getSectors = () => fetchJson("/sectors");
export const getRankings = () => fetchJson("/sectors/rankings");
