/** Backend host — use your PC LAN IP (same as Expo QR host). */
export const API_BASE = "https://twiq.onrender.com";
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
