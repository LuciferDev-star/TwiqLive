import { getFno } from "./api";

export function isInsightsPayload(data) {
  return (
    data &&
    typeof data === "object" &&
    !Array.isArray(data) &&
    typeof data.summary === "string" &&
    Array.isArray(data.cards) &&
    data.cards.length > 0
  );
}

/** Loads F&O from GET /api/fno (MongoDB `fii_data`). Throws if invalid or unreachable. */
export async function loadFnoInsights() {
  const data = await getFno();
  if (!isInsightsPayload(data)) {
    throw new Error("Invalid F&O response — expected summary and cards from fii_data");
  }
  return data;
}
